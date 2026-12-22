// Appendix I's practical requirements as a filterable list: one card per clause, from
// the same rows as the appendix's tables (src/figures/lib/app-i-rules.ts, written into
// the tables by tools/app-i.ts), so the two cannot disagree. A reader filters by region
// (the jurisdiction whose text it is) and by question: who may read transcripts, where
// data is stored, logs and retention with human oversight, and the dates the texts
// apply from.
//
// Each card: the text and article (or, for a date, the day), the region and question as
// a tag when the filter leaves them open, and what the clause says in one or two lines.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { el, esc, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { measure, wrap } from "./lib/cards.ts";
import { READ_DATE, REGIONS, REGION_EN, RULES, TOPICS, enDay, zhDay, type Rule, type Topic } from "./lib/app-i-rules.ts";

const TOPIC_KEYS = Object.keys(TOPICS) as Topic[];

const L = {
  en: {
    count: "{n} of {all} entries",
    countAll: "All {all} entries",
    checked: "Texts as read on {date}",
    empty: "No entry meets both conditions.",
    emptyHint: "\"Clear filters\" above shows all {all} again.",
    desc: "{count}: {items}.",
    descEmpty: "No entry meets these conditions.",
  },
  zh: {
    count: "显示 {n} 条，共 {all} 条",
    countAll: "全部 {all} 条",
    checked: "按 {date}读到的文本",
    empty: "没有同时符合这两个条件的条目。",
    emptyHint: "点上方的“清除筛选”，恢复全部 {all} 条。",
    desc: "{count}：{items}。",
    descEmpty: "没有符合这些条件的条目。",
  },
};
const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_m, k) => String(v[k]));

interface P { region: string; topic: string }

const matches = (p: P) => RULES.filter((r) =>
  (p.region === "all" || r.region === p.region) && (p.topic === "all" || r.topic === p.topic));

// Layout. One viewBox unit is one CSS pixel at the rendered width.
const GAP = 10, PAD = 10, RADIUS = 6, HEAD = 26;
const SIZE = { tag: TYPE.small, name: TYPE.label, body: TYPE.body } as const;
const LH = { tag: 15, name: 18, body: 17 } as const;

// tag: the region and question, on its own line when it leaves too little room beside
// the title.
interface CardLine { kind: "tag" | "name" | "body"; s: string; tag?: string }

// Chinese text keeps a number with its neighbours ("2026 年 8 月 2 日", "第 5 条", "SB 53")
// on one line: the spaces beside a digit become non-breaking, so wrap() never breaks there.
const glue = (s: string) => s.replace(/(?<=\d) (?=\S)|(?<=\S) (?=\d)/g, "\u00a0");

const title = (r: Rule, lang: Lang) =>
  r.topic === "dates" ? (lang === "zh" ? zhDay(r.date!) : enDay(r.date!))
  : lang === "zh" ? `${r.law!.zh}${r.art?.zh ?? ""}` : `${r.law!.en}${r.art ? `, ${r.art.en}` : ""}`;

function cardLines(r: Rule, inner: number, p: P, lang: Lang): CardLine[] {
  const zh = lang === "zh";
  const parts: string[] = [];
  if (p.region === "all") parts.push(zh ? r.region : REGION_EN[r.region]);
  if (p.topic === "all") parts.push(zh ? TOPICS[r.topic].zh : TOPICS[r.topic].en);
  const tag = parts.length ? parts.join(" · ") : undefined;
  const out: CardLine[] = [];
  // The tag sits beside the title when the title's first part (the text's name, or the
  // whole title) fits beside it; otherwise it takes a line of its own above the title.
  const head = r.topic === "dates" || !r.art ? title(r, lang) : zh ? r.law!.zh : `${r.law!.en},`;
  const beside = tag ? inner - measure(tag, TYPE.small) - 12 : inner;
  const own = !!tag && measure(head, SIZE.name, true) > beside && measure(head, SIZE.name, true) <= inner;
  if (own) out.push({ kind: "tag", s: tag! });
  const room = own ? inner : beside;
  // A long title breaks between the text and the article before it breaks inside either.
  let names = wrap(zh ? glue(title(r, lang)) : title(r, lang), room, SIZE.name, true);
  if (names.length > 1 && r.topic !== "dates" && r.art) {
    const law = zh ? r.law!.zh : `${r.law!.en},`;
    const art = zh ? glue(r.art.zh) : r.art.en;
    if (measure(law, SIZE.name, true) <= room && measure(art, SIZE.name, true) <= inner) names = [law, art];
  }
  names.forEach((s, i) => out.push({ kind: "name", s, tag: i === 0 && !own ? tag : undefined }));
  for (const s of wrap(zh ? glue(r.zh) : r.en, inner, SIZE.body)) out.push({ kind: "body", s });
  return out;
}

const height = (ls: CardLine[]) => ls.reduce((h, l) => h + LH[l.kind], 0) + 3;

function drawCard(x: number, y: number, w: number, h: number, ls: CardLine[]): string {
  const parts: string[] = [el("rect", { x: x + 0.5, y: y + 0.5, width: w - 1, height: h - 1, rx: RADIUS, fill: "none", stroke: C.rule })];
  let cy = y + PAD;
  let afterName = false;
  for (const l of ls) {
    if (l.kind === "body" && !afterName) { cy += 3; afterName = true; }
    cy += LH[l.kind];
    const base = cy - (LH[l.kind] - SIZE[l.kind]) / 2 - 2;
    parts.push(text(x + PAD, base, l.s, { "font-size": SIZE[l.kind], class: l.kind === "name" ? "fig-t-strong" : undefined, fill: l.kind === "tag" ? C.ink3 : C.ink }));
    if (l.tag) parts.push(text(x + w - PAD, base, l.tag, { "font-size": TYPE.small, "text-anchor": "end", fill: C.ink3 }));
  }
  return el("g", {}, ...parts);
}

function render(st: State<P>, lang: Lang): string {
  const { p, w } = st;
  const T = L[lang];
  const hits = matches(p);
  const cols = w >= 560 ? 2 : 1;
  const cw = (w - GAP * (cols - 1)) / cols;
  const inner = cw - 2 * PAD;
  const all = RULES.length;
  const count = hits.length === all ? fill(T.countAll, { all }) : fill(T.count, { n: hits.length, all });
  const date = lang === "zh" ? zhDay(READ_DATE) : enDay(READ_DATE);
  const parts: string[] = [text(0, 16, `${count} · ${fill(T.checked, { date })}`, { "font-size": TYPE.body, class: "fig-t-strong", fill: C.ink })];
  let y = HEAD;
  if (!hits.length) {
    const lines = [...wrap(T.empty, w - 2 * PAD, TYPE.body), ...wrap(fill(T.emptyHint, { all }), w - 2 * PAD, TYPE.small)];
    const h = PAD * 2 + lines.length * 17;
    parts.push(el("rect", { x: 0.5, y: y + 0.5, width: w - 1, height: h - 1, rx: RADIUS, fill: "none", stroke: C.rule, "stroke-dasharray": "4 3" }));
    lines.forEach((s, i) => parts.push(text(PAD, y + PAD + 13 + i * 17, s, { "font-size": i === 0 ? TYPE.body : TYPE.small, fill: i === 0 ? C.ink : C.ink2 })));
    y += h;
  }
  for (let i = 0; i < hits.length; i += cols) {
    const row = hits.slice(i, i + cols).map((r) => cardLines(r, inner, p, lang));
    const h = Math.max(...row.map(height)) + 2 * PAD;
    row.forEach((ls, k) => parts.push(drawCard(k * (cw + GAP), y, cw, h, ls)));
    y += h + GAP;
  }
  const H = Math.ceil(hits.length ? y - GAP : y);
  return `<svg class="fig-svg" viewBox="0 0 ${w} ${H}" role="img" aria-label="${esc(describe(st, lang))}" xmlns="http://www.w3.org/2000/svg">${parts.join("")}</svg>`;
}

function describe(st: State<P>, lang: Lang): string {
  const T = L[lang];
  const hits = matches(st.p);
  if (!hits.length) return T.descEmpty;
  const all = RULES.length;
  const count = hits.length === all ? fill(T.countAll, { all }) : fill(T.count, { n: hits.length, all });
  const zh = lang === "zh";
  const items = hits.map((r) => `${title(r, lang)}${zh ? "：" : ": "}${zh ? r.zh : r.en}`).join(zh ? "；" : "; ");
  return fill(T.desc, { count, items });
}

const CLEAR: P = { region: "all", topic: "all" };

export default defineFigure({
  name: "app-i-rules",
  title: { en: "What the texts require of an evaluation's data", zh: "各地文本对评估数据的要求" },
  params: {
    region: {
      kind: "choice", label: { en: "Region", zh: "地区" }, default: "all", control: "select",
      options: [{ value: "all", label: { en: "All regions", zh: "全部地区" } }, ...REGIONS.map((r) => ({ value: r, label: { en: REGION_EN[r], zh: r } }))],
    },
    topic: {
      kind: "choice", label: { en: "Question", zh: "问题" }, default: "access", control: "select",
      options: [{ value: "all", label: { en: "All questions", zh: "全部问题" } }, ...TOPIC_KEYS.map((t) => ({ value: t, label: TOPICS[t] }))],
    },
  },
  labels: L,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  actions: [{
    label: { en: "Clear filters", zh: "清除筛选" },
    run: () => ({ ...CLEAR }),
    enabled: (p) => Object.entries(CLEAR).some(([k, v]) => (p as Record<string, unknown>)[k] !== v),
  }],
  hint: { en: "A card meets both conditions chosen. The laws collected are China's, the EU's, and the US's; each card names the text and article to look up.", zh: "卡片同时符合所选的两个条件。收录的是中国、欧盟和美国的文本；每张卡片写明可以查阅的文本和条文。" },
});
