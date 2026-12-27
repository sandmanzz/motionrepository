import {load,make,save,L,M,mix,ss,clamp} from "./pg-img.mjs";
const m=load(L+"coat-5-remade.webp");
save(make(m.w,m.h,(x,y)=>{const i=(y*m.w+x)*4,r=m.d[i],g=m.d[i+1],b=m.d[i+2],a=m.d[i+3],mx=Math.max(r,g,b),mn=Math.min(r,g,b),s=(mx-mn)/(mx+1),h=mx===r?(g-b)/(mx-mn+1):2;const k=ss(.30,.48,s)*(1-ss(.27,.36,h))*(mx===r?1:0);const l=(r*.6+g*.3+b*.1)/112;const c=[46*Math.pow(l,1.5)+4,66*Math.pow(l,1.35)+6,118*Math.pow(l,1.15)+10];return[mix(r,c[0],k),mix(g,c[1],k),mix(b,c[2],k),a]}),M+"ink-logo/assets/jacket-indigo.webp",{q:84});
