// Small pixel helpers for the bake scripts: float images, read and written through Pillow. No npm packages.
import { execFileSync } from "node:child_process"; import { writeFileSync, readFileSync, rmSync, statSync } from "node:fs"; import { tmpdir } from "node:os";
const tmp = () => tmpdir() + "/sm-" + process.pid + "-" + Math.random().toString(36).slice(2) + ".raw";
const py = (code, ...a) => execFileSync("python3", ["-c", code, ...a.map(String)], { maxBuffer: 1 << 28 }).toString();
export function load(file, w = 0, h = 0, crop = "") {                       // → { w, h, d: Uint8 RGBA }
  const t = tmp(); const [W, H] = py(`import sys
from PIL import Image
f,t,w,h,c=sys.argv[1:]; im=Image.open(f).convert("RGBA")
if c: im=im.crop([int(v) for v in c.split(",")])
w=int(w);h=int(h)
if w: im=im.resize((w,h or round(im.height*w/im.width)),Image.LANCZOS)
open(t,"wb").write(im.tobytes()); print(im.width,im.height)`, file, t, w, h, crop).trim().split(" ").map(Number);
  const d = new Uint8Array(readFileSync(t)); rmSync(t); return { w: W, h: H, d };
}
export function save(file, w, h, d, q = 80, outW = 0) {
  const t = tmp(); writeFileSync(t, d); py(`import sys
from PIL import Image
f,t,w,h,q,o=sys.argv[1:]; w=int(w);h=int(h);o=int(o); im=Image.frombytes("RGBA",(w,h),open(t,"rb").read())
if o: im=im.resize((o,round(h*o/w)),Image.LANCZOS)
if im.getchannel("A").getextrema()[0]==255: im=im.convert("RGB")
im.save(f,quality=int(q),method=6,alpha_quality=88)`, file, t, w, h, q, outW); rmSync(t); console.log(file.split("/").pop(), outW || w, (statSync(file).size / 1024).toFixed(0) + " KB");
}
export function blur(a, w, h, r) {                                          // three box passes ≈ gaussian
  r = Math.max(1, Math.round(r)); let s = a, o = new Float32Array(a.length); const n = 2 * r + 1;
  for (let k = 0; k < 3; k++) {
    for (let y = 0; y < h; y++) { let t = 0, i = y * w; for (let x = -r; x <= r; x++) t += s[i + Math.min(w - 1, Math.max(0, x))]; for (let x = 0; x < w; x++) { o[i + x] = t / n; t += s[i + Math.min(w - 1, x + r + 1)] - s[i + Math.max(0, x - r)]; } }
    const p = new Float32Array(a.length);
    for (let x = 0; x < w; x++) { let t = 0; for (let y = -r; y <= r; y++) t += o[Math.min(h - 1, Math.max(0, y)) * w + x]; for (let y = 0; y < h; y++) { p[y * w + x] = t / n; t += o[Math.min(h - 1, y + r + 1) * w + x] - o[Math.max(0, y - r) * w + x]; } }
    s = p;
  }
  return s;
}
let seed = 7; export const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * seed / 2147483647; }; export const reseed = v => { seed = v; };
export function noise1(step) { const v = Array.from({ length: 512 }, () => rnd(-1, 1)); return x => { x = x / step; const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return v[i & 511] * (1 - u) + v[(i + 1) & 511] * u; }; }
export function noise2(step) { const v = Array.from({ length: 65536 }, () => rnd(-1, 1)); const g = (i, j) => v[(i & 255) + 256 * (j & 255)];
  return (x, y) => { x /= step; y /= step; const i = Math.floor(x), j = Math.floor(y), f = x - i, k = y - j, a = f * f * (3 - 2 * f), b = k * k * (3 - 2 * k); return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b; }; }
export function flatten(d, step = 1) {                                      // "M L C" path → [[x, y, s]] at even spacing
  const t = d.match(/[MLC]|-?[\d.]+/g), p = []; let c = "", i = 0, x = 0, y = 0;
  while (i < t.length) { if (/[MLC]/.test(t[i])) c = t[i++]; const n = k => +t[i + k];
    if (c === "C") { const q = [x, y, n(0), n(1), n(2), n(3), n(4), n(5)]; for (let k = 1; k <= 400; k++) { const u = k / 400, m = 1 - u; p.push([m * m * m * q[0] + 3 * m * m * u * q[2] + 3 * m * u * u * q[4] + u * u * u * q[6], m * m * m * q[1] + 3 * m * m * u * q[3] + 3 * m * u * u * q[5] + u * u * u * q[7]]); } x = q[6]; y = q[7]; i += 6; }
    else { const X = n(0), Y = n(1); if (c === "M") p.push([X, Y]); else for (let k = 1; k <= 200; k++) p.push([x + (X - x) * k / 200, y + (Y - y) * k / 200]); x = X; y = Y; i += 2; } }
  const o = [[...p[0], 0]]; let s = 0, next = step; for (let k = 1; k < p.length; k++) { const a = p[k - 1], b = p[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]); while (next <= s + l && l) { const f = (next - s) / l; o.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, next]); next += step; } s += l; }
  return o;
}
export const constant = (file, name) => { const s = readFileSync(file, "utf8"), i = s.indexOf("var " + name + " = "); return Function("return " + s.slice(i + 7 + name.length, s.indexOf(";", i)))(); };
