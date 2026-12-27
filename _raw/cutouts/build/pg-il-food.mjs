import {load,make,at,save,L,M,mix,clamp,ss} from "./pg-img.mjs"; const O=M+"ink-logo/assets/";
let sd=11;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
const grid=(w,h,s)=>{const W=Math.ceil(w/s)+2,p=Array.from({length:W*(Math.ceil(h/s)+2)},rnd);return(x,y)=>{const a=x/s|0,b=y/s|0,u=x/s-a,v=y/s-b,U=u*u*(3-2*u),V=v*v*(3-2*v);return mix(mix(p[b*W+a],p[b*W+a+1],U),mix(p[b*W+W+a],p[b*W+W+a+1],U),V)-.5}};
const W=700,H=Math.round(700*1.073),b=load(M+"ink-logo/assets/bag.webp"),kx=1000/W;       // the bag sits at 110,70 in its picture
const lum=(x,y)=>{const c=at(b,110+x*kx,70+y*kx);return(c[0]+c[1]+c[2])/3};
const g=new Float32Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++)g[y*W+x]=lum(x,y);
const box=(a,r)=>{let o=a;for(const hor of[1,0,1,0]){const n=new Float32Array(W*H);for(let i=0;i<(hor?H:W);i++){let s=0;const N=hor?W:H,ix=j=>hor?i*W+j:j*W+i;for(let j=-r;j<=r;j++)s+=o[ix(clamp(j,0,N-1))];for(let j=0;j<N;j++){n[ix(j)]=s/(2*r+1);s+=o[ix(Math.min(N-1,j+r+1))]-o[ix(Math.max(0,j-r))]}}o=n}return o};
const f=box(g,7),ff=box(g,46),n1=grid(W,H,1.6),n2=grid(W,H,5),n3=grid(W,H,34);
save(make(W,H,(x,y)=>{const i=y*W+x,r=f[i]-ff[i],s=f[Math.min(i+5,W*H-1)]-f[Math.max(i-5,0)];const dry=(g[i]-f[i])*3.2+n1(x,y)*120+n2(x,y)*90+n3(x,y)*120;return[clamp(128+r*2.2,1,254),clamp(100+dry,1,254),clamp(128+s*6,1,254)]}),O+"bag-relief.webp",{q:60,w:560});
// halftone burger: one colour, 45 degree screen, from the photo
const B=load(L+"burger-double.webp");console.log(B.w,B.h);const S=640,q=B.w/S,h=Math.round(B.h/q);
const T=new Float32Array(S*h);for(let y=0;y<h;y++)for(let x=0;x<S;x++){const c=at(B,x*q,y*q);T[y*S+x]=c[3]<128?-1:(c[0]*.35+c[1]*.5+c[2]*.15)/255}
// even out the light so every layer has its own highlights and shades, then screen it
const loc=(r)=>{const s=new Float64Array((S+1)*(h+1)),n=new Float64Array((S+1)*(h+1));for(let y=0;y<h;y++)for(let x=0;x<S;x++){const v=T[y*S+x],i=(y+1)*(S+1)+x+1;s[i]=s[i-1]+s[i-S-1]-s[i-S-2]+Math.max(0,v);n[i]=n[i-1]+n[i-S-1]-n[i-S-2]+(v>=0?1:0)}return(x,y)=>{const a=Math.max(0,x-r),b=Math.min(S,x+r+1),c=Math.max(0,y-r),d=Math.min(h,y+r+1),f=(m)=>m[d*(S+1)+b]-m[c*(S+1)+b]-m[d*(S+1)+a]+m[c*(S+1)+a];return f(s)/Math.max(1,f(n))}},m1=loc(34),m2=loc(3);
const tone=(x,y)=>{const v=m2(x,y),l=m1(x,y);return clamp(.56+(v-l)*2.3+(l-.42)*.55)};
const cell=8,R=Math.SQRT1_2;save(make(S,h,(x,y)=>{const u=(x*R+y*R)/cell,v=(-x*R+y*R)/cell,cu=Math.round(u),cv=Math.round(v),X=Math.round((cu*R-cv*R)*cell),Y=Math.round((cu*R+cv*R)*cell);if(T[y*S+x]<0)return[255,255,255,0];const xx=clamp(X,0,S-1),yy=clamp(Y,0,h-1),t=T[yy*S+xx]>=0?tone(xx,yy):.3,ink=clamp(1.0-t*1.02,.0,1),r=Math.sqrt(ink)*.80,d=Math.hypot(u-cu,v-cv);
 let edge=0;for(const[a,b]of[[4,0],[-4,0],[0,4],[0,-4]]){const X=x+a,Y=y+b;if(X<0||Y<0||X>=S||Y>=h||T[Y*S+X]<0)edge=1}return[255,255,255,255*Math.max(edge*.0,clamp((r-d)*cell*.9+.5))]}),"pg/ht.webp",{q:90});
