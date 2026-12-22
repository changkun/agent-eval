// Regrading after a grader fix, on the companion dataset's travel project (simulated
// data): the main design (user U1), infrastructure failures left out, 60 tasks. Task
// T60's success condition is reversed; grader version 2 corrects it, so every stored
// T60 trial has its programmatic verdict flipped and nothing else changes, with no trial
// rerun. This is what `judges.py data/travel --regrade-fix T60` prints.
//
// Each row is one of the 21 pairs of systems: the mean over the 60 tasks of the per-task
// difference in success rate (later system minus earlier, in the companion data's
// order), with the paired 95% t interval (59 degrees of freedom), under version 1 (grey)
// and version 2 (orange). Rows are sorted by the version-1 difference. The panel marks
// either the pairs whose interval changes from containing 0 to not (or back), or the
// pairs whose difference changes sign. A dashed tick at -3 points on the row of M2-H1+
// against M2-H1 is the release rule's non-inferiority margin (chapters 5 and 20): both
// versions' lower ends lie above it.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { el, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { rows } from "bookkit/figures/lib/rows.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { readoutNum, tQuantile } from "./lib/intervals.ts";
import { dataset } from "./lib/dataset.ts";
import { R } from "./lib/roles.ts";

const SYS = ["M1-H1", "M1-H2", "M2-H1", "M2-H2", "M3-H1", "M3-H2", "M2-H1+"];
const FIX = "T60";
const RELEASE: [string, string] = ["M2-H1+", "M2-H1"];
const MARGIN = -0.03;
const K = SYS.length;

interface Diff { mean: number; lo: number; hi: number }
interface Pair { a: string; b: string; v1: Diff; v2: Diff }
interface Data { trials: number; fixed: number; tasks: number; pairs: Pair[] }
let cached: Data | null = null;

function paired(d: number[]): Diff {
  const n = d.length, m = d.reduce((s, v) => s + v, 0) / n;
  const sd = Math.sqrt(d.reduce((s, v) => s + (v - m) ** 2, 0) / (n - 1));
  const h = tQuantile(0.975, n - 1) * sd / Math.sqrt(n);
  return { mean: m, lo: m - h, hi: m + h };
}

export function data(): Data {
  if (cached) return cached;
  const sum = new Map<string, number[][]>(), cnt = new Map<string, number[]>();
  let trials = 0, fixed = 0;
  for (const r of dataset("travel").trials.rows as Record<string, unknown>[]) {
    const j = SYS.indexOf(r.system as string);
    if (j < 0 || r.infra_error || r.user !== "U1") continue;
    const t = r.task as string, v1 = Number(r.success), v2 = t === FIX ? 1 - v1 : v1;
    trials++;
    if (t === FIX) fixed++;
    if (!sum.has(t)) { sum.set(t, [new Array(K).fill(0), new Array(K).fill(0)]); cnt.set(t, new Array(K).fill(0)); }
    const s = sum.get(t) as number[][];
    s[0][j] += v1; s[1][j] += v2;
    (cnt.get(t) as number[])[j] += 1;
  }
  const tasks = [...sum.keys()].sort().filter((t) => (cnt.get(t) as number[]).every((c) => c > 0));
  const rate = (t: string, v: 0 | 1, j: number) => (sum.get(t) as number[][])[v][j] / (cnt.get(t) as number[])[j];
  const pairs: Pair[] = [];
  for (let i = 0; i < K; i++) for (let k = i + 1; k < K; k++) {
    pairs.push({
      a: SYS[k], b: SYS[i],
      v1: paired(tasks.map((t) => rate(t, 0, k) - rate(t, 0, i))),
      v2: paired(tasks.map((t) => rate(t, 1, k) - rate(t, 1, i))),
    });
  }
  cached = { trials, fixed, tasks: tasks.length, pairs };
  return cached;
}

const excludes0 = (d: Diff) => d.lo > 0 || d.hi < 0;
const verdictChanged = (p: Pair) => excludes0(p.v1) !== excludes0(p.v2);
const signChanged = (p: Pair) => Math.sign(p.v1.mean) !== Math.sign(p.v2.mean);

const labels = {
  zh: {
    mark: "标出", verdict: "区间是否含 0 变了", sign: "差的符号变了",
    v1: "第 1 版评分：差与 95% 区间", v2: "第 2 版评分（T60 改正）", margin: "非劣界限 −3（只用于 M2-H1+ − M2-H1）",
    marginShort: "界限 −3", x: "两个系统的成功率之差（百分点，60 个任务的配对差）",
    read: "随书模拟数据，旅行项目，主设计，不计基础设施失败：{tasks} 个任务、{trials} 次试验。第 2 版只改了 T60 的 {fixed} 次试验。{markText}M2-H1+ − M2-H1 的下端从 {lo1} 升到 {lo2}：按优效规则（区间不含 0），第 2 版下才能说改进版更好；按第 5、20 章的上线规则（非劣，界限 3 个百分点），两版下都满足，上线的结论不变。",
    markVerdict: "21 对里，区间是否含 0 的结论变了的有 {n} 对，底色标出：{list}。",
    markSign: "21 对里，差的符号变了的有 {n} 对，底色标出：{list}；两版下它们的区间都含 0，颠倒本身不说明什么。",
    describe: "随书模拟数据，旅行项目。T60 的成功条件改正后对存下的试验重评，21 对系统的成功率之差与 95% 区间，第 1 版与第 2 版评分并排。{markText}",
  },
  en: {
    mark: "Mark", verdict: "interval and 0 changed", sign: "sign changed",
    v1: "grader version 1: difference and 95% interval", v2: "version 2 (T60 corrected)", margin: "non-inferiority margin −3 (M2-H1+ − M2-H1 only)",
    marginShort: "margin −3", x: "difference in success rate (points, paired over 60 tasks)",
    read: "Simulated companion data, travel project, main design, infrastructure failures left out: {tasks} tasks, {trials} trials. Version 2 changes only the {fixed} trials of T60. {markText}The lower end for M2-H1+ − M2-H1 rises from {lo1} to {lo2}: under the superiority rule (interval excludes 0) the improved version is better only under version 2; under the release rule of chapters 5 and 20 (non-inferiority, margin 3 points) it passes under both, and the release decision stands.",
    markVerdict: "Of the 21 pairs, {n} change between an interval that contains 0 and one that does not (shaded): {list}. ",
    markSign: "Of the 21 pairs, {n} change the sign of the difference (shaded): {list}; their intervals contain 0 under both versions, so the reversal says nothing by itself. ",
    describe: "Simulated companion data, travel project. After T60's success condition is corrected, the stored trials are regraded: the 21 pairwise differences in success rate with 95% intervals, grader versions 1 and 2 side by side. {markText}",
  },
};

const params = {
  mark: {
    kind: "choice", label: { en: labels.en.mark, zh: labels.zh.mark }, default: "verdict", control: "buttons",
    options: [
      { value: "verdict", label: { en: labels.en.verdict, zh: labels.zh.verdict } },
      { value: "sign", label: { en: labels.en.sign, zh: labels.zh.sign } },
    ],
  },
} as const;

type P = { mark: "verdict" | "sign" };

const pts = (v: number) => (v >= 0 ? "+" : "−") + Math.abs(v * 100).toFixed(1);
const name = (p: Pair) => `${p.a} − ${p.b}`;

function vars(p: P, lang: Lang) {
  const L = labels[lang], d = data();
  const hit = d.pairs.filter(p.mark === "verdict" ? verdictChanged : signChanged);
  const rel = d.pairs.find((x) => x.a === RELEASE[0] && x.b === RELEASE[1]) as Pair;
  const sep = lang === "zh" ? "、" : ", ";
  return {
    tasks: d.tasks, trials: d.trials.toLocaleString("en-US"), fixed: d.fixed,
    markText: tpl(p.mark === "verdict" ? L.markVerdict : L.markSign, { n: hit.length, list: hit.map(name).join(sep) }),
    lo1: pts(rel.v1.lo), lo2: pts(rel.v2.lo),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, d = data();
  const order = d.pairs.slice().sort((x, y) => y.v1.mean - x.v1.mean);
  const out: string[] = [];
  const lg = legend(10, 14, W - 20, [
    { kind: "line", color: C.ink3, label: L.v1, width: 2 },
    { kind: "line", color: R.grader, label: L.v2, width: 2 },
    { kind: "dash", color: C.ink2, label: L.margin, width: 1.4 },
  ]);
  out.push(lg.svg);
  const top = 14 + lg.height + 6;
  const rw = rows({ w: W, top, n: order.length, gutter: 128, noteGutter: 18, rowH: 24, narrowRowH: 34 });
  const lim: [number, number] = [-0.26, 0.27];
  const x = linear(lim, [rw.left, rw.right]);
  // The marked rows' bands first, so the gridlines and the zero line show through them.
  const marked = st.p.mark === "verdict" ? verdictChanged : signChanged;
  order.forEach((p, i) => {
    if (marked(p)) out.push(rw.highlight(i));
  });
  out.push(axis({ scale: x, orient: "bottom", at: rw.bottom + 4, span: [top, rw.bottom + 4], grid: !rw.narrow, title: L.x, ticks: [-0.2, -0.1, 0, 0.1, 0.2], format: (v) => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(Math.round(v * 100)) }));
  out.push(el("line", { x1: x(0), x2: x(0), y1: top, y2: rw.bottom + 4, stroke: C.ink2, "stroke-width": 1.2 }));
  order.forEach((p, i) => {
    const y = rw.cy(i), on = marked(p);
    const lab = rw.label(i, name(p), { strong: on });
    // On a phone the name sits above its row, where the zero line runs: a paper halo keeps it legible.
    out.push(rw.narrow ? lab.replace(/class="([^"]*)"/, 'class="$1 fig-t-halo"') : lab);
    if (p.a === RELEASE[0] && p.b === RELEASE[1]) {
      out.push(el("line", { x1: x(MARGIN), x2: x(MARGIN), y1: y - 9, y2: y + 9, stroke: C.ink2, "stroke-width": 1.4, "stroke-dasharray": "3 2" }));
      out.push(text(x(MARGIN) - 5, y + 4, L.marginShort, { "font-size": TYPE.small, "text-anchor": "end", class: "fig-t-muted fig-t-halo" }));
    }
    ([["v1", C.ink3, -4], ["v2", R.grader, 4]] as const).forEach(([v, color, dy]) => {
      const q = p[v];
      out.push(el("line", { x1: x(q.lo), x2: x(q.hi), y1: y + dy, y2: y + dy, stroke: color, "stroke-width": 2 }));
      out.push(el("circle", { cx: x(q.mean), cy: y + dy, r: 3, fill: color, stroke: C.paper, "stroke-width": 1 }));
    });
  });
  const ro = readoutNum(tpl(L.read, vars(st.p, lang)), W - 8, rw.bottom + 58);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c23-regrade",
  title: { en: "Regrading after a grader fix", zh: "评分器修正后的重评" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    sign: (p) => ({ ...p, mark: "sign" }),
  },
});
