// Writes the benchmark tables of appendix D (zh/appendix/d-benchmarks.md) from the
// catalogue data in src/figures/lib/benchmarks.ts. Each table sits between a pair of
// markers in the page, <!-- catalogue:NAME --> and <!-- /catalogue:NAME -->; the text
// outside the markers is written by hand and left alone.
//
// The chapters a benchmark appears in are not stored: they are read from the chapter
// files each time, by the entry's name pattern (match) and its citation key, so the
// "章" line of a row follows the chapters as they change. The same pass checks that
// every section a row points to exists and names it, that a benchmark the first volume
// (chapters 1 to 24) names has at least one pointer into that volume, and that a status
// read on a page carries its date and the pages read.
//
// It also writes src/figures/lib/app-d-index.ts for the filterable view
// (src/figures/app-d-catalogue.ts): each row's chapters, and the page and printed label
// of every section a card links to (tools/lib/book-sections.ts).
//
//   node tools/catalogue.ts             rewrite the tables in the page and the index
//   node tools/catalogue.ts --check     regenerate in memory; exit 1 if the page or the
//                                       index differs, or a check fails
//   node tools/catalogue.ts --volume 1  print the tables of a first-volume edition:
//                                       only benchmarks chapters 1 to 24 name, with the
//                                       chapters, sections and defects of that volume; a
//                                       构造 keeps only the clauses whose numbers all appear
//                                       in its first-volume sections, or takes build1; a
//                                       clause without numbers is kept unchecked
//
// Every run prints the counts by domain, region and status basis.

import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { BENCHMARKS, DOMAINS, LIVE_DATE, PLACES, REGIONS, STATUS, type Bench } from "../src/figures/lib/benchmarks.ts";
import { bookSections } from "./lib/book-sections.ts";

const root = new URL("../", import.meta.url);
const PAGE = new URL("zh/appendix/d-benchmarks.md", root);
const INDEX = new URL("src/figures/lib/app-d-index.ts", root);
const VOL1_LAST = 24;
const args = process.argv.slice(2);
const check = args.includes("--check");
const volume = args.includes("--volume") ? Number(args[args.indexOf("--volume") + 1]) : 0;

// ---- the chapters: text by chapter number, and the chapter of every section id
type Chapter = { n: number; lines: string[] };
const chapters: Chapter[] = [];
const secChapter = new Map<string, number>();
// A heading below ## prints as its title where the book refers to it.
const deep = new Map<string, { href: string; label: string }>();
for (const part of readdirSync(new URL("zh/", root), { withFileTypes: true })) {
  if (!part.isDirectory() || part.name === "appendix") continue;
  for (const f of readdirSync(new URL(`zh/${part.name}/`, root)).sort()) {
    const m = /^(\d\d)-.*\.md$/.exec(f);
    if (!m) continue;
    const n = Number(m[1]);
    const lines = readFileSync(new URL(`zh/${part.name}/${f}`, root), "utf8").split("\n");
    chapters.push({ n, lines });
    for (const l of lines) for (const s of l.matchAll(/\{#(sec-[\w-]+)/g)) secChapter.set(s[1], n);
    for (const l of lines) {
      const h = /^#{3,} (.*?)\s*\{#(sec-[\w-]+)/.exec(l);
      if (h) deep.set(h[2], { href: `zh/${part.name}/${f.replace(/\.md$/, ".html")}#${h[2]}`, label: h[1] });
    }
  }
}
chapters.sort((a, b) => a.n - b.n);

const errors: string[] = [];

// The chapters that name a benchmark or cite its key.
function chaptersOf(b: Bench): number[] {
  const re = new RegExp(b.match, "u");
  const key = b.key ? new RegExp(`@${b.key.replace(/[.+-]/g, "\\$&")}(?![\\w:.+-]*[\\w])`) : null;
  return chapters.filter((c) => c.lines.some((l) => re.test(l) || (key?.test(l) ?? false))).map((c) => c.n);
}

// What a status text cites, and the kind of page that must then be among its sources. This
// catches a fact read on a page the record does not list, for the kinds of page that can
// be told apart by their address; a board or a homepage cannot, and is not checked.
const PAGE_KINDS: [string, RegExp, RegExp][] = [
  ["a repository", /仓库/, /^https:\/\/(github\.com|gitlab\.com)\//],
  ["a dataset", /数据集/, /^https:\/\/huggingface\.co\/(datasets|collections)\//],
  ["a paper version", /论文第|论文只有第/, /^https:\/\/arxiv\.org\//],
  ["an Epoch AI page", /Epoch AI/, /^https:\/\/epoch\.ai\//],
  ["a spreadsheet", /表格/, /^https:\/\/docs\.google\.com\/spreadsheets\//],
];

const inVol = (ch: number) => (volume === 1 ? ch <= VOL1_LAST : true);
const rows = new Map<string, number[]>();
for (const b of BENCHMARKS) {
  const chs = chaptersOf(b);
  rows.set(b.id, chs);
  if (chs.length === 0) errors.push(`${b.id}: no chapter names it`);
  for (const s of [...b.where, ...b.defects.map((x) => x.sec), ...(b.remark ? [b.remark.sec] : [])])
    if (!secChapter.has(s)) errors.push(`${b.id}: unknown section ${s}`);
  for (const s of b.where)
    if (secChapter.has(s) && !chs.includes(secChapter.get(s)!)) errors.push(`${b.id}: points to ${s} in chapter ${secChapter.get(s)}, which does not name it`);
  if (chs.some((c) => c <= VOL1_LAST) && !b.where.some((s) => (secChapter.get(s) ?? 99) <= VOL1_LAST))
    errors.push(`${b.id}: named in the first volume but no pointer into chapters 1 to ${VOL1_LAST}`);
  if (b.status.w !== "book" && !b.status.asOf) errors.push(`${b.id}: live status without a date`);
  if (b.status.w !== "book" && !b.status.src?.length) errors.push(`${b.id}: live status without the pages read`);
  for (const u of b.status.src ?? []) if (!/^https:\/\/[\w.-]+\//.test(u)) errors.push(`${b.id}: source is not a page address: ${u}`);
  if (b.status.w !== "book") {
    const said = b.status.t.replace(/没有[^；，]*/g, "");
    for (const [kind, words, page] of PAGE_KINDS)
      if (words.test(said) && !b.status.src!.some((u) => page.test(u))) errors.push(`${b.id}: the status text cites ${kind}, but no such page is listed`);
  }
}

// ---- the sections a card links to: page and printed label, and each section's text
const book = bookSections(root);
for (const b of BENCHMARKS)
  for (const s of b.where) if (!book.all.has(s) && !deep.has(s)) errors.push(`${b.id}: ${s} is not a heading the cards can link to`);
// A heading below ## counts with its whole chapter.
const secText = (s: string) => (book.text.get(s) ?? chapters.find((c) => c.n === secChapter.get(s))?.lines ?? []).join("\n");

// A first-volume edition keeps the clauses of 构造 whose numbers all appear in a paragraph
// of the row's first-volume sections that names the benchmark; a clause without numbers
// stays. A number counts only as a whole: 7 is not stated by 0.7% or 17. build1 replaces
// the whole.
const NUM = /\d(?:[\d,.]*\d)?/g;
const stated = (text: string, n: string) =>
  new RegExp(`(?<![\\d.,])${n.replace(/[.,]/g, "\\$&")}(?![\\d]|[.,]\\d)`).test(text);
// Splits at the semicolons outside parentheses; a chapter reference is not a number.
function clauses(t: string): string[] {
  const out = [""];
  let depth = 0;
  for (const ch of t) {
    if (ch === "（") depth++;
    if (ch === "）") depth--;
    if (ch === "；" && depth === 0) out.push("");
    else out[out.length - 1] += ch;
  }
  return out;
}
function build(b: Bench): string {
  if (volume !== 1) return b.build;
  if (b.build1) return b.build1;
  const name = new RegExp(b.match);
  const text = b.where.filter((s) => (secChapter.get(s) ?? 99) <= VOL1_LAST).map(secText)
    .flatMap((t) => t.split("\n")).filter((l) => name.test(l)).join("\n");
  const kept = clauses(b.build).filter((c) =>
    (c.replace(/第 \d+ 章/g, "").match(NUM) ?? []).every((n) => stated(text, n)));
  if (!kept.length) errors.push(`${b.id}: no clause of 构造 is stated in the first volume; give build1`);
  return kept.join("；");
}

// ---- rendering
const regionZh = new Map(REGIONS.map((r) => [r.id, r.zh]));
const statusZh = new Map(STATUS.map((s) => [s.id, s.zh]));
const zhDay = (d: string) => `${Number(d.slice(0, 4))} 年 ${Number(d.slice(5, 7))} 月 ${Number(d.slice(8, 10))} 日`;
const month = (d: string) => {
  if (!d) return "";
  const [y, m] = d.split("-");
  return m ? `${y} 年 ${Number(m)} 月` : `${y} 年`;
};
const ptr = (secs: string[]) => {
  const s = secs.filter((x) => inVol(secChapter.get(x) ?? 99));
  return s.length ? `（[${s.map((x) => `@${x}`).join("; ")}]）` : "";
};
const cell = (t: string) => t.replaceAll("|", "\\|");

function chapterLine(chs: number[]): string {
  const up = chs.filter((c) => c <= VOL1_LAST);
  const down = chs.filter((c) => c > VOL1_LAST);
  if (volume === 1) return `第 ${up.join("、")} 章`;
  const parts = [];
  if (up.length) parts.push(`上册 ${up.join("、")}`);
  if (down.length) parts.push(`下册 ${down.join("、")}`);
  return `章：${parts.join("；")}`;
}

function row(b: Bench): string {
  const chs = rows.get(b.id)!.filter(inVol);
  const key = b.key ?? b.cite;
  const source = key ? ` [@${key}]` : "";
  // A note on the region names a later chapter, so a first-volume edition leaves it out.
  const note = b.regionNote && volume !== 1 ? `；${b.regionNote}` : "";
  const who = `${month(b.date) || "页面未注明"} · ${b.org}（${regionZh.get(b.region)}${note}）`;
  const left = `${b.name}${source}<br>${who}<br>${chapterLine(chs)}`;
  const st = b.status;
  const text = volume === 1 && st.t1 ? st.t1 : st.t;
  const status = st.w === "book" ? `${statusZh.get("book")}${text ? `。${text}` : ""}` : `${statusZh.get(st.w)}。${text}`;
  const defects = b.defects.filter((x) => inVol(secChapter.get(x.sec) ?? 99));
  const remark = b.remark && inVol(secChapter.get(b.remark.sec) ?? 99) ? `；${b.remark.t}${ptr([b.remark.sec])}` : "";
  const right = [
    `构造：${build(b)}${ptr(b.where)}`,
    `状态：${status}`,
    `缺陷：${defects.length ? defects.map((x) => `${x.t}${ptr([x.sec])}`).join("；") : `本书未记${remark}`}`,
  ].join("<br>");
  return `| ${cell(left)} | ${cell(right)} |`;
}

function table(domain: string): string {
  const d = DOMAINS.find((x) => x.id === domain)!;
  const list = BENCHMARKS.filter((b) => b.domain === domain && rows.get(b.id)!.some(inVol));
  if (!list.length) return "";
  return [
    `::: {.table #tbl-app-d-${domain} title="${d.zh}：${list.length} 个基准（状态截至 ${zhDay(LIVE_DATE)}）"}`,
    "| 基准 | 构造、状态与已知缺陷 |",
    "|---|---|",
    ...list.map(row),
    ":::",
  ].join("\n");
}

// The first-volume list: the benchmarks chapters 1 to 24 name, by domain.
function vol1List(): string {
  return DOMAINS.map((d) => {
    const names = BENCHMARKS.filter((b) => b.domain === d.id && rows.get(b.id)!.some((c) => c <= VOL1_LAST)).map((b) => b.name);
    return names.length ? `- ${d.zh}：${names.join("、")}` : "";
  }).filter(Boolean).join("\n");
}

// One paragraph of totals for the page's opening.
function summary(): string {
  const n = (f: (b: Bench) => boolean) => BENCHMARKS.filter(f).length;
  const vol1 = n((b) => rows.get(b.id)!.some((c) => c <= VOL1_LAST));
  const live = n((b) => b.status.w !== "book");
  // A region counted under another (中国香港 under 中国) is named inside its parent's count.
  const regions = REGIONS.filter((r) => !r.under).map((r) => {
    const parts = REGIONS.filter((x) => x.under === r.id);
    const k = n((b) => b.region === r.id || parts.some((x) => x.id === b.region));
    const inner = parts.map((x) => [x.zh, n((b) => b.region === x.id)] as const).filter(([, m]) => m > 0);
    return [`${r.zh} ${k} 个${inner.length ? `（其中${inner.map(([z, m]) => `${z} ${m} 个`).join("，")}）` : ""}`, k, r.id === "unk"] as const;
  }).filter(([, k]) => k > 0).sort((a, b) => Number(a[2]) - Number(b[2]) || b[1] - a[1]);
  return `共 ${BENCHMARKS.length} 个基准，上册提到其中 ${vol1} 个；${live} 个的状态读自线上页面，${BENCHMARKS.length - live} 个只据本书。按发布机构所在的地区，${regions.map(([t]) => t).join("，")}。`;
}

// The record: the pages each live status was read on, and where each company or other
// organisation that is a first affiliation is placed. A page's label is its repository,
// dataset, arXiv number or address, so the link says where it goes.
// A label is one code element with a break point after each slash, so a narrow column
// breaks a long path between names instead of leaving a name's last letter on a line of
// its own. It is written as HTML because a Markdown code span cannot hold <wbr>; the
// characters Markdown would read inside it are escaped.
const code = (path: string) =>
  `<code>${path.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!).replace(/[\\`*_[\]]/g, "\\$&").replace(/\//g, "/<wbr>")}</code>`;
function pageLabel(u: string): string {
  const url = new URL(u);
  const host = url.hostname.replace(/^www\./, "");
  const parts = url.pathname.split("/").filter(Boolean);
  if (host === "github.com") {
    const rest = parts.slice(4).join("/");
    return `${code(`${parts[0]}/${parts[1]}`)}${rest ? ` 的 ${code(rest)}` : ""}`;
  }
  if (host === "huggingface.co") {
    const kind = { datasets: "数据集", spaces: "Space", collections: "合集" }[parts[0]] ?? "页面";
    return `Hugging Face ${kind} ${code(`${parts[1]}/${parts[2]}`)}`;
  }
  if (host === "arxiv.org") return `arXiv ${parts[parts.length - 1]}`;
  if (host === "docs.google.com" && parts[0] === "spreadsheets") return "公开的 Google 表格";
  const s3 = /^([\w-]+)\.s3\.[\w-]+\.amazonaws\.com$/.exec(host);
  if (s3) return `S3 存储桶 ${code(s3[1])} 的 ${code(parts.join("/"))}`;
  const path = [host, ...parts].join("/");
  if (path.length <= 40) return code(path);
  // A long address keeps its host and its last segment, or two when the last is short
  // ("review"), so two pages of one site stay apart.
  const last = parts[parts.length - 1];
  const tail = last.length < 12 && parts.length > 1 && parts[parts.length - 2].length <= 20 ? parts.slice(-2).join("/") : last;
  return code(`${host}/…/${tail}`);
}
function record(): string {
  const live = BENCHMARKS.filter((b) => b.status.w !== "book");
  return [
    `::: {.table #tbl-app-d-record title="状态读自的页面（${zhDay(LIVE_DATE)}）"}`,
    "| 基准 | 读过的页面 |",
    "|---|---|",
    ...live.map((b) => `| ${cell(b.name)} | ${cell(b.status.src!.map((u) => `[${pageLabel(u)}](${u})`).join("；"))} |`),
    ":::",
  ].join("\n");
}
function places(): string {
  return [
    `::: {.table #tbl-app-d-places title="公司与其他机构的地区依据（${zhDay(LIVE_DATE)}）"}`,
    "| 机构与归入 | 依据 |",
    "|---|---|",
    ...PLACES.map((p) => `| ${cell(`${p.org}<br>${p.place}`)} | ${cell(p.url ? `[${p.page}](${p.url})` : p.page)} |`),
    ":::",
  ].join("\n");
}

const blocks = new Map<string, string>();
blocks.set("summary", summary());
blocks.set("vol1", vol1List());
for (const d of DOMAINS) blocks.set(d.id, table(d.id));
blocks.set("record", record());
blocks.set("places", places());

// ---- counts
const count = <T extends string>(f: (b: Bench) => T) => {
  const m = new Map<T, number>();
  for (const b of BENCHMARKS) m.set(f(b), (m.get(f(b)) ?? 0) + 1);
  return [...m].map(([k, v]) => `${k} ${v}`).join(", ");
};
console.log(`${BENCHMARKS.length} benchmarks; status read on ${LIVE_DATE}`);
console.log(`domain: ${count((b) => b.domain)}`);
console.log(`region: ${count((b) => b.region)}`);
console.log(`basis:  ${count((b) => (b.status.w === "book" ? "book" : "live"))}`);
console.log(`status: ${count((b) => b.status.w)}`);
console.log(`first volume: ${BENCHMARKS.filter((b) => rows.get(b.id)!.some((c) => c <= VOL1_LAST)).length}`);

if (errors.length) {
  for (const e of errors) console.log(`error: ${e}`);
  process.exit(1);
}

if (volume === 1) {
  console.log("");
  for (const d of DOMAINS) { const t = blocks.get(d.id); if (t) console.log(`## ${d.zh}\n\n${t}\n`); }
  process.exit(0);
}

// ---- the figure's index: each row's chapters, and each section a card links to, with the
// label the book prints for it ("第 25.3 节", "第 D.3 节").
function index(): string {
  const secs = [...new Set([...BENCHMARKS.flatMap((b) => b.where), ...DOMAINS.map((d) => `sec-app-benchmarks-${d.id}`), "sec-app-benchmarks-reading"])].sort();
  const target = (s: string) => book.all.get(s) ?? deep.get(s)!;
  return `// Written by tools/catalogue.ts from the chapters, zh/book.yml and the pages' headings:
// the chapters that name each benchmark, and the page and printed label of each section
// a card of src/figures/app-d-catalogue.ts links to. Do not edit by hand.

export const CHAPTERS: Record<string, number[]> = {
${BENCHMARKS.map((b) => `  "${b.id}": [${rows.get(b.id)!.join(", ")}],`).join("\n")}
};

export const SECTIONS: Record<string, { href: string; label: string }> = {
${secs.map((s) => `  "${s}": { href: "${target(s).href}", label: "${target(s).label}" },`).join("\n")}
};
`;
}
const indexText = index();

// The figure filters the same rows: its counts by domain, region and status must equal
// the tables' and the summary's.
if (check) {
  const fig = await import("../src/figures/app-d-catalogue.ts");
  const all = { domain: "all", region: "all", status: "all", volume: "all", defect: false };
  const n = (p: Partial<typeof all>) => fig.matches({ ...all, ...p }).length;
  const bad: string[] = [];
  for (const d of DOMAINS) if (n({ domain: d.id }) !== BENCHMARKS.filter((b) => b.domain === d.id).length) bad.push(`domain ${d.id}`);
  for (const r of REGIONS.filter((x) => !x.under)) {
    const want = BENCHMARKS.filter((b) => b.region === r.id || REGIONS.some((x) => x.under === r.id && x.id === b.region)).length;
    if (n({ region: r.id }) !== want) bad.push(`region ${r.id}`);
  }
  for (const w of STATUS) if (n({ status: w.id }) !== BENCHMARKS.filter((b) => b.status.w === w.id).length) bad.push(`status ${w.id}`);
  const v1 = BENCHMARKS.filter((b) => rows.get(b.id)!.some((c) => c <= VOL1_LAST)).length;
  if (n({ volume: "vol1" }) !== v1 || n({ volume: "vol2" }) !== BENCHMARKS.length - v1) bad.push("volume");
  if (n({ defect: true }) !== BENCHMARKS.filter((b) => b.defects.length).length) bad.push("defect");
  if (bad.length) { console.log(`error: the figure's filter counts differ from the tables: ${bad.join(", ")}`); process.exit(1); }
}

// ---- write or compare
const page = readFileSync(PAGE, "utf8");
let next = page;
for (const [name, body] of blocks) {
  const re = new RegExp(`(<!-- catalogue:${name} -->\\n)[\\s\\S]*?(<!-- /catalogue:${name} -->)`);
  if (!re.test(next)) { console.log(`error: no markers for ${name} in the page`); process.exit(1); }
  next = next.replace(re, (_m, a: string, z: string) => `${a}${body}\n${z}`);
}
const oldIndex = existsSync(INDEX) ? readFileSync(INDEX, "utf8") : "";
if (check) {
  if (next !== page) { console.log("differs: zh/appendix/d-benchmarks.md (run node tools/catalogue.ts)"); process.exit(1); }
  if (indexText !== oldIndex) { console.log("differs: src/figures/lib/app-d-index.ts (run node tools/catalogue.ts)"); process.exit(1); }
  console.log("tables, index and the figure's counts match the data");
} else {
  if (next !== page) { writeFileSync(PAGE, next); console.log("wrote zh/appendix/d-benchmarks.md"); }
  if (indexText !== oldIndex) { writeFileSync(INDEX, indexText); console.log("wrote src/figures/lib/app-d-index.ts"); }
}
