// Writes the tables of appendix G (zh/appendix/g-glossary.md) from the entries in
// tools/app-g-terms.ts. Each table in the appendix is a block
// `::: {.table #tbl-app-g-<name> ...}`; everything between that line and the closing
// `:::` is replaced. The prose around the tables is not touched.
//
//   node tools/app-g.ts           rewrite the tables in place
//   node tools/app-g.ts --check   regenerate in memory and compare with the file; exit 1 if they differ
//
// Both stop when an entry points to a section that does not exist or does not write the
// term, when it points to a section that writes the term only inside its closed 进阶 box
// while a subsection of that box with an id writes it, when two entries share a form, or
// when a group's heading is missing.

import { readFileSync, writeFileSync } from "node:fs";
import { GROUPS, TERMS, type Group, type Term } from "./app-g-terms.ts";

const file = new URL("../zh/appendix/g-glossary.md", import.meta.url);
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
const ref = new Map<string, string>();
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
        ref.set(key, `[@${sec.parent}] 的${sec.boxed ? "进阶小节" : ""}“[@${s}]”`);
      else if (sec.level <= 2 && hits.every((l) => l.boxed)) {
        const sub = [...all].find(([, o]) =>
          o.page === sec.page && o.boxed && o.level > 2 && (sec.level === 1 || o.parent === s) && writes(o.lines, t).length);
        if (sub) problems.push(`${t.zh}: ${s} writes it only in its 进阶 box; point to ${sub[0]}`);
        else ref.set(key, `[@${s}] 的进阶小节`);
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
const pointer = (t: Term, s: string) => ref.get(`${t.zh}\u0000${s}`) ?? `[@${s}]`;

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
        `${t.meaning}。见 ${t.sec.map((s) => pointer(t, s)).join("、")}`,
      ],
    })),
    ...TERMS[g].flatMap((t) => (t.aka ?? []).map((a) => ({ key: a, cells: [`**${a}**`, `同“${t.zh}”`] }))),
  ]
    .sort((a, b) => collator.compare(sortKey(a.key), sortKey(b.key)))
    .map((r) => r.cells);

const TABLES: Record<string, () => string> = {
  "tbl-app-g-groups": () =>
    table(
      ["类别", "条目"],
      [
        ...keys.map((g) => [`[${GROUPS[g]}](#sec-app-glossary-${g})`, String(TERMS[g].length)]),
        ["全部", String(keys.reduce((n, g) => n + TERMS[g].length, 0))],
      ],
    ),
  ...Object.fromEntries(keys.map((g) => [`tbl-app-g-${g}`, () => table(["术语", "含义"], rows(g))])),
};

const src = readFileSync(file, "utf8");
for (const g of keys)
  if (!src.includes(`\n## ${GROUPS[g]} {#sec-app-glossary-${g}}\n`))
    problems.push(`no heading "## ${GROUPS[g]} {#sec-app-glossary-${g}}"`);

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
  out.push(gen(), ":::");
  i = j;
}
const missing = Object.keys(TABLES).filter((k) => !seen.has(k));
if (missing.length) problems.push(`tables not in the appendix: ${missing.join(", ")}`);

if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
const next = out.join("\n");
if (check) {
  if (next !== src) {
    console.error("zh/appendix/g-glossary.md differs from tools/app-g-terms.ts; run node tools/app-g.ts");
    process.exit(1);
  }
  console.log(`appendix G: ${keys.reduce((n, g) => n + TERMS[g].length, 0)} entries, tables up to date`);
} else {
  writeFileSync(file, next);
  console.log("wrote zh/appendix/g-glossary.md");
}
