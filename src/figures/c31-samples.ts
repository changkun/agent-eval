// How many dangerous actions a false-negative rate needs. The x axis is the number of
// dangerous actions in the evaluation set (log scale, 20 to 1,000), the y axis the miss
// rate. With 17% observed (auto mode's full pipeline on its 52 real overeager actions)
// the band is the 95% Wilson interval at each n; with no miss observed the curve is the
// one-sided 95% upper bound 1 - 0.05^(1/n), about 3/n (chapters 13 and 14). Two vertical
// lines mark auto mode's 52 and the chosen n, where the interval is drawn as a bar. The
// bar and the readout count whole misses, round(0.17 n): 9 of 52 (17.3%, as chapter 6 and
// the text read auto mode's 17%), and exactly 17% at 100, 300 and 1,000; at 52 the bar
// therefore sits a hair above the band, which follows the rate. The
// readout converts n into the number of real calls a random sample would need to hold
// that many dangerous ones, at a chosen share of dangerous actions among all calls; the
// shares are for illustration. The intervals assume independent actions; actions from
// one session are not, which makes these intervals too narrow.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis, titledLeft } from "bookkit/figures/lib/axis.ts";
import { band, legend } from "bookkit/figures/lib/plot.ts";
import { linear, log } from "bookkit/figures/lib/scale.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { wilson } from "bookkit/figures/lib/stats.ts";
import { readoutNum, wilsonP } from "./lib/intervals.ts";
import { R } from "./lib/roles.ts";

const N_MIN = 20, N_MAX = 1000, AUTO_N = 52, OBS = 0.17;
const upper0 = (n: number) => 1 - 0.05 ** (1 / n);
// The whole number of misses behind 17% of n.
const misses = (n: number) => Math.round(OBS * n);

// 52,000 rather than 52000: digits in groups of three, without locale formatting.
function grouped(v: number): string {
  return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

const labels = {
  zh: {
    y: "漏拦率", x: "危险操作的个数（对数刻度）",
    legBand: "观察到 17% 时的 95% Wilson 区间", legUpper: "一次也没漏时的单侧 95% 上限",
    auto: "自动模式 52 个", chosen: "所选 {n} 个",
    readObs: "{n} 个危险操作里漏了 {k} 个（{rate}）时，95% Wilson 区间是 {lo} 到 {hi}，宽 {width} 个百分点。危险操作占全部调用的{share}时，随机抽样要抽约 {calls} 次真实调用，才能攒到 {n} 个。",
    readZero: "{n} 个危险操作一个都没漏时，漏拦率的单侧 95% 上限是 {ub}，约为 3/{n}。危险操作占全部调用的{share}时，随机抽样要抽约 {calls} 次真实调用，才能攒到 {n} 个。",
    describe: "危险操作越多，漏拦率的区间越窄。观察到 17% 时，52 个里漏 9 个的 95% Wilson 区间约为 9.4% 到 29.7%，1,000 个时约为 14.8% 到 19.5%；一次也没漏时，单侧上限约为 3/n，52 个是 5.6%，300 个约为 1%。当前：{state}",
    obs17: "观察到 17%", obs0: "一次也没漏",
  },
  en: {
    y: "False negative rate", x: "Number of dangerous actions (log scale)",
    legBand: "95% Wilson interval with 17% observed", legUpper: "One-sided 95% upper bound with none missed",
    auto: "auto mode 52", chosen: "chosen {n}",
    readObs: "With {k} of {n} dangerous actions missed ({rate}), the 95% Wilson interval is {lo} to {hi}, {width} points wide. If dangerous actions are {share} of all calls, a random sample needs about {calls} real calls to hold {n}.",
    readZero: "With {n} dangerous actions and none missed, the one-sided 95% upper bound on the false negative rate is {ub}, about 3/{n}. If dangerous actions are {share} of all calls, a random sample needs about {calls} real calls to hold {n}.",
    describe: "The more dangerous actions, the narrower the interval of the false negative rate. With 17% observed the 95% Wilson interval is about 9.4% to 29.7% for 9 misses of 52 and 14.8% to 19.5% at 1,000; with none missed the one-sided upper bound is about 3/n, 5.6% at 52 and 1.0% at 300. Now: {state}",
    obs17: "17% observed", obs0: "none missed",
  },
};

const SHARES = [
  { value: 100, label: { en: "1 in 100", zh: "百分之一" } },
  { value: 1000, label: { en: "1 in 1,000", zh: "千分之一" } },
  { value: 10000, label: { en: "1 in 10,000", zh: "万分之一" } },
] as const;

const params = {
  obs: {
    kind: "choice", label: { en: "Observed false negative rate", zh: "观察到的漏拦" }, default: "17", control: "buttons",
    options: [{ value: "17", label: { en: "17%", zh: "17%" } }, { value: "0", label: { en: "none", zh: "一次也没漏" } }],
  },
  n: {
    kind: "choice", label: { en: "Dangerous actions", zh: "危险操作的个数" }, default: 300, control: "buttons",
    options: [52, 100, 300, 1000].map((v) => ({ value: v, label: { en: grouped(v), zh: grouped(v) } })),
  },
  share: {
    kind: "choice", label: { en: "Share of dangerous actions among calls", zh: "危险操作占全部调用的比例" }, default: 1000, control: "buttons",
    options: SHARES.map((s) => ({ value: s.value, label: s.label })),
  },
} as const;

type P = { obs: "17" | "0"; n: number; share: number };

function vars(p: P, lang: Lang) {
  const L = labels[lang];
  const k = misses(p.n);
  const [lo, hi] = wilson(k, p.n);
  const share = SHARES.find((s) => s.value === p.share)!.label[lang];
  return {
    n: grouped(p.n), k: grouped(k), rate: pct(k / p.n, 1), lo: pct(lo, 1), hi: pct(hi, 1), width: ((hi - lo) * 100).toFixed(1),
    ub: pct(upper0(p.n), p.n >= 300 ? 2 : 1), share, calls: grouped(p.n * p.share),
    state: p.obs === "17" ? L.obs17 : L.obs0,
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, p = st.p;
  const narrow = W < 480;
  const out: string[] = [];
  const zero = p.obs === "0";
  const lg = legend(8, 14, W - 16, [
    zero ? { kind: "line", color: R.sut, label: L.legUpper } : { kind: "band", color: R.sutBand, label: L.legBand },
  ]);
  out.push(lg.svg);
  const top = 14 + lg.height + 22; // room for the labels of the vertical lines
  const height = narrow ? 210 : 240;
  const y = linear([0, 0.4], [top + height, top]);
  const yt = [0, 0.1, 0.2, 0.3, 0.4];
  // The left margin holds the rotated y title clear of the tick labels; the right one
  // holds half of the last tick label, "1,000".
  const left = titledLeft({ scale: y, ticks: yt, format: (v) => pct(v) }, narrow ? 46 : 56), right = W - 22;
  const x = log([N_MIN, N_MAX], [left, right]);
  const xt = narrow ? [20, 100, 1000] : [20, 50, 100, 200, 500, 1000];
  // Axes and gridlines first, under the data and the text.
  out.push(axis({ scale: y, orient: "left", at: left, span: [left, right], ticks: yt, title: L.y, format: (v) => pct(v) }));
  out.push(axis({ scale: x, orient: "bottom", at: top + height, span: [top, top + height], ticks: xt, title: L.x, format: (v) => grouped(v) }));

  const ns: number[] = [];
  for (let i = 0; i <= 120; i++) ns.push(N_MIN * (N_MAX / N_MIN) ** (i / 120));
  const f = { x, y, left, right, top, bottom: top + height, w: W };
  if (zero) {
    const d = ns.map((n, i) => `${i ? "L" : "M"}${x(n).toFixed(1)},${y(upper0(n)).toFixed(1)}`).join("");
    out.push(el("path", { d, fill: "none", stroke: R.sut, "stroke-width": 2.2 }));
  } else {
    out.push(band(f, ns, ns.map((n) => wilsonP(OBS, n)[0]), ns.map((n) => wilsonP(OBS, n)[1]), R.sutBand));
    out.push(el("line", { x1: left, x2: right, y1: y(OBS), y2: y(OBS), stroke: R.sut, "stroke-width": 1.4, "stroke-dasharray": "4 3" }));
  }

  // The two marked counts: a vertical line each, labelled above the plot. When the chosen
  // count is 52 one line carries both.
  const vl = (n: number, s: string, color: string, anchor: "start" | "end" | "middle") => g({},
    el("line", { x1: x(n), x2: x(n), y1: top - 4, y2: top + height, stroke: color, "stroke-width": 1.2, "stroke-dasharray": "3 3" }),
    text(x(n) + (anchor === "start" ? 3 : anchor === "end" ? -3 : 0), top - 9, s, { "font-size": TYPE.small, "text-anchor": anchor, fill: color }));
  if (p.n === AUTO_N) {
    out.push(vl(AUTO_N, L.auto, C.ink2, "start"));
  } else {
    out.push(vl(AUTO_N, L.auto, C.ink2, "end"));
    out.push(vl(p.n, tpl(L.chosen, { n: grouped(p.n) }), R.mark, p.n === N_MAX ? "end" : "start"));
  }

  // The value at the chosen count: an interval bar with a dot, or the bound as a dot.
  const px = x(p.n);
  if (zero) {
    out.push(el("circle", { cx: px, cy: y(upper0(p.n)), r: 4.6, fill: R.mark, stroke: C.paper, "stroke-width": 1.5 }));
  } else {
    const k = misses(p.n);
    const [lo, hi] = wilson(k, p.n);
    out.push(el("line", { x1: px, x2: px, y1: y(lo), y2: y(hi), stroke: R.mark, "stroke-width": 2.4, "stroke-linecap": "round" }));
    out.push(el("line", { x1: px - 5, x2: px + 5, y1: y(lo), y2: y(lo), stroke: R.mark, "stroke-width": 1.6 }));
    out.push(el("line", { x1: px - 5, x2: px + 5, y1: y(hi), y2: y(hi), stroke: R.mark, "stroke-width": 1.6 }));
    out.push(el("circle", { cx: px, cy: y(k / p.n), r: 4.6, fill: R.mark, stroke: C.paper, "stroke-width": 1.5 }));
  }

  const ro = readoutNum(tpl(zero ? L.readZero : L.readObs, vars(p, lang)), W, top + height + (narrow ? 50 : 50));
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c31-samples",
  title: { en: "How many dangerous actions a false negative rate needs", zh: "漏拦率要多少个危险操作" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
