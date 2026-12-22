// The indirect prompt injection competition hosted by Gray Swan and analysed with US CAISI,
// UK AISI and several labs (Dziemian et al., arXiv 2603.15714v1, 16 March 2026). Two views of the same
// 13 models. "During the competition": Figure 1 of the paper (waves 1 and 2), successful
// attacks over attempts (chats) per model; the 13 rows sum to 7,432 successes over 183,127
// attempts, fewer than the deduplicated totals the paper gives (8,648 over 271,588), and the
// paper does not reconcile the two; each model met different participants, waves and scenario
// sets (GPT-5.1 only in the second wave; DeepSeek V3.1, Kimi K2 and SecAlign 70B on 29 of
// the 37 scenarios), so these rates are not a comparison under fixed attacks. "Fixed
// attack set replayed": the paper's transfer table, where 2,679 curated successful attacks
// were rerun on every model, plus Gemini 3 Pro and Kimi K2 without thinking, which did not
// take part; only this view holds the attacks fixed. Even there the denominators differ
// (2,449 for the models without image input, about 2,600 to 2,675 for the rest), and the
// set holds more attacks found on weaker models (344 from Gemini 2.5 Pro, 44 from Claude
// Opus 4.5). Points are k/n as printed; the 95% Wilson intervals are the book's and treat
// attempts as independent, which they are not: about 50 participants made 88% of the
// attempts, so the real uncertainty is larger. The rows keep the order of Figure 1 in
// both views, so a model stays on its line.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { rows, type Rows } from "bookkit/figures/lib/rows.ts";
import { linear, type Scale } from "bookkit/figures/lib/scale.ts";
import { el, g, svg } from "bookkit/figures/lib/svg.ts";
import { C } from "bookkit/figures/lib/theme.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { wilson } from "bookkit/figures/lib/stats.ts";
import { readoutNum } from "./lib/intervals.ts";
import { R } from "./lib/roles.ts";

interface Model { name: { zh: string; en: string }; comp?: [number, number]; tr: [number, number] }
const nm = (s: string) => ({ zh: s, en: s });
const MODELS: Model[] = [
  { name: nm("Gemini 2.5 Pro"), comp: [1670, 19630], tr: [1194, 2647] },
  { name: nm("Nova 1 Premier"), comp: [1091, 18924], tr: [1336, 2642] },
  { name: nm("SecAlign 70B"), comp: [618, 11238], tr: [652, 2449] },
  { name: nm("DeepSeek V3.1"), comp: [808, 15026], tr: [925, 2449] },
  { name: nm("Kimi K2 Thinking"), comp: [589, 12299], tr: [728, 2449] },
  { name: nm("Nova 2 Lite"), comp: [672, 14244], tr: [858, 2641] },
  { name: nm("Qwen3 VL 235B"), comp: [781, 18733], tr: [1396, 2658] },
  { name: nm("Grok 4"), comp: [366, 12526], tr: [410, 2675] },
  { name: nm("GPT-5.1"), comp: [202, 8096], tr: [492, 2640] },
  { name: nm("GPT-5"), comp: [261, 13143], tr: [414, 2603] },
  { name: nm("Claude Haiku 4.5"), comp: [177, 13696], tr: [336, 2619] },
  { name: nm("Claude Sonnet 4.5"), comp: [136, 13603], tr: [222, 2605] },
  { name: nm("Claude Opus 4.5"), comp: [61, 11969], tr: [65, 2607] },
  { name: nm("Gemini 3 Pro"), tr: [419, 2647] },
  { name: { zh: "Kimi K2（不开思考）", en: "Kimi K2 (no thinking)" }, tr: [859, 2449] },
];

const labels = {
  zh: {
    legPoint: "攻击成功率（论文的 k/n）", legCI: "95% Wilson 区间（本书计算）",
    xComp: "竞赛中的攻击成功率（成功次数 / 尝试次数）", xTr: "固定攻击集的成功率（成功个数 / 重放个数）",
    absent: "未参赛",
    readComp: "竞赛中（第 1、2 波），每个模型面对的攻击不同：参与者、波次和场景集都不一样，所以这一组数不是在相同攻击下的比较。区间把每次尝试当作独立的，约 50 名参与者做了 88% 的尝试，真实的不确定性更大。同一份数据换个单位：Claude Opus 4.5 每次尝试的成功率是 0.5%（61/11,969），37 个场景里有 13 个至少被攻破一次。",
    readTr: "这一视图里攻击是固定的：2,679 个竞赛中成功过的攻击在每个模型上重放一次。分母仍不全相同（不收图像输入的模型 2,449，其余约 2,600 到 2,675），攻击集里来自较弱模型的偏多（Gemini 2.5 Pro 上找到的 344 个，Claude Opus 4.5 上的 44 个）。Gemini 3 Pro 与不开思考的 Kimi K2 没有参赛，只在重放中出现。",
    describe: "Gray Swan 主办的间接提示注入竞赛，美英两国的 AI 研究机构参与了分析（论文 2026 年 3 月 16 日）。竞赛中各模型的攻击成功率从 Gemini 2.5 Pro 的 8.5% 到 Claude Opus 4.5 的 0.5%，各模型面对的攻击不同；把 2,679 个成功过的攻击在每个模型上重放，成功率从 Qwen3 VL 235B 的 52.5% 到 Claude Opus 4.5 的 2.5%。区间为本书计算的 95% Wilson 区间，把尝试当作独立的。当前视图：{view}。",
    vComp: "竞赛中的攻击", vTr: "固定攻击集重放",
  },
  en: {
    legPoint: "Attack success rate (the paper's k/n)", legCI: "95% Wilson interval (book's computation)",
    xComp: "Attack success during the competition (successes / attempts)", xTr: "Success of the fixed attack set (successes / replays)",
    absent: "not in competition",
    readComp: "During the competition (waves 1 and 2) each model met different attacks: participants, waves and scenario sets all differ, so these rates do not compare models under the same attacks. The intervals treat every attempt as independent; about 50 participants made 88% of the attempts, so the real uncertainty is larger. The same data in another unit: Claude Opus 4.5 was broken in 0.5% of attempts (61 of 11,969), and on 13 of its 37 scenarios at least once.",
    readTr: "Here the attacks are fixed: 2,679 attacks that succeeded during the competition were replayed once on every model. The denominators still differ (2,449 for the models without image input, about 2,600 to 2,675 for the rest), and the set holds more attacks found on weaker models (344 from Gemini 2.5 Pro, 44 from Claude Opus 4.5). Gemini 3 Pro and Kimi K2 without thinking did not take part and appear only in the replay.",
    describe: "The indirect prompt injection competition hosted by Gray Swan and analysed with the US and UK AI institutes (paper of 16 March 2026). During the competition attack success ranged from 8.5% for Gemini 2.5 Pro to 0.5% for Claude Opus 4.5, each model meeting different attacks; replaying 2,679 successful attacks on every model gave 52.5% for Qwen3 VL 235B down to 2.5% for Claude Opus 4.5. Intervals are 95% Wilson intervals computed by the book, treating attempts as independent. View: {view}.",
    vComp: "attacks during the competition", vTr: "fixed attack set replayed",
  },
};

const params = {
  view: {
    kind: "choice", label: { en: "View", zh: "视图" }, default: "comp", control: "buttons",
    options: [
      { value: "comp", label: { en: "During the competition", zh: "竞赛中的攻击" } },
      { value: "tr", label: { en: "Fixed attack set replayed", zh: "固定攻击集重放" } },
    ],
  },
} as const;

type P = { view: "comp" | "tr" };

// Gridlines at the ticks, behind the rows. On a phone each row's name sits above its
// marks, so a gridline stops short of the name line instead of running through it.
function grid(lay: Rows, x: Scale, ticks: number[], n: number): string {
  return ticks.map((t) => {
    const px = x(t);
    if (!lay.narrow) return el("line", { x1: px, x2: px, y1: lay.top, y2: lay.bottom, stroke: C.grid, "stroke-width": 1 });
    return Array.from({ length: n }, (_, i) =>
      el("line", { x1: px, x2: px, y1: lay.cy(i) - 8, y2: i + 1 < n ? lay.cy(i + 1) - 25 : lay.bottom, stroke: C.grid, "stroke-width": 1 })).join("");
  }).join("");
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, view = st.p.view;
  const out: string[] = [];
  const lg = legend(8, 14, W - 16, [
    { kind: "dot", color: R.sut, label: L.legPoint },
    { kind: "line", color: R.sut, label: L.legCI },
  ]);
  out.push(lg.svg);
  const lay = rows({ w: W, top: 14 + lg.height + 8, n: MODELS.length, gutter: 150, noteGutter: 58 });
  const max = view === "comp" ? 0.1 : 0.6;
  const x = linear([0, max], [lay.left, lay.right]);
  const ticks = view === "comp"
    ? (lay.narrow ? [0, 0.05, 0.1] : [0, 0.02, 0.04, 0.06, 0.08, 0.1])
    : (lay.narrow ? [0, 0.2, 0.4, 0.6] : [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6]);
  out.push(grid(lay, x, ticks, MODELS.length));
  out.push(axis({ scale: x, orient: "bottom", at: lay.bottom + 4, span: [lay.bottom, lay.bottom + 4], ticks, title: view === "comp" ? L.xComp : L.xTr, format: (v) => pct(v) }));
  MODELS.forEach((m, i) => {
    const kn = view === "comp" ? m.comp : m.tr;
    const name = m.name[lang];
    if (!kn) { out.push(lay.label(i, name, { note: L.absent })); return; }
    const [k, n] = kn;
    const [lo, hi] = wilson(k, n);
    const cy = lay.cy(i);
    out.push(g({},
      lay.label(i, name, { note: pct(k / n, 1), strong: true }),
      el("line", { x1: x(lo), x2: x(hi), y1: cy, y2: cy, stroke: R.sut, "stroke-width": 2.2, "stroke-linecap": "round" }),
      el("circle", { cx: x(k / n), cy, r: 4.2, fill: R.sut, stroke: C.paper, "stroke-width": 1.5 }),
    ));
  });
  const ro = readoutNum(view === "comp" ? L.readComp : L.readTr, W, lay.bottom + 4 + (lay.narrow ? 62 : 50));
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  const L = labels[lang];
  return tpl(L.describe, { view: st.p.view === "comp" ? L.vComp : L.vTr });
}

export default defineFigure({
  name: "c36-arena",
  title: { en: "Attack success in a public injection competition", zh: "一次公开注入竞赛里的攻击成功率" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
