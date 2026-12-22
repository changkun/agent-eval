// Which tasks change difficulty between text and voice: item-level differential
// functioning (chapter 18, code/stats/items.py dif_items) on the public per-task results
// of the τ-bench leaderboard, downloaded 13 December 2026; `code/taubench/voice.py dif
// --figure` prints the constants D below. One dot per task: the Wald statistic z of the task's shift
// in log-odds in voice after the common drop is taken out (positive: harder in voice than
// the drop predicts). Dashed lines: the Bonferroni threshold for that many tasks. Three
// arrangements: (A) all 278 tasks, eight text submissions (four trials each, GPT-5.2 as
// the simulated user) against seventeen voice submissions (one trial each, realistic
// audio, GPT-4.1 as the simulated user); (A') the same with only the seven voice
// submissions at 60% or more, closer in ability to the text ones; (B) the 114 telecom
// tasks, whose definitions are unchanged since 2025, with three 2025 text runs that used
// GPT-4.1 as the simulated user, so both sides have the same simulator model. Ringed:
// Retail tasks in τ-Voice's Voice-Fragile cohort (passed in text, failed by most
// providers with clean audio); ringed in the warning color, the six tasks significantly
// easier in voice under (A), none of them a voice effect when read: retail 5, 38, 64 and
// 66, where the simulated user fills in what the task leaves open, and airline 6 and 31,
// whose expected end state is the initial one, so an agent that changes nothing passes.
// Only these derived values are embedded; the per-task results are not redistributed.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { el, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { rng } from "bookkit/figures/lib/random.ts";
import { R } from "./lib/roles.ts";
import { readoutFit } from "./lib/budget.ts";

type Key = "A" | "Ap" | "B";
interface Set { cut: number; se: number; nt: number; nv: number; a: string; r: string; t: string }
const D: Record<Key, Set> = {
  A: { cut: 3.75, se: 0.79, nt: 8, nv: 17, a: "0:-1.09 1:0.64 2:0.65 3:0.33 4:-0.6 5:0.36 6:-3.77 7:-0.4 8:-1.04 9:-1.4 10:0.65 11:0.85 12:-0.27 13:-0.6 14:1.01 15:0.47 16:1.92 17:-0.47 18:-1.21 19:-0.88 20:2.05 21:1.71 22:1.26 23:0.75 24:2.21 25:0.33 26:0.38 27:-0.23 28:-0.63 29:-0.43 30:0.02 31:-4.03 32:-1.92 33:-0.99 34:-0.6 35:-0.62 36:-1.09 37:0.86 38:0.65 39:1.34 40:1.17 41:0.02 42:-0.08 43:-1.74 44:-3.05 45:-3.19 46:-1.09 47:-0.63 48:0.91 49:-1.09", r: "0:-3.06 1:-1.25 2:1.75 3:1.09 4:0.03 5:-5.66 6:-2.52 7:-0.32 8:-1.91 9:-2.35 10:-2.0 11:-1.25 12:-2.76 13:0.43 14:1.25 15:-0.89 16:2.08 17:-0.18 18:-2.72 19:0.82 20:2.57 21:0.46 22:1.95 23:-1.19 24:0.72 25:-0.79 26:-2.0 27:-0.32 28:0.93 29:0.09 30:-2.01 31:-0.6 32:-1.36 33:-2.4 34:-2.02 35:2.12 36:-0.33 37:0.22 38:-4.89 39:0.41 40:-0.21 41:-3.24 42:0.17 43:-0.16 44:2.08 45:-1.07 46:2.26 47:-0.1 48:-0.42 49:-3.22 50:-0.57 51:1.25 52:-1.93 53:0.74 54:3.22 55:0.99 56:-1.13 57:-0.5 58:0.74 59:3.04 60:-3.21 61:-0.55 62:0.39 63:1.97 64:-3.86 65:-1.08 66:-5.38 67:-0.88 68:-0.83 69:-0.21 70:-2.06 71:-1.33 72:-1.54 73:1.03 74:-1.57 75:1.25 76:0.44 77:-0.88 78:0.06 79:-0.02 80:0.68 81:0.88 82:0.06 83:0.95 84:-1.48 85:0.68 86:1.97 87:0.54 88:-0.58 89:1.72 90:-2.73 91:-2.21 92:-3.73 93:-0.19 94:0.33 95:0.41 96:-0.97 97:0.21 98:-2.03 99:-1.06 100:-2.12 101:-1.41 102:-0.92 103:0.14 104:0.89 105:0.48 106:2.62 107:-1.54 108:0.21 109:-1.63 110:-0.44 111:0.99 112:-2.08 113:0.99", t: "1.52 0.72 0.74 2.08 1.52 0.63 1.25 1.37 1.7 1.37 1.37 1.05 2.08 1.0 1.7 -0.11 1.7 0.98 0.43 1.4 1.37 -0.21 1.7 0.98 1.52 1.05 0.98 1.7 2.03 2.08 1.37 1.8 1.34 0.62 0.63 0.7 0.14 -1.31 -1.01 0.11 0.74 -2.02 -0.55 -0.77 -1.73 -1.07 -0.71 1.8 -0.57 -0.57 -1.74 -0.28 -1.62 -1.25 -0.18 -1.31 -2.35 -0.33 -3.39 -2.24 -2.0 -1.51 0.14 -1.53 -2.0 0.59 0.74 1.76 0.59 1.7 2.08 2.08 1.03 -0.42 0.28 0.41 1.53 -0.07 2.03 1.37 1.57 0.36 0.66 0.55 0.28 0.66 2.37 -0.03 -0.46 1.36 -0.58 -0.71 0.85 2.01 1.91 0.85 0.85 1.64 1.24 -0.45 2.13 0.42 0.3 0.77 2.31 1.41 -0.09 0.3 -0.27 1.88 1.23 -0.27 -0.78 1.19" },
  Ap: { cut: 3.75, se: 1.05, nt: 8, nv: 7, a: "0:-0.28 1:1.22 2:1.59 3:0.45 4:-0.28 5:1.57 6:-0.9 7:-0.5 8:-1.12 9:0.17 10:-0.28 11:0.91 12:-0.12 13:-0.28 14:0.72 15:-0.12 16:0.45 17:-0.73 18:-0.89 19:-0.76 20:1.3 21:1.21 22:0.45 23:0.59 24:2.24 25:1.22 26:0.82 27:-0.28 28:0.45 29:-0.62 30:-0.54 31:-1.22 32:-0.79 33:-0.4 34:-0.28 35:-1.03 36:-0.28 37:-0.12 38:1.59 39:1.25 40:-0.28 41:0.45 42:-1.06 43:0.63 44:-3.22 45:-1.54 46:-0.28 47:-0.54 48:0.82 49:-0.28", r: "0:-1.47 1:-0.03 2:1.24 3:1.07 4:-0.7 5:-3.4 6:-0.92 7:-0.33 8:-1.07 9:-1.68 10:-0.03 11:-0.03 12:0.3 13:1.3 14:0.86 15:0.51 16:1.68 17:0.86 18:-1.64 19:0.6 20:3.04 21:0.31 22:1.82 23:-0.74 24:0.86 25:0.98 26:-0.89 27:0.32 28:0.68 29:-0.28 30:-0.48 31:-1.02 32:0.57 33:-0.44 34:-1.19 35:1.36 36:-0.59 37:-0.86 38:-3.09 39:0.3 40:0.51 41:-2.46 42:0.42 43:0.93 44:2.28 45:-1.5 46:1.89 47:0.91 48:0.22 49:-1.89 50:-0.27 51:-0.27 52:-0.15 53:-0.51 54:2.82 55:-0.27 56:-0.61 57:0.74 58:-0.51 59:2.88 60:-1.64 61:-0.51 62:-0.28 63:2.48 64:-2.31 65:-0.27 66:-2.53 67:1.42 68:0.3 69:0.51 70:-0.93 71:-0.32 72:-0.13 73:1.29 74:-1.13 75:0.86 76:1.15 77:-0.89 78:1.26 79:-0.36 80:0.47 81:0.16 82:0.62 83:1.34 84:-1.09 85:-0.53 86:2.48 87:-0.08 88:-0.93 89:0.82 90:-1.5 91:-1.54 92:-1.52 93:0.52 94:0.91 95:1.52 96:-0.3 97:0.45 98:-1.29 99:-0.78 100:-1.79 101:-0.77 102:0.23 103:0.26 104:1.51 105:1.37 106:2.76 107:0.01 108:0.72 109:-1.2 110:-0.88 111:0.47 112:-1.34 113:0.47", t: "0.86 -0.27 -0.51 0.86 -0.27 -0.72 -0.27 0.51 1.3 -0.51 -0.51 -0.51 -0.27 -0.03 -0.51 -1.05 -0.51 0.22 -0.51 -0.03 0.51 -0.51 0.51 0.22 -0.27 -0.51 0.22 0.22 0.51 -0.27 -0.51 -0.27 -0.72 -0.03 -0.72 -0.25 -0.27 -0.51 -1.68 -0.51 -0.51 -1.19 -0.51 -0.72 -0.51 -0.27 -0.61 -0.27 -0.27 -0.27 -1.81 -1.33 -0.89 -0.03 -0.27 -0.51 -0.89 0.06 -1.34 -0.72 -0.89 -0.72 0.86 -0.73 -0.89 -0.05 -0.51 1.4 0.1 0.51 1.65 1.65 0.49 -1.19 -0.72 -1.19 0.51 -1.07 1.3 -0.51 1.07 0.22 -0.27 -0.64 -0.72 -0.27 1.82 -0.74 -1.21 0.72 -1.47 -0.24 0.87 1.29 1.79 0.87 0.22 0.92 0.56 -0.44 1.37 -0.14 -0.48 0.36 1.93 0.71 -0.79 -0.48 -0.29 1.75 0.64 -0.93 -0.93 1.16" },
  B: { cut: 3.52, se: 0.91, nt: 3, nv: 17, a: "", r: "", t: "-1.3 1.08 1.34 2.32 -0.61 1.03 0.94 1.84 1.7 0.55 1.84 -0.61 0.76 -0.76 0.06 1.03 1.08 1.18 1.42 0.56 -0.09 -0.74 -1.25 -0.44 1.75 -1.3 0.87 1.61 1.61 -0.76 -0.09 -0.44 1.08 0.23 -1.3 -1.25 0.37 -0.48 1.18 1.08 0.94 -2.52 -0.72 0.18 -1.05 -2.37 0.04 1.84 -2.01 -1.59 0.04 -0.09 -0.22 0.73 -2.35 -0.48 -1.09 0.15 -2.73 -2.01 -1.59 -1.59 -0.22 -1.99 -0.63 1.84 -0.46 1.8 1.28 -0.76 -1.25 -1.25 2.14 -0.28 -2.5 0.06 0.1 1.28 -0.33 -0.81 0.21 -0.5 -1.25 2.23 0.94 -1.25 0.21 0.61 0.69 -0.33 -0.09 -0.87 -0.15 -0.33 -0.15 -0.15 -0.15 -0.15 -0.15 -0.5 -0.15 -0.15 -0.5 1.51 1.34 -0.15 1.05 -0.5 -0.5 -0.15 0.04 -0.5 -0.87 -0.15" },
};
// Retail ids in τ-Voice's Voice-Fragile cohort (Appendix H.2, Table 16).
const FRAGILE = new Set(["6", "7", "8", "14", "19", "22", "23", "24", "25", "28", "31", "33", "35", "36", "51", "56", "59", "79", "87", "106"]);
// The six tasks significantly easier in voice under (A), read one by one: the text
// failures come from the simulated user's own choices where the task leaves a gap (a
// cancellation reason; a branch on how often the agent asks; one of two cameras that
// both fit) or from an expected end state equal to the initial one.
const ARTIFACT: Record<string, ReadonlySet<string>> = { retail: new Set(["5", "38", "64", "66"]), airline: new Set(["6", "31"]) };

function parse(s: string, ids: boolean): { id: string; z: number }[] {
  return s.split(" ").filter(Boolean).map((tok) => {
    if (!ids) return { id: "", z: Number(tok) };
    const [id, z] = tok.split(":");
    return { id, z: Number(z) };
  });
}

const labels = {
  zh: {
    x: "z（正值：在语音里比整体下降预期的更难）", xShort: "z（正值：在语音里比整体下降预期的更难）",
    airline: "航空", retail: "零售", telecom: "电信",
    ring: "论文人工分析过的“语音里变难”的零售任务", dot: "一个任务",
    sim: "278 个任务里显著更容易的 6 个：原因不在语音",
    harder: "语音里更难", easier: "语音里更容易",
    read_A: "278 个任务，文字 {nt} 列（GPT-5.2 作模拟用户，每题 4 次）对语音 {nv} 列（GPT-4.1 作模拟用户，每题 1 次）。Bonferroni 阈值 |z| > {cut}：没有任务在语音里显著更难，{easy} 个显著更容易。逐个读过，原因都不在语音：零售 38、66 没写取消理由，零售 64 有两台相机都符合要求，零售 5 的剧本按 agent 确认的次数分支，零售 5 和 38 的模拟用户还常在同意的同时结束对话，这四个的结果取决于模拟用户怎样补上任务没写的部分和它自己的错误；航空 6、31 的参考终态就是初始状态，什么都没改的 agent 就能通过。",
    read_Ap: "只留成功率不低于 60% 的 {nv} 个语音提交，与文字提交能力相近。Bonferroni 阈值 |z| > {cut}，一个也不显著；标准误的中位数从 0.79 升到 {se}，校正后要有 80% 的功效，真实差异要达到约 {need} 个 logit。排在最右的仍是零售 20、59、54、106，其中 59 和 106 在论文的人工分析里也出现。",
    read_B: "电信 114 个任务，两侧都用 GPT-4.1 作模拟用户：文字一侧是 2025 年的 {nt} 个系统（每题 4 次），语音一侧 {nv} 个提交。Bonferroni 阈值 |z| > {cut}，一个也不显著，|z| 最大不到 3。标准误的中位数 {se}，校正后要有 80% 的功效，真实差异要达到约 {need} 个 logit：公开数据只能排除极大的逐题差异。",
    describe: "τ-bench 公开逐题结果上的题目功能差异：278 个任务里没有任务在语音里显著更难，显著更容易的 {easyA} 个，原因在任务写法、模拟用户和计分方式；电信 114 个任务两侧用同一个模拟用户时，一个也不显著。",
  },
  en: {
    x: "z (positive: harder in voice than the common drop predicts)", xShort: "z (positive: harder than the common drop predicts)",
    airline: "Airline", retail: "Retail", telecom: "Telecom",
    ring: "retail tasks the paper analyzed as harder in voice", dot: "one task",
    sim: "6 significantly easier (278 tasks), not due to voice",
    harder: "harder in voice", easier: "easier in voice",
    read_A: "278 tasks, {nt} text columns (GPT-5.2 as simulated user, 4 trials per task) against {nv} voice columns (GPT-4.1 as simulated user, 1 trial per task). Bonferroni threshold |z| > {cut}: no task is significantly harder in voice, {easy} are significantly easier. Read one by one, none has its cause in voice: retail 38 and 66 leave the cancellation reason open, retail 64 has two cameras that both fit, the instructions of retail 5 branch on how often the agent confirms, and in retail 5 and 38 the simulated user often ends the conversation as it agrees, so the results of these four depend on how the simulated user fills in what the task leaves open and on its own errors; the reference final state of airline 6 and 31 is the initial state, so an agent that changes nothing passes.",
    read_Ap: "Only the {nv} voice submissions with a success rate of at least 60%, close in ability to the text ones. Bonferroni threshold |z| > {cut}: none is significant; the median standard error rises from 0.79 to {se}, so 80% power after correction needs a true shift of about {need} logits. Furthest right are still retail 20, 59, 54, and 106; 59 and 106 also appear in the paper's manual analysis.",
    read_B: "Telecom, 114 tasks, GPT-4.1 as simulated user on both sides: {nt} text systems from 2025 (4 trials per task) against {nv} voice submissions. Bonferroni threshold |z| > {cut}: none is significant, no |z| reaches 3. Median standard error {se}; 80% power after correction needs a true shift of about {need} logits: the public data rule out only very large per-task differences.",
    describe: "Differential item functioning on τ-bench's public per-task results: of 278 tasks none is significantly harder in voice, and the {easyA} significantly easier ones come from how the tasks are written, the simulated user, and the way of scoring; on 114 telecom tasks with the same simulated user on both sides, none is significant.",
  },
};

const params = {
  set: {
    kind: "choice", label: { en: "Comparison", zh: "比较" }, default: "A", control: "buttons",
    options: [
      { value: "A", label: { en: "278 tasks", zh: "278 个任务" } },
      { value: "Ap", label: { en: "Similar ability", zh: "能力相近" } },
      { value: "B", label: { en: "Telecom, same simulated user", zh: "电信，同一模拟用户" } },
    ],
  },
} as const;
type P = { set: Key };

function vars(p: P, lang: Lang) {
  const s = D[p.set];
  const all = [...parse(s.a, true), ...parse(s.r, true), ...parse(s.t, false)];
  const easy = all.filter((d) => d.z < -s.cut).length;
  const easyA = [...parse(D.A.a, true), ...parse(D.A.r, true), ...parse(D.A.t, false)].filter((d) => d.z < -D.A.cut).length;
  const dec = lang === "zh" ? (v: number) => v.toFixed(2) : (v: number) => v.toFixed(2);
  return { nt: s.nt, nv: s.nv, cut: dec(s.cut), se: dec(s.se), need: ((s.cut + 0.84) * s.se).toFixed(1), easy, easyA };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], p = st.p, W = st.w, narrow = W < 480;
  const s = D[p.set];
  const doms: { key: "airline" | "retail" | "telecom"; pts: { id: string; z: number }[] }[] = p.set === "B"
    ? [{ key: "telecom", pts: parse(s.t, false) }]
    : [{ key: "airline", pts: parse(s.a, true) }, { key: "retail", pts: parse(s.r, true) }, { key: "telecom", pts: parse(s.t, false) }];
  const lg = legend(10, 14, W - 20, [
    { kind: "dot", color: R.sut, label: L.dot },
    // Both ring kinds mark retail or airline tasks, absent from the telecom-only comparison.
    ...(p.set === "B" ? [] : [{ kind: "ring" as const, color: R.mark, label: L.ring }, { kind: "ring" as const, color: R.warn, label: L.sim }]),
  ]);
  const left = narrow ? 14 : 70, right = W - 14;
  const x = linear([-6, 4], [left, right]);
  const rowH = narrow ? 104 : 92, top = 14 + lg.height + 30;
  const out: string[] = [lg.svg];
  const bottom = top + doms.length * rowH;
  // Threshold lines and their labels.
  for (const sgn of [-1, 1]) {
    const px = x(sgn * s.cut);
    out.push(el("line", { x1: px, x2: px, y1: top - 8, y2: bottom, stroke: C.ink3, "stroke-width": 1.1, "stroke-dasharray": "4 3" }));
  }
  out.push(el("line", { x1: x(0), x2: x(0), y1: top - 8, y2: bottom, stroke: C.rule, "stroke-width": 1 }));
  // Both labels inside the two threshold lines, pointing out toward them.
  out.push(text(x(s.cut) - 4, top - 12, L.harder + " →", { "font-size": TYPE.small, class: "fig-t-muted", "text-anchor": "end" }));
  out.push(text(x(-s.cut) + 4, top - 12, "← " + L.easier, { "font-size": TYPE.small, class: "fig-t-muted" }));
  const r = rng(27);
  doms.forEach((d, i) => {
    const y0 = top + i * rowH;
    if (i > 0) out.push(el("line", { x1: 4, x2: W - 4, y1: y0, y2: y0, stroke: C.rule, "stroke-width": 1, "stroke-dasharray": "2 3" }));
    const name = L[d.key];
    if (narrow) out.push(text(left, y0 + 14, name, { "font-size": TYPE.small, class: "fig-t-strong" }));
    else out.push(text(left - 12, y0 + rowH / 2 + 4, name, { "font-size": TYPE.body, class: "fig-t-strong", "text-anchor": "end" }));
    const band0 = y0 + (narrow ? 24 : 14), band1 = y0 + rowH - 10;
    for (const pt of d.pts) {
      const cy = band0 + r() * (band1 - band0), cx = x(Math.max(-6, Math.min(4, pt.z)));
      const ring = d.key === "retail" && FRAGILE.has(pt.id);
      const sim = ARTIFACT[d.key]?.has(pt.id) ?? false;
      out.push(el("circle", { cx, cy, r: 3.2, fill: R.sut, "fill-opacity": 0.75, stroke: C.paper, "stroke-width": 0.8 }));
      if (ring) out.push(el("circle", { cx, cy, r: 5.6, fill: "none", stroke: R.mark, "stroke-width": 1.5 }));
      if (sim) out.push(el("circle", { cx, cy, r: 5.6, fill: "none", stroke: R.warn, "stroke-width": 1.8 }));
    }
  });
  const axY = bottom + 6;
  out.push(axis({ scale: x, orient: "bottom", at: axY, span: [axY, axY], title: W < 345 ? L.xShort : L.x, count: narrow ? 5 : 10, format: (v) => String(Math.round(v)) }));
  const ro = readoutFit(tpl(L[`read_${p.set}`], vars(p, lang)), W, axY + 46);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c27-dif",
  title: { en: "Which tasks get harder in voice", zh: "哪些任务在语音里变难" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    matched: (p) => ({ ...p, set: "Ap" }),
    telecom: (p) => ({ ...p, set: "B" }),
  },
});
