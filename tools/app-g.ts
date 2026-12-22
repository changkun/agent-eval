// Writes the tables of appendix G (zh/appendix/g-glossary.md, and en/ once that page
// exists) from the entries in tools/app-g-terms.ts and their English in
// app-g-terms.en.ts. Each table in the appendix is a block
// `::: {.table #tbl-app-g-<name> ...}`; everything between that line and the closing
// `:::` is replaced. The prose around the tables is not touched.
//
//   node tools/app-g.ts           rewrite the tables in place
//   node tools/app-g.ts --check   regenerate in memory and compare with the files; exit 1 if they differ
//
// Both stop when an entry points to a section that does not exist or does not write the
// term, when it points to a section that writes the term only inside its closed 进阶 box
// while a subsection of that box with an id writes it, when two entries share a form,
// when a group's heading is missing, or when the English of an entry is missing, holds
// Chinese, or states other numbers. The English tables are in the order of the English
// terms, with the sections in a column of their own.

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { GROUPS, TERMS, type Group, type Term } from "./app-g-terms.ts";
import { EN, GROUPS_EN } from "./app-g-terms.en.ts";
import { NOT_ENGLISH, andList, faults } from "../src/figures/lib/english.ts";

const check = process.argv.includes("--check");
const keys = Object.keys(GROUPS) as Group[];

// Pinyin order for the Han terms; Latin-initial terms (AUC, pass@k, trace) sort after
// them, in alphabetical order. Intl's pinyin collation does both, but it reads each
// character in its most common reading. The glossary's terms that begin with 重 (重评),
// 长 (长时程任务), 校 (校准) or 间 (间接提示注入) read chóng, cháng, jiào and jiàn, so they
// sort as if they began with a character of that reading. A term whose other characters
// need the same, such as 评分行 (háng), has its own sort key.
const collator = new Intl.Collator("zh-u-co-pinyin");
const READING: Record<string, string> = { 重: "虫", 长: "常", 校: "叫", 间: "见" };
const SORT_AS: Record<string, string> = { 评分行: "评分航" };
const sortKey = (s: string) => SORT_AS[s] ?? (READING[s[0]] ?? s[0]) + s.slice(1);
// An English that only repeats the term (pass@k, User-Sim Index（USI）) is not printed.
const bare = (s: string) => s.replace(/（/g, "(").replace(/）/g, ")").replace(/\s+/g, "");
const sameName = (a: string, b: string) => bare(a) === bare(b);

// The forms of an entry: each term of a pair (joined by 、) without a parenthesised
// abbreviation, and the other forms the chapters write. A section may also name the
// term in a phrase listed in `find`.
const terms = (t: Term) => t.zh.split("、").map((s) => s.replace(/（[^）]*）/g, "").trim());
const forms = (t: Term) => [...terms(t), ...(t.aka ?? [])];
const names = (t: Term) => [...forms(t), ...(t.find ?? [])];

// Every section the entries may point to: a chapter's or appendix's whole page (#), a ##
// section from its heading to the next # or ## heading, and a ### or #### subsection from
// its heading to the next heading of its level or above, or to the end of the box it sits
// in. Headings count, so a term a chapter names only in a title is found there. Each line
// records whether it is inside a 进阶 box (`::: {.advanced ...}`), which renders closed.
// The glossary's own page is indexed only for its usage section, which an entry may cite.
interface Section {
  page: string;
  level: number;
  parent: string; // the ## section a ### or #### subsection belongs to
  boxed: boolean; // the heading is inside a 进阶 box
  lines: { text: string; boxed: boolean }[];
}
const SELF = "appendix/g-glossary.md";
const sections = () => {
  const yml = readFileSync(new URL("../zh/book.yml", import.meta.url), "utf8");
  const pages = [
    ...[...yml.matchAll(/^ {6}- (\S+\/\d\d-[\w-]+\.md)$/gm)].map((m) => m[1]),
    ...[...yml.matchAll(/^ {2}- (appendix\/[a-z]-[\w-]+\.md)$/gm)].map((m) => m[1]),
  ];
  const all = new Map<string, Section>();
  for (const f of pages) {
    const page = readFileSync(new URL(`../zh/${f}`, import.meta.url), "utf8");
    let fence = false;
    const boxes: boolean[] = []; // open ::: blocks, true for a 进阶 box
    const open: { id: string; level: number; depth: number }[] = [];
    let h2 = "";
    for (const line of page.split("\n")) {
      if (/^(```|~~~)/.test(line)) fence = !fence;
      if (!fence) {
        const fenced = /^:{3,}\s*(\S.*)?$/.exec(line);
        if (fenced) {
          if (fenced[1]) boxes.push(/\.advanced\b/.test(fenced[1]));
          else {
            boxes.pop();
            while (open.length && open[open.length - 1].depth > boxes.length) open.pop();
          }
        }
        const h = /^(#{1,4}) /.exec(line);
        if (h) {
          const level = h[1].length;
          while (open.length && open[open.length - 1].level >= level) open.pop();
          const id = /\{#(sec-[\w-]+)/.exec(line)?.[1];
          if (level <= 2) h2 = level === 2 && id ? id : "";
          if (id && !(f === SELF && id !== "sec-app-glossary-usage")) {
            const boxed = boxes.includes(true);
            all.set(id, { page: f, level, parent: level > 2 ? h2 : "", boxed, lines: [] });
            open.push({ id, level, depth: boxes.length });
          }
        }
      }
      const boxed = boxes.includes(true);
      for (const o of open) all.get(o.id)!.lines.push({ text: line.toLowerCase(), boxed });
    }
  }
  return all;
};

const problems: string[] = [];
const all = sections();
const writes = (lines: Section["lines"], t: Term) =>
  lines.filter((l) => names(t).some((f) => l.text.includes(f.toLowerCase())));
// How a pointer is written. A #### heading has no number and a reference to it prints the
// heading's title, so it is named with its ## section; one inside a 进阶 box is named as
// that box's subsection, and the link opens the box. A section that writes the term only
// inside its box, where no subsection with an id does, is marked as its box.
const ref = new Map<string, { zh: string; en: string }>();
const owner = new Map<string, string>();
for (const g of keys) {
  for (const t of TERMS[g]) {
    // A term of a pair may have its own entry too (决策 is one of 评分、概化、外推、决策).
    for (const f of [t.zh, ...(t.aka ?? [])]) {
      if (owner.has(f)) problems.push(`${f}: in ${owner.get(f)} and ${t.zh}`);
      owner.set(f, t.zh);
    }
    for (const s of t.sec) {
      const sec = all.get(s);
      const key = `${t.zh}\u0000${s}`;
      if (!sec) { problems.push(`${t.zh}: no section ${s}`); continue; }
      const hits = writes(sec.lines, t);
      if (!hits.length) { problems.push(`${t.zh}: ${s} does not write ${names(t).join(" or ")}`); continue; }
      if (sec.level === 4 && sec.parent)
        ref.set(key, {
          zh: `[@${sec.parent}] 的${sec.boxed ? "进阶小节" : ""}“[@${s}]”`,
          en: `${sec.boxed ? "the advanced section " : ""}"[@${s}]" of [@${sec.parent}]`,
        });
      else if (sec.level <= 2 && hits.every((l) => l.boxed)) {
        const sub = [...all].find(([, o]) =>
          o.page === sec.page && o.boxed && o.level > 2 && (sec.level === 1 || o.parent === s) && writes(o.lines, t).length);
        if (sub) problems.push(`${t.zh}: ${s} writes it only in its 进阶 box; point to ${sub[0]}`);
        else ref.set(key, { zh: `[@${s}] 的进阶小节`, en: `the advanced section of [@${s}]` });
      }
    }
    // Each term of a pair must be written somewhere. A single term may be a form the
    // chapters do not write yet (the wording sweep follows the glossary); its sections
    // then hold one of its other forms.
    if (t.zh.includes("、"))
      for (const p of terms(t))
        if (!t.sec.some((s) => all.get(s)?.lines.some((l) => l.text.includes(p.toLowerCase()))))
          problems.push(`${t.zh}: no section it points to writes ${p}`);
    if (/。$/.test(t.meaning)) problems.push(`${t.zh}: the meaning ends with 。`);
  }
}
const pointer = (t: Term, s: string, lang: "zh" | "en") => ref.get(`${t.zh}\u0000${s}`)?.[lang] ?? `[@${s}]`;

// Every entry has its English, and no English is left over.
const entries = keys.flatMap((g) => TERMS[g]);
for (const t of entries) {
  const e = EN[t.zh];
  if (!e) { problems.push(`${t.zh}: no entry in app-g-terms.en.ts`); continue; }
  problems.push(...faults(t.meaning, e.meaning).map((f) => `${t.zh}: ${f}`));
  for (const x of [e.en, ...(e.aka ?? [])]) if (!x || NOT_ENGLISH.test(x)) problems.push(`${t.zh}: not an English term: ${x}`);
  if ((t.aka?.length ?? 0) !== (e.aka?.length ?? 0)) problems.push(`${t.zh}: the English has other forms than the Chinese`);
  if (/\.$/.test(e.meaning)) problems.push(`${t.zh}: the English meaning ends with a period`);
}
for (const zh of Object.keys(EN)) if (!entries.some((t) => t.zh === zh)) problems.push(`app-g-terms.en.ts: ${zh} is not an entry`);
for (const g of keys) {
  const seen = new Set<string>();
  for (const t of TERMS[g]) {
    const en = EN[t.zh]?.en.toLowerCase();
    if (en && seen.has(en)) problems.push(`${g}: two entries are called ${en} in English`);
    seen.add(en);
  }
}

const cell = (s: string) => s.replaceAll("|", "\\|");
const row = (cells: string[]) => `| ${cells.map(cell).join(" | ")} |`;
const table = (head: string[], rows: string[][]) =>
  [row(head), `|${head.map(() => "---").join("|")}|`, ...rows.map(row)].join("\n");

// A row per entry, and a row per other form that sends the reader to the entry.
const rows = (g: Group) =>
  [
    ...TERMS[g].map((t) => ({
      key: t.zh,
      cells: [
        `**${t.code ? `\`${t.zh}\`` : t.zh}**${t.en && !sameName(t.en, t.zh) ? `<br>${t.en}` : ""}`,
        `${t.meaning}。见 ${t.sec.map((s) => pointer(t, s, "zh")).join("、")}`,
      ],
    })),
    ...TERMS[g].flatMap((t) => (t.aka ?? []).map((a) => ({ key: a, cells: [`**${a}**`, `同“${t.zh}”`] }))),
  ]
    .sort((a, b) => collator.compare(sortKey(a.key), sortKey(b.key)))
    .map((r) => r.cells);

// The same in English: the term, its meaning, and where it is explained. Another form that is
// the same word in English gets no row.
const alphabet = new Intl.Collator("en", { sensitivity: "base", ignorePunctuation: true });
const see = (t: Term) => {
  const to = t.sec.map((s) => pointer(t, s, "en"));
  return to.some((s) => s.includes(" of ")) ? to.join("; ") : andList(to);
};
const rowsEn = (g: Group) =>
  TERMS[g].flatMap((t) => {
    const e = EN[t.zh];
    const bold = (s: string) => `**${t.code ? `\`${s}\`` : s}**`;
    return [
      { key: e.en, cells: [bold(e.en), `${e.meaning}.`, see(t)] },
      ...[...new Set(e.aka)].filter((a) => a.toLowerCase() !== e.en.toLowerCase())
        .map((a) => ({ key: a, cells: [bold(a), `Same as "${e.en}".`, see(t)] })),
    ];
  })
    .sort((a, b) => alphabet.compare(a.key, b.key))
    .map((r) => r.cells);

const total = String(entries.length);
const TABLES: Record<string, Record<"zh" | "en", () => string>> = {
  "tbl-app-g-groups": {
    zh: () => table(["类别", "条目"], [...keys.map((g) => [`[${GROUPS[g]}](#sec-app-glossary-${g})`, String(TERMS[g].length)]), ["全部", total]]),
    en: () => table(["Group", "Entries"], [...keys.map((g) => [`[${GROUPS_EN[g]}](#sec-app-glossary-${g})`, String(TERMS[g].length)]), ["All", total]]),
  },
  ...Object.fromEntries(keys.map((g) => [`tbl-app-g-${g}`, {
    zh: () => table(["术语", "含义"], rows(g)),
    en: () => table(["Term", "Meaning", "See"], rowsEn(g)),
  }])),
};

const PAGE = "appendix/g-glossary.md";
let stale = 0;
for (const lang of ["zh", "en"] as const) {
  const file = new URL(`../${lang}/${PAGE}`, import.meta.url);
  if (lang === "en" && !existsSync(file)) { console.log(`en/${PAGE} is not written yet`); continue; }
  const src = readFileSync(file, "utf8");
  const heading = lang === "zh" ? GROUPS : GROUPS_EN;
  for (const g of keys)
    if (!src.includes(`\n## ${heading[g]} {#sec-app-glossary-${g}}\n`))
      problems.push(`${lang}/${PAGE}: no heading "## ${heading[g]} {#sec-app-glossary-${g}}"`);

  const lines = src.split("\n");
  const out: string[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    out.push(line);
    const m = /^::: \{\.table #(tbl-app-g-[\w-]+)/.exec(line);
    if (!m) continue;
    const gen = TABLES[m[1]];
    if (!gen) throw new Error(`no generator for ${m[1]}`);
    seen.add(m[1]);
    let j = i + 1;
    while (j < lines.length && lines[j] !== ":::") j++;
    if (j === lines.length) throw new Error(`${m[1]} has no closing :::`);
    out.push(problems.length ? "" : gen[lang](), ":::");
    i = j;
  }
  const missing = Object.keys(TABLES).filter((k) => !seen.has(k));
  if (missing.length) problems.push(`tables not in ${lang}/${PAGE}: ${missing.join(", ")}`);

  if (problems.length) {
    console.error(problems.join("\n"));
    process.exit(1);
  }
  const next = out.join("\n");
  if (!check) {
    writeFileSync(file, next);
    console.log(`wrote ${lang}/${PAGE}`);
  } else if (next !== src) {
    console.error(`${lang}/${PAGE} differs from tools/app-g-terms.ts and its English; run node tools/app-g.ts`);
    stale++;
  } else console.log(`${lang}/${PAGE}: ${total} entries, tables up to date`);
}
if (stale) process.exit(1);
