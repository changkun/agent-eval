// Appendix E's catalogue as a filterable list: one card per tool, from the same rows as
// the appendix's tables (src/figures/lib/app-e-tools.ts), so the two cannot disagree.
// A reader filters by group, by region, and by three functions and an open licence; the
// functions are flags the catalogue records only where a page read for it or a chapter
// says so (FNS in the data module), so an unflagged card means "not recorded".
//
// Each card: the name, what the tool is in one line, its licence, its maintainer and
// region, the date its row was checked (or that it rests on the chapters alone), and
// links to the sections that discuss it. The section labels and pages come from
// lib/app-e-sections.ts, which tools/app-e.ts writes from the chapters' headings. The
// cards are set by lib/card-list.ts, which appendix D's catalogue shares.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { measure, wrap } from "./lib/cards.ts";
import { SIZE, cardList, flow, type CardLine, type Run } from "./lib/card-list.ts";
import { FNS, GROUPS, READ_DATE, REGION_EN, TOOLS, openLicence, zhDate, type Fn, type Group, type Region, type Tool } from "./lib/app-e-tools.ts";
import { licenceEn, nameEn } from "./lib/app-e-tools.en.ts";
import { SECTIONS, SECTIONS_EN } from "./lib/app-e-sections.ts";
import { enDay } from "./lib/english.ts";

const GROUP_KEYS = Object.keys(GROUPS) as Group[];
const REGIONS: Region[] = ["中国", "欧洲", "北美", "国际", "未注明", "本书"];
const FN_KEYS = Object.keys(FNS) as Fn[];

const L = {
  en: {
    count: "{n} of {all} entries",
    countAll: "All {all} entries",
    checked: "As of {date}",
    book: "Based on the text, not checked",
    see: "see",
    bench: "its benchmark side is in",
    benchOf: "{what} in",
    licence: "License: ",
    maintainer: "Maintainer: ",
    does: "Recorded functions: ",
    bookCode: "Companion code of this book",
    empty: "No entry meets all of these conditions.",
    emptyHint: "Press 'Clear filters' above to show all {all} again.",
    desc: "{count}: {names}.",
    descEmpty: "No entry meets these conditions.",
  },
  zh: {
    count: "显示 {n} 条，共 {all} 条",
    countAll: "全部 {all} 条",
    checked: "截至 {date}",
    book: "依据正文，没有核对",
    see: "见",
    bench: "基准一面见",
    benchOf: "{what}见",
    licence: "许可证：",
    maintainer: "维护方：",
    does: "记下的功能：",
    bookCode: "本书的随书代码",
    empty: "没有同时符合这些条件的条目。",
    emptyHint: "点上方的“清除筛选”，恢复全部 {all} 条。",
    desc: "{count}：{names}。",
    descEmpty: "没有符合这些条件的条目。",
  },
};
const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_m, k) => String(v[k]));
const dateIn = (lang: Lang) => (lang === "zh" ? zhDate(READ_DATE) : enDay(READ_DATE));

interface P { group: string; region: string; transcripts: boolean; intervals: boolean; isolation: boolean; open: boolean }

const matches = (p: P) => TOOLS.filter((t) =>
  (p.group === "all" || t.groups.includes(p.group as Group))
  && (p.region === "all" || t.region === p.region)
  && FN_KEYS.every((f) => !p[f] || (t.does ?? []).includes(f))
  && (!p.open || openLicence(t)));

function cardLines(t: Tool, inner: number, p: P, lang: Lang): CardLine[] {
  const T = L[lang];
  const zh = lang === "zh";
  const out: CardLine[] = [];
  const tag = p.group === "all" ? (zh ? GROUPS[t.groups[0]].zh : GROUPS[t.groups[0]].en) : undefined;
  const name = zh ? t.name : nameEn(t);
  // On a narrow card a long English tag leaves the name too little room: it gets its own line.
  const room = tag ? inner - measure(tag, SIZE.meta) - 12 : inner;
  const below = !zh && tag && room < 170;
  const nameLines = wrap(name, below ? inner : room, SIZE.name, true);
  nameLines.forEach((s, i) => out.push({ kind: "name", runs: [{ s }], tag: i === 0 && !below ? tag : undefined }));
  if (below) out.push({ kind: "meta", runs: [{ s: tag }] });
  for (const s of wrap(zh ? t.role.zh : t.role.en, inner, SIZE.role)) out.push({ kind: "role", runs: [{ s }] });
  const book = t.region === "本书";
  const meta = book
    ? [T.bookCode]
    : [`${T.licence}${zh ? t.licence : licenceEn(t)}`, `${T.maintainer}${zh ? t.maintainer.zh : t.maintainer.en}${zh ? `（${t.region}）` : ` (${REGION_EN[t.region]})`}`];
  const fns = (t.does ?? []).map((f) => (zh ? FNS[f].zh : FNS[f].en));
  if (fns.length) meta.push(`${T.does}${fns.join(zh ? "、" : ", ")}`);
  for (const m of meta) for (const s of wrap(zh ? zhDate(m) : m, inner, SIZE.meta)) out.push({ kind: "meta", runs: [{ s }] });
  // The book's own code has no outside page to check; its card only points to the text.
  const when = book ? "" : t.basis === "live" ? fill(T.checked, { date: dateIn(lang) }) : T.book;
  const see = when || zh ? T.see : T.see[0].toUpperCase() + T.see.slice(1);
  const runs: Run[] = [{ s: `${when ? `${when} · ` : ""}${see} ` }];
  const sections = zh ? SECTIONS : SECTIONS_EN;
  t.sections.forEach((sec, i) => {
    const target = sections[sec];
    runs.push({ s: target.label, href: target.href });
    if (i < t.sections.length - 1) runs.push({ s: zh ? "、" : ", " });
  });
  // A project appendix D also lists: the card points there, as its table does. Chinese
  // text keeps a space between a Latin letter or a digit and the next character.
  const b = t.benchmark;
  if (b) {
    const d = sections["sec-app-benchmarks"];
    const what = b === true ? T.bench : fill(T.benchOf, { what: zh ? b.zh.replace(/[A-Za-z0-9]$/, "$& ") : b.en });
    // A mark stays with the link before it, a long phrase breaks at its spaces, and the
    // link to appendix D stays with the word before it.
    const words = `${what} `.split(/(?<= )/).map((s) => ({ s }));
    runs.push({ s: zh ? "；" : "; " }, ...words, { s: d.label, href: d.href, glue: true });
  }
  for (const line of flow(runs, inner)) out.push({ kind: "meta", runs: line });
  return out;
}

function render(st: State<P>, lang: Lang): string {
  const { p, w } = st;
  const T = L[lang];
  const hits = matches(p);
  const all = TOOLS.length;
  const head = hits.length === all ? fill(T.countAll, { all }) : fill(T.count, { n: hits.length, all });
  return cardList(w, head, (inner) => hits.map((t) => cardLines(t, inner, p, lang)), [T.empty, fill(T.emptyHint, { all })], describe(st, lang));
}

function describe(st: State<P>, lang: Lang): string {
  const T = L[lang];
  const hits = matches(st.p);
  if (!hits.length) return T.descEmpty;
  const all = TOOLS.length;
  const count = hits.length === all ? fill(T.countAll, { all }) : fill(T.count, { n: hits.length, all });
  return fill(T.desc, { count, names: hits.map((t) => (lang === "zh" ? t.name : nameEn(t))).join(lang === "zh" ? "、" : ", ") });
}

const CLEAR: P = { group: "all", region: "all", transcripts: false, intervals: false, isolation: false, open: false };

export default defineFigure({
  name: "app-e-catalogue",
  title: { en: "Catalog of evaluation frameworks and tools", zh: "评估框架与工具目录" },
  params: {
    group: {
      kind: "choice", label: { en: "Group", zh: "类别" }, default: "framework", control: "select",
      options: [{ value: "all", label: { en: "All groups", zh: "全部类别" } }, ...GROUP_KEYS.map((g) => ({ value: g, label: GROUPS[g] }))],
    },
    region: {
      kind: "choice", label: { en: "Region", zh: "地区" }, default: "all", control: "select",
      options: [{ value: "all", label: { en: "All regions", zh: "全部地区" } }, ...REGIONS.map((r) => ({ value: r, label: { en: REGION_EN[r], zh: r } }))],
    },
    transcripts: { kind: "toggle", label: FNS.transcripts, default: false },
    intervals: { kind: "toggle", label: FNS.intervals, default: false },
    isolation: { kind: "toggle", label: FNS.isolation, default: false },
    open: { kind: "toggle", label: { en: "Open license", zh: "开源许可证" }, default: false },
  },
  labels: L,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  actions: [{
    label: { en: "Clear filters", zh: "清除筛选" },
    run: () => ({ ...CLEAR }),
    enabled: (p) => Object.entries(CLEAR).some(([k, v]) => (p as Record<string, unknown>)[k] !== v),
  }],
  hint: { en: "A card meets every condition chosen. A function is recorded only where the documentation read or the text states it; one that is not recorded may still be possible.", zh: "卡片同时符合所选的全部条件。功能只在读到的文档或正文写明时记下；没有记下的，不等于做不到。" },
});
