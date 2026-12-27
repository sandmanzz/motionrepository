import {load,make,at,save,L,M,mix,clamp,ss} from "./pg-img.mjs"; const O=M+"ink-logo/assets/";
function blur1(a,r){const n=a.length,o=new Float32Array(n),s=new Float64Array(n+1);for(let i=0;i<n;i++)s[i+1]=s[i]+a[i];for(let i=0;i<n;i++){const l=Math.max(0,i-r),h=Math.min(n,i+r+1);o[i]=(s[h]-s[l])/(h-l)}return o}
function blur2(a,w,h,r){let b=new Float32Array(a);for(let p=0;p<3;p++){for(let y=0;y<h;y++)b.set(blur1(b.subarray(y*w,y*w+w),r),y*w);const c=new Float32Array(h);for(let x=0;x<w;x++){for(let y=0;y<h;y++)c[y]=b[y*w+x];const d=blur1(c,r);for(let y=0;y<h;y++)b[y*w+x]=d[y]}}return b}
let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
const noise=(n,step)=>{const p=Array.from({length:Math.ceil(n/step)+2},rnd);return i=>{const a=i/step|0,t=i/step-a,u=t*t*(3-2*t);return mix(p[a],p[a+1],u)-.5}};
// ---- cloth: the linen panel, mirrored upwards (its folds run straight up, so nothing shows), cut where it enters the dye
const src=load(L+"linen-panel.webp"),W=800,k=src.w/W,CH=1980,LOW=60,PAD=130;
const hem=new Float32Array(W);for(let x=0;x<W;x++){const sx=Math.round(x*k);let y=src.h-1;while(y>0&&src.d[(y*src.w+sx)*4+3]<128)y--;hem[x]=y/k}
let hs=blur1(blur1(hem,14),10);const mid=[...hs.subarray(60,W-60)].sort((a,b)=>a-b)[(W-120)>>1];
const cut=x=>mid-62;                                             // the row of the linen that sits on the surface
const line=x=>CH-LOW+clamp((hs[x]-mid)*1.15,-34,40);             // where it does so on screen: near folds enter the dye lower down
const lx=new Float32Array(W);for(let x=0;x<W;x++)lx[x]=line(x);
const px=(x,y)=>{let sy=(cut(x)-(lx[x]-y))*k;if(sy<4)sy=8-sy;return at(src,x*k,sy)};
const base=make(W,CH,px);const G=new Float32Array(W*CH);for(let i=0;i<G.length;i++)G[i]=(base.d[i*4]+base.d[i*4+1]+base.d[i*4+2])/3;
for(let y=0;y<CH;y++){for(let x=0;x<14;x++){G[y*W+x]=G[y*W+14];G[y*W+W-1-x]=G[y*W+W-15]}}
const fold=blur2(G,W,CH,9);let avg=0;for(const v of fold)avg+=v/fold.length;console.log("fold avg",avg);
// threads: how eagerly each warp thread drinks
const n1=noise(W,3),n2=noise(W,11),n3=noise(W,46),n4=noise(CH,30);
const th=x=>n1(x)*.16+n2(x)*.3+n3(x)*.8;
const wet=new Float32Array(W*CH);for(let y=CH-520;y<CH;y++)for(let x=0;x<W;x++){const h=190+th(x)*120-(fold[y*W+x]-avg)*1.9,u=(lx[x]-y)/h;wet[y*W+x]=clamp(.80*(1-ss(.34,.98,u))+.2*(1-ss(.7,1.5+th(x)*.5,u)))}
const alpha=(x,y)=>{let a=at(src,x*k,Math.min(900,(cut(x)-(lx[x]-y))*k<4?8-(cut(x)-(lx[x]-y))*k:(cut(x)-(lx[x]-y))*k))[3];if(x>8&&x<W-8)a=255;return a*clamp((lx[x]-y)/1.6)};
const A=new Float32Array(W*CH);for(let y=0;y<CH;y++)for(let x=0;x<W;x++)A[y*W+x]=alpha(x,y);
// shadow the cloth throws on the tub and, further back, on the wall
const SW=W+PAD*2,sh=(dx,dy,r,op,f)=>{const q=4,w=SW/q|0,h=CH/q|0,a=new Float32Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const X=x*q-PAD-dx,Y=y*q-dy;if(X>=0&&X<W&&Y<CH)a[y*w+x]=(Y<0?255:A[(Y|0)*W+(X|0)])*f(y*q)}const b=blur2(a,w,h,r/q|0);return(x,y)=>{const X=Math.min(w-1,x/q|0),Y=Math.min(h-1,y/q|0);return b[Y*w+X]/255*op}};
const s1=sh(26,10,16,.55,y=>ss(CH-470,CH-380,y)*(1-ss(CH-150,CH-70,y))),s2=sh(44,26,30,.22,y=>1-ss(CH-520,CH-330,y));
save(make(SW,CH,(X,y)=>{const x=X-PAD,s=1-(1-s1(X,y))*(1-s2(X,y));let a=0,c=[0,0,0];if(x>=0&&x<W){const i=y*W+x;a=A[i]/255;const w=wet[i],e=1-.45*Math.pow(clamp(1-(lx[x]-y)/26),1.6)*w;const b=[base.d[i*4]*1.03,base.d[i*4+1]*1.02,base.d[i*4+2]],tx=Math.pow(clamp(G[i]/fold[i],.6,1.5),1.8),d=[b[0]*.12*tx,b[1]*.17*tx,b[2]*.42*tx],hi=(fold[i]-avg)*.5*w;c=b.map((v,k)=>(mix(v,d[k],w)+hi*[.5,.65,1][k])*e)}
 const o=a+s*(1-a);if(o<.002)return[40,30,20,0];return[0,1,2].map(k=>(c[k]*a+[34,26,20][k]*s*(1-a))/o).concat(o*255)}),O+"cloth.webp",{q:78,aq:85,w:Math.round(SW*.9)});
// mask + relief in one small picture. alpha: outline. r: folds, g: threads, b: slope of the folds
save(make(W,CH,(x,y)=>{const i=y*W+x,g=fold[Math.min(i+8,W*CH-1)]-fold[Math.max(0,i-8)];return[clamp(128+(fold[i]-avg)*2.6,1,254),clamp(128+th(x)*150+n4(y+x*.2|0)*20,1,254),clamp(128+g*9,1,254),A[i]]}),O+"cloth-relief.webp",{q:84,aq:90,w:400});
// ---- tub: what stands in the dye is mirrored in it, and the dye darkens and lifts around it
const t=load(L+"dye-tub.webp"),TX=690,TY=400,CW=600,q=CW/W;       // cloth width, and where its surface line sits, in px of the tub photo
const dyeK=(x,y)=>{const u=(x-690)/520,v=(y-356)/205;return 1-ss(.86,1,u*u+v*v)};
const rip=noise(1400,17),rip2=noise(1400,41);
for(let y=300;y<575;y++)for(let x=TX-CW/2-60;x<TX+CW/2+60;x++){const cx=(x-(TX-CW/2))/q,ix=clamp(Math.round(cx),0,W-1),ly=TY+(lx[ix]-(CH-LOW))*q,d=y-ly,D=dyeK(x,y);if(D<=0)continue;const i=(y*t.w+x)*4;
 const wob=cx+(rip(y)*34+rip2(y+x*.15)*46)*clamp(d/60+.2),inn=ss(-6,10,wob)*(1-ss(W-10,W+6,wob));
 if(d>-3&&inn>0){const f=fold[(CH-200)*W+clamp(Math.round(wob),0,W-1)],m=inn*D*.72*(1-ss(20,190,d)),l=clamp((f-120)/110);const L0=(t.d[i]*.3+t.d[i+1]*.4+t.d[i+2]*.3)/110;[13,18,46].forEach((v,k)=>{t.d[i+k]=mix(t.d[i+k],(v+l*[16,22,48][k])*(.72+.55*L0),m)})}
 const near=(cx>-14&&cx<W+14)?Math.exp(-Math.pow((d-5)/6.5,2)):0;if(near>.02){const nz=.25+1.1*clamp(rip(x*1.3)+rip2(x)+.45);[84,104,168].forEach((v,k)=>{t.d[i+k]+=v*near*nz*nz*.3*D*(ix>4&&ix<W-4?1:.4)})}}
const PX=110,PT=20,TW=t.w+PX*2,TH=t.h+110,ta=(x,y)=>x>=0&&y>=0&&x<t.w&&y<t.h?t.d[(y*t.w+x)*4+3]/255:0;
const fl=(x,y,ex,ey,cx,cy)=>{const u=(x-cx)/ex,v=(y-cy)/ey;return Math.exp(-(u*u+v*v)*1.6)};
save(make(TW,TH,(X,Y)=>{const x=X-PX,y=Y-PT,a=ta(x,y),s=clamp(.62*fl(x,y,560,70,700,1190)+.34*fl(x,y,640,120,790,1200))*ss(900,1120,y)*(1-ss(1290,1340,y))*ss(-PX,-10,x)*(1-ss(t.w+10,t.w+PX,x));const o=a+s*(1-a);if(o<.002)return[40,30,20,0];const c=a?[0,1,2].map(k=>t.d[(y*t.w+x)*4+k]):[0,0,0];return[0,1,2].map(k=>(c[k]*a+[38,30,24][k]*s*(1-a))/o).concat(o*255)}),O+"vat.webp",{q:80,aq:85,w:1500});
console.log({TW,TH,SW,CH,LOW,PAD,PX,PT,TX,TY,CW});
