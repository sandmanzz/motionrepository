import { execFileSync } from "node:child_process"; import { statSync } from "node:fs";
const py=(s,i)=>execFileSync("python3",["-c",s],{input:i,maxBuffer:1<<30});
export const L='/Users/chandra/StockMotion/_raw/cutouts/lib/', M='/Users/chandra/StockMotion/motions/';
export function load(p){const b=py(`import sys\nfrom PIL import Image\ni=Image.open(${JSON.stringify(p)}).convert('RGBA');sys.stdout.buffer.write(i.width.to_bytes(4,'little')+i.height.to_bytes(4,'little')+i.tobytes())`);const w=b.readUInt32LE(0),h=b.readUInt32LE(4);return{w,h,d:Float32Array.from(b.subarray(8))}}
export function make(w,h,f){const d=new Float32Array(w*h*4);if(f)for(let y=0;y<h;y++)for(let x=0;x<w;x++){const c=f(x,y),i=(y*w+x)*4;d[i]=c[0];d[i+1]=c[1];d[i+2]=c[2];d[i+3]=c[3]==null?255:c[3]}return{w,h,d}}
// bilinear, premultiplied not needed for opaque edges
export function at(m,x,y){x=Math.max(0,Math.min(m.w-1.001,x));y=Math.max(0,Math.min(m.h-1.001,y));const a=x|0,b=y|0,u=x-a,v=y-b,i=(b*m.w+a)*4,o=[0,0,0,0];for(let k=0;k<4;k++){const p=m.d[i+k],q=m.d[i+4+k],r=m.d[i+m.w*4+k],s=m.d[i+m.w*4+4+k];o[k]=(p*(1-u)+q*u)*(1-v)+(r*(1-u)+s*u)*v}return o}
export const crop=(m,x0,y0,w,h)=>make(w,h,(x,y)=>{const i=((y+y0)*m.w+x+x0)*4;return[m.d[i],m.d[i+1],m.d[i+2],m.d[i+3]]});
export const lum=(m,i)=>m.d[i]*.3+m.d[i+1]*.59+m.d[i+2]*.11;
export function save(m,p,{q=80,w=0,h=0,aq=95,sharpen=0}={}){const b=Buffer.from(Uint8ClampedArray.from(m.d,v=>v).buffer);let op=false;for(let i=3;i<m.d.length;i+=4)if(m.d[i]<254.5){op=true;break}
 py(`import sys\nfrom PIL import Image,ImageFilter\ni=Image.frombytes('RGBA',(${m.w},${m.h}),sys.stdin.buffer.read())\n${op?"":"i=i.convert('RGB')\n"}${w?`i=i.resize((${w},${h||Math.round(m.h*w/m.w)}),Image.LANCZOS)\n`:""}${sharpen?`i=i.filter(ImageFilter.UnsharpMask(1,${sharpen},0))\n`:""}i.save(${JSON.stringify(p)},${p.endsWith("webp")?`quality=${q},method=6${op?`,alpha_quality=${aq}`:""}`:"quality=90"})`,b);console.log(p.split("/").pop(),w||m.w,h||(w?Math.round(m.h*w/m.w):m.h),Math.round(statSync(p).size/1024)+"KB")}
export const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)), mix=(a,b,t)=>a+(b-a)*t, ss=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
