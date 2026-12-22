// Appendix H as a filterable view: the design exercises of one project, one card per
// exercise, from the same rows as the appendix's text (src/figures/lib/app-h-exercises.ts),
// so the two cannot disagree. A reader who follows one project through the book picks
// it, and narrows the list by volume, by chapter and by the way of doing an exercise
// (运行, 数据, 替换, 纸面, chapter 3's words). The view opens on the first project;
// “全部项目” puts the five projects on each card, to compare them for a chapter.
//
// Each card: the exercise's number and title, set as a link to its block in the text
// below, and one cost line per way of doing it in the project: trials, tokens,
// sequential machine hours, person hours (costLine, the same words the text prints);
// with all projects, each line leads with its project. The head sums the first way shown
// for each project on each card, the cost of doing those exercises the main way.
// Commands and reference values are in the text only. In English the titles, scales and
// token notes come from src/figures/lib/app-h-index.ts, which tools/app-h.ts writes from the
// English rows, so the drawing does not have to load those.
//
// The cards are SVG text, the titles links; the root is a group, not an image, so a
// screen reader reaches the links.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { el, esc, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { wrap } from "./lib/cards.ts";
import {
  EXERCISES, MODES, PROJECTS, PROJECT_KEYS, cost, costLine, formatHours, formatTokens, plainRefs,
  type Exercise, type Mode, type Project, type Way,
} from "./lib/app-h-exercises.ts";
import { CHAPTER_INDEX, EXERCISE_EN } from "./lib/app-h-index.ts";

const MODE_KEYS = Object.keys(MODES) as Mode[];
const pageOf = (lang: Lang) => `${lang}/appendix/h-exercises.html`;
const chapterOf = (e: Exercise) => Number(e.id.slice(5, 7));
const numberOf = (e: Exercise) => `${chapterOf(e)}.${e.id.slice(8)}`;
const CHAPTERS = Object.keys(CHAPTER_INDEX).map(Number).sort((a, b) => a - b);

const L = {
  en: {
    head: "{project}: {n} exercises",
    headOne: "{project}: 1 exercise",
    headAll: "{project}: all {n} exercises",
    total: "The first way shown on each card, summed: {tokens}; {machine}; {person} of human work.",
    totalEach: "The first way shown on each card, summed for each project:",
    totalOne: "{project}: {tokens}; {machine}; {person} of human work.",
    allProjects: "All projects",
    ex: "Exercise {num}",
    empty: "No exercise meets all of these conditions.",
    emptyHint: "Press 'Clear filters' above to show all {all} exercises again.",
    desc: "{head}: {list}.",
    descEmpty: "No exercise meets these conditions.",
  },
  zh: {
    head: "{project}：{n} 个练习",
    headOne: "{project}：1 个练习",
    headAll: "{project}：全部 {n} 个练习",
    total: "按每张卡片的第一种做法合计：{tokens}；{machine}；人工{person}。",
    totalEach: "按每张卡片上各项目的第一种做法合计：",
    totalOne: "{project}：{tokens}；{machine}；人工{person}。",
    allProjects: "全部项目",
    ex: "设计练习 {num}",
    empty: "没有同时符合这些条件的练习。",
    emptyHint: "点上方的“清除筛选”，恢复全部 {all} 个练习。",
    desc: "{head}：{list}。",
    descEmpty: "没有符合这些条件的练习。",
  },
};
const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_m, k) => String(v[k]));

export interface P { project: string; volume: string; chapter: string; mode: string }

export interface Hit { e: Exercise; rows: Array<{ proj: Project; ways: Way[] }> }

// The projects shown: the one chosen, or all five.
export const projectsOf = (p: P): Project[] => (p.project === "all" ? PROJECT_KEYS : [p.project as Project]);

// The exercises the filters keep, each with the ways the mode keeps in each project shown.
export function matches(p: P): Hit[] {
  return EXERCISES.flatMap((e) => {
    const c = chapterOf(e);
    if (p.volume !== "all" && `vol${CHAPTER_INDEX[c].vol}` !== p.volume) return [];
    if (p.chapter !== "all" && Number(p.chapter) !== c) return [];
    const rows = projectsOf(p)
      .map((proj) => ({ proj, ways: e.entries[proj].filter((w) => p.mode === "all" || w.mode === p.mode) }))
      .filter((r) => r.ways.length);
    return rows.length ? [{ e, rows }] : [];
  });
}

// Layout. One viewBox unit is one CSS pixel at the rendered width.
const GAP = 10, PAD = 10, RADIUS = 6;
const SIZE = { name: TYPE.label, meta: TYPE.small } as const;
const LH = { name: 18, meta: 16 } as const;

// The robot's two schemes, named on a card when a way is for one of them only.
const SCHEME = {
  lm: { zh: "语言模型加技能库", en: "language model with a skill library" },
  learned: { zh: "学习得到的策略", en: "learned policy" },
} as const;

interface Line { kind: "name" | "meta"; s: string; href?: string; tag?: string; mode?: string }

// A number stays on one line with 万 or 亿 and with the factors of a product: the spaces
// inside "1.8 亿", "20 × 3" and "2 种条件 × 20" become no-break spaces before wrapping, so
// no line starts with "×".
// A count stays with its measure word ("30 次", "8 小时") and a range with both its ends
// ("3 到 30"); a zero-width space after the measure word lets the Chinese that follows
// still break there.
const keepEn = (s: string) => s.replace(/ × /g, "\u00a0×\u00a0").replace(/(\d) (?=(?:million|billion|tokens?|trials?|hours?|minutes?|tasks|scenarios|topics)\b)/g, "$1\u00a0")
  .replace(/(million|billion) (?=tokens)/g, "$1\u00a0").replace(/(\d) to (?=\d)/g, "$1\u00a0to\u00a0");
const keep = (s: string, lang: Lang) => lang === "en" ? keepEn(s) : s.replace(/(\d) (?=[万亿]|token)/g, "$1\u00a0").replace(/ × /g, "\u00a0×\u00a0").replace(/(\d) 到 (?=\d)/g, "$1\u00a0到\u00a0")
  .replace(/(\d) (小时|分钟|[次个份段条种类档家台天])(?=[\u4e00-\u9fff（])/g, "$1\u00a0$2\u200b")
  .replace(/(\d) (小时|分钟|[次个份段条种类档家台天])/g, "$1\u00a0$2");

// The words that lead a cost line: the way, with the robot's scheme when the way is for one
// of them only, and with the project first when all projects are shown.
function leadOf(proj: Project, w: Way, all: boolean, lang: Lang): string {
  const zh = lang === "zh";
  const mode = zh ? MODES[w.mode].zh : MODES[w.mode].en;
  const scheme = w.scheme ? (zh ? SCHEME[w.scheme].zh : SCHEME[w.scheme].en) : "";
  if (!all) return `${mode}${scheme ? (zh ? `（${scheme}）` : ` (${scheme})`) : ""}${zh ? "：" : ": "}`;
  const name = zh ? PROJECTS[proj].short : PROJECTS[proj].en;
  const what = scheme ? (zh ? `${mode}，${scheme}` : `${mode}, ${scheme}`) : mode;
  return zh ? `${name}（${what}）：` : `${name} (${what}): `;
}

function cardLines(hit: Hit, all: boolean, inner: number, lang: Lang): Line[] {
  const T = L[lang];
  const out: Line[] = [];
  const { e } = hit;
  const name = `${fill(T.ex, { num: numberOf(e) })}${lang === "zh" ? ` ${e.title}` : `: ${EXERCISE_EN[e.id].title}`}`;
  const href = `${pageOf(lang)}#sec-app-exercises-${e.id.slice(4)}`;
  wrap(name, inner, SIZE.name, true).forEach((s) => out.push({ kind: "name", s, href }));
  for (const { proj, ways } of hit.rows) for (const w of ways) {
    // The lead is set apart from the words that follow.
    const lead = leadOf(proj, w, all, lang);
    const words = lang === "zh" ? undefined : EXERCISE_EN[e.id].words?.[proj]?.[e.entries[proj].indexOf(w)];
    const lines = wrap(lead + keep(plainRefs(costLine(proj, w, lang, words), lang), lang) + (lang === "zh" ? "。" : "."), inner, SIZE.meta);
    lines.forEach((s, i) => out.push(i === 0 ? { kind: "meta", s: s.slice(lead.length), mode: lead } : { kind: "meta", s }));
  }
  return out;
}

const blockHeight = (ls: Line[]) => ls.reduce((h, l) => h + LH[l.kind], 0) + 4;

function drawCard(x: number, y: number, w: number, h: number, ls: Line[]): string {
  const parts: string[] = [el("rect", { x: x + 0.5, y: y + 0.5, width: w - 1, height: h - 1, rx: RADIUS, fill: "none", stroke: C.rule })];
  let cy = y + PAD;
  let afterName = false;
  for (const l of ls) {
    if (l.kind === "meta" && !afterName) { cy += 4; afterName = true; }
    cy += LH[l.kind];
    const base = cy - (LH[l.kind] - SIZE[l.kind]) / 2 - 2;
    if (l.kind === "name") {
      parts.push(el("text", { x: x + PAD, y: base, "font-size": SIZE.name, class: "fig-t-strong", fill: C.ink },
        el("a", { href: `@@ROOT@@${l.href}` }, el("tspan", { fill: "var(--accent)", style: "text-decoration: underline" }, esc(l.s)))));
    } else {
      const body = l.mode ? el("tspan", { class: "fig-t-strong", fill: C.ink }, esc(l.mode)) + esc(l.s) : esc(l.s);
      parts.push(el("text", { x: x + PAD, y: base, "font-size": SIZE.meta, fill: C.ink2 }, body));
    }
  }
  return el("g", {}, ...parts);
}

const nameOf = (proj: Project, lang: Lang) => (lang === "zh" ? PROJECTS[proj].short : PROJECTS[proj].en);

// The sums of the first way shown for one project on each card. Machine time reads as the
// cost lines do: sequential hours when trials run, computing hours when only a script runs,
// and "no runs" when the ways shown run nothing (data or paper ways).
function totalsOf(hits: Hit[], proj: Project, lang: Lang) {
  let trials = 0, tLo = 0, tHi = 0, hLo = 0, hHi = 0, pLo = 0, pHi = 0;
  for (const { rows } of hits) {
    const r = rows.find((x) => x.proj === proj);
    if (!r) continue;
    const c = cost(proj, r.ways[0]);
    trials += c.trials; tLo += c.tokens[0]; tHi += c.tokens[1]; hLo += c.hours[0]; hHi += c.hours[1];
    pLo += r.ways[0].person[0]; pHi += r.ways[0].person[1];
  }
  const hours = formatHours([hLo, hHi], lang);
  const machine = lang === "zh"
    ? (hHi === 0 ? "不运行试验" : trials ? `顺序执行${hours}` : `计算${hours}`)
    : (hHi === 0 ? "no trials are run" : `${hours} ${trials ? "in sequence" : "of computing"}`);
  return { tokens: formatTokens([tLo, tHi], lang), machine, person: formatHours([pLo, pHi], lang) };
}

function headLines(p: P, hits: Hit[], w: number, lang: Lang): string[] {
  const T = L[lang];
  const all = EXERCISES.length;
  const pname = p.project === "all" ? T.allProjects : nameOf(p.project as Project, lang);
  const head = hits.length === all ? fill(T.headAll, { project: pname, n: all }) : fill(hits.length === 1 ? T.headOne : T.head, { project: pname, n: hits.length });
  if (!hits.length) return [head];
  if (p.project !== "all") return [head, ...wrap(keep(fill(T.total, totalsOf(hits, p.project as Project, lang)), lang), w, TYPE.small)];
  const shown = PROJECT_KEYS.filter((proj) => hits.some((h) => h.rows.some((r) => r.proj === proj)));
  return [head, ...wrap(T.totalEach, w, TYPE.small),
    ...shown.flatMap((proj) => wrap(keep(fill(T.totalOne, { project: nameOf(proj, lang), ...totalsOf(hits, proj, lang) }), lang), w, TYPE.small))];
}

function render(st: State<P>, lang: Lang): string {
  const { p, w } = st;
  const T = L[lang];
  const hits = matches(p);
  const cols = w >= 560 ? 2 : 1;
  const cw = (w - GAP * (cols - 1)) / cols;
  const inner = cw - 2 * PAD;
  const head = headLines(p, hits, w, lang);
  const parts: string[] = [text(0, 16, head[0], { "font-size": TYPE.body, class: "fig-t-strong", fill: C.ink })];
  head.slice(1).forEach((s, i) => parts.push(text(0, 36 + i * 16, s, { "font-size": TYPE.small, fill: C.ink2 })));
  let y = 26 + (head.length - 1) * 16 + (head.length > 1 ? 4 : 0);
  if (!hits.length) {
    const lines = [...wrap(T.empty, w - 2 * PAD, TYPE.body), ...wrap(fill(T.emptyHint, { all: EXERCISES.length }), w - 2 * PAD, TYPE.small)];
    const h = PAD * 2 + lines.length * 17;
    parts.push(el("rect", { x: 0.5, y: y + 0.5, width: w - 1, height: h - 1, rx: RADIUS, fill: "none", stroke: C.rule, "stroke-dasharray": "4 3" }));
    lines.forEach((s, i) => parts.push(text(PAD, y + PAD + 13 + i * 17, s, { "font-size": i === 0 ? TYPE.body : TYPE.small, fill: i === 0 ? C.ink : C.ink2 })));
    y += h;
  }
  for (let i = 0; i < hits.length; i += cols) {
    const row = hits.slice(i, i + cols).map((hit) => cardLines(hit, p.project === "all", inner, lang));
    const h = Math.max(...row.map(blockHeight)) + 2 * PAD;
    row.forEach((ls, k) => parts.push(drawCard(k * (cw + GAP), y, cw, h, ls)));
    y += h + GAP;
  }
  const height = Math.ceil(hits.length ? y - GAP : y);
  return `<svg class="fig-svg" viewBox="0 0 ${w} ${height}" role="group" aria-label="${esc(describe(st, lang))}" xmlns="http://www.w3.org/2000/svg">${parts.join("")}</svg>`;
}

function describe(st: State<P>, lang: Lang): string {
  const T = L[lang];
  const hits = matches(st.p);
  if (!hits.length) return T.descEmpty;
  const head = headLines(st.p, hits, 1e6, lang)[0];
  const modesOf = (h: Hit) => [...new Set(h.rows.flatMap((r) => r.ways.map((w) => w.mode)))];
  const list = hits.map((h) => `${fill(T.ex, { num: numberOf(h.e) })} ${modesOf(h).map((m) => (lang === "zh" ? MODES[m].zh : MODES[m].en)).join("/")}`);
  return fill(T.desc, { head, list: list.join(lang === "zh" ? "、" : ", ") });
}

export default defineFigure({
  name: "app-h-exercises",
  title: { en: "The design exercises in each project", zh: "各项目上的设计练习" },
  params: {
    project: {
      kind: "choice", label: { en: "Project", zh: "项目" }, default: "coding", control: "buttons",
      options: [
        ...PROJECT_KEYS.map((k) => ({ value: k, label: { en: PROJECTS[k].en, zh: PROJECTS[k].short } })),
        { value: "all", label: { en: "All projects", zh: "全部项目" } },
      ],
    },
    volume: {
      kind: "choice", label: { en: "Volume", zh: "册" }, default: "all", control: "select",
      options: [
        { value: "all", label: { en: "Both volumes", zh: "上下册" } },
        { value: "vol1", label: { en: "Volume 1 (Chapters 1 to 24)", zh: "上册（第 1 到 24 章）" } },
        { value: "vol2", label: { en: "Volume 2 (Chapters 25 to 43)", zh: "下册（第 25 到 43 章）" } },
      ],
    },
    chapter: {
      kind: "choice", label: { en: "Chapter", zh: "章" }, default: "all", control: "select",
      options: [
        { value: "all", label: { en: "All chapters", zh: "全部章" } },
        ...CHAPTERS.map((n) => ({ value: String(n), label: { en: `Chapter ${n}: ${CHAPTER_INDEX[n].titleEn}`, zh: `第 ${n} 章 ${CHAPTER_INDEX[n].title}` } })),
      ],
    },
    mode: {
      kind: "choice", label: { en: "Way", zh: "做法" }, default: "all", control: "select",
      options: [{ value: "all", label: { en: "Every way", zh: "全部做法" } }, ...MODE_KEYS.map((m) => ({ value: m, label: MODES[m] }))],
    },
  },
  labels: L,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  actions: [{
    label: { en: "Clear filters", zh: "清除筛选" },
    run: (p) => ({ ...p, volume: "all", chapter: "all", mode: "all" }),
    enabled: (p) => p.volume !== "all" || p.chapter !== "all" || p.mode !== "all",
  }],
  hint: {
    en: "A card meets every condition chosen. The estimates follow one rule (see the table above); they are estimates of the order of magnitude, not measurements.",
    zh: "卡片同时符合所选的全部条件。估计按同一条规则算出（见上表），是数量级的估计，不是测量值。",
  },
});

