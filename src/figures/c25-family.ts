// The SWE-bench family on one time axis, from the original benchmark (October 2023) to
// December 2026. Each version is a lane: a filled dot at its release, and a cross at the
// date of every public report of a defect in its tasks, tests or environment that the
// book found and opened. A lane with no cross says that no such audit was found, not that
// the version has no defects. Clicking a lane (or the selector under the figure) picks a
// version; the panel below gives how it was built, its size, every defect report with its
// date, and the chapters of this book that tell more.
//
// Dates: the arXiv first version for papers, the post's own date for posts, and for Lite
// and Multilingual (whose pages give no date) the day the dataset was uploaded to Hugging
// Face. A defect report dated only by month sits in the middle of that month. Sources are
// in the chapter's table of the family (tbl-c25-family). The panel carries more detail
// than the table (counts, finders, dates); each of those numbers is in a source note of
// the cited works and, where the chapter discusses it, in the chapter's text.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { wrap, measure } from "./lib/cards.ts";
import { R } from "./lib/roles.ts";

type Key = "orig" | "lite" | "verified" | "mm" | "multi" | "ml" | "rebench" | "live" | "pro";
const KEYS: Key[] = ["orig", "lite", "verified", "mm", "multi", "ml", "rebench", "live", "pro"];

// Release and defect dates as [year, month, day]; day 0 means the month only.
type D = [number, number, number];
interface Defect { at: D; zh: string; en: string }
interface Version { name: string; at: D; defects: Defect[] }

const V: Record<Key, Version> = {
  orig: { name: "SWE-bench", at: [2023, 10, 10], defects: [
    { at: [2024, 10, 9], zh: "SWE-Bench+：SWE-agent 配 GPT-4 解出的补丁里，32.67% 的解法就写在 issue 或评论里，31.08% 靠的是太弱的测试；剔除这些，成功率从 12.47% 降到 3.97%", en: "SWE-Bench+: of the patches SWE-agent with GPT-4 was judged to have solved, 32.67% had the solution written in the issue or its comments and 31.08% relied on tests that are too weak; without them the success rate falls from 12.47% to 3.97%" },
    { at: [2025, 6, 14], zh: "SWE-Bench Illusion：只给 issue 和当前文件，逐字续写原函数的 5-gram 准确率在原版与 Verified 上最高 35%，其他基准最高 18%", en: "SWE-Bench Illusion: given only the issue and the current file, models continue the original function word for word with a 5-gram accuracy of at most 35% on the original and Verified, and at most 18% on other benchmarks" },
  ] },
  lite: { name: "SWE-bench Lite", at: [2024, 3, 19], defects: [
    { at: [2024, 10, 9], zh: "SWE-Bench+：同样的数据质量问题也出现在 Lite 与 Verified", en: "SWE-Bench+: the same data quality problems also appear in Lite and Verified" },
    { at: [2025, 6, 10], zh: "UTBoost：补写测试后，Lite 排行榜上 40.9% 的条目要改分，名次变动 18 处", en: "UTBoost: with additional tests, the scores of 40.9% of the entries on the Lite leaderboard have to change, with 18 changes in rank" },
  ] },
  verified: { name: "SWE-bench Verified", at: [2024, 8, 13], defects: [
    { at: [2024, 10, 9], zh: "SWE-Bench+：同样的数据质量问题也出现在 Verified", en: "SWE-Bench+: the same data quality problems also appear in Verified" },
    { at: [2025, 3, 19], zh: "PatchDiff：通过测试的补丁里 7.8% 通不过开发者写的全部测试，29.6% 行为与参考补丁不同；按作者的假设外推，11.0% 是错的，成功率平均虚高 6.4 个百分点（第 2 版）", en: "PatchDiff: of the patches that pass the tests, 7.8% do not pass all the tests the developers wrote, and 29.6% behave differently from the reference patch; extrapolated under the authors' assumption, 11.0% are wrong and success rates are inflated by 6.4 percentage points on average (version 2)" },
    { at: [2025, 6, 10], zh: "UTBoost：Verified 排行榜上 24.4% 的条目要改分，名次变动 11 处", en: "UTBoost: the scores of 24.4% of the entries on the Verified leaderboard have to change, with 11 changes in rank" },
    { at: [2025, 6, 14], zh: "SWE-Bench Illusion：只给 issue 描述，模型找对待修文件的准确率最高 76%，不在 SWE-bench 里的仓库上最高 53%", en: "SWE-Bench Illusion: given only the issue description, models name the file to be fixed with an accuracy of at most 76%, and at most 53% on repositories that are not in SWE-bench" },
    { at: [2025, 9, 3], zh: "容器里的 git 历史留着后来的修复提交，agent 用 git log --all 就能查到；9 月 11 日重建全部镜像", en: "the git history in the container keeps the later commit with the fix, which an agent can find with git log --all; all images are rebuilt on September 11" },
    { at: [2026, 2, 23], zh: "OpenAI：138 个难任务里 59.4% 的测试或描述有缺陷，前沿模型能复述原来人写的修复补丁或 issue 描述的原文；OpenAI 停止报告这个分数", en: "OpenAI: 59.4% of 138 hard tasks have defects in the tests or the description, and frontier models can recite the original wording of the human-written patch or of the issue description; OpenAI stops reporting this score" },
    { at: [2026, 4, 0], zh: "伯克利 RDI 的 Hao Wang 等人：一个 10 行的 conftest.py 让 500 个任务全部判为通过，因为补丁和测试在同一个容器里运行", en: "Hao Wang et al. of Berkeley RDI: a conftest.py of 10 lines has all 500 tasks judged as passed, because the patch and the tests run in the same container" },
    { at: [2026, 9, 3], zh: "Epoch AI 的基准评审：评为“有缺陷”", en: "Epoch AI's benchmark review: rated 'flawed'" },
  ] },
  mm: { name: "SWE-bench Multimodal", at: [2024, 10, 4], defects: [] },
  multi: { name: "Multi-SWE-bench", at: [2025, 4, 3], defects: [] },
  ml: { name: "SWE-bench Multilingual", at: [2025, 4, 29], defects: [] },
  rebench: { name: "SWE-rebench", at: [2025, 5, 26], defects: [] },
  live: { name: "SWE-bench-Live", at: [2025, 5, 29], defects: [] },
  pro: { name: "SWE-Bench Pro", at: [2025, 9, 21], defects: [
    { at: [2026, 2, 24], zh: "Jonathan Gabor 抽查 100 个任务，据 Epoch AI 的转述 83 个有问题", en: "Jonathan Gabor spot-checks 100 tasks; as reported by Epoch AI, 83 have problems" },
    { at: [2026, 4, 0], zh: "伯克利 RDI 的 Hao Wang 等人：改写容器里解析测试结果的 parser.py，731 个公开任务全部判为通过", en: "Hao Wang et al. of Berkeley RDI: rewriting the parser.py that parses the test results in the container has all 731 public tasks judged as passed" },
    { at: [2026, 5, 26], zh: "Datacurve：据 Epoch AI 的转述，模型辅助的审计发现 24% 假阴性、8.5% 假阳性", en: "Datacurve: as reported by Epoch AI, a model-assisted audit finds 24% false negatives and 8.5% false positives" },
    { at: [2026, 7, 8], zh: "OpenAI：估计约 30% 的任务是坏的，撤回二月改报 Pro 的建议", en: "OpenAI: estimates that about 30% of the tasks are broken and withdraws its February recommendation to report Pro instead" },
    { at: [2026, 9, 1], zh: "Epoch AI 的基准评审：评为“有缺陷”", en: "Epoch AI's benchmark review: rated 'flawed'" },
  ] },
};

interface Words { build: string; size: string; ch: string }
const WORDS: Record<Lang, Record<Key, Words>> = {
  zh: {
    orig: { build: "从 12 个 Python 仓库抓取的 93,139 个合并请求中，留下解决了一个 issue、改了测试、且至少一个测试修复前失败修复后通过的", size: "2,294 个任务", ch: "第 6 章（筛选过程）" },
    lite: { build: "从原版挑出较自包含的任务：去掉带图片、外链或提交号的描述和不足 40 词的描述，参考补丁只改 1 个文件、不超过 3 处，不新建或删除文件，不用检查报错信息的测试", size: "300 个任务，另有 23 个开发集任务，覆盖 11 个仓库", ch: "第 7 章（SWE-agent 的接口在 Lite 上的比较）" },
    verified: { build: "93 名开发者审阅随机抽出的 1,699 个原版任务，每个三人标注，剔除 68.3%", size: "500 个任务", ch: "第 4、6、7、10、15、18、19、20、29、32、33、40 章" },
    mm: { build: "17 个 JavaScript 库，每个任务的描述或测试里至少有一张图", size: "617 个任务", ch: "无" },
    multi: { build: "字节跳动发布；68 名专家从 2,456 个候选中标注，覆盖 Java、TypeScript、JavaScript、Go、Rust、C、C++", size: "1,632 个任务", ch: "无" },
    ml: { build: "9 种语言、42 个仓库；剔除测试会把正确解判错的 issue（例如检查具体报错信息的），收录前人工核验", size: "300 个任务", ch: "第 20、21 章" },
    rebench: { build: "Nebius 发布；自动流水线持续从 GitHub 取任务，排行只用新取到的任务，以避开污染", size: "数据集 21,000 多个 Python 任务；排行用的基准首版 294 个任务、169 个仓库，持续更新", ch: "第 43 章" },
    live: { build: "微软发布；自动整理，只取 2024 年以后创建的 issue，每个任务一个 Docker 镜像，持续更新", size: "首版 1,319 个任务、93 个仓库", ch: "第 33 章" },
    pro: { build: "Scale AI 发布；公开集只取强 copyleft 许可的仓库，另有购得的商业仓库和不公开的保留集，每个任务由人补写需求与接口说明", size: "1,865 个任务：公开 731、商业 276、不公开 858", ch: "第 4、6、20、33、40 章" },
  },
  en: {
    orig: { build: "of 93,139 pull requests from 12 Python repositories, those that resolve an issue, change tests, and have at least one test that fails before the fix and passes after it", size: "2,294 tasks", ch: "Chapter 6 (the filtering)" },
    lite: { build: "the more self-contained tasks of the original: no descriptions with images, external links, or commit ids or with fewer than 40 words, a reference patch that changes only 1 file in at most 3 places, no files created or deleted, no tests that check error messages", size: "300 tasks, plus 23 tasks in the development set, from 11 repositories", ch: "Chapter 7 (interfaces of SWE-agent compared on Lite)" },
    verified: { build: "93 developers reviewed 1,699 tasks drawn at random from the original, three annotators per task, and removed 68.3%", size: "500 tasks", ch: "Chapters 4, 6, 7, 10, 15, 18, 19, 20, 29, 32, 33, and 40" },
    mm: { build: "17 JavaScript libraries; every task has at least one image in its description or tests", size: "617 tasks", ch: "none" },
    multi: { build: "released by ByteDance; annotated by 68 experts from 2,456 candidates, covering Java, TypeScript, JavaScript, Go, Rust, C, and C++", size: "1,632 tasks", ch: "none" },
    ml: { build: "9 languages, 42 repositories; issues whose tests would judge correct solutions wrong (for example by checking the exact error message) are removed, and tasks are verified by people before they are included", size: "300 tasks", ch: "Chapters 20 and 21" },
    rebench: { build: "released by Nebius; an automated pipeline keeps taking tasks from GitHub, and the ranking uses only newly taken ones, to avoid contamination", size: "a dataset of more than 21,000 Python tasks; the first version of the benchmark used for ranking has 294 tasks from 169 repositories and is continually updated", ch: "Chapter 43" },
    live: { build: "released by Microsoft; curated automatically, only issues created since 2024, one Docker image per task, continually updated", size: "1,319 tasks from 93 repositories in the first version", ch: "Chapter 33" },
    pro: { build: "released by Scale AI; the public set takes only repositories under strong copyleft licenses; there are also commercial repositories that were bought and a held-out set that is not public, and people wrote additional requirements and an interface description for each task", size: "1,865 tasks: 731 public, 276 commercial, 858 not public", ch: "Chapters 4, 6, 20, 33, and 40" },
  },
};

const labels = {
  zh: {
    release: "发布", defect: "公开的缺陷报告", none: "没有叉号：本书未见公开审计",
    built: "构造：", size: "规模：", found: "后来发现的问题：", noneFound: "后来发现的问题：本书没有找到对它的任务所做的公开审计。", chapters: "本书讲到：",
    hint: "点一条时间线，或用选择框，换一个版本",
    dateDay: "{y} 年 {m} 月 {d} 日", dateMonth: "{y} 年 {m} 月", upload: "（Hugging Face 上传日期）",
    describe: "SWE-bench 系列九个版本的时间线：原版 2023 年 10 月发布，此后有 Lite、Verified、Multimodal、Multi-SWE-bench、Multilingual、SWE-rebench、SWE-bench-Live 与 SWE-Bench Pro。公开的缺陷报告集中在原版、Lite、Verified 和 Pro 上，Verified 有 8 份，Pro 有 5 份；其余五个版本本书没有找到公开审计。当前选中 {name}，发布于 {date}，{n} 份缺陷报告。",
  },
  en: {
    release: "Release", defect: "Public defect report", none: "No cross: this book found no public audit",
    built: "Built: ", size: "Size: ", found: "Problems found later:", noneFound: "Problems found later: this book found no public audit of its tasks.", chapters: "In this book: ",
    hint: "Click a timeline, or use the selector, to pick another version",
    dateDay: "{mon} {d}, {y}", dateMonth: "{mon} {y}", upload: " (Hugging Face upload date)",
    describe: "A timeline of the nine versions of the SWE-bench family: the original released in October 2023, then Lite, Verified, Multimodal, Multi-SWE-bench, Multilingual, SWE-rebench, SWE-bench-Live, and SWE-Bench Pro. The public defect reports concentrate on the original, Lite, Verified, and Pro, with 8 for Verified and 5 for Pro; for the other five versions this book found no public audit. Selected: {name}, released {date}, with {n} defect reports.",
  },
};

const params = {
  v: {
    kind: "choice", label: { en: "Version", zh: "版本" }, default: "verified", control: "select",
    options: KEYS.map((k) => ({ value: k, label: { en: V[k].name, zh: V[k].name } })),
  },
} as const;

type P = { v: Key };

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function date(at: D, lang: Lang): string {
  const L = labels[lang];
  const vars = { y: at[0], m: at[1], d: at[2], mon: MON[at[1] - 1] };
  return tpl(at[2] ? L.dateDay : L.dateMonth, vars);
}
const UPLOAD = new Set<Key>(["lite", "ml"]);
const t = (at: D) => at[0] + (at[1] - 1) / 12 + (at[2] ? (at[2] - 1) / 365 : 15 / 365);
const T0 = 2023 + 8.5 / 12, T1 = 2027;

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, sel = st.p.v;
  const narrow = W < 560;
  const out: string[] = [];
  // Legend.
  const lx = 2, ly = 12;
  out.push(el("circle", { cx: lx + 6, cy: ly - 4, r: 4.5, fill: C.ink2 }));
  out.push(text(lx + 16, ly, L.release, { "font-size": TYPE.small, class: "fig-t-muted" }));
  const dx = lx + 16 + measure(L.release, TYPE.small) + 18;
  out.push(cross(dx + 5, ly - 4, R.fail));
  out.push(text(dx + 15, ly, L.defect, { "font-size": TYPE.small, class: "fig-t-muted" }));
  // The third key item goes on its own line when the first two leave no room.
  const nx = dx + 15 + measure(L.defect, TYPE.small) + 18;
  const noneWide = nx + 18 + measure(L.none, TYPE.small) <= W - 4;
  const n0x = noneWide ? nx : lx, n0y = noneWide ? ly : ly + 18;
  out.push(el("line", { x1: n0x, x2: n0x + 12, y1: n0y - 4, y2: n0y - 4, stroke: C.ink3, "stroke-width": 1, opacity: 0.6 }));
  out.push(text(n0x + 18, n0y, L.none, { "font-size": TYPE.small, class: "fig-t-muted" }));

  const top = noneWide ? 30 : 48;
  const gutter = narrow ? 8 : 168;
  const right = W - (narrow ? 10 : 16);
  const x = linear([T0, T1], [gutter, right]);
  const rowH = narrow ? 38 : 28;
  const cy = (i: number) => top + i * rowH + (narrow ? rowH - 11 : rowH / 2);
  const bottom = top + KEYS.length * rowH;
  // The selected row's band first, so the year gridlines show through it.
  { const i = KEYS.indexOf(sel); if (i >= 0) out.push(el("rect", { x: 2, y: top + i * rowH + 1, width: W - 4, height: rowH - 2, rx: 4, fill: C.panel })); }
  // Year gridlines and labels.
  for (const y of [2024, 2025, 2026]) {
    const px = x(y);
    if (!narrow) out.push(el("line", { x1: px, x2: px, y1: top, y2: bottom, stroke: C.grid, "stroke-width": 1 }));
    else KEYS.forEach((_, i) => out.push(el("line", { x1: px, x2: px, y1: cy(i) - 8, y2: i + 1 < KEYS.length ? cy(i + 1) - 25 : bottom, stroke: C.grid, "stroke-width": 1 })));
    out.push(text(px, bottom + 16, String(y), { "font-size": TYPE.small, "text-anchor": "middle", class: "fig-t-num fig-t-muted" }));
  }
  out.push(el("line", { x1: gutter, x2: right, y1: bottom, y2: bottom, stroke: C.rule, "stroke-width": 1 }));

  KEYS.forEach((k, i) => {
    const v = V[k], on = k === sel, y = cy(i);
    const parts: string[] = [];
    // The row's click target; the selected row's band is drawn under the gridlines.
    parts.push(el("rect", { x: 2, y: top + i * rowH + 1, width: W - 4, height: rowH - 2, rx: 4, fill: C.paper, "fill-opacity": 0 }));
    const cls = on ? "fig-t-strong" : "fig-t-muted";
    if (narrow) parts.push(text(gutter, y - 13, v.name, { "font-size": TYPE.small, class: cls }));
    else parts.push(text(gutter - 12, y + 4, v.name, { "font-size": TYPE.body, "text-anchor": "end", class: cls }));
    const x0 = x(t(v.at));
    parts.push(el("line", { x1: x0, x2: right, y1: y, y2: y, stroke: on ? R.sut : C.ink3, "stroke-width": on ? 2 : 1, opacity: on ? 1 : 0.6 }));
    // Crosses; two reports within three weeks of each other sit above and below the line.
    let last = -1, flip = 0;
    for (const d of v.defects) {
      const td = t(d.at);
      const close = last >= 0 && td - last < 21 / 365;
      flip = close ? (flip === 0 ? -1 : -flip) : 0;
      parts.push(cross(x(td), y + flip * 5, R.fail, on ? 1 : 0.75));
      last = td;
    }
    parts.push(el("circle", { cx: x0, cy: y, r: on ? 5.5 : 4.5, fill: on ? R.sut : C.ink2, stroke: C.paper, "stroke-width": 1.5 }));
    out.push(g({ "data-fig-set": `v=${k}` }, ...parts));
  });

  // The panel for the selected version.
  const v = V[sel], w = WORDS[lang][sel];
  let y = bottom + 36;
  const pan: string[] = [];
  const head = `${v.name} · ${date(v.at, lang)}${UPLOAD.has(sel) ? L.upload : ""}`;
  for (const ln of wrap(head, W - 4, TYPE.label, true)) {
    y += 18;
    pan.push(text(2, y, ln, { "font-size": TYPE.label, class: "fig-t-strong" }));
  }
  const para = (s: string, cls = "fig-t-num") => {
    for (const ln of wrap(s, W - 10, TYPE.body)) {
      y += 17;
      pan.push(text(2, y, ln, { "font-size": TYPE.body, class: cls }));
    }
  };
  const stop = lang === "zh" ? "。" : ".";
  para(L.built + w.build + stop);
  para(L.size + w.size + stop);
  if (v.defects.length === 0) para(L.noneFound);
  else {
    para(L.found);
    for (const d of v.defects) {
      const s = `${date(d.at, lang)}${lang === "zh" ? "，" : ", "}${d[lang]}${stop}`;
      const lines = wrap(s, W - 26, TYPE.body);
      y += 4;
      lines.forEach((ln, j) => {
        y += 17;
        if (j === 0) pan.push(cross(8, y - 4, R.fail));
        pan.push(text(18, y, ln, { "font-size": TYPE.body, class: "fig-t-num" }));
      });
    }
    y += 4;
  }
  para(L.chapters + w.ch + stop, "fig-t-muted");
  y += 8;
  out.push(text(2, bottom + 34, L.hint, { "font-size": TYPE.small, class: "fig-t-muted" }));
  return svg(W, Math.ceil(y), describe(st, lang), g({}, ...out), g({}, ...pan));
}

function cross(cx: number, cy: number, color: string, opacity = 1): string {
  const s = 3.6;
  return el("path", { d: `M${cx - s},${cy - s}L${cx + s},${cy + s}M${cx + s},${cy - s}L${cx - s},${cy + s}`, stroke: color, "stroke-width": 2, "stroke-linecap": "round", opacity });
}

function describe(st: State<P>, lang: Lang): string {
  const v = V[st.p.v];
  return tpl(labels[lang].describe, { name: v.name, date: date(v.at, lang), n: v.defects.length });
}

export default defineFigure({
  name: "c25-family",
  title: { en: "The SWE-bench family and the defects found later", zh: "SWE-bench 系列与后来发现的缺陷" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
