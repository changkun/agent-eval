// The shares of the categories in one coding sheet (lib/transcripts.ts EXAMPLE_CODES):
// the failed transcripts of one evaluation run of the coding project, one per task that
// failed, read in a random order and coded by one reader, constructed for the
// illustration. Each row is a category with its share among the first n transcripts read
// and a 95% interval with the task as the unit: Wilson from three cases up, the exact
// interval for zero to two (chapter 14). Categories not yet met by the n-th transcript are
// greyed: an open coder would not have them yet. The reader sets n; the default is all
// 50. A second view sums the categories by attribution. Below, the stratum of successes
// read apart: its share cannot be added to the failures'.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { el, g, svg, text, wrapText } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { betaQuantile, wilson } from "bookkit/figures/lib/stats.ts";
import { measure } from "./lib/cards.ts";
import { readoutNum } from "./lib/intervals.ts";
import { R } from "./lib/roles.ts";
import { AGENT_CODE_ZH, ATTRIBUTION_ZH, EXAMPLE_CODES, MEASURE_CODE_ZH, primary, type Attribution, type Code } from "./lib/transcripts.ts";
import { AGENT_CODE_EN, ATTRIBUTION_EN, MEASURE_CODE_EN } from "./lib/transcripts.en.ts";

const labels = {
  zh: {
    head: "编码项目一次评估运行：评分器判失败的 50 个任务，各读一条（构造的编码结果）",
    axis: "在已读的失败轨迹中所占的比例",
    unseen: "还没读到",
    groupAgent: "agent", groupTask: "任务", groupGrader: "评分器", groupEnv: "环境",
    wilson: "Wilson 区间", exact: "精确区间（有或没有的只有 0 到 2 条）",
    pass: "成功的一层另算：随机读 20 个成功的任务，各一条，{k} 条不可接受（{share}，精确区间 {lo} 到 {hi}）。这个比例与上面的不能相加。",
    read: "已读 {n} 条（{n} 个任务），见到 {m} 类。{top}{newest}",
    readAttr: "已读 {n} 条：归因于 agent 的 {ka} 条，{sa}（95% 区间 {la} 到 {ha}）；不是 agent 的错，{kn} 条，{sn}（{ln} 到 {hn}）。",
    top: "条数最多的是{name}（{k}/{n} = {share}，95% 区间 {lo} 到 {hi}），这份样本还分不出哪一类最常见。",
    topTie: "条数最多的是{name}，各 {k}/{n} = {share}（95% 区间 {lo} 到 {hi}），这份样本还分不出哪一类最常见。",
    newest: "最后一个新出现的类别是{name}，在第 {at} 条。",
    describe: "构造的编码结果：编码项目一次评估运行后，读者在评分器判失败的 50 个任务中各读一条，读了前 {n} 条。{body}",
  },
  en: {
    head: "One evaluation run of the coding project: one transcript from each of the 50 tasks the grader failed (constructed codes)",
    axis: "Share of the failed transcripts read",
    unseen: "not yet read",
    groupAgent: "agent", groupTask: "task", groupGrader: "grader", groupEnv: "environment",
    wilson: "Wilson interval", exact: "exact interval (0 to 2 cases with or without)",
    pass: "Successes counted apart: 20 random successful tasks, one each, {k} not acceptable ({share}, exact interval {lo} to {hi}). This share cannot be added to the ones above.",
    read: "{n} read ({n} tasks), {m} categories met. {top}{newest}",
    readAttr: "{n} read: attributed to the agent, {ka}, {sa} (95% interval {la} to {ha}); not the agent's fault, {kn}, {sn} ({ln} to {hn}).",
    top: "The category with the most transcripts is {name} ({k}/{n} = {share}, 95% interval {lo} to {hi}); this sample cannot tell which category is the most common. ",
    topTie: "The categories with the most transcripts are {name}, {k}/{n} = {share} each (95% interval {lo} to {hi}); this sample cannot tell which category is the most common. ",
    newest: "The last new category to appear is {name}, at transcript {at}.",
    describe: "Constructed codes: after one evaluation run of the coding project, a reader read one transcript from each of 50 tasks the grader failed; the first {n} are counted. {body}",
  },
};

const params = {
  n: { kind: "range" as const, label: { en: "Failed transcripts read", zh: "已读的失败轨迹" }, min: 10, max: 50, step: 1, default: 50, marks: [{ value: 20, label: { en: "20", zh: "20" } }] },
  view: {
    kind: "choice" as const, label: { en: "Rows", zh: "按什么分行" },
    options: [{ value: "code", label: { en: "category", zh: "类别" } }, { value: "attribution", label: { en: "attribution", zh: "归因" } }],
    default: "code", control: "buttons" as const,
  },
};
type P = { n: number; view: string };

const FAILS = EXAMPLE_CODES.filter((r) => r.stratum === "fail");
const PASSES = EXAMPLE_CODES.filter((r) => r.stratum === "pass");
const GROUPS: Attribution[] = ["agent", "task", "grader", "environment"];
const GROUP_COLOR: Record<string, string> = { agent: R.sut, task: C.ink2, grader: R.grader, environment: R.env };
const CODE_NAMES: Record<Lang, Record<string, string>> = { zh: { ...MEASURE_CODE_ZH, ...AGENT_CODE_ZH }, en: { ...MEASURE_CODE_EN, ...AGENT_CODE_EN } };
const ATTRIBUTION_NAMES = { zh: ATTRIBUTION_ZH, en: ATTRIBUTION_EN };
const codeName = (c: Code | "", lang: Lang): string => CODE_NAMES[lang][c] ?? c;

// Exact (Clopper-Pearson) interval from the beta quantiles when the cases with or without
// the category number 0 to 2 (chapter 14's rule); Wilson otherwise.
function exact(k: number, n: number): [number, number] {
  return [k === 0 ? 0 : betaQuantile(0.025, k, n - k + 1), k === n ? 1 : betaQuantile(0.975, k + 1, n - k)];
}
function interval(k: number, n: number): [number, number, boolean] {
  if (k <= 2 || n - k <= 2) { const [lo, hi] = exact(k, n); return [lo, hi, true]; }
  const [lo, hi] = wilson(k, n);
  return [lo, hi, false];
}

interface Row { key: string; label: string; group: Attribution; k: number; n: number; seen: boolean; first: number }

// The category rows in a fixed order: by attribution, then by the count among all 50.
const ORDER: Array<{ code: Code; group: Attribution }> = (() => {
  const all = new Map<string, { code: Code; group: Attribution; k: number }>();
  for (const r of FAILS) {
    const c = primary(r) as Code;
    const e = all.get(c) ?? { code: c, group: r.attribution, k: 0 };
    e.k++;
    all.set(c, e);
  }
  return [...all.values()].sort((a, b) => GROUPS.indexOf(a.group) - GROUPS.indexOf(b.group) || b.k - a.k);
})();

function rows(n: number, view: string, lang: Lang): Row[] {
  const read = FAILS.slice(0, n);
  if (view === "attribution") {
    return GROUPS.map((gname) => {
      const k = read.filter((r) => r.attribution === gname).length;
      return { key: gname, label: ATTRIBUTION_NAMES[lang][gname], group: gname, k, n, seen: k > 0, first: 0 };
    });
  }
  return ORDER.map(({ code, group }) => {
    const k = read.filter((r) => primary(r) === code).length;
    const first = FAILS.findIndex((r) => primary(r) === code) + 1;
    return { key: code, label: codeName(code, lang), group, k, n, seen: k > 0, first };
  });
}

function vars(p: P, lang: Lang) {
  const L = labels[lang];
  const n = Math.round(p.n);
  const rs = rows(n, "code", lang);
  const seen = rs.filter((r) => r.seen);
  const kmax = Math.max(...seen.map((r) => r.k));
  const tops = seen.filter((r) => r.k === kmax);
  const top = tops[0];
  const [lo, hi] = interval(top.k, n);
  const names = tops.map((r) => (lang === "zh" ? r.label : `"${r.label}"`)).join(lang === "zh" ? "、" : ", ");
  const newest = [...seen].sort((a, b) => b.first - a.first)[0];
  const at = rows(n, "attribution", lang);
  const ka = at[0].k, kn = n - ka;
  const [la, ha] = interval(ka, n), [ln, hn] = interval(kn, n);
  const kp = PASSES.filter((r) => r.reader !== "pass").length;
  const [plo, phi] = interval(kp, PASSES.length);
  const f = (v: number) => pct(v, 1);
  return {
    n, m: seen.length,
    top: tpl(tops.length > 1 ? L.topTie : L.top, { name: names, k: top.k, n, share: f(top.k / n), lo: f(lo), hi: f(hi) }),
    newest: tpl(L.newest, { name: lang === "zh" ? newest.label : `"${newest.label}"`, at: newest.first }),
    ka, kn, sa: f(ka / n), sn: f(kn / n), la: f(la), ha: f(ha), ln: f(ln), hn: f(hn),
    pk: kp, pshare: f(kp / PASSES.length), plo: f(plo), phi: f(phi),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, p = st.p;
  const n = Math.round(p.n);
  const view = p.view;
  const narrow = W < 520;
  const out: string[] = [];
  const headLines = readoutNum(L.head, W, 12);
  out.push(headLines.svg);
  let y = headLines.end + 8;

  const rs = rows(n, view, lang);
  // An English name wraps in its column, and its row grows with it.
  const labelW = Math.min(lang === "zh" ? (narrow ? 108 : 140) : narrow ? 112 : 190, Math.max(...rs.map((r) => measure(r.label, TYPE.small) + 14)));
  const countW = 46;
  const x0 = labelW + 4, x1 = W - countW - 6;
  const xmax = view === "attribution" ? 1 : 0.6;
  const x = linear([0, xmax], [x0, x1]);
  const groupGap = view === "attribution" ? 0 : 16;

  // Legend: the two kinds of interval.
  const lx = 0;
  out.push(el("line", { x1: lx, x2: lx + 18, y1: y + 7, y2: y + 7, stroke: C.ink2, "stroke-width": 2 }));
  out.push(text(lx + 24, y + 11, L.wilson, { "font-size": TYPE.small }));
  const l2 = lx + 24 + measure(L.wilson, TYPE.small) + 18;
  const twoRows = l2 + 24 + measure(L.exact, TYPE.small) > W;
  const ly2 = twoRows ? y + 16 : y, lx2 = twoRows ? 0 : l2;
  out.push(el("line", { x1: lx2, x2: lx2 + 18, y1: ly2 + 7, y2: ly2 + 7, stroke: C.ink2, "stroke-width": 2, "stroke-dasharray": "3 2" }));
  out.push(text(lx2 + 24, ly2 + 11, L.exact, { "font-size": TYPE.small }));
  y = ly2 + 24;

  const top = y;
  let prev: Attribution | null = null;
  const plotRows: string[] = [];
  for (const r of rs) {
    if (view === "code" && r.group !== prev) {
      if (prev !== null) y += groupGap - 8;
      plotRows.push(text(0, y + 10, ({ agent: L.groupAgent, task: L.groupTask, grader: L.groupGrader, environment: L.groupEnv } as Record<string, string>)[r.group], { "font-size": TYPE.small, class: "fig-t-strong", fill: GROUP_COLOR[r.group] }));
      y += 16;
      prev = r.group;
    }
    const indent = view === "code" ? 8 : 0;
    const lines = lang === "zh" ? [r.label] : wrapText(r.label, labelW - indent, TYPE.small);
    const rowH = 20 + (lines.length - 1) * 13;
    const cy = y + rowH / 2;
    const name = (cls?: string) => lines.map((ln, i) => text(indent, cy + 4 + (i - (lines.length - 1) / 2) * 13, ln, { "font-size": TYPE.small, class: cls })).join("");
    const col = GROUP_COLOR[r.group];
    if (!r.seen && view === "code") {
      plotRows.push(name("fig-t-muted"));
      // The grid behind is knocked out under the label.
      plotRows.push(el("rect", { x: x0 + 3, y: cy - 9, width: measure(L.unseen, TYPE.small) * 1.1 + 8, height: 18, fill: C.paper }));
      plotRows.push(text(x0 + 6, cy + 4, L.unseen, { "font-size": TYPE.small, class: "fig-t-muted" }));
    } else {
      const [lo, hi, ex] = interval(r.k, r.n);
      plotRows.push(name());
      plotRows.push(el("line", { x1: x(lo), x2: x(Math.min(hi, xmax)), y1: cy, y2: cy, stroke: col, "stroke-width": 2, "stroke-dasharray": ex ? "3 2" : undefined }));
      if (hi > xmax) plotRows.push(el("path", { d: `M${x(xmax) - 5},${cy - 4}L${x(xmax)},${cy}L${x(xmax) - 5},${cy + 4}`, fill: "none", stroke: col, "stroke-width": 1.5 }));
      plotRows.push(el("circle", { cx: x(r.k / r.n), cy, r: 4, fill: col, stroke: C.paper, "stroke-width": 1.4 }));
      plotRows.push(text(W, cy + 4, `${r.k}/${r.n}`, { "font-size": TYPE.small, "text-anchor": "end", "font-variant-numeric": "tabular-nums" }));
    }
    y += rowH;
  }
  // Grid behind the rows, axis below them.
  const ticks = view === "attribution" ? [0, 0.25, 0.5, 0.75, 1] : [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6];
  for (const t of ticks) out.push(el("line", { x1: x(t), x2: x(t), y1: top - 2, y2: y, stroke: C.grid, "stroke-width": 1 }));
  out.push(...plotRows);
  out.push(axis({ scale: x, orient: "bottom", at: y + 2, span: [top, y], grid: false, ticks: narrow && view === "code" ? [0, 0.2, 0.4, 0.6] : ticks, format: (v) => pct(v), title: L.axis }));
  y += 60;

  const v = vars(p, lang);
  const ro = readoutNum(view === "attribution" ? tpl(L.readAttr, v) : tpl(L.read, v), W, y);
  out.push(ro.svg);
  y = ro.end + 8;
  out.push(el("line", { x1: 0, x2: W, y1: y, y2: y, stroke: C.rule }));
  const ps = readoutNum(tpl(L.pass, { k: v.pk, share: v.pshare, lo: v.plo, hi: v.phi }), W, y + 20);
  out.push(ps.svg);
  return svg(W, ps.end + 4, describe(st, lang), g({}, ...out));
}

function describe(st: State<P>, lang: Lang): string {
  const L = labels[lang];
  const v = vars(st.p, lang);
  const body = (st.p.view === "attribution" ? tpl(L.readAttr, v) : tpl(L.read, v)) + tpl(L.pass, { k: v.pk, share: v.pshare, lo: v.plo, hi: v.phi });
  return tpl(L.describe, { n: v.n, body });
}

export default defineFigure({
  name: "c19-shares",
  title: { en: "Shares of failure categories with intervals", zh: "各类失败的占比与区间" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    n20: (p) => ({ ...p, n: 20 }),
    attribution: (p) => ({ ...p, view: "attribution" }),
  },
});
