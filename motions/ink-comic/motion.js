/*
 * Ink Comic
 * A lightweight 2D version of the Santioni Spirits comic scene. One WebGL canvas, one full-screen fragment shader:
 *   - photo (transparent PNG/WebP) → ink engraving: flat 3-color tone + diagonal hatching + Sobel outline
 *   - dark sky with procedural ink-cloud stains (fbm × fbm, thresholded), stirred by the cursor
 *   - pen-edged comic panel that jitters (corners shaken by noise every 1/8 s)
 *   - dashed wind lines on the ground
 *   - "boil": all ink textures move at 8 fps (time is quantized), while scroll & cursor stay at 60 fps
 * The caption box is DOM (text typed letter by letter).
 *
 * InkComic.mount(root, { image, caption }) → { destroy, refresh, type }
 *
 * The scroll-driven comic page is only the default scene. With options.scene the caller places the panels, the
 * figure and the ink itself every frame, and image / plate / page may be canvases that keep changing.
 */
(function (global) {
  "use strict";

  var VERT = "attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }";

  var FRAG = [
    "#extension GL_OES_standard_derivatives : enable",
    "precision highp float;",
    "uniform vec2 uRes; uniform float uDpr; uniform float uTime; uniform vec2 uMouse;",
    "uniform sampler2D uImg; uniform vec4 uFig;",                    // figure: x,y,w,h (CSS px)
    "uniform vec2 uA0, uA1, uA2, uA3;",                               // main panel (TL,TR,BR,BL)
    "uniform vec2 uB0, uB1, uB2, uB3; uniform vec4 uBCrop; uniform float uBT;",
    "uniform vec2 uC0, uC1, uC2, uC3; uniform vec4 uCCrop; uniform float uCT;",
    "uniform float uClouds; uniform float uHorizon;",
    "uniform vec3 uInk, uTan, uPaper, uSky; uniform vec2 uTexel; uniform vec2 uLevels;",
    // the rest is for custom scenes; the defaults (see BASE) leave the comic page untouched
    "uniform float uBoil; uniform vec4 uHatch;",                      // ink frames per second; spacing ×, wobble ×, added weight, shift ×
    "uniform vec4 uFigCrop; uniform vec3 uCloud, uGround;",
    "uniform vec2 uFlow; uniform float uFlame; uniform vec3 uFlameA, uFlameB;",
    "uniform vec3 uBMap; uniform float uBSky;",                       // small panel: follow its own rotation, curve, sag; clouds behind it
    "uniform sampler2D uPlate; uniform vec3 uPlateSet;",              // colour plate: on, offset x, y
    "uniform sampler2D uPage; uniform float uPageOn;",                // flat print under the panels
    "uniform float uBare, uPhoto, uBLine, uBShadow;",                // no sky or ground; figure printed straight from the plate; small panel: outline px, shadow
    "uniform float uSoak, uBSoak, uBBare; uniform vec2 uScreen;",       // how far the photo has soaked in over the ink (figure, small panel); small panel without a ground; line screen of a print without plate
    "uniform float uLight; uniform vec4 uMark, uMarkCrop; uniform vec2 uThread; uniform vec3 uThreadInk;",

    "float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }",
    "float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f);",
    "  return mix(mix(hash(i), hash(i+vec2(1,0)), u.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y); }",
    "float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++){ v += a*noise(p); p *= 2.03; a *= 0.5; } return v; }",
    "float aastep(float t, float v){ float w = length(vec2(dFdx(v), dFdy(v))) * 0.7071; return smoothstep(t - w, t + w, v); }",

    // signed distance to a quad (negative = inside), in px
    "float edge(vec2 a, vec2 b, vec2 p){ vec2 e = b - a; vec2 n = normalize(vec2(e.y, -e.x)); return dot(p - a, n); }",
    "float quad(vec2 p, vec2 a, vec2 b, vec2 c, vec2 d){ return max(max(edge(a,b,p), edge(b,c,p)), max(edge(c,d,p), edge(d,a,p))); }",

    // engraving: 3-color tone + hatching + outline. returns rgba (a = figure alpha)
    "vec4 engrave(vec2 uv, vec2 px, float s8, float scale, float shade){",
    "  vec4 t = texture2D(uImg, uv);",
    "  if (t.a < 0.5) return vec4(0.0);",
    "  float lum = clamp((dot(t.rgb, vec3(0.299, 0.587, 0.114)) - uLevels.x) / (uLevels.y - uLevels.x), 0.0, 1.0);",
    "  lum = max(0.0, lum - shade);",
    "  vec2 boil = vec2(hash(vec2(s8, 1.3)), hash(vec2(s8, 7.1))) * 3.0 * uHatch.w;",       // lines shift every 1/8 s
    "  float wob = (noise(px * 0.02 + s8 * 3.0) - 0.5) * 2.5 * uHatch.y;",
    "  float sp = 5.0 * scale * uHatch.x;",
    "  float h1 = abs(fract((dot(px + boil, normalize(vec2(1.0, -0.55))) + wob) / sp) - 0.5) * 2.0;",
    "  float h2 = abs(fract((dot(px - boil, normalize(vec2(1.0, 0.9))) - wob) / (sp * 1.2)) - 0.5) * 2.0;",
    "  float dark = 1.0 - lum;",
    "  float tone = aastep(0.62, lum + (noise(px * 0.05 + s8) - 0.5) * 0.08);",   // 0 = shadow, 1 = light
    "  vec3 col = mix(uTan, uPaper, tone);",
    "  if (uPlateSet.x > 0.5){",                                       // colour comes from its own plate, printed slightly off
    "    vec3 flat3 = texture2D(uPlate, uv + uPlateSet.yz).rgb;",
    "    col = mix(mix(flat3, uInk, 0.3), flat3, tone);",
    "  }",
    "  float lines1 = 1.0 - aastep(clamp(dark * 0.95 - 0.3 + uHatch.z, 0.0, 0.9), h1);",
    "  float lines2 = 1.0 - aastep(clamp(dark * 1.3 - 0.75 + uHatch.z, 0.0, 0.9), h2);",
    "  if (uPlateSet.x > 0.5){",                                       // blank paper stays blank: no hairlines where the plate is white
    "    lines1 *= smoothstep(0.0, 0.06, dark * 0.95 - 0.3 + uHatch.z); lines2 *= smoothstep(0.0, 0.06, dark * 1.3 - 0.75 + uHatch.z);",
    "  }",
    "  col = mix(col, uInk, max(lines1 * (1.0 - tone * 0.6), lines2));",
    "  float solid = 1.0 - aastep(0.1, lum);",
    "  col = mix(col, uInk, solid);",
    // outline: luminance gradient (small Sobel), shaken by boil
    "  vec2 o = uTexel * 1.5 * (1.0 + 0.3 * hash(vec2(s8, 3.0)));",
    "  float l1 = dot(texture2D(uImg, uv + vec2(o.x, 0.0)).rgb, vec3(0.333));",
    "  float l2 = dot(texture2D(uImg, uv - vec2(o.x, 0.0)).rgb, vec3(0.333));",
    "  float l3 = dot(texture2D(uImg, uv + vec2(0.0, o.y)).rgb, vec3(0.333));",
    "  float l4 = dot(texture2D(uImg, uv - vec2(0.0, o.y)).rgb, vec3(0.333));",
    "  float a1 = texture2D(uImg, uv + vec2(o.x, 0.0)).a, a2 = texture2D(uImg, uv - vec2(o.x, 0.0)).a;",
    "  float a3 = texture2D(uImg, uv + vec2(0.0, o.y)).a, a4 = texture2D(uImg, uv - vec2(0.0, o.y)).a;",
    "  float g = length(vec2(l1 - l2, l3 - l4)) + length(vec2(a1 - a2, a3 - a4)) * 2.0;",
    "  col = mix(col, uInk, smoothstep(0.08, 0.2, g));",
    "  return vec4(col, 1.0);",
    "}",

    // the picture as a print: straight from the colour plate, or as a duotone cut in fine lines when there is none
    "vec4 printed(vec2 uv, vec2 px){",
    "  if (uPlateSet.x > 0.5){ vec4 p = texture2D(uPlate, uv); return vec4(p.rgb / max(p.a, 0.001), p.a); }",
    "  vec4 t = texture2D(uImg, uv);",
    "  float lum = clamp((dot(t.rgb, vec3(0.299, 0.587, 0.114)) - uLevels.x) / (uLevels.y - uLevels.x), 0.0, 1.0);",
    "  float sp = max(uScreen.x, 2.0 / uDpr), aa = 1.0 / (sp * uDpr), dark = 1.0 - lum;",
    "  float l = abs(fract((px.y + px.x * 0.3) / sp + lum * 0.8) - 0.5) * 2.0;",       // the line leans with the form
    "  float v = mix(lum, smoothstep(dark - aa, dark + aa, l), uScreen.y);",
    "  return vec4(v < 0.5 ? mix(uInk, uTan, v * 2.0) : mix(uTan, uPaper, v * 2.0 - 1.0), t.a);",
    "}",
    // wet colour spreads through the paper in patches and covers the pen work
    "vec4 soaked(vec4 e, vec2 uv, vec2 px, float k){",
    "  vec4 p = printed(uv, px);",
    "  float n = fbm(px * 0.024 + 3.0) * 0.75 + noise(px * 0.21) * 0.25, w = smoothstep(n - 0.07, n + 0.07, k * 1.14 - 0.07);",
    "  float a = mix(e.a, p.a, w);",
    "  vec3 c = mix(e.rgb * e.a, p.rgb * p.a, w) / max(a, 0.001);",
    "  return vec4(c * (1.0 - 1.1 * w * (1.0 - w) * (1.0 - dot(p.rgb, vec3(0.3333)))), a);",
    "}",

    // fire: rising domain-warped noise cut into two flat colours, same hard edges as the clouds
    "vec3 flames(vec3 col, vec2 uv, float up){",
    "  vec2 q = vec2(uv.x * 3.2, uv.y * 1.5 + uFlow.y);",
    "  float n = fbm(q + vec2(fbm(q * 1.7 + vec2(3.0, uFlow.y * 0.6)) * 0.9, 0.0));",
    "  float f = n + uFlame * 0.75 - up * 1.05 - 0.3;",
    "  col = mix(col, uFlameA, aastep(0.2, f));",
    "  return mix(col, uFlameB, aastep(0.42, f));",
    "}",

    // sky: ink cloud stains
    "vec3 sky(vec2 px, vec2 lo, vec2 size, float s24, float s8){",
    "  vec2 uv = (px - lo) / size.y;",
    "  vec2 q = uv * 3.0 + vec2(s24 * 0.06, -s24 * 0.02) + vec2(0.0, uFlow.x);",
    "  float n = fbm(q * 0.75) * fbm(q + s24 * 0.03);",
    "  n = clamp(n * 2.2, 0.0, 1.0); n = n * n;",
    "  float rough = noise(q * 6.0 + s8);",
    "  vec2 c = (px - (lo + vec2(size.x * 0.5, size.y * 0.62))) / size.y;",
    "  float halo = pow(smoothstep(0.55, 0.05, length(c * vec2(0.8, 1.4))), 2.0);",
    "  float m = exp(-pow(length(px - uMouse) / (size.y * 0.12), 2.0));",          // cursor pushes the clouds
    "  float v = halo * 0.85 + n * 1.05 - rough * 0.18 + m * 0.25;",
    "  float k = aastep(mix(1.6, 0.74, uClouds), v);",
    "  vec3 col = mix(uSky, uCloud, k);",
    "  return uFlame > 0.0 ? flames(col, uv, (lo.y + size.y - px.y) / size.y) : col;",
    "}",

    // wind lines
    "float wind(vec2 px, vec2 lo, vec2 size, float s8){",
    "  float ink = 0.0;",
    "  for (int i = 0; i < 6; i++){",
    "    float fi = float(i);",
    "    float y = lo.y + size.y * (uHorizon + 0.06 + fi * 0.065) + sin(px.x * (0.0035 + fi * 0.0007) + fi * 1.7 + s8 * 0.4) * size.y * 0.03;",
    "    float d = abs(px.y - y);",
    "    float dash = step(0.52, noise(vec2(px.x * 0.008 - s8 * (0.6 + fi * 0.15), fi * 3.1)));",
    "    ink = max(ink, (1.0 - smoothstep(0.6, 1.6, d)) * dash);",
    "  }",
    "  return ink;",
    "}",

    // small panel: engraved photo crop, dark background, 3px outline
    "vec4 frame(vec2 px, vec2 a, vec2 b, vec2 c, vec2 d, vec4 crop, float tr, float s8, vec3 map, float clouds, float s24){",
    "  if (tr <= 0.001) return vec4(0.0);",
    "  vec2 ctr = (a + b + c + d) * 0.25;",
    "  vec2 j = vec2(hash(vec2(s8, 11.0)), hash(vec2(s8, 17.0))) - 0.5;",
    "  a = mix(ctr, a, tr) + j * 2.0; b = mix(ctr, b, tr) - j * 2.0; c = mix(ctr, c, tr) + j.yx * 2.0; d = mix(ctr, d, tr) - j.yx * 2.0;",
    "  float sd = quad(px, a, b, c, d);",
    "  float lw = map.x > 0.5 ? uBLine : 3.0;",
    "  vec2 lo = min(min(a, b), min(c, d)), hi = max(max(a, b), max(c, d));",
    "  vec2 f = (px - lo) / (hi - lo);",
    "  float shade = 0.0;",
    "  if (map.x > 0.5){",                                             // rotate (and wrap round a cylinder) with the panel
    "    vec2 sz = vec2(length(b - a), length(d - a));",
    "    f = vec2(dot(px - a, (b - a) / sz.x), dot(px - a, (d - a) / sz.y)) / sz;",
    "    float x = clamp(f.x * 2.0 - 1.0, -1.0, 1.0);",
    "    f.y -= map.z * (sqrt(1.0 - x * x * 0.96) - 0.2);",
    "    vec2 r = (abs(f - 0.5) - 0.5) * sz;",
    "    sd = max(r.x, r.y);",
    "    float w = 1.05 * map.y;",
    "    if (map.y > 0.001) f.x = 0.5 + 0.5 * asin(x * sin(w)) / w;",
    "    shade = map.y * 0.4 * pow(abs(x), 5.0);",
    "    px = lo + f * sz;",
    "  }",
    "  if (sd > max(lw, 0.5)) return vec4(0.0);",
    "  vec2 uv = crop.xy + f * crop.zw;",
    "  vec4 e = engrave(uv, px, s8, 0.8, lw < 1.0 ? 0.0 : shade);",
    "  if (map.x > 0.5 && uBSoak > 0.0) e = soaked(e, uv, px, uBSoak);",
    "  vec3 back = uSky;",
    "  if (clouds > 0.5) back = sky(px, lo, hi - lo, s24, s8);",
    "  vec3 col = mix(back, e.rgb, e.a);",
    "  if (lw < 1.0) col = mix(col, col * uInk, shade);",               // a printed sheet turns away from the light softly, without hatching
    "  col = mix(col, uInk, 1.0 - smoothstep(lw - 1.0, lw, abs(sd)) );",
    "  if (map.x > 0.5 && uBBare > 0.5) return vec4(e.rgb, e.a * clamp(0.5 - sd, 0.0, 1.0));",
    "  return vec4(col, lw < 1.0 ? clamp(0.5 - sd, 0.0, 1.0) : 1.0);",   // without an outline the paper edge needs its own smoothing
    "}",

    // paper held against a lamp: warm, with the watermark, the pulp and the whole thread showing
    "vec3 lit(vec3 col, vec2 px){",
    "  vec2 m = (px - uMark.xy) / uMark.zw;",
    "  float thick = 0.0;",
    "  if (m.x > 0.0 && m.x < 1.0 && m.y > 0.0 && m.y < 1.0){",
    "    vec4 t = texture2D(uImg, uMarkCrop.xy + m * uMarkCrop.zw);",
    "    float l = clamp((dot(t.rgb, vec3(0.299, 0.587, 0.114)) - uLevels.x) / (uLevels.y - uLevels.x), 0.0, 1.0);",
    "    vec2 e = smoothstep(vec2(0.0), vec2(0.12), m) * smoothstep(vec2(0.0), vec2(0.12), 1.0 - m);",
    "    thick = t.a * (0.95 - l * 0.8) * e.x * e.y;",
    "  }",
    "  float pulp = smoothstep(0.3, 0.7, fbm(px * 0.018)) * 0.1;",
    "  vec3 through = mix(vec3(1.06, 1.0, 0.86), vec3(0.66, 0.48, 0.3), thick * 0.8 + pulp);",
    "  return mix(col, col * through, uLight);",
    "}",

    "void main(){",
    "  vec2 px = vec2(gl_FragCoord.x, uRes.y * uDpr - gl_FragCoord.y) / uDpr;",
    "  float s8 = floor(uTime * uBoil) / uBoil;",
    "  float s24 = floor(uTime * 24.0) / 24.0;",
    "  vec3 col = uPaper * (1.0 - 0.035 * hash(floor(px) + s24));",               // paper grain
    "  if (uPageOn > 0.5){",
    "    vec2 w = (vec2(noise(px * 0.03 + s8 * 5.0), noise(px * 0.03 + 40.0 - s8 * 5.0)) - 0.5) * 1.6 * uHatch.y;",
    "    vec4 pg = texture2D(uPage, (px + w) / uRes);",                 // premultiplied
    "    col = pg.rgb + col * (1.0 - pg.a);",
    "  }",
    // main panel (corners jitter too)
    "  vec2 j = (vec2(hash(vec2(s8, 2.0)), hash(vec2(s8, 5.0))) - 0.5) * 2.5;",
    "  vec2 A0 = uA0 + j, A1 = uA1 - j.yx, A2 = uA2 + j.yx, A3 = uA3 - j;",
    "  float sd = quad(px, A0, A1, A2, A3);",
    "  vec2 lo = min(min(A0, A1), min(A2, A3)), hi = max(max(A0, A1), max(A2, A3)), size = hi - lo;",
    "  if (sd < 0.0){",
    "    if (uBare < 0.5){",
    "    float horizon = lo.y + size.y * uHorizon + sin(px.x * 0.004 + 1.0) * size.y * 0.02;",
    "    if (px.y < horizon) col = sky(px, lo, size, s24, s8);",
    "    else col = mix(uGround, uInk, wind(px, lo, size, s8));",
    "    }",
    "    vec2 fuv = (px - uFig.xy) / uFig.zw;",
    "    if (fuv.x > 0.0 && fuv.x < 1.0 && fuv.y > 0.0 && fuv.y < 1.0){",
    "      vec2 at = uFigCrop.xy + fuv * uFigCrop.zw;",
    "      if (uPhoto > 0.5){ vec4 t = texture2D(uPlate, at); col = t.rgb + col * (1.0 - t.a); }",      // premultiplied
    "      else { vec4 e = engrave(at, px, s8, 1.0, 0.0); if (uSoak > 0.0) e = soaked(e, at, px, uSoak); col = mix(col, e.rgb, e.a); }",
    "    }",
    "  }",
    "  col = mix(col, uInk, 1.0 - smoothstep(1.5, 2.5, abs(sd)));",               // pen edge of the main panel
    "  if (uBShadow > 0.0){",                                          // a loose sheet: soft shadow to the lower right
    "    vec2 o = vec2(10.0, 22.0), x = normalize(uB1 - uB0), y = normalize(uB3 - uB0), q = px - o - (uB0 + uB2) * 0.5;",
    "    vec2 r = abs(vec2(dot(q, x), dot(q, y))) - vec2(length(uB1 - uB0), length(uB3 - uB0)) * 0.5 + 26.0;",
    "    col = mix(col, uInk, uBShadow * exp(-pow(length(max(r, 0.0)) / 24.0, 2.0)));",
    "  }",
    "  vec4 fb = frame(px, uB0, uB1, uB2, uB3, uBCrop, uBT, s8, uBMap, uBSky, s24);",
    "  col = mix(col, fb.rgb, fb.a);",
    "  vec4 fc = frame(px, uC0, uC1, uC2, uC3, uCCrop, uCT, s8 + 0.37, vec3(0.0), 0.0, s24);",
    "  col = mix(col, fc.rgb, fc.a);",
    "  if (uLight > 0.001) col = lit(col, px);",
    "  if (uThread.y > 0.0){",                                         // stitches on the face, one unbroken line against the light
    "    float d = abs(px.x - uThread.x - (noise(vec2(px.y * 0.03, 4.0)) - 0.5) * 3.0);",
    "    float on = max(step(0.45, fract(px.y / (uThread.y * 9.0))), uLight);",
    "    col = mix(col, uThreadInk, (1.0 - smoothstep(uThread.y - 0.7, uThread.y + 0.7, d)) * on);",
    "  }",
    "  gl_FragColor = vec4(col, 1.0);",
    "}"
  ].join("\n");

  var DEFAULTS = {
    image: "assets/wanderer.webp",
    caption: ["IN AN IMMENSE LAND OF NOTHINGNESS.", "A LONELY FIGURE WANDERS THROUGH THE MIST."],
    faceCrop: [0.62, 0.1, 0.26, 0.095], // face area in the photo (x, y, w, h in 0..1) for the left panel — ratio = panel ratio
    handCrop: [0.40, 0.435, 0.36, 0.131],  // hand area for the right panel
    colors: { ink: "#141414", tan: "#a8915f", paper: "#f2f1ee", sky: "#2c2c2e" },
    levels: [0.03, 0.48], // photo luminance black/white points → 0/1 (tone normalization before engraving)
    maxDpr: 1.5,
    smooth: 0.1,
    plate: null,        // canvas or URL aligned with image: the colours, image then only carries light and dark
    page: null,         // canvas or URL stretched over the whole stage, printed under the panels
    scene: null         // fn(view) → scene state (see BASE): replaces the scroll-driven comic page
  };

  /* Everything a scene can set. Whatever it leaves out falls back to these values, which are the comic page's. */
  var BASE = {
    panel: null,                    // main panel corners [TL, TR, BR, BL]; null = the whole stage
    figure: [0, 0, 0, 0], figureCrop: [0, 0, 1, 1],
    photo: 0,                       // 1 prints the figure as it is on the plate, not engraved
    bare: 0,                        // 1 leaves sky and ground out: the paper (and page) shows behind the figure
    horizon: 0.52, clouds: 1,
    soak: 0,                        // 0 = engraved, 1 = the photo itself has soaked in over the ink (label.soak does the same for the small panel)
    screen: [3, .45],               // the soaked print without a plate: a duotone; line spacing in px, share of the tone carried by lines
    label: null,                    // small panel that turns with its picture: { x, y, w, h (centre + size), rot, curve, sag, t, crop, sky, line, shadow, soak, bare }
    hatch: [1, 1, 0, 1],            // line spacing ×, wobble ×, added weight, boil shift ×
    boil: 8,                        // ink frames per second
    flow: [0, 0], flame: 0,         // how far smoke and fire have risen, fire height 0..1
    offset: [0, 0],                 // colour plate out of register, in px
    light: 0, mark: [0, 0, 1, 1], markCrop: [0, 0, 1, 1],   // held to the light; watermark place and crop
    thread: [0, 0],                 // security thread: x, half width in px
    caption: 1                      // 0 hides the caption box
  };

  function hex(h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function expoOut(p) { return p >= 1 ? 1 : 1 - Math.pow(2, -10 * p); }
  function lerp(a, b, p) { return a + (b - a) * p; }

  function mount(root, options) {
    var o = Object.assign({}, DEFAULTS, options);
    o.colors = Object.assign({}, DEFAULTS.colors, options && options.colors);
    var reduced = global.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var win = root.ownerDocument.defaultView || global;

    var stage = root.querySelector(".ic__stage");
    var canvas = root.querySelector(".ic__canvas");
    var box = root.querySelector(".ic__caption");
    var gl = canvas.getContext("webgl", { antialias: false, alpha: false });
    if (!gl) { root.classList.add("ic--nogl"); return { destroy: function () {} }; }
    gl.getExtension("OES_standard_derivatives");

    function sh(type, src) {
      var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    }
    var prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog); gl.useProgram(prog);
    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var U = {};
    ["uRes", "uDpr", "uTime", "uMouse", "uImg", "uFig", "uA0", "uA1", "uA2", "uA3", "uB0", "uB1", "uB2", "uB3", "uBCrop", "uBT",
      "uC0", "uC1", "uC2", "uC3", "uCCrop", "uCT", "uClouds", "uHorizon", "uInk", "uTan", "uPaper", "uSky", "uTexel", "uLevels",
      "uBoil", "uHatch", "uFigCrop", "uCloud", "uGround", "uFlow", "uFlame", "uFlameA", "uFlameB", "uBMap", "uBSky", "uPlate", "uPlateSet",
      "uPage", "uPageOn", "uBare", "uPhoto", "uBLine", "uBShadow", "uLight", "uMark", "uMarkCrop", "uThread", "uThreadInk", "uSoak", "uBSoak", "uBBare", "uScreen"].forEach(function (k) {
      U[k] = gl.getUniformLocation(prog, k);
    });
    var INKS = { ink: "uInk", tan: "uTan", paper: "uPaper", sky: "uSky", cloud: "uCloud", ground: "uGround", flameA: "uFlameA", flameB: "uFlameB", thread: "uThreadInk" };
    function setColors(c) { for (var k in c) if (INKS[k]) gl.uniform3fv(U[INKS[k]], typeof c[k] === "string" ? hex(c[k]) : c[k]); }
    setColors({ cloud: o.colors.paper, ground: o.colors.paper, flameA: o.colors.tan, flameB: o.colors.paper, thread: o.colors.tan });
    setColors(o.colors);
    gl.uniform4fv(U.uBCrop, o.faceCrop); gl.uniform4fv(U.uCCrop, o.handCrop);
    gl.uniform1i(U.uImg, 0);
    gl.uniform2fv(U.uLevels, o.levels);

    // textures: the picture (unit 0), its optional colour plate (1) and the optional flat page (2)
    var alive = true, ready = false;
    function texture(unit, src, premultiply, onSize) {
      var tex = gl.createTexture(), source = null;
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));
      function upload() {
        if (!alive || !source) return;
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premultiply);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        if (onSize) onSize(source.width, source.height);
      }
      if (typeof src === "string") {
        var img = new Image();
        img.onload = function () { source = img; upload(); };
        img.src = src;
      } else { source = src; upload(); }
      return upload;
    }
    var M = { imgAspect: 688 / 1024, texW: 1, texH: 1 };
    var uploads = {
      image: texture(0, o.image, false, function (w, h) { M.imgAspect = w / h; M.texW = w; M.texH = h; gl.uniform2f(U.uTexel, 1 / w, 1 / h); ready = true; }),
      plate: o.plate && texture(1, o.plate, true),
      page: o.page && texture(2, o.page, true)
    };
    gl.uniform1i(U.uPlate, o.plate ? 1 : 0); gl.uniform1i(U.uPage, o.page ? 2 : 0);
    gl.uniform1f(U.uPageOn, o.page ? 1 : 0);

    // caption text: per letter, typed once the panel is ready
    var chars = [], typed = -1;
    function setCaption(lines) {
      box.innerHTML = "";
      chars = []; typed = -1;
      lines.forEach(function (line) {
        var p = document.createElement("p");
        Array.from(line).forEach(function (ch) {
          var s = document.createElement("span"); s.textContent = ch; s.style.visibility = "hidden"; p.appendChild(s); chars.push(s);
        });
        box.appendChild(p);
      });
    }
    setCaption(o.caption);

    /* ---------- sizing ---------- */
    function measure() {
      M.w = stage.clientWidth; M.h = stage.clientHeight;
      M.dpr = Math.min(win.devicePixelRatio || 1, o.maxDpr);
      canvas.width = Math.round(M.w * M.dpr); canvas.height = Math.round(M.h * M.dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      M.top = root.getBoundingClientRect().top + win.scrollY;
      M.span = Math.max(1, root.offsetHeight - M.h);
      M.mobile = M.w < 768;
    }

    /* ---------- loop ---------- */
    var mouse = { x: -9999, y: -9999, cx: -9999, cy: -9999 };
    function onMove(e) {
      var r = stage.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
      if (mouse.cx < -999) { mouse.cx = mouse.x; mouse.cy = mouse.y; }
    }
    var raf = 0, t0 = performance.now(), prev = 0, sp = 0;

    /* what every scene shares: ink settings, clock, cursor */
    function ink(S, time) {
      function v(k) { return S[k] == null ? BASE[k] : S[k]; }
      gl.uniform1f(U.uHorizon, v("horizon")); gl.uniform1f(U.uClouds, v("clouds"));
      gl.uniform4fv(U.uHatch, v("hatch")); gl.uniform1f(U.uBoil, v("boil"));
      gl.uniform4fv(U.uFigCrop, v("figureCrop"));
      gl.uniform2fv(U.uFlow, v("flow")); gl.uniform1f(U.uFlame, v("flame"));
      gl.uniform3f(U.uPlateSet, o.plate ? 1 : 0, v("offset")[0] / M.texW, v("offset")[1] / M.texH);
      gl.uniform1f(U.uBare, v("bare")); gl.uniform1f(U.uPhoto, o.plate ? v("photo") : 0);
      gl.uniform1f(U.uLight, v("light")); gl.uniform4fv(U.uMark, v("mark")); gl.uniform4fv(U.uMarkCrop, v("markCrop"));
      gl.uniform2fv(U.uThread, v("thread"));
      gl.uniform1f(U.uSoak, v("soak")); gl.uniform2fv(U.uScreen, v("screen"));
      gl.uniform2f(U.uRes, M.w, M.h); gl.uniform1f(U.uDpr, M.dpr);
      gl.uniform1f(U.uTime, reduced ? 0 : time);
      gl.uniform2f(U.uMouse, mouse.cx, mouse.cy);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    /* caption box: appears (0..1), then letters are typed (18 ms/letter) */
    function drawCaption(tcap, now, dy) {
      box.style.opacity = tcap > 0 ? 1 : 0;
      box.style.transform = "translate3d(0," + dy + "px,0) rotate(-0.6deg) scale(" + (0.96 + 0.04 * expoOut(tcap)) + ")";
      if (tcap > 0 && typed < 0) typed = now;
      if (tcap <= 0) typed = -1;
      var n = typed < 0 ? 0 : Math.floor((now - typed) / 18);
      for (var i = 0; i < chars.length; i++) chars[i].style.visibility = (reduced || i < n) ? "visible" : "hidden";
    }

    /* a scene owned by the caller */
    var comic = { clouds: 0 };
    var view = { w: 0, h: 0, dt: 0, time: 0, x: -9999, y: -9999, mobile: false };
    function custom(now, dt, time) {
      view.w = M.w; view.h = M.h; view.dt = dt / 1000; view.time = time; view.mobile = M.mobile;
      view.x = mouse.cx; view.y = mouse.cy;
      var S = o.scene(view), W = M.w, H = M.h, q = S.panel, f = S.figure || BASE.figure, L = S.label;
      gl.uniform2fv(U.uA0, q ? q[0] : [-6, -6]); gl.uniform2fv(U.uA1, q ? q[1] : [W + 6, -6]);
      gl.uniform2fv(U.uA2, q ? q[2] : [W + 6, H + 6]); gl.uniform2fv(U.uA3, q ? q[3] : [-6, H + 6]);
      gl.uniform4fv(U.uFig, f);
      gl.uniform1f(U.uBT, L ? L.t == null ? 1 : L.t : 0); gl.uniform1f(U.uCT, 0);
      gl.uniform1f(U.uBLine, L && L.line != null ? L.line : 3); gl.uniform1f(U.uBShadow, L && L.shadow || 0);
      gl.uniform1f(U.uBSoak, L && L.soak || 0); gl.uniform1f(U.uBBare, L && L.bare ? 1 : 0);
      if (L) {
        var c = Math.cos(L.rot || 0), s = Math.sin(L.rot || 0), a = L.w / 2, b = L.h / 2;
        var corner = function (u, x, y) { gl.uniform2f(u, L.x + x * c - y * s, L.y + x * s + y * c); };
        corner(U.uB0, -a, -b); corner(U.uB1, a, -b); corner(U.uB2, a, b); corner(U.uB3, -a, b);
        gl.uniform3f(U.uBMap, 1, L.curve || 0, L.sag || 0); gl.uniform1f(U.uBSky, L.sky ? 1 : 0);
        if (L.crop) gl.uniform4fv(U.uBCrop, L.crop);
      }
      if (S.colors) setColors(S.colors);
      if (box) drawCaption(S.caption == null ? BASE.caption : S.caption, now, 0);
      ink(S, time);
    }

    function frame(now) {
      if (!alive) return;
      raf = requestAnimationFrame(frame);
      var dt = prev ? Math.min(64, now - prev) : 16.7; prev = now;
      var time = (now - t0) / 1000;
      var k = 1 - Math.pow(1 - o.smooth, dt / 16.7);
      var target = clamp01((win.scrollY - M.top) / M.span);
      sp = reduced ? target : sp + (target - sp) * k;
      mouse.cx += (mouse.x - mouse.cx) * k; mouse.cy += (mouse.y - mouse.cy) * k;
      if (o.scene) { if (ready) custom(now, dt, time); return; }

      // scene progress: automatic intro 0 → 0.42 (3 s), then scroll carries 0.42 → 1
      var intro = reduced ? 1 : clamp01(time / 3);
      var P = intro * 0.42 + sp * 0.58;

      var W = M.w, H = M.h;
      // main panel: shrinks from full-bleed to a tilted frame (like a comic panel)
      var e = expoOut(clamp01(P / 0.35));
      var padX = (M.mobile ? 0.04 : 0.08) * W * e, padT = 0.05 * H * e, padB = 0.06 * H * e;
      var A0 = [-6 + padX, -6 + padT], A1 = [W + 6 - padX * 0.9, -6 + padT * 1.6], A2 = [W + 6 - padX * 0.95, H + 6 - padB * 1.1], A3 = [-6 + padX * 0.85, H + 6 - padB * 0.8];
      gl.uniform2fv(U.uA0, A0); gl.uniform2fv(U.uA1, A1); gl.uniform2fv(U.uA2, A2); gl.uniform2fv(U.uA3, A3);
      var pl = Math.min(A0[0], A3[0]), pr = Math.max(A1[0], A2[0]), pt = Math.min(A0[1], A1[1]), pb = Math.max(A2[1], A3[1]);

      // figure: stands on the ground, slight cursor & scroll parallax
      var fh = (pb - pt) * (M.mobile ? 0.62 : 0.86), fw = fh * M.imgAspect;
      var mx = mouse.cx > -999 ? (mouse.cx / W - 0.5) : 0, my = mouse.cy > -999 ? (mouse.cy / H - 0.5) : 0;
      var fx = (pl + pr) / 2 - fw / 2 - mx * 14, fy = pb - fh + 8 - my * 8 - sp * 30;
      gl.uniform4f(U.uFig, fx, fy, fw, fh);

      // small panels: face (left) and hand (right), entering from their center point
      var tb = expoOut(clamp01((P - 0.45) / 0.15)), tc = expoOut(clamp01((P - 0.56) / 0.15));
      var bw = W * (M.mobile ? 0.42 : 0.22), bh = bw * 0.55, bx = W * 0.005 + mx * -10, by = H * 0.38 + my * -6 - sp * 60;
      gl.uniform2f(U.uB0, bx, by); gl.uniform2f(U.uB1, bx + bw, by + 4); gl.uniform2f(U.uB2, bx + bw - 3, by + bh); gl.uniform2f(U.uB3, bx, by + bh - 2);
      gl.uniform1f(U.uBT, tb);
      var cw = W * (M.mobile ? 0.4 : 0.22), ch = cw * 0.55, cx = W * 0.72 + mx * -16, cy = H * 0.6 + my * -10 - sp * 90;
      gl.uniform2f(U.uC0, cx, cy + 2); gl.uniform2f(U.uC1, cx + cw, cy); gl.uniform2f(U.uC2, cx + cw + 4, cy + ch + 4); gl.uniform2f(U.uC3, cx + 2, cy + ch);
      gl.uniform1f(U.uCT, tc);

      drawCaption(clamp01((P - 0.62) / 0.06), now, -sp * 40);

      comic.clouds = expoOut(clamp01((P - 0.08) / 0.4));
      ink(comic, time);
    }

    var rszT = 0;
    function onResize() { clearTimeout(rszT); rszT = setTimeout(measure, 80); }
    measure();
    win.addEventListener("resize", onResize);
    win.addEventListener("pointermove", onMove, { passive: true });
    raf = requestAnimationFrame(frame);

    return {
      refresh: function (which) { if (uploads[which]) uploads[which](); },   // a source canvas was redrawn: "image", "plate" or "page"
      type: setCaption,                                                       // replace the caption; it types itself again
      measure: measure,
      destroy: function () {
        alive = false; cancelAnimationFrame(raf); clearTimeout(rszT);
        win.removeEventListener("resize", onResize);
        win.removeEventListener("pointermove", onMove);
        var ext = gl.getExtension("WEBGL_lose_context"); if (ext) ext.loseContext();
      }
    };
  }

  global.InkComic = { mount: mount };
})(window);
