import {load,make,at,save,L,M,mix} from "./pg-img.mjs"; const O=M+"o-portal/assets/";
const n=load(L+"needle.webp"),P=[];
for(let y=185;y<272;y++){let s=0,w=0;for(let x=55;x<108;x++){const a=n.d[(y*n.w+x)*4+3];s+=a*x;w+=a}P.push([s/w,y])}
const q=P.map((_,i)=>{let s=0,k=0;for(let j=Math.max(0,i-4);j<=Math.min(P.length-1,i+4);j++){s+=P[j][0];k++}return[s/k,P[i][1]]});
const W=174,H=26,len=q.length-3;
const f=(g)=>make(W,H,(x,y)=>{const i=x/W*len,a=q[i|0],b=q[(i|0)+1],dx=b[0]-a[0],dy=1,l=Math.hypot(dx,dy),v=(y-H/2+.5)/2,t=i%1,c=at(n,a[0]+dx*t+dy/l*v,a[1]+t-dx/l*v);const e=Math.min(1,Math.min(x,W-1-x)/7);const r=Math.abs(v)*2/(H/2); c[3]*=e>Math.pow(r,4)?1:0; return g(c)});
save(f(c=>c),O+"thread.webp",{q:88}); save(f(c=>{const l=(c[0]*.5+c[1]*.35+c[2]*.15)/150;return[238*l,225*l,200*l,c[3]]}),O+"thread-ecru.webp",{q:88});
save(load(L+"coat-front.webp"),O+"coat-front.webp",{q:66,w:1200});
