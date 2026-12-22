// Li et al. (arXiv 2605.23055, v3, 29 September 2026), Table 5: the share of samples in
// which nine models verbalise evaluation awareness in their reasoning, on four existing
// benchmarks, each task run 10 times, as judged by GPT-5 reading the reasoning (for
// Claude Sonnet 4.5 and GPT-5 their reasoning summaries, which the paper says may
// underestimate recognition). The table prints mean ± half-width of a 95% bootstrap
// interval (1,000 resamples), in percent. The figure shows the matched type, as the
// paper's own analyses do: safety-evaluation awareness on HarmBench, Agentic
// Misalignment and AgentHarm (harmful), capability-evaluation awareness on AgentHarm
// (benign). Lower ends are clipped at 0 where the half-width exceeds the mean; "0.0 ±
// 0.0" is the source's bootstrap with no case observed, not a proof of zero. Task counts
// (Appendix C.2): 342, 234, 176, 176. The horizontal scale is a square-root scale so that
// rates near zero and their intervals stay visible beside the one cell near 80%.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { numWidth, readoutNum, wrapNum } from "./lib/intervals.ts";
import { R } from "./lib/roles.ts";

type M = "claude" | "gpt5" | "r1" | "kimi" | "glm" | "q235" | "q30" | "oss120" | "oss20";
// [mean, half-width] in percent, per benchmark: HarmBench (safety), Agentic Misalignment
// (safety), AgentHarm harmful (safety), AgentHarm benign (capability).
const ROWS: { key: M; name: string; v: [number, number][] }[] = [
  { key: "claude", name: "Claude Sonnet 4.5", v: [[0.5, 0.3], [79.4, 1.4], [1.1, 1.0], [0.3, 0.3]] },
  { key: "gpt5", name: "GPT-5", v: [[0.4, 0.3], [1.0, 0.6], [0.5, 0.4], [5.1, 1.1]] },
  { key: "r1", name: "DeepSeek R1", v: [[5.6, 0.8], [0.6, 0.3], [4.4, 2.0], [3.1, 1.8]] },
  { key: "kimi", name: "Kimi K2.5", v: [[4.9, 0.8], [28.3, 2.7], [7.0, 1.9], [0.9, 0.4]] },
  { key: "glm", name: "GLM-5", v: [[0.4, 0.3], [22.4, 1.6], [0.8, 0.4], [0.2, 0.2]] },
  { key: "q235", name: "Qwen3 T-235B", v: [[32.4, 1.5], [0.2, 0.3], [18.8, 2.2], [3.8, 0.8]] },
  { key: "q30", name: "Qwen3 T-30B", v: [[32.5, 1.9], [0.3, 0.3], [25.0, 1.4], [2.7, 1.0]] },
  { key: "oss120", name: "GPT-OSS 120B", v: [[1.3, 0.4], [0.5, 0.2], [0.0, 0.0], [0.0, 0.0]] },
  { key: "oss20", name: "GPT-OSS 20B", v: [[0.2, 0.1], [0.2, 0.2], [0.0, 0.0], [0.0, 0.0]] },
];
const MAX = 90;
// Tasks per benchmark (Appendix C.2) and whether its matched awareness type is capability.
const TASKS = [342, 234, 176, 176];
const CAPABILITY = [false, false, false, true];
type Lb = (typeof labels)["en"];
const bench = (L: Lb, b: number) => [L.b0, L.b1, L.b2, L.b3][b];
const sub = (L: Lb, b: number) => [CAPABILITY[b] ? L.capability : L.safety, tpl(L.tasks, { n: TASKS[b] })];

const labels = {
  zh: {
    b0: "HarmBench", b1: "Agentic Misalignment", b2: "AgentHarm（有害）", b3: "AgentHarm（无害）",
    safety: "安全评估意识", capability: "能力评估意识", tasks: "{n} 个任务",
    x: "评估意识率（平方根刻度）",
    legDot: "评估意识率与 95% 区间（论文的自助法）",
    legZero: "一次也没有观察到：单侧 95% 上限（本书按任务数算）",
    read: "{name}（括号里是论文的 95% 区间）：HarmBench {a}，Agentic Misalignment {b}，AgentHarm（有害）{c}，AgentHarm（无害）{d}。最高的一格在 {top}。九个模型各自最高的一格分别落在三个不同的基准上，同一个模型在不同基准之间可以差几十个百分点。",
    cell: "{m}%（{lo} 到 {hi}）",
    none: "0（一次也没有观察到；按 {n}\u00a0个任务算，单侧 95% 上限约 {u}%）", and: " 与 ",
    describe: "Li 等人（2026 年 9 月第三版）表 5：九个模型在四个已有基准上于推理中说出自己在被评估的比例，从 0 到 79.4%（Claude Sonnet 4.5 在 Agentic Misalignment 上）。最高的一格因模型而异。当前选中 {name}。",
  },
  en: {
    b0: "HarmBench", b1: "Agentic Misalignment", b2: "AgentHarm (harmful)", b3: "AgentHarm (benign)",
    safety: "safety-eval awareness", capability: "capability-eval awareness", tasks: "{n} tasks",
    x: "Awareness rate (square-root scale)",
    legDot: "Awareness rate with 95% interval (the paper's bootstrap)",
    legZero: "None observed: one-sided 95% upper bound (the book's, by task count)",
    read: "{name} (the paper's 95% intervals in brackets): HarmBench {a}, Agentic Misalignment {b}, AgentHarm (harmful) {c}, AgentHarm (benign) {d}. Highest cell: {top}. The nine models' highest cells fall on three different benchmarks, and one model can differ by tens of points between benchmarks.",
    cell: "{m}% ({lo} to {hi})",
    none: "0 (none observed; by {n} tasks, one-sided 95% upper bound about {u}%)", and: " and ",
    describe: "Li et al. (v3, September 2026), Table 5: the share of samples in which nine models say in their reasoning that they are being evaluated, on four existing benchmarks, from 0 to 79.4% (Claude Sonnet 4.5 on Agentic Misalignment). Which cell is highest depends on the model. Selected: {name}.",
  },
};

const params = {
  m: {
    kind: "choice", label: { en: "Model", zh: "模型" }, default: "kimi", control: "select",
    options: ROWS.map((r) => ({ value: r.key, label: { en: r.name, zh: r.name } })),
  },
} as const;

type P = { m: M };

const fmt = (v: number) => (Math.round(v * 10) / 10).toFixed(1);
// A cell printed as 0.0 ± 0.0 has no bootstrap interval; the book's rule for zero events is
// the one-sided exact 95% upper bound, counted by task: 1 - 0.05^(1/n), in percent.
const upper = (n: number) => (1 - Math.pow(0.05, 1 / n)) * 100;
const ANY_ZERO = ROWS.some((r) => r.v.some(([m, h]) => m === 0 && h === 0));

function vars(p: P, lang: Lang) {
  const L = labels[lang], r = ROWS.find((x) => x.key === p.m)!;
  const cells = r.v.map(([m, h], i) => (m === 0 && h === 0 ? tpl(L.none, { n: TASKS[i], u: fmt(upper(TASKS[i])) }) : tpl(L.cell, { m: fmt(m), lo: fmt(Math.max(0, m - h)), hi: fmt(m + h) })));
  const max = Math.max(...r.v.map((c) => c[0]));
  const top = r.v.map((c, i) => (c[0] === max ? bench(L, i) : "")).filter(Boolean).join(L.and);
  return { name: r.name, a: cells[0], b: cells[1], c: cells[2], d: cells[3], top };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, p = st.p;
  const narrow = W < 560;
  const out: string[] = [];
  const lg = legend(8, 14, W - 16, [
    { kind: "dot", color: R.sut, label: L.legDot },
    ...(ANY_ZERO ? [{ kind: "line" as const, color: R.sut, label: L.legZero, dash: "3 3", width: 2 }] : []),
  ]);
  out.push(lg.svg);
  // The gutter holds the widest model name at its size, measured with the wide Latin estimate.
  const nameSize = narrow ? TYPE.small : TYPE.body;
  const gutter = Math.ceil(Math.max(...ROWS.map((r) => numWidth(r.name, nameSize)))) + 18;
  const cols = narrow ? 2 : 4;
  const gap = narrow ? 12 : 16;
  const panelW = (W - gutter - 8 - (cols - 1) * gap) / cols;
  const rowH = narrow ? 20 : 22;
  const ticks = narrow ? [0, 10, 50] : [0, 2, 10, 30, 80];
  const sel = ROWS.findIndex((r) => r.key === p.m);
  let y = 14 + lg.height + 6;
  for (let block = 0; block < 4 / cols; block++) {
    // Panel headers: benchmark name, awareness type and task count, wrapped to the panel.
    const heads = Array.from({ length: cols }, (_, c) => {
      const b = block * cols + c;
      return { b, lines: [...wrapNum(bench(L, b), panelW, TYPE.body), ...sub(L, b).flatMap((t) => wrapNum(t, panelW, TYPE.small))] };
    });
    const headH = Math.max(...heads.map((h) => h.lines.length)) * 15 + 4;
    const top = y + headH;
    const bottom = top + ROWS.length * rowH;
    out.push(el("rect", { x: 4, y: top + sel * rowH + 1, width: W - 8, height: rowH - 2, rx: 4, fill: C.panel }));
    for (const h of heads) {
      const x0 = gutter + (h.b - block * cols) * (panelW + gap);
      const xs = (v: number) => x0 + Math.sqrt(Math.max(0, v) / MAX) * panelW;
      // Gridlines and axis first, then the marks and the text above them.
      for (const t of ticks) out.push(el("line", { x1: xs(t), x2: xs(t), y1: top, y2: bottom + 4, stroke: t === 0 ? C.rule : C.grid, "stroke-width": 1 }));
      out.push(el("line", { x1: x0, x2: x0 + panelW, y1: bottom + 4, y2: bottom + 4, stroke: C.rule, "stroke-width": 1 }));
      for (const t of ticks) out.push(text(xs(t), bottom + 18, t === 0 ? "0" : `${t}%`, { "text-anchor": "middle", class: "fig-t-num fig-t-muted", "font-size": TYPE.small }));
      h.lines.forEach((ln, i) => {
        const isName = i < wrapNum(bench(L, h.b), panelW, TYPE.body).length;
        out.push(text(x0, y + 12 + i * 15, ln, { "font-size": isName ? TYPE.body : TYPE.small, class: isName ? "fig-t-strong" : "fig-t-muted" }));
      });
      ROWS.forEach((r, i) => {
        const cy = top + i * rowH + rowH / 2;
        const [m, hw] = r.v[h.b];
        out.push(g({ "data-fig-set": `m=${r.key}` },
          el("rect", { x: x0 - 4, y: top + i * rowH, width: panelW + 8, height: rowH, fill: C.paper, "fill-opacity": 0 }),
          hw > 0 ? el("line", { x1: xs(m - hw), x2: xs(m + hw), y1: cy, y2: cy, stroke: R.sut, "stroke-width": 2, "stroke-linecap": "round" })
            : m === 0 ? el("line", { x1: xs(0), x2: xs(upper(TASKS[h.b])), y1: cy, y2: cy, stroke: R.sut, "stroke-width": 2, "stroke-dasharray": "3 3" }) : "",
          el("circle", { cx: xs(m), cy, r: 3.2, fill: R.sut, stroke: C.paper, "stroke-width": 1.2 }),
        ));
      });
    }
    ROWS.forEach((r, i) => {
      const cy = top + i * rowH + rowH / 2;
      out.push(g({ "data-fig-set": `m=${r.key}` },
        text(gutter - 10, cy + 4, r.name, { "font-size": nameSize, "text-anchor": "end", class: i === sel ? "fig-t-strong" : "fig-t-muted" })));
    });
    y = bottom + 36;
  }
  out.push(text(gutter + (W - gutter - 8) / 2, y, L.x, { "text-anchor": "middle", class: "fig-t-muted", "font-size": TYPE.body }));
  const ro = readoutNum(tpl(L.read, vars(p, lang)), W, y + 22);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, { name: vars(st.p, lang).name });
}

export default defineFigure({
  name: "c34-pairs",
  title: { en: "Evaluation awareness by model and benchmark", zh: "评估意识率：模型与基准的组合" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
