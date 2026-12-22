// What reading n transcripts can find. If a kind of failure shows up in a share p of
// all trials, and the n transcripts are drawn at random, the number of them that show
// it is binomial(n, p). The bars are that distribution; the first bar, no transcript
// showing it at all, has probability (1 - p)^n and is marked. The readout gives the
// chance of seeing the failure at least once, the number of transcripts needed to see
// it with 95% probability, and the upper bound on the share that a clean read of n
// transcripts supports (1 - 0.05^(1/n), close to 3/n). A model of random sampling, not
// a measurement.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { el, labelWidth, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { axis, titledLeft } from "bookkit/figures/lib/axis.ts";
import { readout } from "bookkit/figures/lib/rows.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { R } from "./lib/roles.ts";

const labels = {
  zh: {
    x: "n 条轨迹中出现这类失败的条数", y: "概率",
    zero: "一次也看不到",
    read: "这类失败占全部试验的 {p}，人工抽查时随机抽 {n} 条轨迹：一次也看不到的概率是 {p0}，至少看到一次的概率是 {p1}，平均看到 {mean} 次。要有 95% 的把握至少看到一次，需要读 {need} 条。反过来，读完 {n} 条一次也没看到，只能说明它的比例大致低于 {ub}。",
    describe: "这类失败占 {p} 时，读 {n} 条轨迹至少看到一次的概率是 {p1}，一次也看不到的概率是 {p0}；要有 95% 的把握看到它，需要 {need} 条。",
  },
  en: {
    x: "Transcripts out of n that show this failure", y: "Probability",
    zero: "never seen",
    read: "This failure occurs in {p} of all trials and {n} transcripts are read at random: the chance of never seeing it is {p0}, of seeing it at least once {p1}; on average it shows up {mean} times. Seeing it at least once with 95% probability takes {need} transcripts. Conversely, {n} clean transcripts only show that its share is below about {ub}.",
    describe: "With the failure in {p} of trials, reading {n} transcripts finds it at least once with probability {p1} and misses it with probability {p0}; 95% needs {need} transcripts.",
  },
};

const params = {
  p: { kind: "range", label: { en: "Share of trials with the failure p", zh: "这类失败占全部试验的比例 p" }, min: 0.005, max: 0.3, default: 0.05, step: 0.005, percent: true },
  n: { kind: "range", label: { en: "Transcripts read n", zh: "读的轨迹条数 n" }, min: 5, max: 300, default: 20, step: 1 },
} as const;

type P = { p: number; n: number };

function pmf(n: number, p: number, kmax: number): number[] {
  // log-space recurrence: no underflow at large n
  const out: number[] = [];
  let lp = n * Math.log(1 - p);
  for (let k = 0; k <= kmax; k++) {
    out.push(Math.exp(lp));
    lp += Math.log((n - k) / (k + 1)) + Math.log(p / (1 - p));
  }
  return out;
}

function vars(p: P) {
  const p0 = Math.pow(1 - p.p, p.n);
  const need = Math.ceil(Math.log(0.05) / Math.log(1 - p.p));
  const ub = 1 - Math.pow(0.05, 1 / p.n);
  return {
    p: pct(p.p, p.p < 0.01 ? 1 : 0), n: p.n, p0: pct(p0, p0 < 0.01 ? 1 : 0), p1: pct(1 - p0, 1 - p0 > 0.99 ? 1 : 0),
    mean: (p.n * p.p).toFixed(p.n * p.p < 10 ? 1 : 0), need, ub: pct(ub, ub < 0.1 ? 1 : 0),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], p = st.p, W = st.w, narrow = W < 480;
  const mu = p.n * p.p, sd = Math.sqrt(p.n * p.p * (1 - p.p));
  const kmax = Math.min(p.n, Math.max(8, Math.ceil(mu + 4 * sd + 1)));
  const probs = pmf(p.n, p.p, kmax);
  const ymax = Math.max(0.1, Math.ceil(Math.max(...probs) * 10 + 0.5) / 10);
  const top = 12, H = narrow ? 170 : 200;
  const y = linear([0, ymax], [top + H, top]);
  const fmtY = (v: number) => pct(v);
  const left = titledLeft({ scale: y, count: 4, format: fmtY }, narrow ? 40 : 52);
  const right = W - 10;
  const x = linear([-0.6, kmax + 0.6], [left, right]);
  const out: string[] = [];
  out.push(axis({ scale: y, orient: "left", at: left, span: [left, right], title: L.y, count: 4, format: fmtY }));
  const step = Math.max(1, Math.ceil(kmax / (narrow ? 6 : 12)));
  const ticks = Array.from({ length: Math.floor(kmax / step) + 1 }, (_, i) => i * step);
  out.push(axis({ scale: x, orient: "bottom", at: top + H, span: [top, top + H], title: L.x, ticks, format: (v) => String(v), grid: false }));
  const bw = Math.max(2, Math.min(28, (x(1) - x(0)) * 0.7));
  probs.forEach((pr, k) => {
    const px = x(k), py = y(pr);
    out.push(el("rect", { x: px - bw / 2, y: py, width: bw, height: top + H - py, fill: k === 0 ? R.mark : R.sut, opacity: k === 0 ? 0.9 : 0.55, rx: 1.5 }));
  });
  // Name the first bar in a key at the top right, where the right tail of the distribution is low.
  const p0 = probs[0];
  const key = `${L.zero} ${pct(p0, p0 < 0.01 ? 1 : 0)}`;
  out.push(el("rect", { x: right - 4 - labelWidth(key) * TYPE.small / 12 - 18, y: top + 3, width: 9, height: 9, fill: R.mark, opacity: 0.9, rx: 1.5 }));
  out.push(text(right - 4, top + 11, key, { "font-size": TYPE.small, "text-anchor": "end", class: "fig-t-halo", fill: R.mark }));
  const ro = readout(tpl(L.read, vars(p)), W, top + H + 52);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p));
}

export default defineFigure({
  name: "c05-spotcheck",
  title: { en: "What reading n transcripts can find", zh: "读 n 条轨迹能发现什么" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
