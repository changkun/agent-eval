// Comparing two systems through a judge model that favours one of them. Data: the
// companion dataset's travel project (simulated data), systems M2-H1 (A) and M2-H1+ (B),
// main design (user U1), without infrastructure failures and without tasks T43, T60 and
// T06, whose programmatic reference is itself wrong or ambiguous; 57 tasks, the
// programmatic verdict standing in for a person's label. The companion judge has the same
// error rates for every system. The favour is constructed: on A's truly failed trials the
// judge's fail verdict is turned into a pass with probability 0.18 (one fixed uniform
// draw per trial), as a judge swayed by A's style would, raising A's false positive rate
// from 5.8% to 26.5% on these trials; B's verdicts are untouched.
//
// Each row is the difference B - A in success rate with a 95% interval, computed per task
// (both systems ran the same tasks): by the programmatic verdict; by the judge as it is,
// raw and corrected with one calibration sample shared by the two systems; by the
// favouring judge, raw, corrected with a shared sample, and corrected with a sample per
// system. The point estimates use the error rates measured on all trials of the pool in
// question (what a calibration sample estimates on average); the intervals add the
// calibration sample's variance by the delta method for k trials labelled by hand in
// total, split in two halves when each system gets its own sample, with the calibration sample's
// failures and successes in the pool's proportions. Superiority is read by the book's
// rule: the two-sided 95% interval excludes 0.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { readout, rows } from "bookkit/figures/lib/rows.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { el, g, svg } from "bookkit/figures/lib/svg.ts";
import { C } from "bookkit/figures/lib/theme.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { dataset } from "./lib/dataset.ts";
import { rng } from "./lib/sim.ts";
import { R } from "./lib/roles.ts";
import { rowGrid } from "./lib/charts.ts";

const EXCLUDE = new Set(["T43", "T60", "T06"]);
const A = "M2-H1", B = "M2-H1+";
const FAVOUR = 0.18;
const Z = 1.96;

interface Trial { sys: 0 | 1; task: string; ref: number; judge: number; biased: number }
let trials: Trial[] | null = null;

function load(): Trial[] {
  if (trials) return trials;
  const d = dataset("travel");
  const r = rng(20261112);
  trials = d.trials.rows
    .filter((x) => x.user === "U1" && !x.infra_error && !EXCLUDE.has(x.task as string) && (x.system === A || x.system === B))
    .map((x) => {
      const u = r();
      const sys = x.system === A ? 0 : 1;
      const ref = x.success as number, judge = x.judge_1 as number;
      const biased = sys === 0 && ref === 0 && judge === 0 && u < FAVOUR ? 1 : judge;
      return { sys, task: x.task as string, ref, judge, biased } as Trial;
    });
  return trials;
}

interface Rates { fpr: number; fnr: number; pi: number }
function rates(ts: Trial[], key: "judge" | "biased"): Rates {
  let fp = 0, n0 = 0, fn = 0, n1 = 0;
  for (const t of ts) { if (t.ref) { n1++; if (!t[key]) fn++; } else { n0++; if (t[key]) fp++; } }
  return { fpr: fp / n0, fnr: fn / n1, pi: n1 / (n0 + n1) };
}

// Per-task means of a column for one system, over the tasks both systems ran.
function taskMeans(ts: Trial[], tasks: string[], sys: 0 | 1, f: (t: Trial) => number): number[] {
  return tasks.map((tk) => {
    const xs = ts.filter((t) => t.sys === sys && t.task === tk);
    return xs.reduce((a, t) => a + f(t), 0) / xs.length;
  });
}
const mean = (xs: number[]) => xs.reduce((a, v) => a + v, 0) / xs.length;
const varOfMean = (xs: number[]) => { const m = mean(xs); return xs.reduce((a, v) => a + (v - m) ** 2, 0) / (xs.length - 1) / xs.length; };

// Variances of estimated error rates from a calibration sample of k trials with failures and
// successes in proportion pi.
const vRates = (r: Rates, k: number) => ({ vf: (r.fpr * (1 - r.fpr)) / ((1 - r.pi) * k), vn: (r.fnr * (1 - r.fnr)) / (r.pi * k) });

interface Row { est: number; lo: number; hi: number }
const row = (est: number, v: number): Row => ({ est, lo: est - Z * Math.sqrt(v), hi: est + Z * Math.sqrt(v) });

const cache = new Map<number, ReturnType<typeof build>>();
function build(k: number) {
  const ts = load();
  const tasks = [...new Set(ts.map((t) => t.task))].sort();
  const T = tasks.length;
  const refA = taskMeans(ts, tasks, 0, (t) => t.ref), refB = taskMeans(ts, tasks, 1, (t) => t.ref);
  const jA = taskMeans(ts, tasks, 0, (t) => t.judge), jB = taskMeans(ts, tasks, 1, (t) => t.judge);
  const bA = taskMeans(ts, tasks, 0, (t) => t.biased);
  const diff = (x: number[], y: number[]) => x.map((v, i) => v - y[i]);
  const ref = row(mean(diff(refB, refA)), varOfMean(diff(refB, refA)));
  // Shared calibration: one pair of error rates for both systems.
  const shared = (a: number[], key: "judge" | "biased") => {
    const r = rates(ts, key), J = 1 - r.fpr - r.fnr, { vf, vn } = vRates(r, k);
    const d = diff(jB, a);
    const thA = (mean(a) - r.fpr) / J, thB = (mean(jB) - r.fpr) / J;
    return { r, raw: row(mean(d), varOfMean(d)), cor: row(mean(d) / J, varOfMean(d) / J ** 2 + ((thB - thA) ** 2 * (vf + vn)) / J ** 2) };
  };
  const plain = shared(jA, "judge"), fav = shared(bA, "biased");
  // Per-system calibration: each system's own error rates, k/2 trials each.
  const rA = rates(ts.filter((t) => t.sys === 0), "biased"), rB = rates(ts.filter((t) => t.sys === 1), "judge");
  const JA = 1 - rA.fpr - rA.fnr, JB = 1 - rB.fpr - rB.fnr;
  const thA = (mean(bA) - rA.fpr) / JA, thB = (mean(jB) - rB.fpr) / JB;
  const e = jB.map((v, i) => v / JB - bA[i] / JA);
  const cA = vRates(rA, k / 2), cB = vRates(rB, k / 2);
  const vCal = ((1 - thA) ** 2 * cA.vf + thA ** 2 * cA.vn) / JA ** 2 + ((1 - thB) ** 2 * cB.vf + thB ** 2 * cB.vn) / JB ** 2;
  const per = row(thB - thA, varOfMean(e) + vCal);
  return { T, ref, plain, fav, per, rA, rB };
}
export function compute(k: number) {
  const hit = cache.get(k);
  if (hit) return hit;
  const out = build(k);
  cache.set(k, out);
  return out;
}

const labels = {
  zh: {
    ref: "程序判定（参考）", plainRaw: "评审模型，原始", plainCor: "评审模型，共用校准样本校正",
    favRaw: "偏向 A 的评审模型，原始", favCor: "偏向 A，共用校准样本校正", favPer: "偏向 A，各自校准",
    x: "B − A 的成功率之差（百分点，线为 95% 区间）",
    sysNote: "两个系统错误率相同", favNote: "A 的假阳性率被抬高",
    yes: "区间不含 0，判定 B 更好", no: "区间含 0，不能判定 B 更好", worse: "区间不含 0，而且判定 A 更好",
    read: "随书模拟数据，{T} 个任务。程序判定 B 比 A 高 {d0} 个百分点（{l0} 到 {h0}）。评审模型对两个系统一视同仁时，原始差 {d1}，用一份 {k} 次的校准样本校正后 {d2}（{l2} 到 {h2}）。评审模型偏向 A 时（A 的假阳性率 {fA}，B 的 {fB}）：原始差 {d3}（{l3} 到 {h3}），{v3}；用共用的校准样本校正后 {d4}（{l4} 到 {h4}），{v4}；两个系统各标注 {kh} 次、各自校正后 {d5}（{l5} 到 {h5}），{v5}。",
    describe: "随书模拟数据上构造的偏向：评审模型对系统 A 的失败更宽松。程序判定 B 比 A 高 {d0} 个百分点；偏向的评审模型给出 {d3}，共用一份校准样本校正后仍是 {d4}；每个系统各自校准后是 {d5}（95% 区间 {l5} 到 {h5}）。",
  },
  en: {
    ref: "programmatic verdict (reference)", plainRaw: "judge, raw", plainCor: "judge, shared calibration",
    favRaw: "favoring A, raw", favCor: "favoring A, shared calibration", favPer: "favoring A, separate calibration",
    x: "B − A in success rate (points, 95% interval)",
    sysNote: "same error rates for both", favNote: "A's false positive rate raised",
    yes: "the interval excludes 0: B is judged better", no: "the interval contains 0: B cannot be judged better", worse: "the interval excludes 0, and A is judged better",
    read: "Simulated companion data, {T} tasks. By the programmatic verdict B leads A by {d0} points ({l0} to {h0}). With a judge model that treats both alike, the raw difference is {d1}, and {d2} ({l2} to {h2}) after correcting with one shared calibration sample of {k} trials. With the judge model favoring A (false positive rate {fA} on A, {fB} on B): raw {d3} ({l3} to {h3}), {v3}; corrected with a shared calibration sample {d4} ({l4} to {h4}), {v4}; with {kh} trials of each system annotated and each corrected with its own rates {d5} ({l5} to {h5}), {v5}.",
    describe: "A favor constructed on simulated companion data: the judge model is more lenient on system A's failures. By the programmatic verdict B leads A by {d0} points; the favoring judge model gives {d3}, still {d4} after a correction with one shared calibration sample; with a calibration sample and a correction per system it gives {d5} (95% interval {l5} to {h5}).",
  },
};

const params = {
  k: {
    kind: "choice", label: { en: "Trials annotated by hand, total", zh: "人工标注的试验总数" },
    options: [100, 200, 400, 800].map((v) => ({ value: v, label: { en: String(v), zh: String(v) } })), default: 200, control: "buttons",
  },
} as const;

type P = { k: number };
const pts = (v: number) => (v * 100).toFixed(1).replace("-", "−");

function vars(p: P, lang: Lang) {
  const L = labels[lang], r = compute(p.k);
  const verdict = (x: Row) => (x.lo > 0 ? L.yes : x.hi < 0 ? L.worse : L.no);
  return {
    T: r.T, k: p.k, kh: p.k / 2,
    d0: pts(r.ref.est), l0: pts(r.ref.lo), h0: pts(r.ref.hi),
    d1: pts(r.plain.raw.est), d2: pts(r.plain.cor.est), l2: pts(r.plain.cor.lo), h2: pts(r.plain.cor.hi),
    d3: pts(r.fav.raw.est), l3: pts(r.fav.raw.lo), h3: pts(r.fav.raw.hi), v3: verdict(r.fav.raw),
    d4: pts(r.fav.cor.est), l4: pts(r.fav.cor.lo), h4: pts(r.fav.cor.hi), v4: verdict(r.fav.cor),
    d5: pts(r.per.est), l5: pts(r.per.lo), h5: pts(r.per.hi), v5: verdict(r.per),
    fA: (r.rA.fpr * 100).toFixed(1) + "%", fB: (r.rB.fpr * 100).toFixed(1) + "%",
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, r = compute(st.p.k);
  const out: string[] = [];
  const items: Array<{ name: string; note?: string; v: Row; color: string; strong?: boolean }> = [
    { name: L.ref, v: r.ref, color: R.mark, strong: true },
    { name: L.plainRaw, note: L.sysNote, v: r.plain.raw, color: R.grader },
    { name: L.plainCor, v: r.plain.cor, color: R.grader },
    { name: L.favRaw, note: L.favNote, v: r.fav.raw, color: R.s3 },
    { name: L.favCor, v: r.fav.cor, color: R.s3 },
    { name: L.favPer, v: r.per, color: R.sut, strong: true },
  ];
  const lay = rows({ w: W, top: 8, n: items.length, gutter: 200, noteGutter: 18, rowH: 32, narrowRowH: 40 });
  const x = linear([-0.3, 0.4], [lay.left, lay.right]);
  // The gridlines go per row on a phone, clear of the names above the marks (rowGrid).
  const count = lay.narrow ? 4 : 8;
  out.push(...rowGrid(lay, x, { count }, lay.bottom + 4));
  out.push(axis({ scale: x, orient: "bottom", at: lay.bottom + 4, span: [lay.top, lay.bottom + 4], grid: false, title: L.x, count, format: (v) => (v * 100).toFixed(0).replace("-", "−") }));
  // Zero and the reference difference as marks on each row: on a phone the row names sit
  // above the rows, and a full-height line would cross them.
  items.forEach((_, i) => {
    const cy = lay.cy(i);
    out.push(el("line", { x1: x(0), x2: x(0), y1: cy - 11, y2: cy + 11, stroke: C.ink, "stroke-width": 1.2 }));
    out.push(el("line", { x1: x(r.ref.est), x2: x(r.ref.est), y1: cy - 11, y2: cy + 11, stroke: R.mark, "stroke-width": 1.2, "stroke-dasharray": "3 2" }));
  });
  items.forEach((it, i) => {
    const cy = lay.cy(i);
    out.push(lay.label(i, it.name, { note: lay.narrow ? it.note : undefined, strong: it.strong }));
    if (i === 0 || i === 2) out.push(lay.rule(i));
    const x1 = x(Math.max(-0.3, it.v.lo)), x2 = x(Math.min(0.4, it.v.hi));
    out.push(el("line", { x1, x2, y1: cy, y2: cy, stroke: it.color, "stroke-width": 2.2, "stroke-linecap": "round" }));
    out.push(el("line", { x1, x2: x1, y1: cy - 5, y2: cy + 5, stroke: it.color, "stroke-width": 1.6 }));
    out.push(el("line", { x1: x2, x2, y1: cy - 5, y2: cy + 5, stroke: it.color, "stroke-width": 1.6 }));
    out.push(el("circle", { cx: x(it.v.est), cy, r: 4.6, fill: it.color, stroke: C.paper, "stroke-width": 1.5 }));
  });
  const ro = readout(tpl(L.read, vars(st.p, lang)), W - 16, lay.bottom + 4 + 52);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), g({}, ...out));
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c11-favour",
  title: { en: "A judge model that favors one system", zh: "偏向一个系统的评审模型" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    small: (p) => ({ ...p, k: 100 }),
    large: (p) => ({ ...p, k: 800 }),
  },
});
