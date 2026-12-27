// Original: the crumpled brown paper the plane flies over, quilted from the kraft paper in our food photos.  node coffee.mjs
import { load, save, detail, quilt, noise2, rnd, reseed } from "./raster.mjs"; import { execFileSync } from "node:child_process"; import { writeFileSync } from "node:fs"; import { tmpdir } from "node:os"; import { dirname } from "node:path"; import { fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url)), OUT = HERE + "/../assets/";
export const git = p => { const f = tmpdir() + "/sm-" + p.replace(/\W/g, "") + ".webp"; writeFileSync(f, execFileSync("git", ["show", "4a10acc:" + p], { cwd: HERE, maxBuffer: 1 << 26 })); return f; };
export const kraft = () => [["menu-shake", "0,0,490,515"], ["menu-shake", "770,0,1200,515"], ["menu-club", "0,0,330,515"], ["menu-club", "850,0,1200,515"]].map(([n, c]) => detail(load(git("motions/brush-cards/assets/" + n + ".webp"), 0, 0, c), 60));
if (process.argv[1].endsWith("coffee.mjs")) {
  reseed(21); const W = 1200, H = 1800, q = quilt(kraft(), W, H, { R: 330, scale: 1.35, wrap: true }), o = new Uint8Array(W * H * 4), mean = [132, 84, 54];
  for (let i = 0; i < W * H; i++) { const z = 1 + (q[i] * 1.15 + rnd(-2, 2)) / 190; for (let c = 0; c < 3; c++) o[i * 4 + c] = Math.max(0, Math.min(255, mean[c] * z ** [.95, 1.08, 1.2][c])); o[i * 4 + 3] = 255; }
  save(OUT + "ground.webp", W, H, o, 60);
}
