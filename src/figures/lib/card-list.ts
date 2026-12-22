// A filterable list drawn as cards, shared by the catalogues of appendix D
// (app-d-catalogue.ts) and appendix E (app-e-catalogue.ts): a count line, then one card per
// entry in one column below 560 px and two above, or a dashed box when nothing matches.
// A figure builds each card's lines; this module sets them.
//
// The cards are SVG text, set as links where they point into the book; the root is a
// group, not an image, so a screen reader reaches the links.

import { el, esc, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { measure, wrap } from "./cards.ts";

// Layout. One viewBox unit is one CSS pixel at the rendered width.
export const GAP = 10, PAD = 10, RADIUS = 6, HEAD = 26;
export const SIZE = { name: TYPE.label, role: TYPE.body, meta: TYPE.small } as const;
const LH = { name: 18, role: 17, meta: 15 } as const;

// glue: the run stays on the line of the run before it.
export interface Run { s: string; href?: string; glue?: boolean }
export interface CardLine { kind: "name" | "role" | "meta"; runs: Run[]; tag?: string }

// The meta line with the section links: flowed run by run, broken only between runs.
// A separator (、, a semicolon or a comma) stays with the link before it, so no line
// starts with one.
export function flow(runs: Run[], inner: number): Run[][] {
  const units: Run[][] = [];
  for (const r of runs) {
    if (units.length && (r.glue || (!r.href && /^[、,；;]/.test(r.s)))) units[units.length - 1].push(r);
    else units.push([r]);
  }
  const lines: Run[][] = [[]];
  let x = 0;
  for (const u of units) {
    const w = u.reduce((s, r) => s + measure(r.s, SIZE.meta), 0);
    if (x > 0 && x + w > inner) { lines.push([]); x = 0; }
    lines[lines.length - 1].push(...u);
    x += w;
  }
  return lines;
}

const lineHeight = (ls: CardLine[]) => ls.reduce((h, l) => h + LH[l.kind], 0) + (ls.some((l) => l.kind === "role") ? 3 : 0);

function drawCard(x: number, y: number, w: number, h: number, ls: CardLine[]): string {
  const parts: string[] = [el("rect", { x: x + 0.5, y: y + 0.5, width: w - 1, height: h - 1, rx: RADIUS, fill: "none", stroke: C.rule })];
  let cy = y + PAD;
  let afterName = false;
  for (const l of ls) {
    if (l.kind !== "name" && !afterName) { cy += 3; afterName = true; }
    cy += LH[l.kind];
    const base = cy - (LH[l.kind] - SIZE[l.kind]) / 2 - 2;
    const cls = l.kind === "name" ? "fig-t-strong" : undefined;
    const fillC = l.kind === "meta" ? C.ink2 : C.ink;
    // One text per line; a link is an <a> around a tspan, so the browser sets the runs
    // side by side and no estimated width opens a gap between them.
    const body = l.runs.map((r) => r.href
      ? el("a", { href: `@@ROOT@@${r.href}` }, el("tspan", { fill: "var(--accent)", style: "text-decoration: underline" }, esc(r.s)))
      : esc(r.s)).join("");
    parts.push(el("text", { x: x + PAD, y: base, "font-size": SIZE[l.kind], class: cls, fill: fillC }, body));
    if (l.tag) parts.push(text(x + w - PAD, base, l.tag, { "font-size": SIZE.meta, "text-anchor": "end", fill: C.ink3 }));
  }
  return el("g", {}, ...parts);
}

// The whole figure at width w: head is the count line, cards(inner) gives each matching
// entry's lines for a text width of inner, empty is the box's message and hint when
// nothing matches, and label is the figure's accessible description.
export function cardList(w: number, head: string, cards: (inner: number) => CardLine[][], empty: [string, string], label: string): string {
  const cols = w >= 560 ? 2 : 1;
  const cw = (w - GAP * (cols - 1)) / cols;
  const inner = cw - 2 * PAD;
  const all = cards(inner);
  const parts: string[] = [text(0, 16, head, { "font-size": TYPE.body, class: "fig-t-strong", fill: C.ink })];
  let y = HEAD;
  if (!all.length) {
    const lines = [...wrap(empty[0], w - 2 * PAD, TYPE.body), ...wrap(empty[1], w - 2 * PAD, TYPE.small)];
    const h = PAD * 2 + lines.length * 17;
    parts.push(el("rect", { x: 0.5, y: y + 0.5, width: w - 1, height: h - 1, rx: RADIUS, fill: "none", stroke: C.rule, "stroke-dasharray": "4 3" }));
    lines.forEach((s, i) => parts.push(text(PAD, y + PAD + 13 + i * 17, s, { "font-size": i === 0 ? TYPE.body : TYPE.small, fill: i === 0 ? C.ink : C.ink2 })));
    y += h;
  }
  for (let i = 0; i < all.length; i += cols) {
    const row = all.slice(i, i + cols);
    const h = Math.max(...row.map(lineHeight)) + 2 * PAD;
    row.forEach((ls, k) => parts.push(drawCard(k * (cw + GAP), y, cw, h, ls)));
    y += h + GAP;
  }
  const height = Math.ceil(all.length ? y - GAP : y);
  return `<svg class="fig-svg" viewBox="0 0 ${w} ${height}" role="group" aria-label="${esc(label)}" xmlns="http://www.w3.org/2000/svg">${parts.join("")}</svg>`;
}
