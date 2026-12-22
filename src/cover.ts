// The cover art, computed rather than drawn.
//
//   a result matrix and its interval   Low on the page, a grid of small cells: each
//                 column is a task, each cell in it one trial, inked when the trial
//                 succeeded. Columns differ in how often they ink, as tasks differ in
//                 difficulty. Beside the grid, on a thin scale, one petrol dot with its
//                 whisker: the success rate the grid supports, and how sure it is.
//
// The title and author are HTML laid over the art (zh/index.md), so they use the book's
// fonts and stay text; the art is drawn on light paper and the stylesheet turns it for the
// dark theme.

import { rng } from "bookkit/figures/lib/random.ts";

const W = 400, H = 600;
const PAPER = "#f4f4f4", INK = "#0d0d0d";
export const PETROL = "#0d6670"; // the book's accent

const f = (n: number) => n.toFixed(1);

export function coverArt(seed = 20261213): string {
  const r = rng(seed);
  const cols = 15, rows = 16, cell = 11, gap = 4;
  const x0 = 40, y0 = 318;
  const cells: string[] = [];
  let succ = 0;
  const rates: number[] = [];
  for (let c = 0; c < cols; c++) {
    // A task's chance of success: most tasks are easy or hard, a few in between.
    const u = r();
    const p = u < 0.35 ? 0.85 + 0.15 * r() : u < 0.7 ? 0.05 + 0.2 * r() : 0.3 + 0.45 * r();
    let k = 0;
    for (let i = 0; i < rows; i++) {
      const ok = r() < p;
      if (ok) k++;
      const x = x0 + c * (cell + gap), y = y0 + i * (cell + gap);
      cells.push(ok
        ? `<rect x="${f(x)}" y="${f(y)}" width="${cell}" height="${cell}" rx="1.6" fill="${INK}" fill-opacity="0.78"/>`
        : `<rect x="${f(x + 0.6)}" y="${f(y + 0.6)}" width="${cell - 1.2}" height="${cell - 1.2}" rx="1.4" fill="none" stroke="${INK}" stroke-opacity="0.32" stroke-width="1.1"/>`);
    }
    succ += k;
    rates.push(k / rows);
  }
  // The rate over tasks and a rough interval over tasks (the unit of analysis).
  const m = succ / (cols * rows);
  const sd = Math.sqrt(rates.reduce((s, v) => s + (v - m) ** 2, 0) / (cols - 1));
  const half = 1.96 * sd / Math.sqrt(cols);
  const sx = x0 + cols * (cell + gap) + 28, top = y0, bot = y0 + rows * (cell + gap) - gap;
  const y = (v: number) => bot - v * (bot - top);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((v) =>
    `<path d="M${sx - 4} ${f(y(v))} H${sx + 4}" stroke="${INK}" stroke-opacity="0.5" stroke-width="1"/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">
<rect width="${W}" height="${H}" fill="${PAPER}"/>
<g>${cells.join("")}</g>
<path d="M${sx} ${top} V${bot}" stroke="${INK}" stroke-opacity="0.5" stroke-width="1.1"/>
${ticks}
<path d="M${sx + 14} ${f(y(m + half))} V${f(y(m - half))} M${sx + 8} ${f(y(m + half))} H${sx + 20} M${sx + 8} ${f(y(m - half))} H${sx + 20}" stroke="${PETROL}" stroke-width="2" stroke-linecap="round"/>
<circle cx="${sx + 14}" cy="${f(y(m))}" r="5.2" fill="${PETROL}"/>
</svg>
`;
}
