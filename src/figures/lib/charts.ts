// Charts the statistics of this book come back to, so they look the same in every
// chapter: an interval per row on a shared scale (forest), and a result matrix of
// tasks by trials or items by systems (matrix). Both are built from the engine's
// plotting pieces (bookkit/figures/lib: rows, axis, scale) and the roles of
// lib/roles.ts. A chart that needs something else draws it with those pieces directly.

import { axis } from "bookkit/figures/lib/axis.ts";
import type { Frame } from "bookkit/figures/lib/plot.ts";
import { rows, type Rows } from "bookkit/figures/lib/rows.ts";
import { linear, type Scale } from "bookkit/figures/lib/scale.ts";
import { el, g, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { measure } from "./cards.ts";
import { numWidth } from "./intervals.ts";
import { R } from "./roles.ts";

export interface IntervalRow {
  label: string;
  est: number;
  lo: number;
  hi: number;
  color?: string; // default the sut color
  note?: string; // a number or word in the right gutter (wide) or after the name (narrow)
  strong?: boolean; // the row the figure is about
  hollow?: boolean; // an estimate drawn as a ring: a second kind of the same mark
}

export interface ForestOpts {
  w: number;
  top: number;
  domain: [number, number];
  xTitle?: string;
  format?: (v: number) => string;
  ref?: { at: number; label?: string }; // a dashed reference line (zero difference, a threshold), its label above the rows
  gutter?: number; // left gutter for names, wide layout
  noteGutter?: number;
  rowH?: number;
}

// The box a label takes, for lines to stop short of: text with its baseline at y, of
// `size` px, anchored at x by its start, middle or end. The width allows for tabular
// digits (numWidth) and for the Latin letters wider than that estimate (%, M, W and the
// capitals, measured in the book's font), so a box is never narrower than the label it
// stands for.
export interface Box { x0: number; y0: number; x1: number; y1: number }
function wideExtra(s: string, size: number): number {
  let e = 0;
  for (const ch of s) e += ch === "%" ? 3.7 : /[MWmw@]/.test(ch) ? 2.8 : /[A-Z]/.test(ch) ? 1.1 : 0;
  return (e * size) / 11;
}
export function textBox(x: number, y: number, s: string, size: number = TYPE.small, anchor: "start" | "middle" | "end" = "start"): Box {
  const w = numWidth(s, size) + wideExtra(s, size);
  const x0 = anchor === "start" ? x : anchor === "end" ? x - w : x - w / 2;
  return { x0, y0: y - size * 0.9, x1: x0 + w, y1: y + size * 0.25 };
}

// Straight lines that stop short of label boxes: each segment [x1, y1, x2, y2] that runs
// through a box is cut there and `pad` px beyond on each side, and a piece shorter than
// `minLen` is dropped. A gridline never crosses a digit, a symbol or a value label, so the
// gridlines (and reference lines) of a chart whose value labels move with its
// parameters go through this, with the boxes of those labels.
export function gapLines(segs: Array<[number, number, number, number]>, boxes: Box[], attrs: Record<string, string | number>, pad = 3, minLen = 6): string[] {
  const out: string[] = [];
  for (const [x1, y1, x2, y2] of segs) {
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
    // The parameter intervals the segment spends inside each padded box (Liang-Barsky).
    const cuts: Array<[number, number]> = [];
    for (const b of boxes) {
      let t0 = 0, t1 = 1;
      const clip = (p: number, q: number) => {
        if (p === 0) return q >= 0;
        const u = q / p;
        if (p < 0) { if (u > t1) return false; if (u > t0) t0 = u; } else { if (u < t0) return false; if (u < t1) t1 = u; }
        return true;
      };
      // Only a segment that runs through the box itself is cut, and then `pad` px wider on
      // each side; one that passes beside the box stays whole.
      if (clip(-dx, x1 - b.x0) && clip(dx, b.x1 - x1) && clip(-dy, y1 - b.y0) && clip(dy, b.y1 - y1) && t1 > t0) cuts.push([t0 - pad / len, t1 + pad / len]);
    }
    cuts.sort((a, b) => a[0] - b[0]);
    let t = 0;
    const piece = (a: number, b: number) => {
      if ((b - a) * len < minLen) return;
      out.push(el("line", { x1: x1 + a * dx, y1: y1 + a * dy, x2: x1 + b * dx, y2: y1 + b * dy, ...attrs }));
    };
    for (const [a, b] of cuts) { if (a > t) piece(t, a); t = Math.max(t, b); }
    if (t < 1) piece(t, 1);
  }
  return out;
}

// gapLines() for a polyline (a curve given as points): the pieces of the curve outside
// the label boxes, each cut `pad` px wider than the box, as point lists (for linePath).
// A curve that runs through no box comes back as one piece. Used for thin curves that a label may
// sit across (contour lines), never for the marks a figure is about.
export function gapPolyline(pts: Array<[number, number]>, boxes: Box[], pad = 3): Array<Array<[number, number]>> {
  const pieces: Array<Array<[number, number]>> = [];
  let cur: Array<[number, number]> = [];
  for (let i = 1; i < pts.length; i++) {
    const [x1, y1] = pts[i - 1], [x2, y2] = pts[i];
    const dx = x2 - x1, dy = y2 - y1;
    const cuts: Array<[number, number]> = [];
    for (const b of boxes) {
      const g = { x0: b.x0 - pad, y0: b.y0 - pad, x1: b.x1 + pad, y1: b.y1 + pad };
      let t0 = 0, t1 = 1;
      const clip = (p: number, q: number) => {
        if (p === 0) return q >= 0;
        const u = q / p;
        if (p < 0) { if (u > t1) return false; if (u > t0) t0 = u; } else { if (u < t0) return false; if (u < t1) t1 = u; }
        return true;
      };
      if (clip(-dx, x1 - g.x0) && clip(dx, g.x1 - x1) && clip(-dy, y1 - g.y0) && clip(dy, g.y1 - y1) && t1 > t0) cuts.push([t0, t1]);
    }
    cuts.sort((a, b) => a[0] - b[0]);
    const at = (t: number): [number, number] => [x1 + t * dx, y1 + t * dy];
    let t = 0;
    for (const [a, b] of cuts) {
      if (a > t) { if (!cur.length) cur.push(at(t)); cur.push(at(a)); }
      if (b > t) { if (cur.length > 1) pieces.push(cur); cur = []; t = b; }
    }
    if (t < 1) { if (!cur.length) cur.push(at(t)); cur.push([x2, y2]); }
  }
  if (cur.length > 1) pieces.push(cur);
  return pieces;
}

// Whether segment (x1, y1)-(x2, y2) passes through box b (Liang-Barsky).
function segHits(x1: number, y1: number, x2: number, y2: number, b: Box): boolean {
  let t0 = 0, t1 = 1;
  const dx = x2 - x1, dy = y2 - y1;
  const clip = (p: number, q: number) => {
    if (p === 0) return q >= 0;
    const u = q / p;
    if (p < 0) { if (u > t1) return false; if (u > t0) t0 = u; } else { if (u < t0) return false; if (u < t1) t1 = u; }
    return true;
  };
  return clip(-dx, x1 - b.x0) && clip(dx, b.x1 - x1) && clip(-dy, y1 - b.y0) && clip(dy, b.y1 - y1) && t1 >= t0;
}

// What a label must keep clear of: boxes (other labels, bars, markers), polylines (curves,
// reference lines; a straight line is a polyline of two points) and dots [cx, cy, r].
// Areas are closed polygons (filled bands): a label may touch neither their outline nor
// their inside.
export interface Obstacles { boxes?: Box[]; lines?: Array<Array<[number, number]>>; dots?: Array<[number, number, number]>; areas?: Array<Array<[number, number]>> }

function inside(px: number, py: number, poly: Array<[number, number]>): boolean {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

// How much box b0 (grown by margin) runs into the obstacles: boxes, dots and line segments.
export function hits(b0: Box, o: Obstacles, margin = 1.5): number {
  const b = { x0: b0.x0 - margin, y0: b0.y0 - margin, x1: b0.x1 + margin, y1: b0.y1 + margin };
  // Another label or a box weighs most, a dot next, a line segment least.
  let n = 10 * (o.boxes ?? []).filter((a) => b.x0 < a.x1 && b.x1 > a.x0 && b.y0 < a.y1 && b.y1 > a.y0).length;
  n += 3 * (o.dots ?? []).filter(([cx, cy, r]) => Math.hypot(Math.max(b.x0, Math.min(cx, b.x1)) - cx, Math.max(b.y0, Math.min(cy, b.y1)) - cy) < r).length;
  for (const pl of o.lines ?? []) {
    for (let i = 1; i < pl.length; i++) if (segHits(pl[i - 1][0], pl[i - 1][1], pl[i][0], pl[i][1], b)) n++;
  }
  for (const pg of o.areas ?? []) {
    let hit = inside((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, pg);
    for (let i = 0; !hit && i < pg.length; i++) {
      const [p, q] = [pg[i], pg[(i + 1) % pg.length]];
      hit = segHits(p[0], p[1], q[0], q[1], b);
    }
    if (hit) n += 3;
  }
  return n;
}

export function clearOf(b0: Box, o: Obstacles, margin = 1.5): boolean {
  return hits(b0, o, margin) === 0;
}

// The first of the candidate places [x, y, anchor] where a label of `size` px is clear of
// the obstacles and inside `within` (when given). A figure lists its candidates in the
// order it prefers them, the place it used before first. When none is clear, the place
// inside `within` that runs into the fewest obstacles; null when no place is inside.
export type Spot = [number, number, "start" | "middle" | "end"];
export function placeLabel(s: string, size: number, spots: Spot[], o: Obstacles, within?: Box): Spot | null {
  let best: Spot | null = null, fewest = Infinity;
  for (const sp of spots) {
    const b = textBox(sp[0], sp[1], s, size, sp[2]);
    if (within && (b.x0 < within.x0 || b.x1 > within.x1 || b.y0 < within.y0 || b.y1 > within.y1)) continue;
    const n = hits(b, o);
    if (n === 0) return sp;
    if (n < fewest) { fewest = n; best = sp; }
  }
  return best;
}

// A leader from the edge of a mark (cx, cy, radius r) to 2 px short of the nearest point
// of label box b.
export function leaderTo(b: Box, [cx, cy, r]: [number, number, number]): Array<[number, number]> {
  const px = Math.max(b.x0, Math.min(cx, b.x1)), py = Math.max(b.y0, Math.min(cy, b.y1));
  const d = Math.hypot(px - cx, py - cy) || 1;
  return [[cx + ((px - cx) * r) / d, cy + ((py - cy) * r) / d], [px - ((px - cx) * 2) / d, py - ((py - cy) * 2) / d]];
}

// placeLabel() for the label of one mark: the `near` places first, then the `far` ones,
// in order, each joined to the mark by a thin leader that runs through no other label.
// Returns the place and its leader (null for a near place); when nothing is clear, the
// near place with the fewest obstacles, without a leader.
export function placeLabelLed(s: string, size: number, near: Spot[], far: Spot[], o: Obstacles, mark: [number, number, number], within?: Box): { at: Spot; leader: Array<[number, number]> | null } | null {
  const at = placeLabel(s, size, near, o, within);
  if (at && clearOf(textBox(at[0], at[1], s, size, at[2]), o)) return { at, leader: null };
  for (const sp of far) {
    const b = textBox(sp[0], sp[1], s, size, sp[2]);
    if (within && (b.x0 < within.x0 || b.x1 > within.x1 || b.y0 < within.y0 || b.y1 > within.y1)) continue;
    if (!clearOf(b, o)) continue;
    const ld = leaderTo(b, mark);
    if ((o.boxes ?? []).some((ob) => !clearOf(ob, { lines: [ld] }, 0))) continue;
    return { at: sp, leader: ld };
  }
  return at ? { at, leader: null } : null;
}

// placeLabel() with two kinds of obstacles: `hard` ones (marks, other labels) a label
// never sits on, and `soft` ones (reference lines) that the figure stops short of the
// label when it has to (gapLines). A place clear of both comes first; then a place clear
// of the hard ones; else the place that runs into the fewest obstacles of either kind.
export function placeLabelSoft(s: string, size: number, spots: Spot[], hard: Obstacles, soft: Obstacles, within?: Box): Spot | null {
  const both: Obstacles = { boxes: [...(hard.boxes ?? []), ...(soft.boxes ?? [])], lines: [...(hard.lines ?? []), ...(soft.lines ?? [])], dots: [...(hard.dots ?? []), ...(soft.dots ?? [])], areas: [...(hard.areas ?? []), ...(soft.areas ?? [])] };
  const at = placeLabel(s, size, spots, both, within);
  if (at && clearOf(textBox(at[0], at[1], s, size, at[2]), both)) return at;
  const hardOnly = placeLabel(s, size, spots, hard, within);
  if (hardOnly && clearOf(textBox(hardOnly[0], hardOnly[1], s, size, hardOnly[2]), hard)) return hardOnly;
  return at;
}

// The gridlines an axis would draw (same ticks or count), stopped short of label boxes.
// Draw the axis itself with grid: false. A bottom axis's gridlines are vertical over
// the y range `span`, a left axis's horizontal over the x range `span`.
export function axisGrid(scale: Scale, orient: "bottom" | "left", span: [number, number], o: { ticks?: number[]; count?: number }, boxes: Box[] = []): string[] {
  const ticks = o.ticks ?? scale.ticks(o.count ?? 5);
  const segs = ticks.map((v): [number, number, number, number] => {
    const p = scale(v);
    return orient === "bottom" ? [p, span[0], p, span[1]] : [span[0], p, span[1], p];
  });
  return gapLines(segs, boxes, { stroke: C.grid, "stroke-width": 1 });
}

// frameAxes() (bookkit lib/plot.ts) with its gridlines stopped short of label boxes. With
// no boxes the markup draws the same pixels: each axis, then its gridlines over it.
export function frameAxesGap(f: Frame, o: { xTitle?: string; yTitle?: string; xTicks?: boolean; yCount?: number; xFormat?: (v: number) => string; yFormat?: (v: number) => string }, boxes: Box[] = []): string {
  const yCount = o.yCount ?? 4, xCount = f.w < 480 ? 4 : 5;
  return g({},
    axis({ scale: f.y, orient: "left", at: f.left, span: [f.left, f.right], grid: false, title: o.yTitle, count: yCount, format: o.yFormat }),
    ...axisGrid(f.y, "left", [f.left, f.right], { count: yCount }, boxes),
    o.xTicks === false
      ? el("line", { x1: f.left, x2: f.right, y1: f.bottom, y2: f.bottom, stroke: C.rule })
      : g({},
        axis({ scale: f.x, orient: "bottom", at: f.bottom, span: [f.top, f.bottom], grid: false, title: o.xTitle, count: xCount, format: o.xFormat }),
        ...axisGrid(f.x, "bottom", [f.top, f.bottom], { count: xCount }, boxes)),
  );
}

// Vertical lines across the rows of a rows layout, one per pixel position in `xs`,
// down to `bottom`. Wide, the names sit in the left gutter and each line runs once from
// the top of the rows. Narrow, each row's name sits above its marks, so a line over
// the whole span would run through every name; there each line is drawn in one segment
// per row, from just under the row's name, through the band of its marks, to just
// above the next row's name. Gridlines and reference lines of a chart drawn on a rows
// layout go through this, so no name is crossed at phone width. Lines also stop short
// of the label boxes in `boxes` (value labels among the marks).
export function rowLines(lay: Rows, xs: number[], attrs: Record<string, string | number>, bottom = lay.bottom, boxes: Box[] = []): string[] {
  const n = Math.round((lay.bottom - lay.top) / lay.rowH);
  const segs: Array<[number, number, number, number]> = [];
  for (const px of xs) {
    if (!lay.narrow) { segs.push([px, lay.top, px, bottom]); continue; }
    for (let i = 0; i < n; i++) segs.push([px, lay.cy(i) - 10, px, i + 1 < n ? lay.cy(i + 1) - 25 : bottom]);
  }
  if (!boxes.length) return segs.map(([x1, y1, x2, y2]) => el("line", { x1, x2, y1, y2, ...attrs }));
  return gapLines(segs, boxes, attrs);
}

// The gridlines of a bottom axis on a rows layout, through rowLines. Pass the same
// ticks or count as the axis, and draw the axis itself with grid: false.
export function rowGrid(lay: Rows, scale: Scale, o: { ticks?: number[]; count?: number }, bottom = lay.bottom, boxes: Box[] = []): string[] {
  const ticks = o.ticks ?? scale.ticks(o.count ?? 5);
  return rowLines(lay, ticks.map((v) => scale(v)), { stroke: C.grid, "stroke-width": 1 }, bottom, boxes);
}

// One row per estimate: a dot on a whisker from lo to hi. Returns the markup and the y
// where the axis ends, so a figure can put a readout under it. The band of a strong row
// is drawn first, so the gridlines and the reference line show through the row the
// figure is about; at phone width both are drawn per row (rowLines).
export function forest(items: IntervalRow[], o: ForestOpts): { svg: string; end: number } {
  const lay = rows({ w: o.w, top: o.top, n: items.length, gutter: o.gutter, noteGutter: o.noteGutter ?? (items.some((r) => r.note) ? 64 : 22), rowH: o.rowH });
  const x = linear(o.domain, [lay.left, lay.right]);
  const out: string[] = [];
  items.forEach((it, i) => { if (it.strong) out.push(lay.highlight(i)); });
  const count = lay.narrow ? 4 : 6;
  out.push(...rowGrid(lay, x, { count }, lay.bottom + 4));
  out.push(axis({ scale: x, orient: "bottom", at: lay.bottom + 4, span: [lay.top, lay.bottom + 4], grid: false, title: o.xTitle, count, format: o.format }));
  if (o.ref) {
    const px = x(o.ref.at);
    out.push(...rowLines(lay, [px], { stroke: C.ink3, "stroke-width": 1.2, "stroke-dasharray": "4 3" }, lay.bottom + 4));
    // The line's label goes above the rows, centred over the line and kept inside the
    // figure: inside the plot it would sit on the first row's name at phone width, or
    // under the band of a highlighted first row. Leave about 20 px above `top` for it.
    if (o.ref.label) {
      const lw = measure(o.ref.label, TYPE.small);
      const lx = Math.min(Math.max(px, lay.left + lw / 2), o.w - 4 - lw / 2);
      out.push(text(lx, lay.top - 8, o.ref.label, { "font-size": TYPE.small, "text-anchor": "middle", class: "fig-t-muted" }));
    }
  }
  items.forEach((it, i) => {
    const cy = lay.cy(i), color = it.color ?? R.sut;
    out.push(lay.label(i, it.label, { note: it.note, strong: it.strong }));
    const x1 = x(Math.max(o.domain[0], it.lo)), x2 = x(Math.min(o.domain[1], it.hi));
    out.push(el("line", { x1, x2, y1: cy, y2: cy, stroke: color, "stroke-width": 2.2, "stroke-linecap": "round" }));
    out.push(el("line", { x1, x2: x1, y1: cy - 5, y2: cy + 5, stroke: color, "stroke-width": 1.6 }));
    out.push(el("line", { x1: x2, x2, y1: cy - 5, y2: cy + 5, stroke: color, "stroke-width": 1.6 }));
    out.push(el("circle", { cx: x(it.est), cy, r: 4.6, fill: it.hollow ? C.paper : color, stroke: it.hollow ? color : C.paper, "stroke-width": it.hollow ? 2 : 1.5 }));
  });
  // The axis title sits about 34 px under the axis line.
  return { svg: g({}, ...out), end: lay.bottom + 4 + (o.xTitle ? 40 : 22) };
}

export interface MatrixOpts {
  x: number;
  y: number;
  w: number; // the room the cells may take
  rows: number;
  cols: number;
  // 1 success, 0 failure, null not run (drawn as a dot), -1 a harmful outcome (a cross).
  value(r: number, c: number): number | null;
  cell?: number; // the largest cell side (default 14)
  gap?: number;
  color?: string;
  mark?(r: number, c: number): boolean; // cells ringed in the mark color
}

// A grid of small cells: filled for a success, outlined for a failure. Returns the
// markup and the grid's size, so labels can be placed against it.
export function matrix(o: MatrixOpts): { svg: string; width: number; height: number; cell: number; step: number } {
  const gap = o.gap ?? 3;
  const cell = Math.max(5, Math.min(o.cell ?? 14, (o.w - (o.cols - 1) * gap) / o.cols));
  const step = cell + gap;
  const color = o.color ?? R.sut;
  const out: string[] = [];
  for (let r = 0; r < o.rows; r++) for (let c = 0; c < o.cols; c++) {
    const v = o.value(r, c), x = o.x + c * step, y = o.y + r * step;
    if (v === null) out.push(el("circle", { cx: x + cell / 2, cy: y + cell / 2, r: 1.2, fill: C.ink3 }));
    else if (v === 1) out.push(el("rect", { x, y, width: cell, height: cell, rx: Math.min(2, cell / 5), fill: color }));
    else if (v === -1) out.push(el("path", { d: `M${x + 2},${y + 2}L${x + cell - 2},${y + cell - 2}M${x + cell - 2},${y + 2}L${x + 2},${y + cell - 2}`, stroke: R.fail, "stroke-width": 1.6, "stroke-linecap": "round" }));
    else out.push(el("rect", { x: x + 0.6, y: y + 0.6, width: cell - 1.2, height: cell - 1.2, rx: Math.min(2, cell / 5), fill: "none", stroke: C.ink3, "stroke-width": 1 }));
    if (o.mark?.(r, c)) out.push(el("rect", { x: x - 2, y: y - 2, width: cell + 4, height: cell + 4, rx: 3, fill: "none", stroke: R.mark, "stroke-width": 1.6 }));
  }
  return { svg: g({}, ...out), width: o.cols * step - gap, height: o.rows * step - gap, cell, step };
}
