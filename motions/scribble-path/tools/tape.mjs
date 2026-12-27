// Fashion picture: a tape measure wound round the photo of the dress form. The form is treated as a stack of ellipses taken from
// the photo's own outline, so the band follows the body, its centimetres close up towards the sides and the back parts are not drawn.
// Writes assets/tape-end.webp (the loose end over the shoulder) and assets/tape.webp (everything after it), and prints TAPE, the line
// the engine draws, cut into pieces: "+" lies on the front and is uncovered, "-" is hidden behind the form:  node tape.mjs
import { load, save, blur, reseed, rnd, noise1 } from "./raster.mjs"; import { execFileSync } from "node:child_process"; import { readFileSync, rmSync } from "node:fs"; import { tmpdir } from "node:os"; import { dirname } from "node:path"; import { fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url)), OUT = HERE + "/../assets/", VW = 1200, VH = 2400;
const K = 580 / 339, LEFT = 600 - 175 * K, TOP = 40;                            // the form's place in the section; the CSS uses the same numbers
const TW = 42, CM = 13.4, S = 1.5;                                              // band width, one centimetre, pixels per unit
const form = load(OUT + "form.webp"), rows = []; for (let y = 0; y < form.h; y++) { let a = -1, b = 0; for (let x = 0; x < form.w; x++) if (form.d[(y * form.w + x) * 4 + 3] > 128) { if (a < 0) a = x; b = x; } rows.push(a < 0 ? null : [a, b]); }
const row = Y => { const y = (Y - TOP) / K, i = Math.min(form.h - 2, Math.max(0, Math.floor(y))), p = rows[i] || [150, 200], q = rows[i + 1] || p, f = y - i, l = LEFT + (p[0] + (q[0] - p[0]) * f) * K, r = LEFT + (p[1] + (q[1] - p[1]) * f) * K; return [(l + r) / 2, (r - l) / 2 + 1.5]; };
const Yof = y => TOP + y * K, LOOPS = [[147, .10, .9], [224, .05, .5], [330, .09, .62], [450, .12, .75], [622, .10, .62], [757, .07, .62]];   // [row of the photo, sag, depth / width]

// centre line: { x, y, th (angle on the body or null), front, i (loop) }
const pts = [], bez = (q, n, f) => { for (let k = 0; k <= n; k++) { const u = k / n, m = 1 - u; f(m * m * m * q[0] + 3 * m * m * u * q[2] + 3 * m * u * u * q[4] + u * u * u * q[6], m * m * m * q[1] + 3 * m * m * u * q[3] + 3 * m * u * u * q[5] + u * u * u * q[7], u); } };
const on = (i, th) => { const y0 = Yof(LOOPS[i][0]), [c, a] = row(y0); return [c + a * Math.sin(th), y0 + LOOPS[i][1] * a * Math.cos(th)]; }, R = Math.PI / 180;
const A1 = -52 * R, last = on(5, A1), t1 = on(5, A1 - .02);
const dir = (p, q, n) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / l * n, (q[1] - p[1]) / l * n]; }, d1 = dir(last, t1, 120), n0 = on(0, -90 * R), n1 = on(0, 90 * R);
// the free end hangs down the left front, goes up over the shoulder and round behind the neck
bez([462, 742, 478, 600, 452, 430, n0[0] - 8, n0[1] - 34], 500, (x, y) => pts.push({ x, y, th: null, front: true, i: -1 }));
for (let k = 1; k < 120; k++) { const u = k / 120; pts.push({ x: n0[0] - 8 + (n1[0] - n0[0] + 8) * u, y: n0[1] - 34 + (n1[1] - n0[1] + 34) * u * u, th: 0, front: false, i: 0 }); }
for (let i = 0; i < 6; i++) {
  const from = 90 * R, to = i < 5 ? -90 * R : A1; for (let k = 0; k <= 400; k++) { const th = from + (to - from) * k / 400, [x, y] = on(i, th); pts.push({ x, y, th, front: true, i }); }
  if (i < 5) for (let k = 1; k < 300; k++) { const u = k / 300, th = -90 * R - 180 * R * u, a = on(i, -90 * R), b = on(i + 1, 90 * R), e = u * u * (3 - 2 * u); pts.push({ x: a[0] + (b[0] - a[0]) * (1 - Math.cos(Math.PI * u)) / 2, y: a[1] + (b[1] - a[1]) * e, th, front: false, i }); }
}
bez([last[0], last[1], last[0] + d1[0] * 2.2, last[1] + d1[1] * 2.2, 120, 1640, 250, 1770], 400, (x, y) => pts.push({ x, y, th: null, front: true, i: 6 }));
bez([250, 1770, 368, 1888, 560, 1740, 760, 1812], 300, (x, y) => pts.push({ x, y, th: null, front: true, i: 6 }));
let L2 = 0, L3 = 0; pts.forEach((p, k) => { const q = pts[k - 1]; if (q) { const d = Math.hypot(p.x - q.x, p.y - q.y); L2 += d; const lp = LOOPS[Math.max(0, Math.min(5, p.i))], a = p.th == null || q.th == null ? 0 : row(Yof(lp[0]))[1] * Math.abs(p.th - q.th); L3 += p.th == null || q.th == null ? d : Math.hypot(d, a * lp[2] * Math.abs(Math.sin(p.th))); } p.s = L2; p.u = L3; });

const parts = []; for (const p of pts) { const key = (p.front ? "+" : "-") + (p.i === 6 ? 5 : p.i); let q = parts[parts.length - 1]; if (!q || q.key !== key) { q = { key, p: q ? [q.p[q.p.length - 1]] : [] }; parts.push(q); } q.p.push(p); }
console.log("  var TAPE = [" + parts.map(q => { const o = [q.p[0]]; for (const p of q.p) if (p.s >= o[o.length - 1].s + 26) o.push(p); o.push(q.p[q.p.length - 1]); return '\n    "' + q.key[0] + "M" + o.map(p => Math.round(p.x) + " " + Math.round(p.y)).join("L") + '"'; }).join(",") + "];");

// the printed band: numbers mirrored, because the tape runs from right to left across the front
const T = 2, raw = tmpdir() + "/sm-tape.raw", TL = Math.ceil(L3 * T) + 8, TH = TW * T;
execFileSync("python3", ["-c", `import sys
from PIL import Image,ImageDraw,ImageFont,ImageOps
w,h,cm,f=int(sys.argv[1]),int(sys.argv[2]),float(sys.argv[3]),sys.argv[4]; brass=(150,112,52); im=Image.new("RGB",(w,h),(226,178,58)); d=ImageDraw.Draw(im); ink=(38,30,22); red=(176,44,26)
ft=ImageFont.truetype("/System/Library/Fonts/Supplemental/DIN Condensed Bold.ttf",int(h*.46))
i=0
while i*cm<w:
  x=i*cm; big=i%5==0
  d.rectangle((x-1.6,0,x+1.6,h*(.30 if big else .2)),fill=ink); d.rectangle((x-1.6,h*(.80 if big else .86),x+1.6,h),fill=ink)
  d.rectangle((x+cm/2-.8,0,x+cm/2+.8,h*.11),fill=ink)
  if big and i: 
    t=Image.new("L",(120,h),0); e=ImageDraw.Draw(t); e.text((60,h*.55),str(i%150 or 150),font=ft,fill=255,anchor="mm"); t=ImageOps.mirror(t); im.paste(red if i%10==0 else ink,(int(x-60),0),t)
  i+=1
d.rectangle((0,0,cm*1.5,h),fill=brass); d.rectangle((w-8-cm*1.5,0,w,h),fill=brass); d.rectangle((0,0,w,2),fill=(186,140,36)); d.rectangle((0,h-3,w,h),fill=(186,140,36)); open(f,"wb").write(im.tobytes())`, String(TL), String(TH), String(CM * T), raw]);
const tail = pts.find(p => p.i === 6).s, tex = readFileSync(raw); rmSync(raw); reseed(5);

const W = VW * S, H = VH * S, st = .45 / S, tw = noise1(170), full = 1 / (.45 * .45) * .8, body = (x, y) => { const u = ((x / S - LEFT) / K) | 0, v = ((y / S - TOP) / K) | 0; return u >= 0 && v >= 0 && u < form.w && v < form.h ? form.d[(v * form.w + u) * 4 + 3] / 255 : 0; };
const lit = n => .50 + .62 * Math.max(0, n[0] * -.42 + n[1] * -.3 + n[2] * .86);
function draw(name, mine, loose) {
  const col = new Float32Array(W * H * 3), wt = new Float32Array(W * H);
  for (let k = 1; k < pts.length; k++) { const a = pts[k - 1], b = pts[k]; if (!b.front || !a.front || !mine(b)) continue; const seg = Math.max(.01, b.s - a.s), n = Math.ceil(seg / st), l = Math.hypot(b.x - a.x, b.y - a.y) || 1, ax = (b.y - a.y) / l, ay = -(b.x - a.x) / l;
    for (let j = 0; j < n; j++) { const f = j / n, x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f, u = a.u + (b.u - a.u) * f, s = a.s + seg * f, th = b.th == null ? null : (a.th == null ? b.th : a.th + (b.th - a.th) * f);
      let sh, wid = TW, X, Y;
      if (th == null) { const free = b.i < 0 ? .35 : Math.min(1, (s - tail) / 260); sh = lit([Math.sin(.6) * free, 0, 1]) * (1 + tw(s) * .13 * free); wid = TW * (1 - .16 * free * (.5 + .5 * tw(s + 400))); }
      else sh = lit([Math.sin(th), 0, Math.cos(th)]);
      for (let v = -wid / 2; v <= wid / 2; v += st) {
        if (th == null) { X = x + ax * v; Y = y + ay * v; } else { const [c0, a0] = row(y), [c1, a1] = row(y + v), bend = b.i === 1 ? .8 : 1; X = x + ((c1 - c0) + (a1 - a0) * Math.sin(th)) * bend; Y = y + v; }          // the band follows the outline
        const px = X * S | 0, py = Y * S | 0; if (px < 0 || py < 0 || px >= W || py >= H) continue;
        const tv = Math.min(TH - 1, Math.max(0, ((v / wid + .5) * TH) | 0)), tu = Math.min(TL - 1, u * T | 0), q = (tv * TL + tu) * 3, z = sh * (.95 + .05 * ((tu ^ tv) & 1) + rnd(0, .05)) * (1 - .22 * Math.abs(v / wid * 2) ** 8), i = py * W + px;
        col[i * 3] += tex[q] * z; col[i * 3 + 1] += tex[q + 1] * z; col[i * 3 + 2] += tex[q + 2] * z; wt[i]++; } } }
  const al = new Float32Array(W * H); for (let i = 0; i < al.length; i++) al[i] = Math.min(1, wt[i] / full) * (loose ? (i / W > 306 * S ? body(i % W, i / W | 0) : 0) : 1);       // the loose end goes over the shoulder: nothing outside the outline
  const sh = blur(al, W, H, 5), tight = blur(al, W, H, 2), o = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, a = al[i], q = y > 14 && x > 7 ? i - 14 * W - 7 : i, q2 = y > 4 && x > 2 ? i - 4 * W - 2 : i, s = Math.min(.7, sh[q] * .42 + tight[q2] * .28) * body(x, y), A = a + s * (1 - a); if (A < .004) continue;
    for (let c = 0; c < 3; c++) o[i * 4 + c] = Math.min(255, ((wt[i] ? col[i * 3 + c] / wt[i] : 0) * a + [38, 26, 16][c] * s * (1 - a)) / A); o[i * 4 + 3] = A * 255; }
  save(OUT + name + ".webp", W, H, o, 82);
}
draw("tape-end", p => p.i < 0, true); draw("tape", p => p.i >= 0, false);
