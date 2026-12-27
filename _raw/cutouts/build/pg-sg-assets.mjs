import {load,make,at,crop,save,L,M,clamp,mix,ss} from "./pg-img.mjs"; const O=M+"split-gate/assets/";
const c=load(L+"coat-front.webp"), G=new Float32Array(c.w*c.h); for(let i=0;i<G.length;i++)G[i]=(c.d[i*4]+c.d[i*4+1]+c.d[i*4+2])/3;
const HOLES=[[862,1165,195,74],[862,1503,195,72],[862,1845,195,84]], b=14;
for(const [x0,y0,w,h] of HOLES){let best=[1e9];
 for(let dy=-330;dy<=330;dy++){if(Math.abs(dy)<70)continue;for(let dx=-14;dx<=170;dx+=2){const Y=y0+dy,X=x0+dx;if(Y-b<950||Y+h+b>2240||X-b<835)continue;if(HOLES.some(([a,e,f,g])=>Y-b<e+g&&Y+h+b>e&&X-b<a+f))continue;let s=0,n=0;
  for(let y=-b;y<h+b&&s<best[0]*n+1e6;y+=2)for(let x=-b;x<w+b;x+=2){if(y>=0&&y<h&&x>=0&&x<w){continue}const e=G[(Y+y)*c.w+X+x]-G[(y0+y)*c.w+x0+x];s+=e*e;n++}
  if(s/n<best[0])best=[s/n,dx,dy]}}
 console.log("heal",y0,best);const src=c.d.slice();
 for(let y=-b;y<h+b;y++)for(let x=-b;x<w+b;x++){const e=Math.min(x+b,y+b,w+b-1-x,h+b-1-y),a=ss(3,b+1,e);for(let k=0;k<3;k++){const i=((y0+y)*c.w+x0+x)*4+k,j=((y0+y+best[2])*c.w+x0+x+best[1])*4+k;c.d[i]=mix(src[i],src[j],a)}}}
save(crop(c,740,950,760,1290),"pg/heal.jpg");
const Y0=950,H=1290,ed=y=>{const P=[[950,786],[1000,783],[1250,781],[2240,781]];for(let i=0;i<3;i++)if(y<=P[i+1][0])return mix(P[i][1],P[i+1][1],(y-P[i][0])/(P[i+1][0]-P[i][0]));return 781};
save(make(1000,H,(x,y)=>at(c,ed(Y0+y)+x,Y0+y)),O+"coat-right.webp",{q:72});
const W=772;save(make(W,H,(x,y)=>{const p=at(c,x,Y0+y),u=W-1-x;if(u>=50)return p;const e=at(c,ed(Y0+y)+u,Y0+y),a=ss(50,44,u);return[0,1,2].map(k=>mix(p[k],e[k]*.86,a))}),O+"coat-left.webp",{q:72});
for(const [n,o,x0,x1,lo,hi] of [["zip-closed","zip-shut",95,120,580,625],["zip-left","zip-left",118,150,640,690],["zip-right","zip-right",40,75,640,690]]){
 const m=load(L+n+".webp"),r=[];for(let y=0;y<m.h;y++){let s=0;for(let x=x0;x<x1;x++){const i=(y*m.w+x)*4;s+=(m.d[i]+m.d[i+1]+m.d[i+2])*m.d[i+3]/765}r.push(s/(x1-x0))}
 const av=r.reduce((a,v)=>a+v)/r.length;let bk=0,bv=-1e9;for(let k=lo;k<hi;k++){let s=0,n=0;for(let y=0;y+k<m.h;y++){s+=(r[y]-av)*(r[y+k]-av);n++}if(s/n>bv){bv=s/n;bk=k}}
 console.log(n,m.w,m.h,"10 pitches =",bk);const y0=40,f=14;
 // first bright row group = phase of the first tooth inside the tile
 save(make(m.w,bk,(x,y)=>{const p=at(m,x,y0+y);if(y<bk-f)return p;const q=at(m,x,y0+y-bk),t=(y-bk+f)/f;return p.map((v,k)=>mix(v,q[k],t))}),O+o+".webp",{q:84,w:Math.round(m.w*.75),h:450});
 const prof=r.slice(y0,y0+Math.round(bk/10));console.log(" phase of brightest",(prof.indexOf(Math.max(...prof))/bk*10).toFixed(2)); }
save(load(L+"zip-pull.webp"),O+"zip-pull.webp",{q:86,w:144});
