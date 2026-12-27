// Food pictures: the crumpled kraft liner (quilted from our own food photos) and the ketchup line, lit from its height map.
// Run again after changing KETCHUP or the section size in ../variants.js:  node food.mjs
import { load, save, blur, rnd, reseed, noise1, noise2, flatten, constant } from "./raster.mjs"; import { dirname } from "node:path"; import { tmpdir } from "node:os"; import { execFileSync } from "node:child_process"; import { writeFileSync } from "node:fs"; import { fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url)), OUT = HERE + "/../assets/", MO = HERE + "/../../", VW = 1200, VH = 2420, only = process.argv[2];

export function paper(W, H, scale, mean, seedN) {                              // feathered patches of real paper, low frequencies evened out
  reseed(seedN); const src = [["menu-shake", "0,0,490,515"], ["menu-shake", "770,0,1200,515"], ["menu-club", "0,0,330,515"], ["menu-club", "850,0,1200,515"]].map(([n, c]) => {
    const f = tmpdir() + "/sm-" + n + ".webp"; writeFileSync(f, execFileSync("git", ["show", "4a10acc:motions/brush-cards/assets/" + n + ".webp"], { cwd: HERE, maxBuffer: 1 << 26 }));     // the crumpled paper of the first photos
    const im = load(f, 0, 0, c), l = new Float32Array(im.w * im.h); for (let i = 0; i < l.length; i++) l[i] = .3 * im.d[i * 4] + .59 * im.d[i * 4 + 1] + .11 * im.d[i * 4 + 2];
    const b = blur(l, im.w, im.h, 60); for (let i = 0; i < l.length; i++) l[i] -= b[i]; return { w: im.w, h: im.h, l }; });
  const acc = new Float32Array(W * H), wt = new Float32Array(W * H), step = 300 * scale;
  for (let gy = -1; gy * step < H + step; gy++) for (let gx = -1; gx * step < W + step; gx++) {
    const s = src[Math.floor(rnd(0, 4))], fx = rnd() < .5, rot = rnd(-.5, .5), cx = gx * step + rnd(-40, 40), cy = gy * step + rnd(-40, 40), R = 250 * scale, c = Math.cos(rot), n = Math.sin(rot);
    for (let y = Math.max(0, cy - R | 0); y < Math.min(H, cy + R); y++) for (let x = Math.max(0, cx - R | 0); x < Math.min(W, cx + R); x++) {
      const dx = (x - cx) / scale, dy = (y - cy) / scale, k = Math.max(0, 1 - Math.hypot(dx, dy) / 250); if (!k) continue; let u = c * dx + n * dy, v = -n * dx + c * dy; if (fx) v = -v;        // flipped only top to bottom would flip the light, so rotate little
      u = s.w / 2 + u * s.w / 520; v = s.h / 2 + v * s.h / 520; const i = Math.min(s.w - 2, Math.max(0, u | 0)), j = Math.min(s.h - 2, Math.max(0, v | 0)), a = u - i, b = v - j, q = j * s.w + i;
      const z = (s.l[q] * (1 - a) + s.l[q + 1] * a) * (1 - b) + (s.l[q + s.w] * (1 - a) + s.l[q + s.w + 1] * a) * b, w = k ** 7; acc[y * W + x] += z * w; wt[y * W + x] += w; } }
  const g = noise2(260), o = new Uint8Array(W * H * 4); for (let i = 0; i < W * H; i++) { const x = i % W, y = i / W | 0, z = 1 + (acc[i] / (wt[i] || 1) * 1.2 + g(x, y) * 5 + (.5 - (x / W + y / H) / 2) * 16 + rnd(-2, 2)) / 190; for (let c = 0; c < 3; c++) o[i * 4 + c] = Math.max(0, Math.min(255, mean[c] * z ** [.92, 1.06, 1.16][c])); o[i * 4 + 3] = 255; }
  return o;
}
if (!only || only === "paper") { const W = 1000, H = Math.round(W * VH / VW); save(OUT + "liner.webp", W, H, paper(W, H, 1.05, [207, 175, 141], 11), 62); save(OUT + "receipt.webp", 420, 620, paper(420, 620, .6, [250, 246, 238], 5), 74); }

if (!only || only === "ketchup") {
  const S = 1.4, W = Math.round(VW * S), H = Math.round(VH * S), P = flatten(constant(HERE + "/../variants.js", "KETCHUP"), .8); reseed(3);
  const wob = noise1(120), wob2 = noise1(34), side = noise1(60), h = new Float32Array(W * H);
  P.forEach(([px, py, s], k) => {
    const a = P[Math.max(0, k - 60)], b = P[Math.min(P.length - 1, k + 60)], bend = 1 - Math.hypot(b[0] - a[0], b[1] - a[1]) / Math.max(1, b[2] - a[2]);          // it pools in the bends and at both ends
    const end = Math.max(0, 1 - s / 34, 1 - (P[P.length - 1][2] - s) / 34), r = (17.5 + wob(s) * 4.6 + wob2(s) * 2.2 + Math.min(7, bend * 130) + end * 7) * S, x0 = (px + side(s) * 3) * S, y0 = (py + side(s + 900) * 3) * S;
    for (let y = Math.max(0, y0 - r | 0); y <= Math.min(H - 1, y0 + r); y++) for (let x = Math.max(0, x0 - r | 0); x <= Math.min(W - 1, x0 + r); x++) { const q = 1 - (Math.hypot(x - x0, y - y0) / r) ** 2.7; if (q > 0) { const z = Math.sqrt(q) * (r * .42 + 6 * S); if (z > h[y * W + x]) h[y * W + x] = z; } } });
  const hs = blur(h, W, H, 2), rip = noise2(9 * S), rip2 = noise2(30 * S), m = new Float32Array(W * H); for (let i = 0; i < m.length; i++) { m[i] = h[i] > 0 ? 1 : 0; if (hs[i] > .1) hs[i] += (rip(i % W, i / W | 0) * .7 + rip2(i % W, i / W | 0) * 2.6) * Math.min(1, hs[i] / 10); }
  const mask = blur(m, W, H, 1), sh = blur(m, W, H, 6), o = new Uint8Array(W * H * 4), at = (a, x, y) => a[Math.min(H - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))], L = [-.44, -.6, .67], HV = [-.27, -.39, .88], br = noise2(4 * S), br2 = noise2(26 * S);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, k = i * 4, a = mask[i], sa = at(sh, x - 7, y - 10) * .5; if (a < .004 && sa < .004) continue;
    const gx = (at(hs, x + 1, y) - at(hs, x - 1, y)) / 2, gy = (at(hs, x, y + 1) - at(hs, x, y - 1)) / 2, n = 1 / Math.hypot(gx, gy, 1), nx = -gx * n, ny = -gy * n, nz = n;
    const dif = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]), dot = q => Math.max(0, nx * q[0] + ny * q[1] + nz * q[2]), t = -(nx * .55 + ny * .83), band = Math.max(0, 1 - Math.abs(t - .44) / .15), sp = Math.min(.92, Math.min(1, band * 1.8) * Math.max(.1, Math.min(1, .5 + br(x, y) * .5 + br2(x, y) * 1.1)) * .8 + dot(HV) ** 200 + dot(HV) ** 14 * .12);          // the window's reflection, broken by the ripples
    const thin = (1 - nz) ** 1.5, c = [96 + 104 * dif + 44 * thin, 4 + 22 * dif + 40 * thin, 2 + 9 * dif + 8 * thin].map((v, j) => Math.min(255, v * (1 - Math.max(0, nx * .5 + ny * .6) * .45) * (1 - sp) + [255, 232, 220][j] * sp)), A = a + sa * (1 - a);
    for (let j = 0; j < 3; j++) o[k + j] = (c[j] * a + [52, 20, 8][j] * sa * (1 - a)) / A; o[k + 3] = A * 255; }
  save(OUT + "ketchup.webp", W, H, o, 78);
}
