/*
 * ASCII Form — the two custom scenes used by the variants. Each one is plain GLSL handed to the engine's
 * `scene` option, the photograph it samples, and the numbers it needs per frame:
 *   burger   a cheeseburger under a heat lamp. A solid gives the depth, four photographs (top bun, cheese,
 *            patty, bottom bun) wrapped round its front give every character its weight and colour. 24 bins
 *            across its width hold how hot and how melted the cheese is; the melt lengthens the cheese and
 *            lets its characters slip down in columns
 *   jumper   a photographed Aran jumper, given depth by a relief map and knitted up to a cut plane. Every
 *            cell is one stitch: the photograph decides which symbol it is and how heavy it is drawn
 *
 * window.AsciiFormScenes = { burger(photo), jumper({ photo }) } -> { scene, values, ... } (values = live uniforms)
 *
 * Contract with the engine: `vec4 scene(vec3 rd, vec2 px)` returns (paper, a, b, c) with paper 1 = empty cell,
 * and `glyph(cell, pos, s, offset, idx, alpha, color)` may move, swap, fade or tint that cell's character.
 */
(function (global) {
  "use strict";

  /* ============================== BURGER ============================== */
  var BURGER_GLSL = [
    "uniform vec3 uPos; uniform mat3 uInv; uniform float uS, uLid, uOver, uClock, uBeam;",
    "uniform vec3 uLamp;",                                  // x, y of the bulb and the burger's radius, in px
    "uniform float uCook[24], uTemp[24]; uniform sampler2D uPhoto;",
    "float h1(float n){return fract(sin(n*91.17)*43758.5453);}",
    "float cookAt(float x){float u=clamp(x*.5+.5,0.,1.)*22.99;int i=int(u);return mix(uCook[i],uCook[i+1],fract(u));}",
    "float tempAt(float x){float u=clamp(x*.5+.5,0.,1.)*22.99;int i=int(u);return mix(uTemp[i],uTemp[i+1],fract(u));}",
    // lower edge of the cheese at this side of the patty: a square slice hangs lowest at its corners,
    // then heat makes it sag and run in columns of different lengths (the page melt's .25 + .75 h^2)
    "float cheeseEdge(vec3 p){",
    "  float phi=atan(p.x,p.z), m=cookAt(p.x);",
    "  float a=abs(mod(phi-.30,1.5708)-.7854); a=.7854-a;",
    "  float over=max(.95/cos(a)-1.,0.);",
    "  float y=-.10-over*.42-m*.07;",
    "  float u=phi*6.3662, best=0.;",                       // 40 columns round the burger
    "  for(int k=-1;k<=1;k++){ float c=floor(u)+float(k), h=h1(mod(c,40.)+3.);",
    "    float w=.34+.22*h1(c+17.), q=(u-c-.5-(h1(c+29.)-.5)*.4)/w;",
    "    if(abs(q)<1.) best=max(best,(.25+.75*h*h)*sqrt(1.-q*q)); }",
    "  return max(y-best*m*.56,-.63);",
    "}",
    "float bunTop(vec3 p){ p.y-=uLid; return smax(sdE(p-vec3(0.,.05,0.),vec3(1.0,.62,1.0)),-(p.y-.05),.09); }",
    "float disc(vec3 p,float y,float r,float h,float k){ vec2 d=vec2(length(p.xz)-r,abs(p.y-y)-h)+k; return min(max(d.x,d.y),0.)+length(max(d,0.))-k; }",
    "float patty(vec3 p){ float f=atan(p.x,p.z); return disc(p,-.185,1.+.018*sin(f*13.)+.012*sin(f*29.+1.),.125,.1)-.012*sin(p.x*31.)*sin(p.y*37.+p.x*9.)*sin(p.z*29.); }",
    "float cheese(vec3 p){",
    "  float r=length(p.xz), top=max(r-1.05,abs(p.y+.035)-.035);",
    "  float d=abs(r-1.055)-.034;",
    "  if(d<.12){ float e=cheeseEdge(p), near=smoothstep(.10,0.,p.y-e); d=max(d-.022*near,max((e-p.y)*.55,p.y)); }",
    "  d=min(d,top);",
    // past the point it pools on the board
    "  if(uOver>0.) d=min(d,disc(p,-.625,.85+.42*uOver+.05*sin(atan(p.x,p.z)*7.),.022,.02));",
    "  return d;",
    "}",
    "vec2 mapB(vec3 p){",
    "  vec2 d=vec2(bunTop(p),1.);",
    "  float b=disc(p,-.475,.95,.165,.11); if(b<d.x) d=vec2(b,1.);",
    "  b=patty(p); if(b<d.x) d=vec2(b,3.);",
    "  b=cheese(p); if(b<d.x) d=vec2(b,4.);",
    "  b=disc(p,-.70,1.3,.045,.03); if(b<d.x) d=vec2(b,5.);",
    "  return d;",
    "}",
    "vec3 normB(vec3 p){vec2 e=vec2(.004,-.004);return normalize(e.xyy*mapB(p+e.xyy).x+e.yyx*mapB(p+e.yyx).x+e.yxy*mapB(p+e.yxy).x+e.xxx*mapB(p+e.xxx).x);}",
    // the photographs lie one under the other: 0 top bun, 1 cheese, 2 patty, 3 bottom bun. Seen from the front,
    // a point's height inside its own part picks the row
    "vec2 photoAt(vec3 p,float m){",
    "  float v = m==1. ? (p.y>.0 ? 1.-(p.y-uLid-.05)/.60 : (-.31-p.y)/.33*.62+.36)",
    "    : m==4. ? .12+.62*clamp(-p.y/.5,0.,1.) : .22+(-.06-p.y)/.25*.62;",
    "  float strip = m==1. ? (p.y>.0?0.:3.) : m==4. ? 1. : 2.;",
    "  return vec2(clamp(p.x*.5+.5,.01,.99),(strip+clamp(v,.03,.97))*.25); }",
    // the lamp on a matt surface
    "float lampOn(vec3 P,vec3 N){ vec3 L=uLight-P; float d=length(L); float k=uIntensity/pow(d,4.)*(.22+.78*clamp(dot(N,L/d),0.,1.)); return .30+1.25*k/(k+1.1); }",
    // channels: mat (3 bits) and soft (5 bits) share one, the other two say where in the photograph to look
    "vec4 cellOf(float tone,float m,float soft,vec2 uv){ return vec4(1.-tone,(m*32.+floor(clamp(soft,0.,1.)*31.))/255.,uv); }",
    "vec4 scene(vec3 rd, vec2 px){",
    "  vec3 ro=uInv*(-uPos)/uS, r=uInv*rd; float tB=1e9;",
    "  float b=dot(ro,r), h=b*b-dot(ro,ro)+2.1;",
    "  if(h>0.){ h=sqrt(h); float t=max(-b-h,0.), te=-b+h;",
    "    for(int i=0;i<84;i++){ float d=mapB(ro+r*t).x; if(d<.003){tB=t;break;} t+=d*.85; if(t>te) break; } }",
    "  if(tB<1e8){",
    "    vec3 p=ro+r*tB, n=normB(p); float mat=mapB(p).y;",
    "    float ao=clamp(.35+mapB(p+n*.12).x/.12*.65,0.,1.), lit=lampOn(rd*tB*uS,n*uInv);",
    "    if(mat==5.) return cellOf(.05+.13*lit*ao,5.,0.,vec2(p.x*.4+.5,.5));",
    // the serving line: a dashed ring round the bottom bun, covered once the cheese has run far enough
    "    if(mat==1.&&abs(p.y+.47)<.014&&fract(atan(p.x,p.z)*8.)<.6) return cellOf(.80,2.,0.,vec2(.5));",
    "    vec2 uv=photoAt(p,mat); float l=dot(textureLod(uPhoto,uv,0.).rgb,vec3(.30,.59,.11)), soft=0.;",
    // each part keeps its own contrast, so the dark crust still reads against the cheese
    "    l=mat==3.?.10+1.35*l*l+.45*l:mat==4.?.16+.95*l:.06+1.5*l*l;",
    "    if(mat==4.&&p.y>-.6){ float e=cheeseEdge(p); soft=clamp((-.02-p.y)/max(-.02-e,.01),0.,1.); soft=soft*soft*clamp(cookAt(p.x),0.,1.); }",
    // the same cell glows by itself once it is hot
    "    float s=l*lit*mix(.5,1.,ao)+(mat==4.?.16:.06)*tempAt(p.x);",
    "    return cellOf(clamp(1.02*(1.-exp(-1.55*s)),.07,.96),mat,soft,uv);",
    "  }",
    // the lamp's cone and the heat rising through it, typed in the light end of the ramp
    "  vec2 q=(px-uLamp.xy)/uLamp.z; float cone=smoothstep(1.,.35,abs(q.x)/(.22+max(q.y,0.)*.62))*smoothstep(-.02,.12,q.y)*smoothstep(1.5,.2,q.y);",
    "  float n=cnoise(vec2(px.x*.016,px.y*.011+uClock*.9))*.5+.5;",
    "  return cellOf(uBeam*cone*(.08+.20*n*n),6.,0.,vec2(.5));",
    "}"
  ].join("\n");

  var BURGER_GLYPH = [
    "uniform float uClock, uOver; uniform float uTemp[24]; uniform sampler2D uPhoto;",
    "void glyph(vec2 cell,vec2 pos,vec4 s,inout vec2 offset,inout float idx,inout float alpha,inout vec3 color){",
    "  float code=floor(s.g*255.+.5), m=floor(code/32.), soft=(code-m*32.)/31.;",
    // the character's weight already carries the light, so its colour is the photograph's hue, held bright
    "  if(m==2.) color=vec3(1.,.95,.87);",
    "  else if(m==5.) color=vec3(.66,.43,.29);",
    "  else if(m>5.) color=vec3(.86,.52,.27);",
    "  else { vec3 c=textureLod(uPhoto,s.ba,0.).rgb; float top=max(c.r,max(c.g,c.b)); color=c/max(top,.05)*mix(.62,1.,smoothstep(.1,.85,top));",
    "    float u=s.b*22.99; int i=int(u); float heat=mix(uTemp[i],uTemp[i+1],fract(u));",
    "    color=mix(color,vec3(1.,.50,.16),heat*(m==4.?.42*(1.-soft*.6):.24)); }",
    "  if(m==4.){",
    // the page-wide melt, now only where the cheese is soft: each column slips by its own amount
    "    float c=hash(vec2(cell.x,7.)), drip=.25+.75*c*c;",
    "    offset.y+=soft*drip*34.; offset.x+=sin(uClock*2.+cell.x*.3)*soft*2.;",
    // and once it has gone too far, the ends let go
    "    if(uOver>.05&&soft>.72&&c>.45){ float f=fract(uClock*.45+c*9.+cell.y*.13); offset.y+=f*f*150.*uOver; alpha*=1.-f*f; }",
    "  }",
    "}"
  ].join("\n");

  function burger(photo) {
    var values = {
      uPos: [0, 0, -4], uInv: new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]), uS: 1, uLid: 0, uOver: 0, uClock: 0, uBeam: 1,
      uLamp: [0, 0, 1], uCook: new Float32Array(24), uTemp: new Float32Array(24)
    };
    return { values: values, scene: { glsl: BURGER_GLSL, glyph: BURGER_GLYPH, textures: { uPhoto: photo }, uniforms: function () { return values; } } };
  }

  /* ============================== JUMPER ============================== */
  var ROWS = 72, Y0 = -0.8, ROW_H = 1.62 / ROWS;
  var WEIGHTS = 6;
  // order = atlas order; the page's key draws the same functions
  var STITCHES = ["knit", "purl", "right", "left", "live"];

  var JUMPER_GLSL = [
    "uniform vec3 uPos; uniform mat3 uInv; uniform float uS, uCut, uLoose, uSpool;",
    "const float RH=" + ROW_H.toFixed(6) + ";",
    // the relief map: red = how thick the jumper is here, green = the stitch, blue = the photograph's light
    // It is as wide as the jumper is tall x 480 / 544, and the same picture serves the back
    "uniform sampler2D uMap; const float HW=.7147, DEPTH=.27;",
    "vec2 mapUv(vec3 p){ return vec2(p.x/HW*.5+.5,(.82-p.y)/1.62); }",
    "float solid(vec3 p){",
    "  vec2 b=max(abs(p.xy-vec2(0.,.01))-vec2(HW,.81),0.); float out2=length(vec3(b,max(abs(p.z)-DEPTH,0.)));",
    "  if(out2>.03) return out2;",
    "  float h=textureLod(uMap,clamp(mapUv(p),0.,1.),0.).r; return (abs(p.z)-(h<.07?-.05:h*DEPTH))*.42;",
    "}",
    "float mapJ(vec3 p){ return max(solid(p),max(p.y-uCut-uLoose*RH*4.,-.8-p.y)); }",
    // the lie of the fabric, taken over a few stitches; the finer light is in the photograph
    "vec3 normJ(vec3 p){ vec2 u=mapUv(p), e=vec2(.022,0.); float hx=textureLod(uMap,u+e.xy,0.).r-textureLod(uMap,u-e.xy,0.).r, hy=textureLod(uMap,u-e.yx,0.).r-textureLod(uMap,u+e.yx,0.).r;",
    "  return normalize(vec3(-hx*DEPTH/.063*.8,-hy*DEPTH/.071*.8,sign(p.z))); }",
    "vec4 cellOf(float paper,float type,float loose,float extra){return vec4(clamp(paper,0.,1.),type/15.,extra,loose);}",
    // which stitch is this? the photograph decides
    "float stitch(vec3 p){",
    "  return floor(texelFetch(uMap,ivec2(clamp(mapUv(p),0.,.999)*vec2(textureSize(uMap,0))),0).g*255./60.+.5);",
    "}",
    // light on the fabric: the photograph's own, raked by the lamp
    "float lightOn(vec3 p,vec3 P,float l){ vec3 L=uLight-P; float d=length(L), k=uIntensity/pow(d,4.)*clamp(dot(normJ(p)*uInv,L/d),0.,1.); return clamp(l*(.74+.40*k/(k+.45)),.05,.97); }",
    // paper = how dark the cell is, extra = 1 the wrong side, .5 a row that is still to be knitted
    "vec4 scene(vec3 rd, vec2 px){",
    "  vec3 ro=uInv*(-uPos)/uS, r=uInv*rd; float tB=1e9;",
    "  float b=dot(ro,r), h=b*b-dot(ro,ro)+1.2; if(h<=0.) return vec4(1.,0.,0.,0.); h=sqrt(h);",
    "  float t=max(-b-h,0.), te=-b+h;",
    "  for(int i=0;i<96;i++){ float d=mapJ(ro+r*t); if(d<.0025){tB=t;break;} t+=d*.8; if(t>te) break; }",
    "  if(tB<1e8){",
    "    vec3 p=ro+r*tB; bool inside=p.y>uCut+uLoose*RH*4.-.006&&solid(p)<-.004;",
    "    float above=(p.y-uCut)/RH, loose=uLoose*smoothstep(-3.,4.,above);",
    // looking in over the needle: carry on through the hollow to the far wall, the wrong side of the fabric
    "    if(inside){ float t=tB+.01; for(int i=0;i<28;i++){ float d=-solid(ro+r*t); if(d<.003) break; t+=max(d,.006); }",
    "      vec3 q=ro+r*t; return cellOf(1.-mix(.42,.16,clamp((uCut-q.y)*2.2,0.,1.))*(.6+.7*textureLod(uMap,mapUv(q),0.).b),1.,loose,1.); }",
    "    float type=stitch(p), s=lightOn(p,rd*tB*uS,textureLod(uMap,mapUv(p),0.).b);",
    "    if(above>-1.6&&uSpool>.5){ type=4.; s=max(s,.62); }",
    "    return cellOf(1.-s,type,loose,0.);",
    "  }",
    "  if(uSpool<.5) return vec4(1.,0.,0.,0.);",
    // nothing knitted here yet: the chart shows faintly what belongs in this square
    "  t=max(-b-h,0.); for(int i=0;i<72;i++){ float d=solid(ro+r*t); if(d<.003){tB=t;break;} t+=d*.9; if(t>te) break; }",
    "  if(tB>1e8) return vec4(1.,0.,0.,0.);",
    "  vec3 p=ro+r*tB; return cellOf(1.-clamp(textureLod(uMap,mapUv(p),0.).b,.2,1.),stitch(p),0.,.5);",
    "}"
  ].join("\n");

  var JUMPER_GLYPH = [
    "uniform float uClock;",
    "void glyph(vec2 cell,vec2 pos,vec4 s,inout vec2 offset,inout float idx,inout float alpha,inout vec3 color){",
    "  if(s.r<=.995) idx=max(idx,1.); if(idx<.5) return;",
    "  float type=floor(s.g*15.+.5), l=1.-s.r;",
    "  if(s.r>.995){ idx=0.; return; }",   // a wake or shockwave moves the wool, never the bare cloth behind it
    // the character's colour is the wool in the photograph: brown in the gaps, cream on the crown of a cable
    "  { color=mix(mix(vec3(.30,.20,.13),vec3(.74,.62,.46),smoothstep(0.,.5,l)),vec3(.985,.945,.86),smoothstep(.42,.95,l));",
    "    if(type==4.) color=vec3(1.,.96,.88);",
    "    if(s.b>.8) color*=vec3(.80,.74,.70); else if(s.b>.3) alpha*=.10+.12*l; }",
    // the page-wide melt turned into frogging: freed stitches wriggle up and off towards the ball
    "  if(s.a>0.){ float c=hash(vec2(cell.x,7.)); offset+=vec2(18.*s.a*s.a+sin(uClock*7.+cell.x*.55)*7.*s.a,-(.25+.75*c*c)*30.*s.a*s.a); alpha*=1.-.55*s.a*c; }",
    "  idx+=type*6.;",
    "}"
  ].join("\n");

  // one stitch symbol in a w x h cell, weight 1 (hairline) .. 6 (heavy)
  function drawStitch(x, type, weight, w, h) {
    var k = Math.min(w, h), u = weight / WEIGHTS;
    var m = k * (0.24 - 0.12 * u), l = m, r = w - m, t = m, b = h - m, cx = w / 2, cy = h / 2;
    x.lineWidth = k * (0.07 + 0.25 * u * u + 0.05 * u); x.lineCap = "round"; x.lineJoin = "round";
    x.beginPath();
    if (type === "knit") { x.moveTo(l, t); x.lineTo(cx, b); x.lineTo(r, t); }
    else if (type === "purl") { x.moveTo(l, cy); x.lineTo(r, cy); }
    else if (type === "right") { x.moveTo(l, b); x.lineTo(r, t); }
    else if (type === "left") { x.moveTo(l, t); x.lineTo(r, b); }
    else { x.lineWidth = k * 0.17; x.arc(cx, cy, k * 0.33, 0, Math.PI * 2); }
    x.stroke();
  }

  function jumper(opts) {
    var values = {
      uPos: [0, 0, -4], uInv: new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]), uS: 1, uCut: 0, uLoose: 0, uClock: 0, uSpool: 1
    };
    return {
      values: values, rows: ROWS, y0: Y0, rowHeight: ROW_H,
      scene: { glsl: JUMPER_GLSL, glyph: JUMPER_GLYPH, textures: { uMap: opts.photo }, uniforms: function () { return values; } },
      // atlas: a blank, then six weights of each stitch
      ramp: new Array(1 + STITCHES.length * WEIGHTS).fill(" "),
      rampSteps: WEIGHTS,
      drawGlyph: function (x, i, w, h) {
        if (!i) return;
        // the wool fills the square, the symbol lies on it
        x.fillStyle = "rgba(255,255,255,.6)"; x.fillRect(0, 0, w, h);
        x.strokeStyle = "#fff";
        drawStitch(x, STITCHES[Math.floor((i - 1) / WEIGHTS)], (i - 1) % WEIGHTS + 1, w, h);
      }
    };
  }

  global.AsciiFormScenes = { burger: burger, jumper: jumper, drawStitch: drawStitch };
})(window);
