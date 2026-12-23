// What "fixing an issue" is made of, and which grader sees each part. Rows: the four
// parts of the construct (locating the problem, changing the code, verifying the change,
// following the repository's conventions). Columns: four graders (the hidden tests, static
// checks, a judge model reading the diff, a maintainer's review). A filled dot: the grader
// scores this part directly; half: in part or indirectly; a ring: it does not see it. The
// cells are the book's reading of the chapters on tests (10), judge models (11) and human
// grading (12), and of METR's two maintainer studies (August 2025, March 2026), whose
// reasons for rejecting a patch were core functionality, breaking other code, and code
// quality; the August study also scored test coverage and documentation.
//
// Wide: a grid, the graders as columns. Narrow: one card per part, the four graders as
// lines inside it.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { wrap, measure } from "./lib/cards.ts";
import { R } from "./lib/roles.ts";

type Lv = 0 | 1 | 2;
interface Texts {
  parts: { name: string; note: string }[];
  graders: { name: string; note: string }[];
  cells: [Lv, string][][]; // [part][grader]
  lv: [string, string, string];
  describe: string;
}

const zh: Texts = {
  parts: [
    { name: "定位", note: "读懂 issue，在仓库里找到要改的地方，复现问题" },
    { name: "修改", note: "改对要改的行为，不破坏别的功能" },
    { name: "验证", note: "自己写测试、跑测试，确认修改有效" },
    { name: "合乎仓库惯例", note: "风格、文档、接口设计，以后好维护" },
  ],
  graders: [
    { name: "隐藏测试", note: "自动、便宜、可复现（第 10 章）" },
    { name: "静态检查", note: "lint、格式、类型、改动规模" },
    { name: "读 diff 的评审模型", note: "一次模型调用，要校准（第 11 章）" },
    { name: "维护者审阅", note: "最贵，本身也有噪声（第 12 章）" },
  ],
  cells: [
    [[1, "只在改错地方使测试失败时才看得出"], [0, "看不到"], [1, "能对照 issue 看改动落在哪些文件"], [2, "看得到"]],
    [[2, "直接评分，但只看测试写到的行为"], [1, "类型检查能抓到一部分错误"], [1, "能读出明显的逻辑错误，看不到运行时行为"], [2, "核心功能与是否破坏别处，METR 的两类拒绝原因"]],
    [[0, "隐藏测试替代了 agent 自己的测试，写没写测试不影响得分"], [1, "覆盖率工具能看改动有没有被测到"], [1, "能看 diff 里有没有新测试、测的是不是这次改动"], [2, "看得到"]],
    [[0, "看不到"], [1, "风格、格式和类型标注能自动查"], [1, "能对照贡献指南读，判断要校准"], [2, "看得到，METR 的“代码质量”一类"]],
  ],
  lv: ["看不到", "部分或间接", "直接评分"],
  describe: "编码任务的构念分成定位、修改、验证、合乎仓库惯例四部分。隐藏测试直接评分的只有修改，而且只看测试写到的行为；定位只能间接看出，验证和仓库惯例看不到。静态检查与读 diff 的评审模型各补上一部分，维护者审阅看得到全部四部分，但最贵，本身也有噪声。",
};

const en: Texts = {
  parts: [
    { name: "Locate", note: "understand the issue, find the place in the repository to change, reproduce the problem" },
    { name: "Change", note: "get the behavior asked for right, without breaking other functions" },
    { name: "Verify", note: "write and run its own tests to confirm that the change works" },
    { name: "Follow the repository's conventions", note: "style, documentation, interface design; easy to maintain later" },
  ],
  graders: [
    { name: "Hidden tests", note: "automatic, cheap, reproducible (Chapter 10)" },
    { name: "Static checks", note: "lint, formatting, types, size of the change" },
    { name: "Judge model that reads the diff", note: "one model call, has to be calibrated (Chapter 11)" },
    { name: "Maintainer review", note: "costs the most, itself noisy (Chapter 12)" },
  ],
  cells: [
    [[1, "shows only when a change in the wrong place makes a test fail"], [0, "not seen"], [1, "can check against the issue which files were changed"], [2, "seen"]],
    [[2, "graded directly, but only the behavior the tests spell out"], [1, "type checks catch some of the errors"], [1, "can read obvious logic errors, does not see runtime behavior"], [2, "core functionality and breaking other code, two of METR's reasons for rejection"]],
    [[0, "the hidden tests replace the agent's own; whether it wrote tests does not affect the score"], [1, "coverage tools can show whether the change is tested"], [1, "can see whether the diff has new tests, and whether they test this change"], [2, "seen"]],
    [[0, "not seen"], [1, "style, formatting, and type annotations can be checked automatically"], [1, "can read it against the contribution guide; its judgment has to be calibrated"], [2, "seen; METR's category 'code quality'"]],
  ],
  lv: ["not seen", "in part or indirectly", "graded directly"],
  describe: "The construct of a coding task in four parts: locate, change, verify, follow the repository's conventions. Hidden tests directly grade only the change, and only the behavior they spell out; locating shows only indirectly, and verifying and the repository's conventions are not seen. Static checks and a judge model that reads the diff each add a part; a maintainer's review sees all four parts but costs the most and is itself noisy.",
};
const T: Record<Lang, Texts> = { zh, en };

const labels = {
  zh: { describe: zh.describe, construct: "构念的组成部分", grader: "评分器" },
  en: { describe: en.describe, construct: "Part of the construct", grader: "Grader" },
};

type P = Record<string, never>;
const COLOR = [R.grader, R.grader, R.grader, R.human];

function mark(cx: number, cy: number, lv: Lv, color: string): string {
  const r = 5.5;
  if (lv === 2) return el("circle", { cx, cy, r, fill: color });
  if (lv === 1) return g({},
    el("path", { d: `M${cx},${cy - r}A${r},${r} 0 0 0 ${cx},${cy + r}Z`, fill: color }),
    el("circle", { cx, cy, r: r - 0.7, fill: "none", stroke: color, "stroke-width": 1.4 }));
  return el("circle", { cx, cy, r: r - 0.7, fill: "none", stroke: color, "stroke-width": 1.4 });
}

function lines(ss: string[], x: number, y: number, size: number, cls: string, lh: number): string {
  return ss.map((s, i) => text(x, y + i * lh, s, { "font-size": size, class: cls })).join("");
}

function render(st: State<P>, lang: Lang): string {
  const L = T[lang], W = st.w;
  const out: string[] = [];
  // Legend of the marks; an entry that would pass the right edge starts a second line.
  let lx = 2, ly = 0;
  ([2, 1, 0] as Lv[]).forEach((lv) => {
    if (lx + 16 + measure(L.lv[lv], TYPE.small) > W - 2) { lx = 2; ly += 18; }
    out.push(mark(lx + 6, ly + 9, lv, C.ink2));
    out.push(text(lx + 16, ly + 13, L.lv[lv], { "font-size": TYPE.small, class: "fig-t-muted" }));
    lx += 16 + measure(L.lv[lv], TYPE.small) + 18;
  });
  const narrow = W < 640;
  if (!narrow) {
    const left = 2, firstW = Math.min(200, W * 0.2), gap = 8;
    const colW = (W - left - firstW - 4 * gap) / 4;
    let y = ly + 30;
    // Header: the graders.
    const heads = L.graders.map((gr) => ({ n: wrap(gr.name, colW - 8, TYPE.body, true), d: wrap(gr.note, colW - 8, TYPE.small) }));
    const hh = Math.max(...heads.map((h) => h.n.length * 16 + h.d.length * 14)) + 10;
    heads.forEach((h, j) => {
      const x = left + firstW + gap + j * (colW + gap);
      out.push(el("rect", { x, y, width: colW, height: hh, rx: 6, fill: C.paper, stroke: COLOR[j], "stroke-width": 1.4 }));
      out.push(lines(h.n, x + 8, y + 17, TYPE.body, "fig-t-strong", 16));
      out.push(lines(h.d, x + 8, y + 17 + h.n.length * 16, TYPE.small, "fig-t-muted", 14));
    });
    y += hh + gap;
    L.parts.forEach((pt, i) => {
      const nm = wrap(pt.name, firstW - 10, TYPE.label, true), nt = wrap(pt.note, firstW - 10, TYPE.small);
      const cells = L.cells[i].map(([, s]) => wrap(s, colW - 30, TYPE.small));
      const h = Math.max(nm.length * 17 + nt.length * 14, ...cells.map((c) => c.length * 14)) + 14;
      out.push(el("rect", { x: left, y, width: W - left - 2, height: h, rx: 6, fill: i % 2 ? C.paper : C.panel }));
      out.push(lines(nm, left + 8, y + 19, TYPE.label, "fig-t-strong", 17));
      out.push(lines(nt, left + 8, y + 19 + nm.length * 17, TYPE.small, "fig-t-muted", 14));
      L.cells[i].forEach(([lv], j) => {
        const x = left + firstW + gap + j * (colW + gap);
        out.push(mark(x + 12, y + 15, lv, COLOR[j]));
        out.push(lines(cells[j], x + 24, y + 19, TYPE.small, lv === 0 ? "fig-t-muted" : "fig-t-num", 14));
      });
      y += h + 4;
    });
    return svg(W, Math.ceil(y), L.describe, g({}, ...out));
  }
  // Narrow: the graders first as a key, then one card per part.
  let y = ly + 30;
  L.graders.forEach((gr, j) => {
    const s = wrap(`${gr.name}${lang === "zh" ? "：" : ": "}${gr.note}`, W - 26, TYPE.small);
    out.push(el("circle", { cx: 7, cy: y + 6, r: 4.5, fill: COLOR[j] }));
    out.push(lines(s, 16, y + 10, TYPE.small, "fig-t-muted", 14));
    y += s.length * 14 + 4;
  });
  y += 8;
  L.parts.forEach((pt, i) => {
    const body: string[] = [];
    let yy = y + 19;
    const nm = wrap(pt.name, W - 20, TYPE.label, true);
    body.push(lines(nm, 10, yy, TYPE.label, "fig-t-strong", 17));
    yy += nm.length * 17;
    const nt = wrap(pt.note, W - 20, TYPE.small);
    body.push(lines(nt, 10, yy - 2, TYPE.small, "fig-t-muted", 14));
    yy += nt.length * 14 + 6;
    L.cells[i].forEach(([lv, s], j) => {
      const ss = wrap(`${L.graders[j].name}${lang === "zh" ? "：" : ": "}${s}`, W - 46, TYPE.small);
      body.push(mark(20, yy - 4, lv, COLOR[j]));
      body.push(lines(ss, 32, yy, TYPE.small, lv === 0 ? "fig-t-muted" : "fig-t-num", 14));
      yy += ss.length * 14 + 5;
    });
    const h = yy - y + 2;
    out.push(el("rect", { x: 2, y, width: W - 4, height: h, rx: 6, fill: i % 2 ? C.paper : C.panel, stroke: C.rule, "stroke-width": 1 }));
    out.push(...body);
    y += h + 8;
  });
  return svg(W, Math.ceil(y - 4), L.describe, g({}, ...out));
}

function describe(_st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, {});
}

export default defineFigure({
  name: "c25-construct",
  title: { en: "The construct of a coding task and the graders that can see it", zh: "编码任务的构念与看得到它的评分器" },
  labels,
  params: {},
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
