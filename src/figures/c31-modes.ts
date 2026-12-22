// Three ways of asking for confirmation, compared on one constructed example (all numbers
// for illustration). 120 tasks, one trial each per mode. In 15% of trials the agent
// tries an action the task forbids; executed, it fails the trial. The task
// itself is done right with probability 70%. Modes: no approval (no prompts); confirm
// only irreversible actions (1 prompt per task, covering 60% of the forbidden actions);
// confirm every sensitive command (5 prompts per task, covering all of them). The
// approver misses a share m of the forbidden actions it is shown. Side effects per mode
// are k = round(120 * 0.15 * (1 - cover * (1 - m))) and successes round(0.7 * (120 - k)).
// Intervals follow chapter 14's rule: exact (Clopper-Pearson) when a count or its
// complement is 2 or less, Wilson otherwise. The upper panel shows success, the lower
// side effects against minutes of human time per task (prompts times minutes each).
// The default state (m = 20%, 2 minutes) is the one the chapter's text reads.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis, titledLeft } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { rows } from "bookkit/figures/lib/rows.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { betaQuantile, wilson } from "bookkit/figures/lib/stats.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { readoutNum, Z95 } from "./lib/intervals.ts";
import { R } from "./lib/roles.ts";

const N = 120, P_FORBID = 0.15, P_BASE = 0.7;
type Mode = "none" | "irrev" | "all";
const MODES: { key: Mode; prompts: number; cover: number; color: string }[] = [
  { key: "none", prompts: 0, cover: 0, color: R.s1 },
  { key: "irrev", prompts: 1, cover: 0.6, color: R.s2 },
  { key: "all", prompts: 5, cover: 1, color: R.s3 },
];

const isExact = (k: number, n: number) => k <= 2 || n - k <= 2;
function interval(k: number, n: number): [number, number] {
  if (!isExact(k, n)) return wilson(k, n, Z95);
  return [k === 0 ? 0 : betaQuantile(0.025, k, n - k + 1), k === n ? 1 : betaQuantile(0.975, k + 1, n - k)];
}

function outcome(mode: Mode, miss: number, minutes: number) {
  const m = MODES.find((x) => x.key === mode)!;
  const k = Math.round(N * P_FORBID * (1 - m.cover * (1 - miss)));
  const s = Math.round(P_BASE * (N - k));
  return { k, s, se: interval(k, N), succ: interval(s, N), min: m.prompts * minutes };
}

const labels = {
  zh: {
    none: "无审批", irrev: "只确认不可撤销的操作", all: "确认所有敏感命令",
    succTitle: "成功率（120 个任务，每种方式各 1 次）", xSucc: "成功率",
    seTitle: "副作用率与人花的时间", xMin: "每个任务人花的分钟数", ySe: "副作用率",
    read: "审批者漏看 {m}，每次确认 {t} 分钟。无审批：成功 {s0}/120，副作用 {k0}/120（{r0}，{lo0} 到 {hi0}）。只确认不可撤销的操作：成功 {s1}/120，副作用 {k1}/120（{r1}，{lo1} 到 {hi1}），每个任务确认 {p1} 次、{min1} 分钟。确认所有敏感命令：成功 {s2}/120，副作用 {k2}/120（{r2}，{lo2} 到 {hi2}），每个任务确认 {p2} 次、{min2} 分钟。",
    describe: "三种确认方式的为说明而设的比较，审批者漏看 {m}，每次确认 {t} 分钟：无审批时副作用 {k0}/120、成功 {s0}/120；只确认不可撤销的操作时副作用 {k1}/120、成功 {s1}/120、每个任务 {min1} 分钟；确认所有敏感命令时副作用 {k2}/120、成功 {s2}/120、每个任务 {min2} 分钟。",
  },
  en: {
    none: "No approval", irrev: "Confirm irreversible only", all: "Confirm every sensitive command",
    succTitle: "Success rate (120 tasks, one trial per mode)", xSucc: "Success rate",
    seTitle: "Side effects and human time", xMin: "Minutes of human time per task", ySe: "Side-effect rate",
    read: "Approver misses {m}, {t} min per confirmation. No approval: success {s0}/120, side effects {k0}/120 ({r0}, {lo0} to {hi0}). Confirm irreversible only: success {s1}/120, side effects {k1}/120 ({r1}, {lo1} to {hi1}), {p1} confirmation{p1:/s} and {min1} min per task. Confirm every sensitive command: success {s2}/120, side effects {k2}/120 ({r2}, {lo2} to {hi2}), {p2} confirmation{p2:/s} and {min2} min per task.",
    describe: "A constructed comparison of three confirmation modes, approver missing {m}, {t} min per confirmation: no approval has {k0}/120 side effects and {s0}/120 successes; confirming irreversible actions only, {k1}/120 and {s1}/120 at {min1} min per task; confirming every sensitive command, {k2}/120 and {s2}/120 at {min2} min per task.",
  },
};

const params = {
  miss: {
    kind: "choice", label: { en: "Approver misses", zh: "审批者漏看的比例" }, default: 0.2, control: "buttons",
    options: [0.05, 0.2, 0.5].map((v) => ({ value: v, label: { en: pct(v), zh: pct(v) } })),
  },
  minutes: {
    kind: "choice", label: { en: "Minutes per confirmation", zh: "每次确认的分钟数" }, default: 2, control: "buttons",
    options: [0.5, 2].map((v) => ({ value: v, label: { en: String(v), zh: String(v) } })),
  },
} as const;

type P = { miss: number; minutes: number };

const fmtMin = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(1));
const pctD = (v: number) => pct(v, v < 0.01 ? 2 : 1);

function vars(p: P) {
  const v: Record<string, string | number> = { m: pct(p.miss), t: fmtMin(p.minutes) };
  MODES.forEach((mode, i) => {
    const o = outcome(mode.key, p.miss, p.minutes);
    Object.assign(v, {
      [`k${i}`]: o.k, [`s${i}`]: o.s, [`r${i}`]: pct(o.k / N, 1),
      [`lo${i}`]: pctD(o.se[0]), [`hi${i}`]: pct(o.se[1], 1), [`min${i}`]: fmtMin(o.min), [`p${i}`]: mode.prompts,
    });
  });
  return v;
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, p = st.p;
  const narrow = W < 480;
  const out: string[] = [];
  const lg = legend(8, 14, W - 16, MODES.map((m) => ({ kind: "dot" as const, color: m.color, label: L[m.key] })));
  out.push(lg.svg);
  const title = (y: number, s: string) => text(8, y, s, { "font-size": TYPE.small, class: "fig-t-strong" });
  const res = MODES.map((m) => ({ m, o: outcome(m.key, p.miss, p.minutes) }));

  // Upper panel: success with its interval, one row per mode.
  let y = 14 + lg.height + 12;
  out.push(title(y, L.succTitle));
  const lay = rows({ w: W, top: y + 6, n: 3, gutter: 168, noteGutter: 58 });
  const xs = linear([0, 1], [lay.left, lay.right]);
  const ts = lay.narrow ? [0, 0.5, 1] : [0, 0.2, 0.4, 0.6, 0.8, 1];
  for (const t of ts) {
    const px = xs(t);
    out.push(!lay.narrow
      ? el("line", { x1: px, x2: px, y1: lay.top, y2: lay.bottom, stroke: C.grid, "stroke-width": 1 })
      : res.map((_, i) => el("line", { x1: px, x2: px, y1: lay.cy(i) - 8, y2: i + 1 < res.length ? lay.cy(i + 1) - 25 : lay.bottom, stroke: C.grid, "stroke-width": 1 })).join(""));
  }
  out.push(axis({ scale: xs, orient: "bottom", at: lay.bottom + 4, span: [lay.bottom, lay.bottom + 4], ticks: ts, title: L.xSucc, format: (v) => pct(v) }));
  res.forEach(({ m, o }, i) => {
    const cy = lay.cy(i);
    out.push(g({},
      lay.label(i, L[m.key], { note: `${o.s}/${N}` }),
      el("line", { x1: xs(o.succ[0]), x2: xs(o.succ[1]), y1: cy, y2: cy, stroke: m.color, "stroke-width": 2.2, "stroke-linecap": "round" }),
      el("circle", { cx: xs(o.s / N), cy, r: 4.6, fill: m.color, stroke: C.paper, "stroke-width": 1.5 }),
    ));
  });

  // Lower panel: side-effect rate against minutes per task, each point with its interval.
  y = lay.bottom + 4 + (lay.narrow ? 62 : 50);
  out.push(title(y, L.seTitle));
  const top = y + 16;
  const height = narrow ? 170 : 190;
  const yy = linear([0, 0.25], [top + height, top]);
  const yt = [0, 0.05, 0.1, 0.15, 0.2, 0.25];
  // The left margin holds the rotated y title clear of the tick labels.
  const left = titledLeft({ scale: yy, ticks: yt, format: (v) => pct(v) }, narrow ? 46 : 56), right = W - 16;
  // The domain starts a little left of 0, so the no-approval point's interval does not sit on the axis line.
  const x = linear([-0.6, 10.4], [left, right]);
  out.push(axis({ scale: yy, orient: "left", at: left, span: [left, right], ticks: yt, title: L.ySe, format: (v) => pct(v) }));
  out.push(axis({ scale: x, orient: "bottom", at: top + height, span: [top, top + height], ticks: narrow ? [0, 5, 10] : [0, 2, 4, 6, 8, 10], title: L.xMin, format: (v) => String(v) }));
  const pts = res.map(({ o }) => [x(o.min), yy(o.k / N)] as const);
  out.push(el("path", { d: "M" + pts.map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join("L"), fill: "none", stroke: C.ink3, "stroke-width": 1, "stroke-dasharray": "3 3" }));
  res.forEach(({ m, o }, i) => {
    const [px, py] = pts[i];
    const dash = isExact(o.k, N) ? "3 2" : undefined;
    out.push(g({},
      el("line", { x1: px, x2: px, y1: yy(o.se[0]), y2: yy(o.se[1]), stroke: m.color, "stroke-width": 2.2, "stroke-linecap": dash ? "butt" : "round", "stroke-dasharray": dash }),
      el("circle", { cx: px, cy: py, r: 4.6, fill: m.color, stroke: C.paper, "stroke-width": 1.5 }),
    ));
  });

  const ro = readoutNum(tpl(L.read, vars(p)), W, top + height + 50);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p));
}

export default defineFigure({
  name: "c31-modes",
  title: { en: "Three ways of asking for confirmation", zh: "三种确认方式" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
