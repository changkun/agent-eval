// The life of a task: where it comes from, how it is written down, who checks it, how a
// pilot run tests it, and what the result decides (keep, fix, drop). A kept task joins a
// versioned task set; tasks retire from the set and new ones come in from the sources.
// A fixed task goes back to its specification and through review again.
//
// Wide: the six stages in one row; the loop back to the specification runs above the
// row, the loop from the task set back to the sources runs below it, and a dropped task
// leaves the decision downwards. Narrow: the stages in one column; the fix loop runs
// down the left margin, the rotation loop down the right, and the dropped task sits
// beside the decision.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { box, boxHeight, markers, minBoxWidth, setLines, type Line, type Wrapped } from "./lib/cards.ts";
import { R } from "./lib/roles.ts";

const labels = {
  zh: {
    source: "来源", sourceNote: "生产失败、缺陷跟踪、专家编写、已有基准、生成",
    spec: "规格", specNote: "指令、初始状态、成功条件、禁令、参考解",
    review: "复核", reviewNote: "两人各自判定成败；参考解与空操作交给评分器",
    pilot: "试测", pilotNote: "一强一弱两个被测系统，每个任务几次试验",
    decide: "判定", decideNote: "读失败与全成功的轨迹",
    set: "任务集", setNote: "带版本号：公开集、私有保留集",
    drop: "删除", dropNote: "记下原因",
    keep: "保留", fix: "修改后重新复核", rotate: "退役、轮换，补入新任务",
    describe: "一个任务的一生：从来源取材，写成规格，经人复核，试测之后判定保留、修改或删除；修改过的任务回到规格重新复核，保留的任务进入带版本号的任务集，任务集里的任务定期退役，由来源补入新任务。",
  },
  en: {
    source: "Source", sourceNote: "production failures, bug trackers, experts, existing benchmarks, generation",
    spec: "Specification", specNote: "instruction, initial state, success conditions, prohibitions, reference solution",
    review: "Review", reviewNote: "two people judge success independently; graders score the reference solution and a no-op",
    pilot: "Pilot", pilotNote: "a strong and a weak system, a few trials per task",
    decide: "Decision", decideNote: "read the transcripts of failures and of tasks that always succeed",
    set: "Task set", setNote: "versioned: public set, private held-out set",
    drop: "Drop", dropNote: "record why",
    keep: "keep", fix: "fix, then review again", rotate: "retire, rotate, add new tasks",
    describe: "The life of a task: drawn from a source, written as a specification, reviewed by people, piloted, then kept, fixed, or dropped; a fixed task goes back to the specification and is reviewed again, a kept task joins a versioned task set, and tasks in the set are regularly retired and replaced from the sources.",
  },
};

type P = Record<string, never>;
type Id = "source" | "spec" | "review" | "pilot" | "decide" | "set";
const ORDER: Id[] = ["source", "spec", "review", "pilot", "decide", "set"];
const ROLE: Record<Id, { stroke: string; fill?: string; sw?: number }> = {
  source: { stroke: C.ink3, fill: C.panel },
  spec: { stroke: C.ink3 },
  review: { stroke: R.human, sw: 1.4 },
  pilot: { stroke: R.sut, fill: R.sutSoft, sw: 1.6 },
  decide: { stroke: C.ink, sw: 2 },
  set: { stroke: C.ink3, fill: C.panel },
};

interface B { x: number; y: number; w: number; h: number; set: Wrapped[] }

function content(L: typeof labels.zh, id: Id): Line[] {
  const L2 = L as Record<string, string>;
  return [{ s: L2[id], kind: "name" }, { s: L2[id + "Note"] }];
}

const lbl = (x: number, y: number, s: string, anchor = "middle") =>
  text(x, y, s, { "font-size": TYPE.small, "text-anchor": anchor, class: "fig-t-muted fig-t-halo" });

function path(pts: Array<[number, number]>, id: string, dashed = false): string {
  return el("path", {
    d: "M" + pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join("L"),
    fill: "none", stroke: C.ink3, "stroke-width": 1.3, "stroke-linejoin": "round",
    "stroke-dasharray": dashed ? "5 4" : undefined, "marker-end": `url(#${id})`,
  });
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang];
  const W = st.w;
  const mk = `${st.uid}-a`;
  const defs = markers(st.uid, { a: C.ink3 });
  const out: string[] = [];
  const boxes = new Map<Id, B>();
  const draw = (b: B, s: { stroke: string; fill?: string; sw?: number }, dash = false) => {
    let m = box(b.x, b.y, b.w, b.h, b.set, { stroke: s.stroke, fill: s.fill ?? C.paper, sw: s.sw, valign: "middle" });
    if (dash) m = m.replace("<rect ", `<rect stroke-dasharray="4 3" `);
    return m;
  };

  // One row of six when every stage's longest word fits a sixth of the width.
  const gap = 34, side = 2;
  const bwWide = (W - 2 * side - 5 * gap) / 6;
  if (W >= 600 && ORDER.every((id) => bwWide >= minBoxWidth(content(L, id)))) {
    // One row of six; loops above and below.
    const bw = bwWide;
    const sets = ORDER.map((id) => setLines(content(L, id), bw - 14));
    const h = Math.max(...sets.map(boxHeight));
    const top = 34;
    ORDER.forEach((id, i) => boxes.set(id, { x: side + i * (bw + gap), y: top, w: bw, h, set: sets[i] }));
    const b = (id: Id) => boxes.get(id)!;
    const cy = top + h / 2;
    for (let i = 0; i < 5; i++) {
      const a = b(ORDER[i]), c = b(ORDER[i + 1]);
      out.push(path([[a.x + a.w, cy], [c.x - 2, cy]], mk));
    }
    // "keep" on the arrow from the decision to the task set.
    const dk = b("decide"), ts = b("set");
    out.push(lbl((dk.x + dk.w + ts.x) / 2, cy - 7, L.keep));
    // Fix: from the top of the decision, above the row, into the top of the specification.
    const sp = b("spec");
    const yUp = top - 18;
    out.push(path([[dk.x + dk.w * 0.35, top], [dk.x + dk.w * 0.35, yUp], [sp.x + sp.w * 0.65, yUp], [sp.x + sp.w * 0.65, top - 2]], mk));
    out.push(lbl((dk.x + sp.x + sp.w) / 2 + dk.w * 0.0, yUp - 5, L.fix));
    // Drop: a dashed box under the decision.
    const dropSet = setLines([{ s: L.drop, kind: "name" }, { s: L.dropNote }], bw - 14);
    const dh = boxHeight(dropSet);
    const drop: B = { x: dk.x, y: top + h + 26, w: bw, h: dh, set: dropSet };
    out.push(path([[dk.x + dk.w / 2, top + h], [dk.x + dk.w / 2, drop.y - 2]], mk));
    // Rotation: from the bottom of the task set, below everything, into the bottom of the source.
    const so = b("source");
    const yDown = drop.y + dh + 20;
    out.push(path([[ts.x + ts.w / 2, top + h], [ts.x + ts.w / 2, yDown], [so.x + so.w / 2, yDown], [so.x + so.w / 2, top + h + 2]], mk, true));
    out.push(lbl((so.x + so.w / 2 + dk.x) / 2, yDown - 5, L.rotate));
    for (const id of ORDER) out.push(draw(b(id), ROLE[id]));
    out.push(draw(drop, { stroke: C.ink3 }, true));
    return svg(W, Math.ceil(yDown + 6), describe(st, lang), defs, g({}, ...out));
  }

  // Narrow: one column, loops in the margins.
  const left = 26, right = 26, vgap = 22;
  const bw = W - left - right;
  let y = 4;
  const dropSet = setLines([{ s: L.drop, kind: "name" }, { s: L.dropNote }], bw * 0.32 - 14);
  for (const id of ORDER) {
    const w = id === "decide" ? bw * 0.64 : bw;
    const set = setLines(content(L, id), w - 14);
    const h = Math.max(boxHeight(set), id === "decide" ? boxHeight(dropSet) : 0);
    boxes.set(id, { x: left, y, w, h, set });
    y += h + vgap;
  }
  const b = (id: Id) => boxes.get(id)!;
  for (let i = 0; i < 5; i++) {
    const a = b(ORDER[i]), c = b(ORDER[i + 1]);
    const x = left + Math.min(a.w, c.w) / 2;
    out.push(path([[x, a.y + a.h], [x, c.y - 2]], mk));
  }
  const dk = b("decide"), ts = b("set"), sp = b("spec"), so = b("source");
  out.push(lbl(left + dk.w / 2 + 6, (dk.y + dk.h + ts.y) / 2 + 4, L.keep, "start"));
  const drop: B = { x: left + bw * 0.68, y: dk.y, w: bw * 0.32, h: dk.h, set: dropSet };
  out.push(path([[dk.x + dk.w, dk.y + dk.h / 2], [drop.x - 2, dk.y + dk.h / 2]], mk));
  // Fix loop down the left margin, from the decision up to the specification.
  // Each loop runs 18 px in from the edge, and its rotated label sits outside it, the
  // glyphs (about 11 px above the baseline, 3 below) inside the SVG.
  const xl = 18;
  out.push(path([[dk.x, dk.y + dk.h / 2], [xl, dk.y + dk.h / 2], [xl, sp.y + sp.h / 2], [sp.x - 2, sp.y + sp.h / 2]], mk));
  const ml = (dk.y + sp.y + sp.h) / 2;
  out.push(text(xl - 6, ml, L.fix, { "font-size": TYPE.small, "text-anchor": "middle", class: "fig-t-muted fig-t-halo", transform: `rotate(-90 ${xl - 6} ${ml})` }));
  // Rotation loop down the right margin, from the task set up to the source.
  const xr = W - 18;
  out.push(path([[ts.x + ts.w, ts.y + ts.h / 2], [xr, ts.y + ts.h / 2], [xr, so.y + so.h / 2], [so.x + so.w + 2, so.y + so.h / 2]], mk, true));
  const mr = (so.y + ts.y + ts.h) / 2;
  out.push(text(xr + 6, mr, L.rotate, { "font-size": TYPE.small, "text-anchor": "middle", class: "fig-t-muted fig-t-halo", transform: `rotate(90 ${xr + 6} ${mr})` }));
  for (const id of ORDER) out.push(draw(b(id), ROLE[id]));
  out.push(draw(drop, { stroke: C.ink3 }, true));
  return svg(W, Math.ceil(y - vgap + 4), describe(st, lang), defs, g({}, ...out));
}

function describe(_st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, {});
}

export default defineFigure({
  name: "c06-life",
  title: { en: "The life of a task", zh: "一个任务的一生" },
  labels,
  params: {},
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
