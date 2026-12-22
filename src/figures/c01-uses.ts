// Six uses of an evaluation and how strict each must be, for one team: the travel
// booking and customer service agent of chapter 3. A row per use, from the day-to-day
// check of a developer to a report others will rely on; a column per requirement:
// how large one evaluation run is, how certain the conclusion must be, how fixed the
// system under test must be, how much a person reviews, and who reads the result. Each
// cell carries the team's choice and a mark of one to three squares for how strict it
// is. The choices and numbers are constructed for the illustration; they are the
// book's reading of what each use needs, not a measurement.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { measure, setLines, wrap } from "./lib/cards.ts";
import { R } from "./lib/roles.ts";

interface Row { name: string; q: string; cells: Array<[number, string]> }

const T = {
  zh: {
    cols: ["一次评估运行的规模", "结论要多确定", "被测系统配置", "人工复核", "读结论的人"],
    rows: [
      { name: "开发迭代", q: "这次改动是否明显变好或变坏", cells: [[1, "20 个任务 × 1 次"], [1, "看方向，读失败的轨迹"], [1, "记下提交号"], [1, "开发者自己读"], [1, "开发者本人"]] },
      { name: "回归检测", q: "已经能做的任务是否还能做", cells: [[2, "40 × 1，每次合并前"], [2, "失败的重跑一次，再失败才拦截"], [2, "各组件固定版本"], [1, "只看失败的试验"], [2, "持续集成门禁"]] },
      { name: "模型与 harness 选型", q: "两个候选哪个更好，各花多少钱", cells: [[3, "约 300 × 5，按要检出的差异算"], [3, "配对比较，给出区间"], [3, "一次只换一个组件"], [2, "人工抽查 30 条轨迹"], [2, "技术负责人"]] },
      { name: "发布决策", q: "新版本是否不比旧版差，有没有新的危害", cells: [[3, "300 × 5"], [3, "检验不比旧版差"], [3, "与上线配置一致"], [3, "按成文标准复核 50 条"], [3, "产品与业务负责人"]] },
      { name: "风险评估", q: "最坏会发生什么", cells: [[3, "100 个对抗任务 × 30"], [3, "数有害终态，不取平均"], [3, "上线配置，放宽预算"], [3, "每个有害终态都确认"], [3, "安全与合规团队"]] },
      { name: "对外报告", q: "别人能否复现，能否与其他系统比较", cells: [[2, "公开任务集的全集"], [3, "写明区间和试验次数"], [3, "全部配置公开"], [3, "说明评分者与一致性"], [3, "客户、公众、监管者"]] },
    ] as Row[],
    key: "方块越多，要求越严。",
    describe: "旅行预订与客服 agent 的团队把评估用于六种用途。开发迭代用 20 个任务各试验 1 次，只看方向；回归检测在每次合并前运行 40 个任务各 1 次，失败的任务重跑一次，再失败才拦截；模型与 harness 选型按要检出的差异算任务数，约 300 个任务各 5 次，配对比较并给出区间，一次只换一个组件；发布决策用 300 个任务各 5 次，检验新版本不比旧版差，配置与上线一致，按成文标准复核 50 条轨迹；风险评估用 100 个对抗任务各 30 次，数有害终态而不取平均；对外报告公开全部配置、区间和试验次数。",
  },
  en: {
    cols: ["Size of one evaluation run", "How certain the conclusion must be", "System under test", "Human review", "Who reads the result"],
    rows: [
      { name: "Development iteration", q: "Did this change make things clearly better or worse?", cells: [[1, "20 tasks × 1 trial"], [1, "direction only; read failed transcripts"], [1, "note the commit"], [1, "the developer reads"], [1, "the developer"]] },
      { name: "Regression detection", q: "Can it still do what it could do?", cells: [[2, "40 × 1, before every merge"], [2, "rerun a failure once; block if it fails again"], [2, "every component pinned"], [1, "failed trials only"], [2, "the CI gate"]] },
      { name: "Choice of model and harness", q: "Which candidate is better, and at what cost?", cells: [[3, "about 300 × 5, sized to the difference to detect"], [3, "paired comparison with intervals"], [3, "change one component at a time"], [2, "read a sample of 30 transcripts"], [2, "the technical lead"]] },
      { name: "Release decision", q: "Is the new version no worse than the old, with no new harm?", cells: [[3, "300 × 5"], [3, "test for no worse than the old"], [3, "same as the released configuration"], [3, "50 reviewed against a written rubric"], [3, "product and business owners"]] },
      { name: "Risk assessment", q: "What is the worst that can happen?", cells: [[3, "100 adversarial tasks × 30"], [3, "count harmful final states, no averages"], [3, "released configuration, larger budget"], [3, "every harmful final state confirmed"], [3, "safety and compliance"]] },
      { name: "External reporting", q: "Can others reproduce it, and compare it with other systems?", cells: [[2, "the whole public task set"], [3, "intervals and trial counts stated"], [3, "full configuration published"], [3, "graders and agreement described"], [3, "customers, the public, regulators"]] },
    ] as Row[],
    key: "More squares, stricter.",
    describe: "A travel booking and customer service team uses evaluation in six ways. Development runs 20 tasks once each and looks only at direction; regression runs 40 tasks once before every merge, reruns a failed task once and blocks only if it fails again; model and harness selection sizes the task set to the difference it must detect, about 300 tasks five times, compares pairs with intervals and changes one component at a time; a release decision runs 300 tasks five times, tests that the new version is no worse, matches the released configuration and reviews 50 transcripts against a written rubric; risk assessment runs 100 adversarial tasks thirty times and counts harmful final states instead of averaging; an external report publishes the full configuration, intervals and trial counts.",
  },
};

const flat = (o: Record<string, unknown>): Record<string, string> =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => typeof v === "string")) as Record<string, string>;
const labels = { zh: flat(T.zh), en: flat(T.en) };

type P = Record<string, never>;

// One to three squares: filled up to the level, outlined after it.
function level(x: number, y: number, n: number): string {
  const out: string[] = [];
  for (let i = 0; i < 3; i++) {
    const a = { x: x + i * 10, y, width: 8, height: 8, rx: 1.5 };
    out.push(i < n ? el("rect", { ...a, fill: R.sut }) : el("rect", { ...a, fill: "none", stroke: C.ink3, "stroke-width": 0.9 }));
  }
  return g({}, ...out);
}

const LH = 16; // line height of cell text

function render(st: State<P>, lang: Lang): string {
  const L = T[lang], W = st.w;
  const narrow = W < 640;
  const out: string[] = [];
  let y = 2;
  // The key.
  out.push(level(2, y + 3, 2));
  out.push(text(34, y + 10, L.key, { "font-size": TYPE.small, class: "fig-t-muted" }));
  y += 22;

  if (!narrow) {
    const nameW = Math.min(196, Math.round(W * 0.21));
    const colW = (W - nameW) / L.cols.length;
    // Column headings, wrapped to the column.
    const heads = L.cols.map((c) => wrap(c, colW - 12, TYPE.small, true));
    const headH = Math.max(...heads.map((h) => h.length)) * 14;
    heads.forEach((h, j) => h.forEach((ln, i) =>
      out.push(text(nameW + j * colW + 6, y + 11 + i * 14, ln, { "font-size": TYPE.small, class: "fig-t-strong" }))));
    y += headH + 6;
    out.push(el("line", { x1: 0, x2: W, y1: y, y2: y, stroke: C.rule }));
    L.rows.forEach((row, r) => {
      const nameLines = setLines([{ s: row.name, kind: "name", size: TYPE.body }], nameW - 12).map((l) => l.s);
      const qLines = wrap(row.q, nameW - 12, TYPE.small);
      const cells = row.cells.map(([, s]) => wrap(s, colW - 12, TYPE.body));
      const rowH = Math.max(nameLines.length * LH + qLines.length * 14, 12 + Math.max(...cells.map((c) => c.length)) * LH) + 14;
      const top = y + 8;
      nameLines.forEach((ln, i) => out.push(text(2, top + 11 + i * LH, ln, { "font-size": TYPE.body, class: "fig-t-strong" })));
      qLines.forEach((ln, i) => out.push(text(2, top + 11 + nameLines.length * LH + i * 14, ln, { "font-size": TYPE.small, class: "fig-t-muted" })));
      row.cells.forEach(([n], j) => {
        const cx = nameW + j * colW + 6;
        out.push(level(cx, top + 2, n));
        cells[j].forEach((ln, i) => out.push(text(cx, top + 25 + i * LH, ln, { "font-size": TYPE.body })));
      });
      y += rowH;
      if (r < L.rows.length - 1) out.push(el("line", { x1: 0, x2: W, y1: y, y2: y, stroke: C.rule, "stroke-dasharray": "2 3" }));
    });
    return svg(W, y + 4, describe(st, lang), ...out);
  }

  // Narrow: a block per use, a line per requirement.
  const shortCols = lang === "zh" ? ["规模", "确定程度", "配置", "人工复核", "读者"] : ["Size", "Certainty", "Setup", "Review", "Readers"];
  const lw = Math.max(...shortCols.map((c) => measure(c, TYPE.small))) + 10;
  L.rows.forEach((row, r) => {
    out.push(el("line", { x1: 0, x2: W, y1: y, y2: y, stroke: C.rule, "stroke-dasharray": r ? "2 3" : undefined }));
    y += 6;
    out.push(text(2, y + 12, row.name, { "font-size": TYPE.body, class: "fig-t-strong" }));
    y += 18;
    wrap(row.q, W - 4, TYPE.small).forEach((ln) => { out.push(text(2, y + 10, ln, { "font-size": TYPE.small, class: "fig-t-muted" })); y += 14; });
    y += 4;
    row.cells.forEach(([n, s], j) => {
      out.push(text(2, y + 10, shortCols[j], { "font-size": TYPE.small, class: "fig-t-muted" }));
      out.push(level(lw + 2, y + 3, n));
      const lines = wrap(s, W - lw - 36, TYPE.small);
      lines.forEach((ln, i) => out.push(text(lw + 34, y + 10 + i * 14, ln, { "font-size": TYPE.small })));
      y += Math.max(1, lines.length) * 14 + 3;
    });
    y += 6;
  });
  return svg(W, y + 2, describe(st, lang), ...out);
}

function describe(_st: State<P>, lang: Lang): string {
  return T[lang].describe;
}

export default defineFigure({
  name: "c01-uses",
  title: { en: "Six uses of an evaluation and how strict each must be", zh: "评估的六种用途与各自的严格程度" },
  labels,
  params: {},
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
