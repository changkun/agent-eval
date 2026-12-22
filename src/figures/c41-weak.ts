// What correcting a judge's success rate can and cannot fix when the systems it grades
// become stronger than it, and the reference it is calibrated against is itself a
// fallible grader: a constructed model, not a fit to any judge or expert.
//
// Ability is one abstract scale on which systems and graders both sit. A system of
// ability t truly succeeds with probability p(t) = 1 / (1 + exp(-0.6 t)). A grader of
// level g misses a failed output (passes it) with probability
//   FPR_g(t) = f0 + (0.9 - f0) / (1 + exp(-(t - g) / 0.4)),
// low while the system is well below the grader and rising towards 0.9 once the
// system passes it: the flaws of a stronger system's failures are harder for the grader
// to see. Each grader also fails a good output with a fixed probability FNR. The judge
// sits at level 0 (f0 = 4%, FNR = 8%); the expert at a level the reader sets
// (f0 = 2%, FNR = 2%). Given the true outcome, the two graders err independently.
//
// The judge's success rate is m(t) = p(1 - FNR_J) + (1 - p) FPR_J(t). Chapter 11 corrects
// it with error rates estimated on a calibration sample labeled by the expert. Taking
// the expert's verdict as the reference, the judge model's two error rates on a system of
// ability t are
//   b(t) = P(judge passes | expert fails),  a(t) = P(judge fails | expert passes),
// computed from the model above. All values are expected values (an unlimited
// calibration sample), so the figure shows bias, not sampling noise.
//   corrected with a sample from the calibration system t0:
//        (m(t) - b(t0)) / (1 - a(t0) - b(t0)), clipped to [0, 1];
//   corrected with a sample from the system itself: exactly the expert's success rate,
//        because m = (1 - a) m_E + b (1 - m_E) holds for any reference, so the
//        correction recovers the reference's rate, whatever its own errors.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { curve, frame, frameAxes, legend } from "bookkit/figures/lib/plot.ts";
import { readout } from "bookkit/figures/lib/rows.ts";
import { el, g, svg } from "bookkit/figures/lib/svg.ts";
import { C } from "bookkit/figures/lib/theme.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { R } from "./lib/roles.ts";

type P = { t: number; t0: number; gE: number };

const sig = (z: number) => 1 / (1 + Math.exp(-z));
const truth = (t: number) => sig(0.6 * t);
const J = { g: 0, f0: 0.04, fnr: 0.08 };
const E = { f0: 0.02, fnr: 0.02 };
const fpr = (t: number, g: number, f0: number) => f0 + (0.9 - f0) * sig((t - g) / 0.4);

export function model(t: number, t0: number, gE: number) {
  const rates = (s: number) => {
    const p = truth(s), fJ = fpr(s, J.g, J.f0), fE = fpr(s, gE, E.f0);
    const pE0 = p * E.fnr + (1 - p) * (1 - fE);
    const b = (p * E.fnr * (1 - J.fnr) + (1 - p) * (1 - fE) * fJ) / pE0;
    const a = (p * (1 - E.fnr) * J.fnr + (1 - p) * fE * (1 - fJ)) / (1 - pE0);
    return { p, fJ, fE, a, b };
  };
  const now = rates(t), cal = rates(t0);
  const m = now.p * (1 - J.fnr) + (1 - now.p) * now.fJ;
  const mE = now.p * (1 - E.fnr) + (1 - now.p) * now.fE;
  const j0 = 1 - cal.a - cal.b;
  const raw = (m - cal.b) / j0;
  return { p: now.p, m, mE, stale: Math.min(1, Math.max(0, raw)), clipped: raw > 1 ? 1 : raw < 0 ? -1 : 0, fJ: now.fJ, calFpr: cal.b, calFnr: cal.a, j0, defined: j0 > 0.02 };
}

const labels = {
  zh: {
    truth: "真实成功率", expert: "专家给出的成功率", judge: "评审模型给出的成功率", stale: "用校准系统上的错误率校正后",
    lj: "评审模型的水平", le: "专家的水平", cal: "校准样本取自的系统",
    x: "被测系统的能力（为说明而设的刻度）", y: "成功率",
    read: "三角处的被测系统：真实成功率 {p}，专家判 {mE}，评审模型判 {m}。在能力为 {t0} 的系统上抽校准样本，以专家的判定为准估计评审模型的错误率（假阳性率 {cf}、假阴性率 {cn}），按第 11 章的式子校正后是 {st}{clip}，偏了 {e1} 个百分点。在三角处的系统上重新校准，校正后正好等于专家判的 {mE}，偏 {e2} 个百分点：校正只能消除评审模型与专家之间的差。",
    clipHi: "（截在 100%）", clipLo: "（截在 0%）",
    near: "校准系统上两个错误率之和是 {sum}，接近 100%：校准样本稍有抽样误差，校正结果就会大幅摆动。",
    undef: "三角处的被测系统：真实成功率 {p}，专家判 {mE}，评审模型判 {m}。在能力为 {t0} 的系统上，评审模型相对专家的两个错误率之和是 {sum}，几乎到了 100%：校正式的分母只剩 {den}，校正出来的数没有意义，图中不画校正后的曲线，圆环只标出校准系统的位置。",
    describe: "构造的模型：被测系统的能力超过评审模型之后，评审模型的假阳性率急剧上升。能力为 {t} 的系统真实成功率 {p}，评审模型判 {m}；用能力为 {t0} 的系统上的校准样本校正后是 {st}，偏了 {e1} 个百分点；在同一系统上对照专家校准，校正后等于专家判的 {mE}，偏 {e2} 个百分点。",
  },
  en: {
    truth: "true success rate", expert: "success rate by the expert", judge: "success rate by the judge model", stale: "corrected with the calibration system's error rates",
    lj: "judge model's level", le: "expert's level", cal: "system the calibration sample came from",
    x: "Ability of the system (scale set for illustration)", y: "Success rate",
    read: "The system at the triangle: true success rate {p}, {mE} by the expert, {m} by the judge model. With a calibration sample from a system of ability {t0}, labeled by the expert, the judge model's error rates come out at {cf} false positives and {cn} false negatives; the correction of Chapter 11 then gives {st}{clip}, off by {e1} points. Recalibrated on the system at the triangle, the correction lands exactly on the expert's {mE}, off by {e2} points: correcting removes only the difference between the judge model and the expert.",
    clipHi: " (clipped at 100%)", clipLo: " (clipped at 0%)",
    near: "On the calibration system the two error rates sum to {sum}, close to 100%: a little sampling error in the calibration sample swings the corrected value widely.",
    undef: "The system at the triangle: true success rate {p}, {mE} by the expert, {m} by the judge model. On a system of ability {t0} the judge model's two error rates against the expert sum to {sum}, almost 100%: the correction's denominator is only {den}, so a corrected value means nothing; the corrected curve is not drawn, and the ring only marks the calibration system.",
    describe: "A constructed model: once the system under test passes the judge model's level, the judge model's false positive rate rises steeply. A system of ability {t} truly succeeds {p}; the judge model reports {m}; corrected with a calibration sample from a system of ability {t0} it gives {st}, off by {e1} points; calibrated against the expert on the same system, the correction equals the expert's {mE}, off by {e2} points.",
  },
};

const params = {
  t: { kind: "range", label: { en: "Ability of the system under test", zh: "被测系统的能力" }, min: -3, max: 3, default: 1.5, step: 0.1 },
  t0: { kind: "range", label: { en: "Ability of the calibration system", zh: "校准样本取自的系统的能力" }, min: -3, max: 3, default: -1.5, step: 0.1 },
  gE: { kind: "range", label: { en: "Expert's level", zh: "专家的水平" }, min: 0.5, max: 3, default: 1.5, step: 0.1 },
} as const;

const pts = (v: number) => {
  const s = (v * 100).toFixed(1);
  return s === "-0.0" ? "0.0" : s.replace("-", "−");
};
const num = (v: number) => v.toFixed(1).replace("-", "−");

function vars(p: P, lang: Lang) {
  const L = labels[lang], o = model(p.t, p.t0, p.gE);
  return {
    t: num(p.t), t0: num(p.t0), p: pct(o.p, 1), m: pct(o.m, 1), mE: pct(o.mE, 1), st: pct(o.stale, 1),
    cf: pct(o.calFpr, 1), cn: pct(o.calFnr, 1), e1: pts(o.stale - o.p), e2: pts(o.mE - o.p),
    clip: o.clipped > 0 ? L.clipHi : o.clipped < 0 ? L.clipLo : "", sum: pct(o.calFpr + o.calFnr, 1), den: pct(o.j0, 1),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, p = st.p, narrow = W < 480;
  const out: string[] = [];
  const o = model(p.t, p.t0, p.gE);
  // Without a usable correction the corrected curve is not drawn, so its legend entry goes.
  const lg = legend(8, 14, W - 16, [
    { kind: "dash", color: C.ink, label: L.truth },
    { kind: "line", color: R.human, label: L.expert },
    { kind: "line", color: R.grader, label: L.judge },
    ...(o.defined ? [{ kind: "line" as const, color: R.sut, label: L.stale, width: 2.8 }] : []),
    { kind: "dash", color: R.grader, label: L.lj, width: 1.2 },
    { kind: "dash", color: R.human, label: L.le, width: 1.2 },
    { kind: "ring", color: R.sut, label: L.cal },
  ]);
  out.push(lg.svg);
  const fo = { w: W, top: 14 + lg.height + 10, height: narrow ? 220 : 280, xDomain: [-3, 3] as [number, number], yDomain: [0, 1] as [number, number], xTitle: L.x, yTitle: L.y, yFormat: (v: number) => pct(v) };
  const f = frame({ ...fo, left: frame(fo).left + (narrow ? 8 : 0), right: W - 18 });
  out.push(frameAxes(f, { xTitle: L.x, yTitle: L.y, yFormat: (v) => pct(v), xFormat: num }));
  // The two graders' levels, as dashed verticals in their colors.
  for (const [lv, color] of [[J.g, R.grader], [p.gE, R.human]] as Array<[number, string]>) {
    out.push(el("line", { x1: f.x(lv), x2: f.x(lv), y1: f.top, y2: f.bottom, stroke: color, "stroke-width": 1.2, "stroke-dasharray": "4 3" }));
  }
  const xs: number[] = [];
  for (let t = -3; t <= 3.0001; t += 0.02) xs.push(t);
  const at = xs.map((t) => model(t, p.t0, p.gE));
  out.push(curve(f, xs, at.map((o) => o.p), { stroke: C.ink, "stroke-width": 1.6, "stroke-dasharray": "5 4" }));
  out.push(curve(f, xs, at.map((o) => o.mE), { stroke: R.human, "stroke-width": 2 }));
  out.push(curve(f, xs, at.map((o) => o.m), { stroke: R.grader, "stroke-width": 2 }));
  // The calibration system: where the corrected curve meets the expert's. The ring sits
  // on the expert's curve, which is where a usable correction would meet it, so it is
  // drawn even when the correction is not.
  const c0 = model(p.t0, p.t0, p.gE);
  if (o.defined) out.push(curve(f, xs, at.map((q) => q.stale), { stroke: R.sut, "stroke-width": 2.8 }));
  out.push(el("circle", { cx: f.x(p.t0), cy: f.y(c0.mE), r: 5.5, fill: C.paper, stroke: R.sut, "stroke-width": 2 }));
  // The system under test: a vertical rule and a dot on each curve.
  // The rule runs only between the lowest and the highest dot, so a grader's level line
  // at the same ability stays visible; a small triangle marks the system on the axis.
  const marks: Array<[number, string]> = [[o.p, C.ink], [o.mE, R.human], [o.m, R.grader]];
  if (o.defined) marks.push([o.stale, R.sut]);
  const vs = marks.map(([v]) => f.y(v));
  out.push(el("line", { x1: f.x(p.t), x2: f.x(p.t), y1: Math.min(...vs), y2: Math.max(...vs), stroke: C.ink3, "stroke-width": 1.4 }));
  const tx = f.x(p.t), ty = f.bottom;
  out.push(el("path", { d: `M${tx},${ty - 1}L${tx - 5},${ty - 9}L${tx + 5},${ty - 9}Z`, fill: C.ink2 }));
  for (const [v, color] of marks) {
    out.push(el("circle", { cx: f.x(p.t), cy: f.y(v), r: 4, fill: color, stroke: C.paper, "stroke-width": 1.5 }));
  }
  const ro = readout(readText(p, lang), W - 16, f.bottom + 52);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), g({}, ...out));
}

function readText(p: P, lang: Lang): string {
  const L = labels[lang], o = model(p.t, p.t0, p.gE), v = vars(p, lang);
  if (!o.defined) return tpl(L.undef, v);
  return tpl(L.read, v) + (o.j0 < 0.2 ? tpl(L.near, v) : "");
}

function describe(st: State<P>, lang: Lang): string {
  const o = model(st.p.t, st.p.t0, st.p.gE);
  return o.defined ? tpl(labels[lang].describe, vars(st.p, lang)) : tpl(labels[lang].undef, vars(st.p, lang));
}

export default defineFigure({
  name: "c41-weak",
  title: { en: "Correcting a judge model weaker than the system", zh: "评审模型弱于被测系统时的校正" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    same: (p) => ({ ...p, t0: 1.5 }),
    weak: (p) => ({ ...p, t: -2 }),
    expert: (p) => ({ ...p, gE: 3, t: 2.5 }),
  },
});
