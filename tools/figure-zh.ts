// Shows that changes to the figures' English leave the Chinese drawings as they were: draws
// every figure in Chinese from this checkout and from another (main, unchanged), at eight
// widths, with every option of every control, and compares the SVG.
//
//   node tools/figure-zh.ts <other checkout>                 the figures git says have changed
//   node tools/figure-zh.ts <other checkout> c14-unit …      these figures
//
// A change in a module under src/figures/lib/ reaches many figures: name them, or pass `all`.

import { execFileSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { resolve } from "node:path";

const [base, ...given] = process.argv.slice(2);
if (!base) { console.error("usage: node tools/figure-zh.ts <other checkout> [figure…|all]"); process.exit(1); }
const here = resolve(import.meta.dirname, "../src/figures"), there = resolve(base, "src/figures");
if (here === there || !existsSync(there)) { console.error(`${base} is not another checkout of the book`); process.exit(1); }
const names = given[0] === "all" ? readdirSync(here).filter((f) => f.endsWith(".ts")).map((f) => f.slice(0, -3)) : given.length ? given
  : [...execFileSync("git", ["diff", "--name-only", "main", "--", "src/figures"], { cwd: resolve(here, "../.."), encoding: "utf8" }).matchAll(/^src\/figures\/([\w-]+)\.ts$/gm)].map((m) => m[1]);

let bad = 0;
for (const name of names) {
  const a = (await import(`${there}/${name}.ts`)).default, b = (await import(`${here}/${name}.ts`)).default;
  if (!a?.render) continue;
  const first = Object.fromEntries(Object.entries(a.params ?? {}).map(([k, v]: any) => [k, v.default]));
  const states: any[] = [first];
  for (const [k, v] of Object.entries(a.params ?? {}) as any)
    for (const value of v.options ? v.options.map((o: any) => o.value) : [v.min, v.max]) if (value !== undefined) states.push({ ...first, [k]: value });
  for (const snap of Object.values(a.snapshots ?? {}) as any) states.push(snap(first));
  let drawn = 0, zh = 0, en = 0;
  for (const p of states) for (const w of [320, 340, 360, 390, 480, 600, 720, 760]) {
    const draw = (fig: any, lang: string) => { try { return String(fig.render({ w, p, t: 0, uid: "x", lang }, lang)); } catch (e) { if (fig === a) throw e; return `error: ${(e as Error).message}`; } };
    drawn++;
    if (draw(a, "zh") !== draw(b, "zh")) zh++;
    if (draw(a, "en") !== draw(b, "en")) en++;
  }
  if (zh) bad++;
  console.log(`${zh ? "FAIL " : "ok   "} ${name}: ${drawn} drawings, Chinese differs in ${zh}, English in ${en}`);
}
if (bad) process.exit(1);
