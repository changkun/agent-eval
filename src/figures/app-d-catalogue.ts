// Appendix D's catalogue as a filterable list: one card per benchmark, from the same rows
// as the appendix's tables (src/figures/lib/benchmarks.ts), so the two cannot disagree.
// A reader filters by domain, by region (中国 includes 中国香港, as the totals count it),
// by status word, by volume (the benchmarks chapters 1 to 24 name, or those only the
// second volume names), and to the rows whose defects the book records.
//
// Each card: the name, the release date and first affiliation with its region, the status
// word with its date (or that it rests on the book), the chapters that name it, and links
// to the sections that discuss it and to the table holding its 构造 and defects. The
// chapters and the section labels come from lib/app-d-index.ts, which tools/catalogue.ts
// writes; the cards are set by lib/card-list.ts, which appendix E's catalogue shares.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { measure, wrap } from "./lib/cards.ts";
import { SIZE, cardList, flow, type CardLine, type Run } from "./lib/card-list.ts";
import { BENCHMARKS, DOMAINS, LIVE_DATE, REGIONS, STATUS, type Bench } from "./lib/benchmarks.ts";
import { BENCHMARKS_EN, nameEn } from "./lib/benchmarks.en.ts";
import { CHAPTERS, SECTIONS, SECTIONS_EN } from "./lib/app-d-index.ts";
import { enDay } from "./lib/english.ts";

const VOL1_LAST = 24;
const READING = "sec-app-benchmarks-reading";
const sections = (lang: Lang) => (lang === "zh" ? SECTIONS : SECTIONS_EN);
const nameOf = (b: Bench, lang: Lang) => (lang === "zh" ? b.name : nameEn(b));
// The filters offer only the regions and status words some row carries.
const TOP = REGIONS.filter((r) => !r.under && BENCHMARKS.some((b) => b.region === r.id || REGIONS.some((x) => x.under === r.id && x.id === b.region)));
const WORDS = STATUS.filter((s) => BENCHMARKS.some((b) => b.status.w === s.id));

const L = {
  en: {
    count: "{n} of {all} benchmarks",
    countAll: "All {all} benchmarks",
    checked: "as of {date}",
    undated: "Date not given",
    chapters: "Chapters: ",
    vol1: "Volume 1:",
    vol2: "Volume 2:",
    see: "See",
    rows: "construction and defects in",
    empty: "No benchmark meets all of these conditions.",
    emptyHint: "Press 'Clear filters' above to show all {all} again.",
    desc: "{count}: {names}.",
    descEmpty: "No benchmark meets these conditions.",
  },
  zh: {
    count: "显示 {n} 个，共 {all} 个",
    countAll: "全部 {all} 个基准",
    checked: "截至 {date}",
    undated: "页面未注明",
    chapters: "章：",
    vol1: "上册",
    vol2: "下册",
    see: "见",
    rows: "构造与缺陷见",
    empty: "没有同时符合这些条件的基准。",
    emptyHint: "点上方的“清除筛选”，恢复全部 {all} 个。",
    desc: "{count}：{names}。",
    descEmpty: "没有符合这些条件的基准。",
  },
};
const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_m, k) => String(v[k]));
const day = (d: string, lang: Lang) => (lang === "zh" ? `${Number(d.slice(0, 4))} 年 ${Number(d.slice(5, 7))} 月 ${Number(d.slice(8, 10))} 日` : enDay(d));
const month = (d: string, lang: Lang) => {
  const [y, m] = d.split("-");
  if (lang === "en") return enDay(d);
  return m ? `${y} 年 ${Number(m)} 月` : `${y} 年`;
};

export interface P { domain: string; region: string; status: string; volume: string; defect: boolean }

const inVol1 = (b: Bench) => CHAPTERS[b.id].some((c) => c <= VOL1_LAST);
export const matches = (p: P) => BENCHMARKS.filter((b) =>
  (p.domain === "all" || b.domain === p.domain)
  && (p.region === "all" || b.region === p.region || REGIONS.some((r) => r.id === b.region && r.under === p.region))
  && (p.status === "all" || b.status.w === p.status)
  && (p.volume === "all" || (p.volume === "vol1") === inVol1(b))
  && (!p.defect || b.defects.length > 0));

function cardLines(b: Bench, inner: number, p: P, lang: Lang): CardLine[] {
  const T = L[lang];
  const zh = lang === "zh";
  const out: CardLine[] = [];
  const dom = DOMAINS.find((d) => d.id === b.domain)!;
  const tag = p.domain === "all" ? (zh ? dom.zh : dom.en) : undefined;
  // On a narrow card a long English tag leaves the name too little room: it gets its own line.
  const room = tag ? inner - measure(tag, SIZE.meta) - 12 : inner;
  const below = !zh && tag && room < 170;
  const nameLines = wrap(nameOf(b, lang), below ? inner : room, SIZE.name, true);
  nameLines.forEach((s, i) => out.push({ kind: "name", runs: [{ s }], tag: i === 0 && !below ? tag : undefined }));
  if (below) out.push({ kind: "meta", runs: [{ s: tag }] });
  const region = REGIONS.find((r) => r.id === b.region)!;
  const when = b.date ? month(b.date, lang) : T.undated;
  const st = STATUS.find((s) => s.id === b.status.w)!;
  const status = b.status.w === "book" ? (zh ? st.zh : st.en) : `${zh ? st.zh : st.en}${zh ? `（${fill(T.checked, { date: day(LIVE_DATE, lang) })}）` : ` (${fill(T.checked, { date: day(LIVE_DATE, lang) })})`}`;
  const chs = CHAPTERS[b.id];
  const up = chs.filter((c) => c <= VOL1_LAST), down = chs.filter((c) => c > VOL1_LAST);
  const sep = zh ? "、" : ", ";
  const chapters = T.chapters + [up.length ? `${T.vol1} ${up.join(sep)}` : "", down.length ? `${T.vol2} ${down.join(sep)}` : ""].filter(Boolean).join(zh ? "；" : "; ");
  const meta = [
    // The table's note on the region (a chapter that places it differently) goes on the card too.
    zh ? `${when} · ${b.org}（${region.zh}${b.regionNote ? `；${b.regionNote}` : ""}）` : `${when} · ${BENCHMARKS_EN[b.id].org} (${region.en}${BENCHMARKS_EN[b.id].regionNote ? `; ${BENCHMARKS_EN[b.id].regionNote}` : ""})`,
    status,
    chapters,
  ];
  for (const m of meta) for (const s of wrap(m, inner, SIZE.meta)) out.push({ kind: "meta", runs: [{ s }] });
  const runs: Run[] = [{ s: `${T.see} ` }];
  b.where.forEach((sec, i) => {
    const t = sections(lang)[sec];
    runs.push({ s: t.label, href: t.href });
    if (i < b.where.length - 1) runs.push({ s: sep });
  });
  // The row itself, with 构造 and defects, is in the domain's table on this page.
  const table = sections(lang)[`sec-app-benchmarks-${b.domain}`];
  const words = `${T.rows} `.split(/(?<= )/).map((s) => ({ s }));
  runs.push({ s: zh ? "；" : "; " }, ...words, { s: table.label, href: table.href, glue: true });
  for (const line of flow(runs, inner)) out.push({ kind: "meta", runs: line });
  return out;
}

function render(st: State<P>, lang: Lang): string {
  const { p, w } = st;
  const T = L[lang];
  const hits = matches(p);
  const all = BENCHMARKS.length;
  const head = hits.length === all ? fill(T.countAll, { all }) : fill(T.count, { n: hits.length, all });
  return cardList(w, head, (inner) => hits.map((b) => cardLines(b, inner, p, lang)), [T.empty, fill(T.emptyHint, { all })], describe(st, lang));
}

function describe(st: State<P>, lang: Lang): string {
  const T = L[lang];
  const hits = matches(st.p);
  if (!hits.length) return T.descEmpty;
  const all = BENCHMARKS.length;
  const count = hits.length === all ? fill(T.countAll, { all }) : fill(T.count, { n: hits.length, all });
  return fill(T.desc, { count, names: hits.map((b) => nameOf(b, lang)).join(lang === "zh" ? "、" : ", ") });
}

const CLEAR: P = { domain: "all", region: "all", status: "all", volume: "all", defect: false };

export default defineFigure({
  name: "app-d-catalogue",
  title: { en: "Catalog of benchmarks", zh: "基准目录" },
  params: {
    domain: {
      kind: "choice", label: { en: "Domain", zh: "领域" }, default: "code", control: "select",
      options: [{ value: "all", label: { en: "All domains", zh: "全部领域" } }, ...DOMAINS.map((d) => ({ value: d.id, label: { en: d.en, zh: d.zh } }))],
    },
    region: {
      kind: "choice", label: { en: "Region", zh: "地区" }, default: "all", control: "select",
      options: [{ value: "all", label: { en: "All regions", zh: "全部地区" } }, ...TOP.map((r) => ({ value: r.id, label: { en: r.en, zh: r.zh } }))],
    },
    status: {
      kind: "choice", label: { en: "Status", zh: "状态" }, default: "recent", control: "select",
      options: [{ value: "all", label: { en: "Any status", zh: "全部状态" } }, ...WORDS.map((s) => ({ value: s.id, label: { en: s.en, zh: s.zh } }))],
    },
    volume: {
      kind: "choice", label: { en: "Volume", zh: "分册" }, default: "all", control: "select",
      options: [
        { value: "all", label: { en: "Both volumes", zh: "上下册" } },
        { value: "vol1", label: { en: "Named in Volume 1", zh: "上册提到的" } },
        { value: "vol2", label: { en: "Only in Volume 2", zh: "只在下册的" } },
      ],
    },
    defect: { kind: "toggle", label: { en: "Has a recorded defect", zh: "书中记有缺陷" }, default: false },
  },
  labels: L,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  actions: [{
    label: { en: "Clear filters", zh: "清除筛选" },
    run: () => ({ ...CLEAR }),
    enabled: (p) => Object.entries(CLEAR).some(([k, v]) => (p as Record<string, unknown>)[k] !== v),
  }],
  hint: {
    en: `A card meets every condition chosen. China includes Hong Kong, China. The status words are explained in the table in ${SECTIONS_EN[READING].label}.`,
    zh: `卡片同时符合所选的全部条件。中国包括中国香港。状态的含义见${SECTIONS[READING].label}的表。`,
  },
});
