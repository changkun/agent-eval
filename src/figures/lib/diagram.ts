// Architecture and flow diagrams: boxes placed on a grid of columns and rows, arrows
// between them, and dashed groups around some of them. A diagram gives a layout for a
// wide column and, where the wide one would squeeze its labels, another for a phone;
// each box is set at the width its cell gives it, so a label wraps instead of shrinking.
//
//   const spec: Spec = {
//     nodes: [{ id: "task", lines: [{ s: "任务", kind: "name" }, { s: "输入与成功标准" }], role: "plain" }, ...],
//     edges: [{ from: "task", to: "agent", label: "提示" }, ...],
//     groups: [{ label: "被测系统", ids: ["model", "harness"], role: "sut" }],
//     wide: { cols: 4, place: { task: [0, 0], agent: [1, 0, 2] } },   // [col, row, span?]
//     narrow: { cols: 2, place: { ... } },
//   };
//   render: (st, lang) => diagram(st, spec(lang), describe(st, lang))
//
// Arrows: two boxes in one row are joined straight across, two in one column straight
// down; otherwise the arrow leaves the side that faces the target and turns once in the
// gap between rows. `route: "below"` or `"above"` sends an arrow around the outside of
// the rows (a loop back to an earlier step); when a group frames the first row, the
// arrow above runs outside that frame. `route: "left"` or `"right"` sends it down a lane
// beside the grid, from the side of one box to the same side of another, for an arrow
// that would otherwise pass through the boxes between them; such an arrow has no label.
// An arrow's label sits on its longest segment, on a halo of the paper color; "\n" in
// a label breaks the line there.

import { arrowMarker, el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import type { State } from "bookkit/figures/types.ts";
import { box, boxHeight, measure, setLines, wrap, type Line, type Wrapped } from "./cards.ts";
import { clearOf, type Box as Area, type Obstacles } from "./charts.ts";
import { R } from "./roles.ts";

// How a box is drawn, by what it stands for (lib/roles.ts).
export type Role = "plain" | "sut" | "env" | "grader" | "human" | "data" | "ghost" | "emph";
const STYLE: Record<Role, { stroke: string; fill?: string; sw?: number; dash?: string }> = {
  plain: { stroke: C.ink3 },
  sut: { stroke: R.sut, fill: R.sutSoft, sw: 1.6 },
  env: { stroke: R.env, sw: 1.4 },
  grader: { stroke: R.grader, sw: 1.4 },
  human: { stroke: R.human, sw: 1.4 },
  data: { stroke: C.ink3, fill: C.panel },
  ghost: { stroke: C.ink3, dash: "4 3" },
  emph: { stroke: C.ink, sw: 2 },
};

export interface Node { id: string; lines: Line[]; role?: Role }
export interface Edge {
  from: string;
  to: string;
  label?: string;
  dashed?: boolean;
  color?: string; // default the neutral ink3
  both?: boolean; // arrowheads at both ends
  route?: "auto" | "below" | "above" | "left" | "right";
}
// clearEdges: move the label along the top edge, right of any arrow that crosses the
// frame there, so no arrow runs through it (a frame whose boxes all receive arrows from above).
export interface Group { label: string; ids: string[]; role?: Role; dashed?: boolean; clearEdges?: boolean }
// [col, row, span = 1]
export type Place = [number, number, number?];
export interface Layout { cols: number; place: Record<string, Place>; colGap?: number; rowGap?: number }
export interface Spec {
  nodes: Node[];
  edges: Edge[];
  groups?: Group[];
  wide: Layout;
  narrow?: Layout;
  // The narrowest column at which the wide layout is used (default 560 px).
  minWide?: number;
  // Rows of equal height (default true): boxes side by side line up top and bottom.
  equalRows?: boolean;
}

interface Box { x: number; y: number; w: number; h: number; set: Wrapped[]; node: Node }

const EDGE_C = C.ink3;
const GROUP_PAD = 9;
const LANE = 14; // room a lane beside the grid takes
const LABEL_SIZE = TYPE.small;

export function diagram<P>(st: State<P>, spec: Spec, label: string): string {
  const W = st.w;
  const layout = spec.narrow && W < (spec.minWide ?? 560) ? spec.narrow : spec.wide;
  const narrow = layout === spec.narrow;
  const colGap = layout.colGap ?? (narrow ? 18 : 28);
  const rowGap = layout.rowGap ?? (narrow ? 30 : 34);
  const grouped = new Set((spec.groups ?? []).flatMap((gr) => gr.ids));
  const hasGroups = (spec.groups ?? []).length > 0;
  const side = hasGroups ? GROUP_PAD + 2 : 1;
  const routes = spec.edges.map((e) => e.route ?? "auto");
  // A lane beside the grid takes this much room on its side; the lane runs outside any group frame.
  const sideL = side + (routes.includes("left") ? LANE : 0);
  const sideR = side + (routes.includes("right") ? LANE : 0);
  const laneOff = (hasGroups ? GROUP_PAD : 0) + LANE / 2;
  const lanes = { left: sideL - laneOff, right: W - sideR + laneOff };
  const colW = (W - sideL - sideR - (layout.cols - 1) * colGap) / layout.cols;
  const rows = Math.max(...Object.values(layout.place).map((p) => p[1])) + 1;

  // Set each box's lines at its cell's width; a row is as tall as its tallest box.
  const sets = new Map<string, { set: Wrapped[]; w: number; col: number; row: number }>();
  for (const n of spec.nodes) {
    const p = layout.place[n.id];
    if (!p) continue;
    const span = p[2] ?? 1;
    const w = span * colW + (span - 1) * colGap;
    sets.set(n.id, { set: setLines(n.lines, w - 16), w, col: p[0], row: p[1] });
  }
  const rowH = Array.from({ length: rows }, (_, r) =>
    Math.max(24, ...[...sets.values()].filter((s) => s.row === r).map((s) => boxHeight(s.set))));
  // Room above the first row for a group's label, and below the last for arrows that
  // run around the outside.
  // An arrow routed above runs 16 px over the first row and carries its label above it,
  // so the room above holds the label too. When a group frames a box of the first row,
  // the arrow runs above that frame instead of along it.
  // A frame around a first-row box puts its label 17 px above that row; 3 px more keep
  // the label's top inside the drawing.
  const firstRowFramed = (spec.groups ?? []).some((gr) => gr.ids.some((id) => layout.place[id]?.[1] === 0));
  const lift = routes.includes("above") && firstRowFramed ? 14 : 0;
  const top = (hasGroups ? 22 : 2) + (firstRowFramed ? 3 : 0) + (routes.includes("above") ? 34 : 0) + lift;
  const rowY: number[] = [];
  let y = top;
  for (let r = 0; r < rows; r++) { rowY.push(y); y += rowH[r] + rowGap; }
  let bottom = y - rowGap + (hasGroups ? GROUP_PAD + 2 : 2) + (routes.includes("below") ? 24 : 0);

  const boxes = new Map<string, Box>();
  for (const n of spec.nodes) {
    const s = sets.get(n.id);
    if (!s) continue;
    const x = sideL + s.col * (colW + colGap);
    const h = spec.equalRows === false ? boxHeight(s.set) : rowH[s.row];
    boxes.set(n.id, { x, y: rowY[s.row] + (rowH[s.row] - h) / 2, w: s.w, h, set: s.set, node: n });
  }

  const outerY = { below: bottom - 12, above: top - 16 - lift };
  const paths = spec.edges.map((e) => {
    const a = boxes.get(e.from), b = boxes.get(e.to);
    if (!a || !b) return null;
    const route = e.route ?? "auto";
    return route === "left" || route === "right" ? sidePath(a, b, route, lanes[route]) : path(a, b, route, outerY, grouped.has(e.from) || grouped.has(e.to));
  });
  // Where arrows cross the horizontal band from y0 to y1.
  const crossings = (y0: number, y1: number): number[] => paths.flatMap((pts) => {
    if (!pts) return [];
    const xs: number[] = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [p, q] = [pts[i], pts[i + 1]];
      const lo = Math.min(p[1], q[1]), hi = Math.max(p[1], q[1]);
      if (hi < y0 || lo > y1) continue;
      if (Math.abs(q[1] - p[1]) < 1) { xs.push(Math.min(p[0], q[0]), Math.max(p[0], q[0])); continue; }
      const ym = Math.min(Math.max((y0 + y1) / 2, lo), hi);
      xs.push(p[0] + ((ym - p[1]) * (q[0] - p[0])) / (q[1] - p[1]));
    }
    return xs;
  }).sort((u, v) => u - v);

  const groupOut: string[] = [];
  const boxOut: string[] = [];
  // What the arrows' labels keep clear of (edgeLabel): the boxes, the frames' edges and
  // label plates, and the arrows.
  const avoid: { boxes: Area[]; lines: Array<Array<[number, number]>> } = {
    boxes: [...boxes.values()].map((b) => ({ x0: b.x, y0: b.y, x1: b.x + b.w, y1: b.y + b.h })),
    lines: [],
  };
  // Groups first, under everything: a rounded dashed frame, its label on the top edge.
  for (const gr of spec.groups ?? []) {
    const bs = gr.ids.map((id) => boxes.get(id)).filter((b): b is Box => !!b);
    if (!bs.length) continue;
    const x1 = Math.min(...bs.map((b) => b.x)) - GROUP_PAD, x2 = Math.max(...bs.map((b) => b.x + b.w)) + GROUP_PAD;
    const y1 = Math.min(...bs.map((b) => b.y)) - GROUP_PAD - 8, y2 = Math.max(...bs.map((b) => b.y + b.h)) + GROUP_PAD;
    const st = STYLE[gr.role ?? "plain"];
    groupOut.push(el("rect", { x: x1, y: y1, width: x2 - x1, height: y2 - y1, rx: 10, fill: gr.role === "sut" ? R.sutSoft : "none", "fill-opacity": gr.role === "sut" ? 0.55 : undefined, stroke: st.stroke, "stroke-width": 1.1, "stroke-dasharray": gr.dashed === false ? undefined : "5 4" }));
    const lw = measure(gr.label, LABEL_SIZE, true) + 10;
    let lx = x1 + 10;
    if (gr.clearEdges) {
      for (const cx of crossings(y1 - 8, y1 + 7)) if (cx > lx - 5 && cx < lx + lw + 5) lx = cx + 6;
      if (lx + lw > x2 - 4) lx = x1 + 10;
    }
    groupOut.push(el("rect", { x: lx, y: y1 - 8, width: lw, height: 15, rx: 3, fill: C.paper }));
    avoid.lines.push([[x1, y1], [x2, y1], [x2, y2], [x1, y2], [x1, y1]]);
    avoid.boxes.push({ x0: lx, y0: y1 - 8, x1: lx + lw, y1: y1 + 7 });
    groupOut.push(text(lx + 5, y1 + 3.5, gr.label, { "font-size": LABEL_SIZE, class: "fig-t-strong", fill: st.stroke === C.ink3 ? C.ink2 : st.stroke }));
  }

  // Arrowheads, one marker per color used.
  const colors = new Map<string, string>();
  const key = (c: string) => { if (!colors.has(c)) colors.set(c, `${st.uid}-a${colors.size}`); return colors.get(c)!; };
  const edgeOut: string[] = [];
  const labelsOut: string[] = [];
  spec.edges.forEach((e, i) => {
    const pts = paths[i];
    if (!pts) return;
    const color = e.color ?? EDGE_C;
    const mk = key(color);
    const route = e.route ?? "auto";
    const d = "M" + pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join("L");
    edgeOut.push(el("path", {
      d, fill: "none", stroke: color, "stroke-width": 1.3, "stroke-dasharray": e.dashed ? "5 4" : undefined,
      "marker-end": `url(#${mk})`, "marker-start": e.both ? `url(#${mk})` : undefined, "stroke-linejoin": "round",
    }));
  });
  spec.edges.forEach((e, i) => {
    const pts = paths[i];
    if (!pts || !e.label || e.route === "left" || e.route === "right") return;
    const color = e.color ?? EDGE_C;
    const others = paths.filter((q, j): q is Pt[] => j !== i && !!q).map((q) => q.map(([x, y]): [number, number] => [x, y]));
    const lab = edgeLabel(pts, e.label, color === EDGE_C ? undefined : color, { boxes: avoid.boxes, lines: [...avoid.lines, ...others] });
    labelsOut.push(lab.svg);
    avoid.boxes.push(...lab.boxes);
  });
  const defs = el("defs", {}, ...[...colors.entries()].map(([c, id]) => arrowMarker(id, c)));

  for (const b of boxes.values()) {
    const s = STYLE[b.node.role ?? "plain"];
    let svgBox = box(b.x, b.y, b.w, b.h, b.set, { stroke: s.stroke, fill: s.fill ?? C.paper, sw: s.sw, valign: "middle" });
    if (s.dash) svgBox = svgBox.replace("<rect ", `<rect stroke-dasharray="${s.dash}" `);
    boxOut.push(svgBox);
  }
  bottom = Math.max(bottom, ...[...boxes.values()].map((b) => b.y + b.h + 2));
  return svg(W, Math.ceil(bottom), label, defs, g({}, ...groupOut), g({}, ...edgeOut), g({}, ...boxOut), g({}, ...labelsOut));
}

type Pt = [number, number];
const GAP_OUT = 2; // the arrow stops this far from the box it points at

function path(a: Box, b: Box, route: string, outer: { below: number; above: number }, _grouped: boolean): Pt[] {
  const acx = a.x + a.w / 2, bcx = b.x + b.w / 2;
  if (route === "below" || route === "above") {
    const yo = route === "below" ? outer.below : outer.above;
    const ya = route === "below" ? a.y + a.h : a.y, yb = route === "below" ? b.y + b.h + GAP_OUT : b.y - GAP_OUT;
    // Leave and enter off-centre, so a loop does not cover a straight arrow between the same boxes.
    const xa = acx + (bcx < acx ? -a.w / 4 : a.w / 4), xb = bcx + (acx < bcx ? -b.w / 4 : b.w / 4);
    return [[xa, ya], [xa, yo], [xb, yo], [xb, yb]];
  }
  const sameRow = a.y < b.y + b.h && b.y < a.y + a.h;
  const ox1 = Math.max(a.x, b.x), ox2 = Math.min(a.x + a.w, b.x + b.w);
  if (sameRow) {
    const yy = (Math.max(a.y, b.y) + Math.min(a.y + a.h, b.y + b.h)) / 2;
    return bcx > acx ? [[a.x + a.w, yy], [b.x - GAP_OUT, yy]] : [[a.x, yy], [b.x + b.w + GAP_OUT, yy]];
  }
  if (ox2 - ox1 > 16) {
    const xx = (ox1 + ox2) / 2;
    return b.y > a.y ? [[xx, a.y + a.h], [xx, b.y - GAP_OUT]] : [[xx, a.y], [xx, b.y + b.h + GAP_OUT]];
  }
  // One turn in the gap between the rows: down (or up) out of the source, across, into the target.
  const down = b.y > a.y;
  const y1 = down ? a.y + a.h : a.y, y2 = down ? b.y - GAP_OUT : b.y + b.h + GAP_OUT;
  const mid = down ? (a.y + a.h + b.y) / 2 : (b.y + b.h + a.y) / 2;
  return [[acx, y1], [acx, mid], [bcx, mid], [bcx, y2]];
}

// Out of the side of a, along the lane at x, into the same side of b, both at mid height.
function sidePath(a: Box, b: Box, route: "left" | "right", x: number): Pt[] {
  const ya = a.y + a.h / 2, yb = b.y + b.h / 2;
  return route === "left"
    ? [[a.x, ya], [x, ya], [x, yb], [b.x - GAP_OUT, yb]]
    : [[a.x + a.w, ya], [x, ya], [x, yb], [b.x + b.w + GAP_OUT, yb]];
}

function edgeLabel(pts: Pt[], s: string, color: string | undefined, avoid: Obstacles): { svg: string; boxes: Area[] } {
  // The longest segment carries the label: across its middle when it is horizontal,
  // beside it when it is vertical. Where the middle would put it on a box, a frame's
  // edge or another arrow, it slides along the segment to the nearest clear place.
  let best = 0, len = -1;
  for (let i = 0; i < pts.length - 1; i++) {
    const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    if (l > len) { len = l; best = i; }
  }
  const [p, q] = [pts[best], pts[best + 1]];
  const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
  const horizontal = Math.abs(q[1] - p[1]) < 1;
  const a: Record<string, string | number> = { "font-size": LABEL_SIZE, class: "fig-t-muted fig-t-halo" };
  if (color) { a.fill = color; a.class = "fig-t-halo"; }
  // A "\n" in a label is a line break of its own, for a label that must stack on a
  // short arrow (two words over a gap between columns).
  const parts = s.split("\n");
  const lines = horizontal
    ? parts.flatMap((part) => wrap(part, Math.max(60, len - 10), LABEL_SIZE))
    : parts.flatMap((part) => wrap(part, 120, LABEL_SIZE));
  const ws = lines.map((ln) => measure(ln, LABEL_SIZE));
  // Line i's baseline and box for the label shifted by d along the segment.
  const place = (d: number) => lines.map((ln, i) => {
    if (horizontal) {
      const x = mx + d, y = my - 5 - (lines.length - 1 - i) * 13;
      return { x, y, b: { x0: x - ws[i] / 2, y0: y - LABEL_SIZE * 0.9, x1: x + ws[i] / 2, y1: y + LABEL_SIZE * 0.25 } };
    }
    const x = mx + 6, y = my + d + 4 + (i - (lines.length - 1) / 2) * 13;
    return { x, y, b: { x0: x, y0: y - LABEL_SIZE * 0.9, x1: x + ws[i], y1: y + LABEL_SIZE * 0.25 } };
  });
  const clear = (d: number) => place(d).every((l) => clearOf(l.b, avoid, 0));
  const room = Math.max(0, len / 2 - (horizontal ? Math.max(...ws) / 2 : lines.length * 6.5) - 4);
  let d = 0;
  if (!clear(0)) {
    for (let k = 3; k <= room; k += 3) {
      if (clear(k)) { d = k; break; }
      if (clear(-k)) { d = -k; break; }
    }
  }
  const at = place(d);
  return {
    svg: at.map((l, i) => text(l.x, l.y, lines[i], { ...a, "text-anchor": horizontal ? "middle" : "start" })).join(""),
    boxes: at.map((l) => l.b),
  };
}
