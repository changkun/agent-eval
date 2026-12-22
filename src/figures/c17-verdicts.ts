// Statistical against practical significance, as a constructed example: five
// comparisons of a new version with an old one, each a difference in success rate with
// its two-sided 95% interval. Two lines come from the decision, not from the data: the
// margin, the largest drop the decision maker accepts (the non-inferiority rule asks
// the lower end to lie above minus the margin), and the smallest gain worth acting on
// (here set equal to the margin). Each row's verdict follows from where its interval
// lies against 0, minus the margin and plus the margin; the note gives the number of
// tasks such a half-width takes when the per-task differences have an SD of 0.27 (the
// coding project's simulated data), n = (1.96 x 0.27 / half-width)^2. The intervals are
// made up for illustration.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { el, svg } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { measure } from "./lib/cards.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { rows } from "bookkit/figures/lib/rows.ts";
import { readoutNum } from "./lib/intervals.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { R } from "./lib/roles.ts";

// [mean, half-width] in points.
const CASES: Array<[string, number, number]> = [["A", 6, 2], ["B", 1.5, 1], ["C", 4, 6], ["D", 0.3, 1.8], ["E", -1, 4]];
const SD = 0.27;
// Two significant figures: 2,801 tasks reads as 2,800.
function sig2(v: number): number { const e = Math.pow(10, Math.max(0, Math.floor(Math.log10(v)) - 1)); return Math.round(v / e) * e; }

type Verdict = "big" | "small" | "sigUnclear" | "negligible" | "unclear" | "dropNs" | "smallDrop" | "drop" | "worse";
function verdict(m: number, h: number, margin: number): Verdict {
  const lo = m - h, hi = m + h;
  if (lo > margin) return "big";
  if (hi < -margin) return "worse";
  if (lo > 0) return hi < margin ? "small" : "sigUnclear";
  if (hi < 0) return lo > -margin ? "smallDrop" : "drop";
  if (lo > -margin && hi < margin) return "negligible";
  return lo > -margin ? "unclear" : "dropNs";
}

const labels = {
  zh: {
    ci: "差的 95% 区间", margin: "界值 ±{m}", x: "差：新版本减旧版本（百分点）",
    v_big: "显著，且提升至少 {m} 个点", v_small: "显著，但提升不到 {m} 个点", v_sigUnclear: "显著；提升是否达到 {m} 个点说不清",
    v_negligible: "差别在 ±{m} 以内，可以忽略", v_unclear: "不显著；可能为零，也可能超过 {m} 个点", v_dropNs: "不显著，且不能排除退步超过 {m} 个点",
    v_smallDrop: "有退步，但不到 {m} 个点", v_drop: "有退步，可能超过 {m} 个点", v_worse: "退步超过 {m} 个点",
    tasks: "约 {n} 个任务",
    read: "界值 {m} 个百分点时（为说明而设的区间）：A {a}；B {b}；C {c}；D {d}；E {e}。只看“显著与否”，A 与 B 同属一类，C、D、E 同属另一类；按界值读，它们分成{k}种结论{kNote}。",
    k3: "三", k4: "四", k5: "五", kNote: "，有几个区间结论相同",
    describe: "为说明而设的五个比较，界值 {m} 个百分点：A {a}；B {b}；C {c}；D {d}；E {e}。",
  },
  en: {
    ci: "95% interval of the difference", margin: "margin ±{m}", x: "Difference: new minus old (percentage points)",
    v_big: "significant, gain of at least {m} points", v_small: "significant, but gain below {m} points", v_sigUnclear: "significant; gain may or may not reach {m} points",
    v_negligible: "difference within ±{m}, can be ignored", v_unclear: "not significant; may be 0 or above {m} points", v_dropNs: "not significant; may regress by over {m} points",
    v_smallDrop: "regression, but below {m} points", v_drop: "regression, possibly above {m} points", v_worse: "regression above {m} points",
    tasks: "≈ {n} tasks",
    read: "With a margin of {m} percentage points (intervals set for illustration): A {a}; B {b}; C {c}; D {d}; E {e}. Judged only by whether they are significant, A and B are one class and C, D, and E another; read against the margin, they fall into {k} conclusions{kNote}.",
    k3: "three", k4: "four", k5: "five", kNote: ", with some intervals sharing the same one",
    describe: "Five comparisons set for illustration, with a margin of {m} percentage points: A {a}; B {b}; C {c}; D {d}; E {e}.",
  },
};

const params = {
  margin: { kind: "range", label: { en: "Margin set by the decision", zh: "由决策定的界值" }, min: 1, max: 6, default: 3, step: 0.5, unit: { en: "percentage points", zh: "个百分点" } },
} as const;

type P = { margin: number };

function vars(p: P, lang: Lang) {
  const L = labels[lang], m = p.margin.toFixed(1).replace(/\.0$/, "");
  const vs = CASES.map(([, mean, h]) => verdict(mean, h, p.margin));
  const v = (i: number) => tpl(L[`v_${vs[i]}`], { m });
  // At small and large margins some cases share a verdict, so the count is read off, not assumed.
  const k = new Set(vs).size;
  return { m, a: v(0), b: v(1), c: v(2), d: v(3), e: v(4), k: L[`k${k as 3 | 4 | 5}`], kNote: k < CASES.length ? L.kNote : "" };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], p = st.p, W = st.w, m = p.margin;
  const ms = m.toFixed(1).replace(/\.0$/, "");
  const out: string[] = [];
  const lg = legend(10, 14, W - 20, [
    { kind: "line", color: R.sut, label: L.ci, width: 3 },
    { kind: "dash", color: R.mark, label: tpl(L.margin, { m: ms }) },
  ]);
  out.push(lg.svg);
  const top = 14 + lg.height + 6;
  const notes = CASES.map(([, mean, h]) => {
    const n = sig2(((1.96 * SD) / (h / 100)) ** 2);
    return `${tpl(L[`v_${verdict(mean, h, m)}`], { m: ms })} · ${tpl(L.tasks, { n: n.toLocaleString("en-US") })}`;
  });
  // The note gutter fits the longest note (the verdicts change with the margin, so the
  // widest of all of them is used and the plot does not jump as the slider moves).
  const widest = Math.max(...(Object.keys(L) as Array<keyof typeof L>).filter((k) => k.startsWith("v_")).map((k) => measure(tpl(L[k], { m: "4.5" }), TYPE.small))) + measure(" · 约 2,800 个任务", TYPE.small);
  const rw = rows({ w: W, top, n: CASES.length, gutter: 40, noteGutter: Math.ceil(widest) + 24, rowH: 36, narrowRowH: 44 });
  const x = linear([-10, 12], [rw.left, rw.right]);
  // On a phone each row's name and note sit above its marks, so the zero line, the
  // margins and the band are drawn only across the marks of each row.
  const spans: Array<[number, number]> = rw.narrow ? CASES.map((_, i) => [rw.cy(i) - 9, rw.cy(i) + 9]) : [[top, rw.bottom + 4]];
  for (const [y1, y2] of spans) {
    out.push(el("rect", { x: x(-m), y: y1, width: x(m) - x(-m), height: y2 - y1, fill: C.panel }));
    out.push(el("line", { x1: x(0), x2: x(0), y1, y2, stroke: C.ink3, "stroke-width": 1 }));
    for (const v of [-m, m]) out.push(el("line", { x1: x(v), x2: x(v), y1, y2, stroke: R.mark, "stroke-width": 1.5, "stroke-dasharray": "5 3" }));
  }
  out.push(axis({ scale: x, orient: "bottom", at: rw.bottom + 4, span: [top, rw.bottom + 4], grid: !rw.narrow, title: L.x, ticks: [-10, -5, 0, 5, 10], format: (v) => (v > 0 ? `+${v}` : v < 0 ? `−${-v}` : "0") }));
  CASES.forEach(([name, mean, h], i) => {
    const y = rw.cy(i), vd = verdict(mean, h, m);
    const note = notes[i];
    out.push(rw.label(i, name, { note, strong: vd === "big" || vd === "worse" }));
    const col = vd === "big" ? R.ok : vd === "worse" ? R.fail : vd === "drop" || vd === "dropNs" || vd === "smallDrop" ? R.warn : R.sut;
    out.push(el("line", { x1: x(mean - h), x2: x(mean + h), y1: y, y2: y, stroke: col, "stroke-width": 3 }));
    out.push(el("circle", { cx: x(mean), cy: y, r: 4.5, fill: col, stroke: C.paper, "stroke-width": 1.4 }));
  });
  const ro = readoutNum(tpl(L.read, vars(p, lang)), W - 24, rw.bottom + 52);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c17-verdicts",
  title: { en: "Significant does not mean important", zh: "显著不等于重要" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
