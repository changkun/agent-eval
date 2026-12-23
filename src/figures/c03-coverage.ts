// Which values of the seven project properties each running project takes. One row
// per value, grouped under its property; one column per project. A filled dot: the
// project takes the value; a ring: only its real-robot part does, which the book
// designs on paper and does not run. Every row has at least one mark, so the five
// projects together cover every value, though not every combination of values.
// Choosing a project shades its column and spells out its seven values.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { el, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { readout } from "bookkit/figures/lib/rows.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { wrap } from "./lib/cards.ts";

type Key = "coding" | "travel" | "operations" | "research" | "robot";
const KEYS: Key[] = ["coding", "travel", "operations", "research", "robot"];
// For each property, the index of the value each project takes; a second index
// is the value of the real-robot part, drawn as a ring.
type Take = Record<Key, number | [number, number]>;
interface Prop { name: string; values: string[]; take: Take }

const TAKES: Take[] = [
  { coding: 1, travel: 1, operations: 0, research: 2, robot: 1 },
  { coding: 0, travel: 0, operations: 1, research: 0, robot: 0 },
  { coding: 0, travel: 0, operations: 0, research: 1, robot: 0 },
  { coding: 0, travel: 0, operations: 0, research: 0, robot: [0, 1] },
  { coding: 1, travel: 0, operations: 0, research: 1, robot: 0 },
  { coding: 0, travel: 1, operations: 1, research: 0, robot: 2 },
  { coding: 0, travel: 0, operations: 2, research: 2, robot: [1, 2] },
];

const words = {
  zh: {
    short: ["编码", "旅行", "经营", "研究", "机器人"],
    long: ["编码与运维", "旅行预订与客服", "长期经营", "开放式研究", "机器人"],
    names: ["无人审批的编码与运维 agent", "旅行预订与客服 agent", "长期经营 agent", "开放式研究 agent", "移动操作机器人"],
    props: [
      ["终态能否自动验证", "能", "部分能", "不能"],
      ["完成条件", "有", "无，按固定期限结束"],
      ["任务内不可撤销的操作", "有", "无"],
      ["评估时的真实风险", "无", "有"],
      ["外部状态随时间变化", "是", "否"],
      ["交互对象", "无", "模拟的用户、顾客与供应商", "可能有人在场"],
      ["单次试验成本", "低", "中", "高"],
    ],
  },
  en: {
    short: ["Coding", "Travel", "Business", "Research", "Robot"],
    long: ["Coding and ops", "Travel booking", "Business", "Research", "Robot"],
    names: ["The unattended coding and operations agent", "The travel booking and customer service agent", "The long-running business agent", "The open-ended research agent", "The mobile manipulation robot"],
    props: [
      ["Outcome verifiable automatically", "yes", "in part", "no"],
      ["Completion condition", "yes", "none, ends at a fixed time limit"],
      ["Irreversible actions within a task", "yes", "none"],
      ["Real risk during evaluation", "none", "yes"],
      ["External state changes over time", "yes", "no"],
      ["Interaction partners", "none", "simulated users, customers, suppliers", "a person may be present"],
      ["Cost of one trial", "low", "medium", "high"],
    ],
  },
};

const flatLabels = (lang: Lang) => ({
  focus: lang === "zh" ? "突出显示" : "Highlight",
  all: lang === "zh" ? "全部" : "All",
  take: lang === "zh" ? "取这个值" : "takes this value",
  ring: lang === "zh" ? "只有真机部分取这个值，只做方案设计" : "only the real-robot part, designed on paper only",
  overview: lang === "zh"
    ? "每一行至少有一个项目取到这个值：五个项目合起来覆盖七个项目属性的全部取值，但取值的组合远多于五个，这不是正交设计。"
    : "Every row has at least one project that takes this value: together the five projects cover all the values of the seven project properties, but the combinations of values far outnumber five, so this is not an orthogonal design.",
  one: lang === "zh" ? "{name}：{values}。" : "{name}: {values}.",
});
const labels = {
  zh: flatLabels("zh") as Record<string, string>,
  en: flatLabels("en") as Record<string, string>,
};

const params = {
  focus: {
    kind: "choice", label: { en: "Highlight", zh: "突出显示" }, default: "all", control: "buttons",
    options: [
      { value: "all", label: { en: "All", zh: "全部" } },
      { value: "coding", label: { en: "Coding", zh: "编码与运维" } },
      { value: "travel", label: { en: "Travel", zh: "旅行预订与客服" } },
      { value: "operations", label: { en: "Business", zh: "长期经营" } },
      { value: "research", label: { en: "Research", zh: "开放式研究" } },
      { value: "robot", label: { en: "Robot", zh: "机器人" } },
    ],
  },
} as const;

type P = { focus: string };

function props(lang: Lang): Prop[] {
  return words[lang].props.map((row, i) => ({ name: row[0], values: row.slice(1), take: TAKES[i] }));
}

function takes(t: number | [number, number]): { dot: number; ring?: number } {
  return typeof t === "number" ? { dot: t } : { dot: t[0], ring: t[1] };
}

function summary(k: Key, lang: Lang): string {
  const ps = props(lang);
  const sep = lang === "zh" ? "；" : "; ";
  const parts = ps.map((p) => {
    const t = takes(p.take[k]);
    const v = p.values[t.dot] + (t.ring !== undefined ? (lang === "zh" ? `（真机：${p.values[t.ring]}）` : ` (real robot: ${p.values[t.ring]})`) : "");
    return lang === "zh" ? `${p.name}：${v}` : `${p.name}: ${v}`;
  });
  return tpl(labels[lang].one, { name: words[lang].names[KEYS.indexOf(k)], values: parts.join(sep) });
}

function render(st: State<P>, lang: Lang): string {
  const W = st.w, narrow = W < 560;
  const ws = words[lang], ps = props(lang);
  const focus = KEYS.find((k) => k === st.p.focus);
  // Names and values on the left, the five project columns filling the rest.
  const right = W - 6;
  const left = narrow ? Math.max(150, right - 5 * 46) : 250;
  const colW = (right - left) / 5;
  const labelX = 8, valueX = narrow ? 18 : 24;
  const cx = (j: number) => left + colW * (j + 0.5);
  const out: string[] = [];
  // The English names are too long for one line of narrow columns: they stand on two, in turn.
  const step = narrow && lang === "en" ? 14 : 0;
  const headY = 18 + step;
  const heads = narrow ? ws.short : ws.long;
  // Rows first, so the column panel can span them.
  let y = headY + 16;
  const rowsOut: string[] = [];
  ps.forEach((p, i) => {
    if (i > 0) { y += 7; rowsOut.push(el("line", { x1: labelX, x2: right, y1: y, y2: y, stroke: C.rule, "stroke-dasharray": "2 3" })); }
    y += 17;
    rowsOut.push(text(labelX, y, p.name, { "font-size": TYPE.small, class: "fig-t-strong" }));
    p.values.forEach((v, vi) => {
      y += 19;
      // A long English value takes a second line on a phone, clear of the dots; they stand on its last line.
      const lines = narrow && lang === "en" ? wrap(v, left - valueX - 4, TYPE.small) : [v];
      lines.forEach((ln, i) => {
        if (i) y += 14;
        rowsOut.push(text(valueX, y, ln, { "font-size": TYPE.small, class: "fig-t-muted" }));
      });
      KEYS.forEach((k, j) => {
        const t = takes(p.take[k]);
        if (t.dot === vi) rowsOut.push(el("circle", { cx: cx(j), cy: y - 4, r: 5, fill: C.ink }));
        if (t.ring === vi) rowsOut.push(el("circle", { cx: cx(j), cy: y - 4, r: 4.5, fill: C.paper, stroke: C.ink, "stroke-width": 1.5 }));
      });
    });
  });
  const bottom = y + 8;
  if (focus) {
    const j = KEYS.indexOf(focus);
    out.push(el("rect", { x: left + colW * j + 2, y: 2, width: colW - 4, height: bottom - 2, rx: 5, fill: C.panel }));
  }
  heads.forEach((h, j) => {
    out.push(text(cx(j), headY - (j % 2 ? step : 0), h, { "font-size": TYPE.small, "text-anchor": "middle", class: KEYS[j] === focus ? "fig-t-strong" : "fig-t-muted" }));
  });
  out.push(...rowsOut);
  // Legend: the two marks.
  let ly = bottom + 18;
  out.push(el("circle", { cx: labelX + 5, cy: ly - 4, r: 5, fill: C.ink }));
  out.push(text(labelX + 16, ly, labels[lang].take, { "font-size": TYPE.small, class: "fig-t-muted" }));
  if (narrow) ly += 18;
  const rx = narrow ? labelX + 5 : labelX + 130;
  out.push(el("circle", { cx: rx, cy: ly - 4, r: 4.5, fill: C.paper, stroke: C.ink, "stroke-width": 1.5 }));
  out.push(text(rx + 11, ly, labels[lang].ring, { "font-size": TYPE.small, class: "fig-t-muted" }));
  const ro = readout(focus ? summary(focus, lang) : labels[lang].overview, W, ly + 24);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  const focus = KEYS.find((k) => k === st.p.focus);
  return focus ? summary(focus, lang) : labels[lang].overview;
}

export default defineFigure({
  name: "c03-coverage",
  title: { en: "How the five projects cover the project properties", zh: "五个项目对项目属性取值的覆盖" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
