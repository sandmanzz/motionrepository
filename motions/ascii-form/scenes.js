/*
 * ASCII Form — the two custom scenes used by the variants. Each one is plain GLSL handed to the engine's
 * `scene` option, plus the numbers it needs per frame:
 *   burger   a cheeseburger under a heat lamp. 24 bins across its width hold how hot and how melted the
 *            cheese is; the melt lengthens the cheese in the SDF and lets its characters slip down in columns
 *   jumper   a hollow jumper knitted up to a cut plane. Every cell is one stitch: the garment decides which
 *            symbol it is, the light decides how heavy the symbol is drawn
 *
 * window.AsciiFormScenes = { burger(), jumper(opts) } -> { scene, values, ... } (values = live uniforms)
 *
 * Contract with the engine: `vec4 scene(vec3 rd, vec2 px)` returns (paper, a, b, c) with paper 1 = empty cell,
 * and `glyph(cell, pos, s, offset, idx, alpha, color)` may move, swap, fade or tint that cell's character.
 */
(function (global) {
  "use strict";

  /* ============================== BURGER ============================== */
  var BURGER_GLSL = [
    "uniform vec3 uPos; uniform mat3 uInv; uniform float uS, uLid, uOver, uClock, uBeam;",
    "uniform vec2 uLamp;",
    "uniform float uCook[24], uTemp[24];",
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
    // sesame: one seed per cell of a grid wrapped over the dome, tilted at random
    "float seeds(vec3 p){ p.y-=uLid; float el=atan(p.y*1.6,length(p.xz)); if(el<.35||el>1.45) return 0.;",
    "  float row=floor((el-.35)/.22), n=floor(24.*cos(.35+row*.22+.11)+.5); float u=atan(p.x,p.z)/6.28318*n+row*.5+100.; float c=floor(u);",
    "  vec2 q=vec2((u-c-.5)*6.28318/n*cos(el),(el-.35)/.22-row-.5); q.y*=.22; float t=h1(c+row*37.)*3.1; q=mat2(cos(t),-sin(t),sin(t),cos(t))*q;",
    "  return step(length(q/vec2(.055,.034)),1.); }",
    "vec4 scene(vec3 rd, vec2 px){",
    "  vec3 ro=uInv*(-uPos)/uS, r=uInv*rd; float tB=1e9;",
    "  float b=dot(ro,r), h=b*b-dot(ro,ro)+2.1;",
    "  if(h>0.){ h=sqrt(h); float t=max(-b-h,0.), te=-b+h;",
    "    for(int i=0;i<84;i++){ float d=mapB(ro+r*t).x; if(d<.003){tB=t;break;} t+=d*.85; if(t>te) break; } }",
    "  if(tB<1e8){",
    "    vec3 p=ro+r*tB, n=normB(p); float mat=mapB(p).y;",
    "    float ao=clamp(.35+mapB(p+n*.12).x/.12*.65,0.,1.);",
    "    float heat=tempAt(p.x), soft=0., base=mat<2.?.62:mat<4.?.34:mat<5.?.85:.2;",
    "    if(mat==1.&&p.y>.05&&seeds(p)>.5){ mat=2.; base=1.; }",
    // the serving line: a dashed ring round the bottom bun, covered once the cheese has run far enough
    "    if(mat==1.&&abs(p.y+.47)<.017&&fract(atan(p.x,p.z)*8.)<.6){ mat=2.; base=2.6; }",
    "    if(mat==3.) base*=.7+.6*h1(floor(p.x*26.)+floor(p.y*26.)*7.+floor(p.z*20.)*3.);",
    "    if(mat==4.&&p.y>-.6){ float e=cheeseEdge(p); soft=clamp((-.02-p.y)/max(-.02-e,.01),0.,1.); soft=soft*soft*clamp(cookAt(p.x),0.,1.); }",
    "    float s=shade(rd*tB*uS,n*uInv,base*ao)*mix(.55,1.,ao);",
    // the same cell glows by itself once it is hot
    "    s+=(mat==4.?.35:.10)*heat+(mat==4.?.14:mat==3.?.20:mat==5.?0.:.07);",
    "    if(mat==5.) s=min(s,.22);",
    // roll the highlights off before the solid blocks, so the brightest spot is still made of characters
    "    return vec4(1.-max((mat==1.?.70:.82)*(1.-exp(-1.5*s)),.07),mat/15.,heat,soft);",
    "  }",
    // the lamp's cone and the heat rising through it, typed in the light end of the ramp
    "  vec2 q=px-uLamp; float cone=smoothstep(1.,.35,abs(q.x)/(60.+max(q.y,0.)*.62))*smoothstep(-6.,30.,q.y)*exp(-max(q.y,0.)/300.);",
    "  float n=cnoise(vec2(px.x*.016,px.y*.011+uClock*.9))*.5+.5;",
    "  return vec4(1.-uBeam*cone*(.10+.24*n*n),6./15.,0.,0.);",
    "}"
  ].join("\n");

  var BURGER_GLYPH = [
    "uniform float uClock, uOver;",
    "vec3 ink(float m,float l){",
    "  if(m==1.) return mix(vec3(.62,.33,.13),vec3(1.,.80,.47),l);",
    "  if(m==2.) return vec3(1.,.95,.87);",
    "  if(m==3.) return mix(vec3(.62,.22,.12),vec3(.98,.46,.24),l);",
    "  if(m==4.) return mix(vec3(.86,.58,.02),vec3(1.,.84,.30),l);",
    "  if(m==5.) return mix(vec3(.42,.26,.18),vec3(.80,.55,.38),l);",
    "  return vec3(.80,.47,.24);",
    "}",
    "void glyph(vec2 cell,vec2 pos,vec4 s,inout vec2 offset,inout float idx,inout float alpha,inout vec3 color){",
    "  float m=floor(s.g*15.+.5);",
    "  color=ink(m,min(1.,(1.-s.r)*1.35));",
    "  if(m==4.){",
    "    color=mix(color,vec3(1.,.47,.10),s.b*.55*(1.-s.a*.6));",
    // the page-wide melt, now only where the cheese is soft: each column slips by its own amount
    "    float c=hash(vec2(cell.x,7.)), drip=.25+.75*c*c;",
    "    offset.y+=s.a*drip*34.; offset.x+=sin(uClock*2.+cell.x*.3)*s.a*2.;",
    // and once it has gone too far, the ends let go
    "    if(uOver>.05&&s.a>.72&&c>.45){ float f=fract(uClock*.45+c*9.+cell.y*.13); offset.y+=f*f*150.*uOver; alpha*=1.-f*f; }",
    "  } else if(m<5.) color=mix(color,vec3(1.,.55,.25),s.b*.28);",
    "}"
  ].join("\n");

  function burger() {
    var values = {
      uPos: [0, 0, -4], uInv: new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]), uS: 1, uLid: 0, uOver: 0, uClock: 0, uBeam: 1,
      uLamp: [0, 0], uCook: new Float32Array(24), uTemp: new Float32Array(24)
    };
    return { values: values, scene: { glsl: BURGER_GLSL, glyph: BURGER_GLYPH, uniforms: function () { return values; } } };
  }

  /* ============================== JUMPER ============================== */
  var ROWS = 72, Y0 = -0.8, ROW_H = 1.62 / ROWS;
  var WEIGHTS = 6;
  // order = atlas order; the page's key draws the same functions
  var STITCHES = ["knit", "purl", "right", "left", "second", "live", "yarn"];

  var JUMPER_GLSL = [
    "uniform vec3 uPos, uBall; uniform mat3 uInv; uniform float uS, uCut, uLoose, uBallR, uClock, uStitch, uSpool;",
    "uniform vec2 uYarn[3];",
    "const float RH=" + ROW_H.toFixed(6) + ";",
    // two strands that cross up the front; x: height, y: lean of the strand on top (-1, 1), 0 = the gap between
    "vec2 cable(vec3 p){ float k=p.y*17., A=.062, w=.043; float a=A*sin(k), c=cos(k);",
    "  float d1=abs(p.x-a)/w, d2=abs(p.x+a)/w; float h1=d1<1.?sqrt(1.-d1*d1)*(1.+.35*sign(c)):0., h2=d2<1.?sqrt(1.-d2*d2)*(1.-.35*sign(c)):0.;",
    "  return h1>h2?vec2(h1,sign(c)):vec2(h2,h2>0.?-sign(c):0.); }",
    "float solid(vec3 p){",
    "  float rib=smoothstep(-.64,-.60,p.y);",
    "  float up=smoothstep(.24,.84,p.y);",
    "  vec2 ab=mix(vec2(mix(.415,.455,rib),mix(.255,.285,rib)),vec2(.185,.165),up);",
    "  vec2 q=p.xz/ab; float k=length(q); float d=k*(k-1.)/max(length(q/ab),1e-3);",
    "  vec3 s=vec3(abs(p.x),p.yz), a=vec3(.42,.33,0.), b=vec3(.70,-.74,.03), ba=b-a, pa=s-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);",
    "  float cuff=smoothstep(-.60,-.56,p.y); float sl=length(pa-ba*h)-mix(.165,mix(.078,.098,cuff),h);",
    "  return smin(d,sl,.07);",
    "}",
    "float relief(vec3 p){ return p.z>0.&&abs(p.x)<.12&&p.y>-.62&&p.y<.27 ? cable(p).x*.020 : 0.; }",
    "float mapJ(vec3 p){ float d=solid(p); if(abs(d)<.06) d-=relief(p); return max(abs(d)-.012,max(p.y-uCut-uLoose*RH*4.,-.8-p.y)); }",
    "vec3 normJ(vec3 p){vec2 e=vec2(.004,-.004);return normalize(e.xyy*mapJ(p+e.xyy)+e.yyx*mapJ(p+e.yyx)+e.yxy*mapJ(p+e.yxy)+e.xxx*mapJ(p+e.xxx));}",
    "float seg(vec2 p,vec2 a,vec2 b){vec2 pa=p-a,ba=b-a;return length(pa-ba*clamp(dot(pa,ba)/max(dot(ba,ba),1.),0.,1.));}",
    "vec4 cellOf(float paper,float type,float loose,float extra){return vec4(clamp(paper,0.,1.),type/15.,extra,loose);}",
    // which stitch is this? row and angle decide, as on a chart
    "float stitch(vec3 p,bool inside){",
    "  if(inside) return 1.;",
    "  float row=floor((p.y+.8)/RH), f=atan(p.x,p.z);",
    "  bool sleeve=abs(p.x)>.50&&p.y<.24;",
    "  if(sleeve) f=atan(abs(p.x)-mix(.70,.45,clamp((p.y+.74)/1.07,0.,1.)),p.z)*.45;",
    "  if(row<8.||row>66.) return fract(f*20./6.28318)<.5?0.:1.;",
    "  if(sleeve||row<46.){ if(!sleeve&&p.z>0.&&abs(p.x)<.17){ if(abs(p.x)>.12) return 1.; vec2 c=cable(p); return c.y==0.?1.:c.y>0.?2.:3.; } return 0.; }",
    // the yoke: two bands and a round of diamonds in the second colour
    "  float v=row-46., u=abs(fract(f*12./6.28318)-.5)*2.;",
    "  if(v==1.||v==2.||v==15.||v==16.) return 4.;",
    "  if(v>3.&&v<14.){ float d=abs(v-8.5)/5.+u; return d<.52||(d>.80&&d<1.12)?4.:0.; }",
    "  if(v>17.) return fract(f*24./6.28318)<.5?4.:0.;",
    "  return 0.;",
    "}",
    "vec4 scene(vec3 rd, vec2 px){",
    "  vec3 ro=uInv*(-uPos)/uS, r=uInv*rd; float tB=1e9;",
    "  float b=dot(ro,r), h=b*b-dot(ro,ro)+1.2;",
    "  if(h>0.){ h=sqrt(h); float t=max(-b-h,0.), te=-b+h;",
    "    for(int i=0;i<96;i++){ float d=mapJ(ro+r*t); if(d<.0025){tB=t;break;} t+=d*.8; if(t>te) break; } }",
    "  if(tB<1e8){",
    "    vec3 p=ro+r*tB, n=normJ(p); bool inside=solid(p)<-.002&&p.y<uCut-.004;",
    "    float above=(p.y-uCut)/RH;",
    "    float s=shade(rd*tB*uS,n*uInv,.62)*(inside?.45:1.);",
    "    float type=stitch(p,inside), loose=0.;",
    "    if(!inside&&above>-1.6&&uSpool>.5) type=5.;",
    "    loose=uLoose*smoothstep(-3.,4.,above);",
    // even the brightest stitch keeps its thinnest stroke: fabric never turns into empty paper
    "    return cellOf(1.-mix(.98,.24,clamp((s-.17)*1.35,0.,1.)),type,loose,inside?1.:0.);",
    "  }",
    // the ball the yarn comes from, wound in two directions
    "  if(uBallR>.02){ vec3 oc=-uBall; float bb=dot(oc,rd), hh=bb*bb-dot(oc,oc)+uBallR*uBallR;",
    "    if(hh>0.){ vec3 P=rd*(-bb-sqrt(hh)), N=(P-uBall)/uBallR; float s=shade(P,N,.62);",
    "      float w=fract(dot(N,normalize(vec3(.7,.6,.4)))*3.2+uCut*9.); return cellOf(1.-mix(.9,.25,clamp((s-.16)*1.2,0.,1.)),w<.5?2.:3.,0.,0.); }",
    "    float d=1e9; vec2 a=uYarn[0]; for(int i=1;i<=18;i++){ float t=float(i)/18.; vec2 c=mix(mix(uYarn[0],uYarn[1],t),mix(uYarn[1],uYarn[2],t),t);",
    "      c.x+=sin(t*21.-uClock*9.)*uLoose*14.*t*(1.-t)*4.; d=min(d,seg(px,a,c)); a=c; }",
    "    if(d<uStitch*.55) return cellOf(.45,6.,0.,0.); }",
    "  return vec4(1.,0.,0.,0.);",
    "}"
  ].join("\n");

  var JUMPER_GLYPH = [
    "uniform float uClock; uniform vec3 uSecond;",
    "void glyph(vec2 cell,vec2 pos,vec4 s,inout vec2 offset,inout float idx,inout float alpha,inout vec3 color){",
    "  if(idx<.5) return;",
    "  float type=floor(s.g*15.+.5);",
    "  if(s.r>.995){ type=1.; idx=1.; }",                     // a wake or shockwave over bare paper: a faint tick
    "  if(type==4.||type==5.) color=uSecond;",
    "  if(type==5.) idx=6.;",
    "  if(s.b>.5) color=mix(color,uSecond,.35);",             // the wrong side of the fabric, in shadow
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
    x.fillStyle = x.strokeStyle;
    x.beginPath();
    if (type === "knit") { x.moveTo(l, t); x.lineTo(cx, b); x.lineTo(r, t); }
    else if (type === "purl") { x.moveTo(l, cy); x.lineTo(r, cy); }
    else if (type === "right") { x.moveTo(l, b); x.lineTo(r, t); }
    else if (type === "left") { x.moveTo(l, t); x.lineTo(r, b); }
    else if (type === "second") { x.moveTo(l, t); x.lineTo(r, b); x.moveTo(r, t); x.lineTo(l, b); }
    else if (type === "live") { x.lineWidth = k * 0.17; x.arc(cx, cy, k * 0.33, 0, Math.PI * 2); }
    else { x.arc(cx, cy, k * (0.16 + 0.2 * u), 0, Math.PI * 2); x.fill(); return; }
    x.stroke();
  }

  function jumper(opts) {
    var values = {
      uPos: [0, 0, -4], uInv: new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]), uS: 1, uCut: 0, uLoose: 0, uClock: 0, uSpool: 1,
      uBall: [0, 0, -4], uBallR: 0, uStitch: 8, uYarn: new Float32Array(6), uSecond: opts.second
    };
    return {
      values: values, rows: ROWS, y0: Y0, rowHeight: ROW_H,
      scene: { glsl: JUMPER_GLSL, glyph: JUMPER_GLYPH, uniforms: function () { return values; } },
      // atlas: a blank, then six weights of each stitch
      ramp: new Array(1 + STITCHES.length * WEIGHTS).fill(" "),
      rampSteps: WEIGHTS,
      drawGlyph: function (x, i, w, h) {
        if (!i) return;
        x.strokeStyle = "#fff";
        drawStitch(x, STITCHES[Math.floor((i - 1) / WEIGHTS)], (i - 1) % WEIGHTS + 1, w, h);
      }
    };
  }

  global.AsciiFormScenes = { burger: burger, jumper: jumper, drawStitch: drawStitch };
})(window);
