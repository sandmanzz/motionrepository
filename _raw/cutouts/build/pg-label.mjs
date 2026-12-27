import {load,make,at,save,L,M,mix} from "./pg-img.mjs";
const m=load(L+"linen-panel.webp"); const p=[90,120,740,390],W=1100,H=580;           // a stretch of the linen, dyed charcoal, most of its folds pressed out
const col=[];for(let x=0;x<W;x++){let s=0;for(let y=0;y<H;y+=8){const c=at(m,p[0]+x*p[2]/W,p[1]+y*p[3]/H);s+=(c[0]+c[1]+c[2])/3}col.push(s/(H/8))}
const sm=col.map((_,x)=>{let s=0,n=0;for(let k=Math.max(0,x-9);k<=Math.min(W-1,x+9);k++){s+=col[k];n++}return s/n});
save(make(W,H,(x,y)=>{const c=at(m,p[0]+x*p[2]/W,p[1]+y*p[3]/H),l=(c[0]+c[1]+c[2])/3,f=l/sm[x]*mix(1,sm[x]/200,.16),v=Math.pow(f,2);return[56*v,51*v,46*v]}),M+"split-gate/assets/label.webp",{q:78,sharpen:80});
