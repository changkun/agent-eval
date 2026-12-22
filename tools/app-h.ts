// Writes the text of appendix H (zh/appendix/h-exercises.md) from the rows in
// src/figures/lib/app-h-exercises.ts and the app-h-rows-*.ts files it gathers, so the
// page and its filterable figure come from the same rows. Generated are: the table `::: {.table #tbl-app-h-basis ...}` (one trial of
// each project), and the whole body of the two sections `## … {#sec-app-exercises-vol1}`
// and `## … {#sec-app-exercises-vol2}`, from their heading to the next `## ` heading.
// The prose around them is not touched. It also writes src/figures/lib/app-h-index.ts,
// the chapters' numbers, titles, volumes and pages and the exercises' English titles and
// scales, which the figure needs.
//
// The English page is written from the same rows and their English in app-h-rows-*.en.ts.
// It appears only when every exercise has its English: until then its prose waits in
// docs/en/h-exercises.md, every run lists the exercises without English, and nothing is
// written to en/. The first run with all of them moves the prose to en/appendix/ and fills
// it; from then on that page is the source of its own prose, as the Chinese is.
//
//   node tools/app-h.ts            rewrite the generated parts in place
//   node tools/app-h.ts --check    regenerate in memory, compare, check the rows; exit 1 on a difference
//   node tools/app-h.ts --print exr-c09-1 [exr-c09-2 ...]   print the blocks of these exercises
//   node tools/app-h.ts --refs [exr-…]   run every reference command and check its expected strings
//   … --print --lang en, --refs --lang en   the same for the English; --refs adds --lang en to the commands
//
// --refs takes the outputs from the store of tools/program_output.py, so only a command whose
// script or data changed runs again.
//
// The checks (all modes): every exercise of the chapters has a row and every row an
// exercise, with the chapter's title; every project has at least one way; every command
// names a script and data that exist and flags its script knows; the first way of each
// project of a volume-1 chapter's first exercise has the mode chapter 3's table
// (tbl-c03-exercises) gives, and every mode a cell names is among the ways; a row of
// volume 1 (chapters 1 to 24) points to no chapter of volume 2. An exercise with English has
// it for every way, scale and reference, without Chinese, with the numbers, the
// cross-references and the code of the Chinese.

import { existsSync, readFileSync, writeFileSync, mkdirSync, unlinkSync } from "node:fs";
import { spawnSync } from "node:child_process";
import {
  EXERCISES, MODES, PROJECTS, PROJECT_KEYS, costLine, type Exercise, type Lang, type Mode, type Project, type Way,
} from "../src/figures/lib/app-h-exercises.ts";
import { EXERCISES_EN, type RefEn, type WayEn } from "../src/figures/lib/app-h-exercises.en.ts";
import { faults } from "../src/figures/lib/english.ts";
import { headingsEn } from "./lib/book-sections.ts";

const root = new URL("../", import.meta.url);
const file = new URL("zh/appendix/h-exercises.md", root);
const fileEn = new URL("en/appendix/h-exercises.md", root);
const draftEn = new URL("docs/en/h-exercises.md", root);
const indexFile = new URL("src/figures/lib/app-h-index.ts", root);
const args = process.argv.slice(2);
const check = args.includes("--check");
const print = args.includes("--print");
const refs = args.includes("--refs");
const argLang: Lang = args[args.indexOf("--lang") + 1] === "en" && args.includes("--lang") ? "en" : "zh";
const only = args.filter((a) => /^exr-c\d\d-\d$/.test(a));
const problems: string[] = [];
// A chapter exercise without a row is a problem for --check; while rows are being
// written, the other modes report it and go on.
const pending: string[] = [];

// --- The book's chapters and their exercises ----------------------------------------------

interface Chapter { n: number; file: string; id: string; title: string; vol: 1 | 2; exercises: Array<{ id: string; title: string }> }
const yml = readFileSync(new URL("zh/book.yml", root), "utf8");
// Volume 1 is the first four parts (the preface: 前四部分是上册).
const partOf: string[] = [];
let part = -1;
for (const line of yml.split("\n")) {
  if (/^ {2}- id: /.test(line)) part++;
  const m = /^ {6}- (\S+\/\d\d-[\w-]+\.md)$/.exec(line);
  if (m) partOf.push(`${part}\t${m[1]}`);
}
const CHAPTERS: Chapter[] = partOf.map((s, i) => {
  const [p, f] = s.split("\t");
  const src = readFileSync(new URL(`zh/${f}`, root), "utf8");
  const h1 = /^# (.*?)\s*\{#(sec-[\w-]+)\}/m.exec(src)!;
  const exercises = [...src.matchAll(/^::: \{\.exercise #(exr-c\d\d-\d) title="([^"]+)"\}/gm)].map((m) => ({ id: m[1], title: m[2] }));
  return { n: i + 1, file: f, id: h1[2], title: h1[1], vol: Number(p) < 4 ? 1 : 2, exercises };
});
const chapterOf = (id: string) => CHAPTERS[Number(id.slice(5, 7)) - 1];
const exNum = (id: string) => `${Number(id.slice(5, 7))}.${id.slice(8)}`;

// --- Checks on the rows --------------------------------------------------------------------

const byId = new Map(EXERCISES.map((e) => [e.id, e]));
const allInBook = CHAPTERS.flatMap((c) => c.exercises);
for (const x of allInBook) {
  const e = byId.get(x.id);
  if (!e) pending.push(`${x.id}: no row (${x.title})`);
  else if (e.title !== x.title) problems.push(`${x.id}: title "${e.title}" differs from the chapter's "${x.title}"`);
}
for (const e of EXERCISES) {
  if (!allInBook.some((x) => x.id === e.id)) problems.push(`${e.id}: no such exercise in the chapters`);
  for (const p of PROJECT_KEYS) {
    const ways = e.entries[p];
    if (!ways?.length) { problems.push(`${e.id} ${p}: no way`); continue; }
    for (const w of ways) {
      if (w.mode === "run" && !(w.runs?.length)) problems.push(`${e.id} ${p}: a run way with no runs`);
      if (w.mode === "data" && w.runs?.some((r) => !r.free)) problems.push(`${e.id} ${p}: a data way that runs a model`);
      for (const r of w.refs ?? []) checkCommand(`${e.id} ${p}`, r.cmd);
    }
  }
}
// Volume 1 stands on its own: its rows point to no chapter of volume 2.
const VOL2 = new Set(CHAPTERS.filter((c) => c.vol === 2).map((c) => c.id));
for (const e of EXERCISES) {
  if (chapterOf(e.id).vol !== 1) continue;
  const texts = [e.general, ...PROJECT_KEYS.flatMap((p) => e.entries[p].flatMap((w) => [w.how, w.scale ?? "", ...(w.refs ?? []).map((r) => r.says)]))];
  for (const t of texts) {
    const ref = [...t.matchAll(/@(sec-[\w-]+|exr-c(\d\d)-\d)/g)].find((m) => (m[2] ? Number(m[2]) >= 25 : [...VOL2].some((id) => m[1] === id || m[1].startsWith(id + "-"))));
    if (ref || /第 (2[5-9]|3\d|4[0-3]) 章/.test(t)) problems.push(`${e.id}: a volume-1 row points into volume 2: ${(ref?.[0] ?? t).slice(0, 60)}`);
  }
}
const sorted = [...EXERCISES].sort((a, b) => a.id.localeCompare(b.id));
if (sorted.some((e, i) => e !== EXERCISES[i])) problems.push("EXERCISES is not in the order of the exercise ids");

// The English of the rows against the Chinese. The exercises without any are listed, no fault.
const titleEn = headingsEn(root);
const withoutEn = EXERCISES.filter((e) => !EXERCISES_EN[e.id]).map((e) => e.id);
const HAN = /[\u3000-\u303f\u3400-\u9fff\uff00-\uffef]/;
// The cross-references and the inline code of a text, which both languages share. A README
// has a page in each language.
const shared = (s: string) => [...s.matchAll(/@[a-z]+-[\w-]*\w|`[^`]+`/g)].map((m) => m[0].replace("README.zh.md", "README.md")).sort().join(" ");
function checkEnglish(where: string, zh: string | undefined, en: string | undefined) {
  if (zh === undefined && en === undefined) return;
  if (zh === undefined) { problems.push(`${where}: English without a Chinese text: ${en}`); return; }
  problems.push(...faults(zh, en).map((f) => `${where}: ${f}`));
  if (en && shared(zh) !== shared(en)) problems.push(`${where}: other references or code: ${shared(zh)} | ${shared(en)}`);
}
for (const id of Object.keys(EXERCISES_EN)) if (!byId.has(id)) problems.push(`English for ${id}, which has no row`);
for (const e of EXERCISES) {
  const en = EXERCISES_EN[e.id];
  if (!en) continue;
  checkEnglish(`${e.id} general`, e.general, en.general);
  for (const p of PROJECT_KEYS) {
    const ways = en.entries[p] ?? [];
    if (ways.length !== e.entries[p].length) { problems.push(`${e.id} ${p}: ${e.entries[p].length} ways, ${ways.length} in English`); continue; }
    e.entries[p].forEach((w, k) => {
      const at = `${e.id} ${p} ${k + 1}`, v = ways[k];
      checkEnglish(at, w.how, v.how);
      checkEnglish(`${at} scale`, w.scale, v.scale);
      checkEnglish(`${at} why`, w.tokens?.why, v.why);
      if ((w.refs?.length ?? 0) !== (v.refs?.length ?? 0)) { problems.push(`${at}: ${w.refs?.length ?? 0} refs, ${v.refs?.length ?? 0} in English`); return; }
      (w.refs ?? []).forEach((r, i) => {
        const x = v.refs![i];
        checkEnglish(`${at} ref ${i + 1}`, r.says, x.says);
        if (!x.expect && r.expect.some((s) => HAN.test(s))) problems.push(`${at} ref ${i + 1}: no English expect`);
        if (x.expect && (x.expect.length !== r.expect.length || x.expect.some((s) => HAN.test(s)))) problems.push(`${at} ref ${i + 1}: expect does not follow the Chinese`);
      });
    });
  }
}

// A command the book prints: python3 and a script of the companion code, a data directory
// that exists, and flags its script reads.
function checkCommand(where: string, cmd: string) {
  const words = cmd.split(/\s+/);
  if (words[0] !== "python3" && words[0] !== "node") { problems.push(`${where}: command does not start with python3 or node: ${cmd}`); return; }
  const script = words[1];
  if (!existsSync(new URL(script, root))) { problems.push(`${where}: no script ${script}`); return; }
  const src = readFileSync(new URL(script, root), "utf8");
  for (const w of words.slice(2)) {
    if (/^data\//.test(w) && !existsSync(new URL(w, root))) problems.push(`${where}: no ${w}`);
    // --lang is read by code/stats/lang.py for every script that prints through it.
    if (w === "--lang" && /\bby_lang\b/.test(src)) continue;
    if (/^--[a-z]/.test(w) && !src.includes(`"${w.split("=")[0]}"`)) problems.push(`${where}: ${script} has no flag ${w}`);
  }
}

// Chapter 3's table of volume 1: the modes its cells name, against the first exercise.
{
  const c3 = readFileSync(new URL("zh/foundations/03-projects.md", root), "utf8");
  // The table's classes (wide, stacked) may stand before its id.
  const block = /::: \{\.table[^\n}]*#tbl-c03-exercises[^\n]*\n([\s\S]*?)\n:::/.exec(c3)![1].split("\n").slice(2);
  for (const line of block) {
    const cells = line.split("|").slice(1, -1).map((s) => s.trim());
    const n = Number(/^(\d+)/.exec(cells[0])![1]);
    const first = CHAPTERS[n - 1].exercises[0];
    const e = first && byId.get(first.id);
    if (!e) continue;
    PROJECT_KEYS.forEach((p, k) => {
      const cell = cells[2 + k];
      const named: Array<[number, Mode]> = (["run", "data", "swap", "paper"] as Mode[])
        .map((m) => [cell.indexOf(MODES[m].zh), m] as [number, Mode])
        .filter(([i]) => i >= 0)
        .sort((a, b) => a[0] - b[0]);
      const ways = e.entries[p] ?? [];
      if (named.length && ways.length && ways[0].mode !== named[0][1]) problems.push(`${e.id} ${p}: first way is ${ways[0].mode}, chapter 3's table says "${cell}"`);
      for (const [, m] of named) if (!ways.some((w) => w.mode === m)) problems.push(`${e.id} ${p}: chapter 3's table names ${MODES[m].zh} ("${cell}"), no such way`);
    });
  }
}

// --- The text -----------------------------------------------------------------------------

// Code in a cell that is a command or a path breaks only at a space or after a slash, so a
// flag or a file name stays on one line (the build keeps a span of class nb whole).
const escHtml = (s: string) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const whole = (s: string) => s.replace(/`([^`]+)`/g, (m, c: string) =>
  /\s/.test(c) || /^--?[A-Za-z]/.test(c) || c.includes("/")
    ? `<code>${c.split(/([ /])/).map((p) => (p.length > 1 ? `<span class="nb">${escHtml(p)}</span>` : escHtml(p))).join("")}</code>`
    : m);
const cell = (s: string) => whole(s).replaceAll("|", "\\|");
const stop = (s: string) => (/[。！？]$/.test(s) ? s : s + "。");
const stopEn = (s: string) => (/[.!?]$/.test(s) ? s : s + ".");

function wayTextEn(p: Project, w: Way, v: WayEn, k: number): string {
  const lead = k > 0 ? `Alternative: ${MODES[w.mode].en.toLowerCase()}` : MODES[w.mode].en;
  const parts = [`**${lead}**. ${stopEn(v.how)}`, `Estimate: ${costLine(p, w, "en", v)}.`];
  const pairs = (w.refs ?? []).map((r, i) => ({ ...r, says: v.refs![i].says }));
  const list = (label: string, rs: typeof pairs) => {
    if (rs.length) parts.push(`${label}: ${rs.map((r) => `\`${r.cmd} --lang en\`: ${r.says.replace(/\.$/, "")}`).join("; ")}.`);
  };
  const built = (r: { cmd: string }) => /transcripts/.test(r.cmd);
  list("Reference values (simulated data)", pairs.filter((r) => !r.calc && !built(r)));
  list("Reference values (constructed transcripts)", pairs.filter((r) => !r.calc && built(r)));
  list("Computed values (no data read)", pairs.filter((r) => r.calc));
  return parts.join("<br>");
}

function wayText(p: Project, w: Way, k: number, n: number): string {
  const lead = n > 1 && k > 0 ? `也可${MODES[w.mode].zh}` : MODES[w.mode].zh;
  const parts = [`**${lead}**。${stop(w.how)}`, `估计：${costLine(p, w)}。`];
  const list = (rs: typeof w.refs) => (rs ?? []).map((r) => `\`${r.cmd}\`：${r.says.replace(/。$/, "")}`).join("；");
  // Three sources, each with its own label: the simulated trial data, chapter 19's
  // constructed transcripts (not trial data), and formulas that read no data.
  const built = (r: { cmd: string }) => /transcripts/.test(r.cmd);
  const refs = w.refs ?? [];
  const data = refs.filter((r) => !r.calc && !built(r)), made = refs.filter((r) => !r.calc && built(r)), calc = refs.filter((r) => r.calc);
  if (data.length) parts.push(`参考值（模拟数据）：${list(data)}。`);
  if (made.length) parts.push(`参考值（构造的轨迹）：${list(made)}。`);
  if (calc.length) parts.push(`计算值（不读数据）：${list(calc)}。`);
  return parts.join("<br>");
}

function exerciseBlockEn(e: Exercise): string {
  const en = EXERCISES_EN[e.id];
  if (!en) throw new Error(`${e.id} has no English yet`);
  const rows = PROJECT_KEYS.map((p) => `| ${PROJECTS[p].en} | ${cell(e.entries[p].map((w, k) => wayTextEn(p, w, en.entries[p][k], k)).join("<br>"))} |`);
  return [
    `#### Exercise ${exNum(e.id)} {#sec-app-exercises-${e.id.slice(4)} .unnumbered}`, "",
    `**${titleEn(e.id)}**${/[.?!]$/.test(titleEn(e.id)) ? "" : "."} General requirement (@${e.id}): ${stopEn(en.general)}`, "",
    "| Project | What to do, scale, and estimate |", "|---|---|", ...rows,
  ].join("\n");
}

function exerciseBlock(e: Exercise, lang: Lang = "zh"): string {
  if (lang === "en") return exerciseBlockEn(e);
  // The heading is the exercise's number only, so a chapter's pointer to it reads
  // “附录八的设计练习 7.1”; the title opens the first line.
  const head = `#### 设计练习 ${exNum(e.id)} {#sec-app-exercises-${e.id.slice(4)} .unnumbered}`;
  const rows = PROJECT_KEYS.map((p) => `| ${PROJECTS[p].short} | ${cell(e.entries[p].map((w, k, a) => wayText(p, w, k, a.length)).join("<br>"))} |`);
  return [head, "", `**${e.title}**。通用要求（@${e.id}）：${stop(e.general)}`, "", "| 项目 | 做法、规模与估计 |", "|---|---|", ...rows].join("\n");
}

function chapterBlock(c: Chapter, lang: Lang): string {
  const es = c.exercises.map((x) => byId.get(x.id)).filter((e): e is Exercise => !!e);
  const head = `### ${lang === "zh" ? `第 ${c.n} 章：${c.title}` : `Chapter ${c.n}: ${titleEn(c.id)}`} {#sec-app-exercises-c${String(c.n).padStart(2, "0")} .unnumbered}`;
  return [head, "", es.map((e) => exerciseBlock(e, lang)).join("\n\n")].join("\n");
}

function volumeBody(vol: 1 | 2, lang: Lang): string {
  const cs = CHAPTERS.filter((c) => c.vol === vol && c.exercises.length);
  const n = cs.reduce((s, c) => s + c.exercises.length, 0);
  const first = cs[0].n, last = cs[cs.length - 1].n;
  const lead = lang === "en"
    ? (vol === 1
      ? `Of Chapters ${first} to ${last} of Volume 1, ${cs.length} have design exercises, ${n} in all (Chapter 3 gives the project specifications and has no exercises). This part cites only chapters of Volume 1.`
      : `Chapters ${first} to ${last} of Volume 2 all have design exercises, ${n} in all.`)
    : vol === 1
    ? `上册第 ${first} 到 ${last} 章中有 ${cs.length} 章带设计练习，共 ${n} 个（第 3 章给出项目规格，没有练习）。这一部分只引用上册的章节。`
    : `下册第 ${first} 到 ${last} 章各带设计练习，共 ${n} 个。`;
  return [lead, "", ...cs.map((c) => chapterBlock(c, lang)).flatMap((b) => [b, ""])].join("\n").trimEnd();
}

function basisTable(lang: Lang): string {
  if (lang === "en")
    return ["| Project | Tokens of one trial | Time of one trial |", "|---|---|---|",
      ...PROJECT_KEYS.map((p) => `| ${PROJECTS[p].en} | ${PROJECTS[p].scaleEn} | ${PROJECTS[p].timeEn} |`)].join("\n");
  const rows = PROJECT_KEYS.map((p) => `| ${PROJECTS[p].short} | ${PROJECTS[p].scaleZh} | ${PROJECTS[p].timeZh} |`);
  return ["| 项目 | 一次试验的 token | 一次试验的时间 |", "|---|---|---|", ...rows].join("\n");
}

function render(src: string, lang: Lang = "zh", name = "zh/appendix/h-exercises.md"): string {
  const lines = src.split("\n");
  const out: string[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    out.push(line);
    if (/^::: \{\.table #tbl-app-h-basis/.test(line)) {
      let j = i + 1;
      while (j < lines.length && lines[j] !== ":::") j++;
      out.push(basisTable(lang), ":::");
      seen.add("basis");
      i = j;
      continue;
    }
    const v = /^## .*\{#sec-app-exercises-vol([12])[\s}]/.exec(line);
    if (v) {
      let j = i + 1;
      while (j < lines.length && !/^## /.test(lines[j])) j++;
      out.push("", volumeBody(Number(v[1]) as 1 | 2, lang), "");
      seen.add(`vol${v[1]}`);
      i = j - 1;
    }
  }
  for (const k of ["basis", "vol1", "vol2"]) if (!seen.has(k)) problems.push(`${name} has no place for ${k}`);
  return out.join("\n").replace(/\n+$/, "\n");
}

// The figure renders without the book's cross-references, so the chapters' labels,
// titles and pages are written here from the sources, and beside them what an English card
// says of an exercise: its title, and the scale and the token note of each way.
function indexModule(): string {
  const body = CHAPTERS.filter((c) => c.exercises.length).map((c) =>
    `  ${c.n}: { title: ${JSON.stringify(c.title)}, titleEn: ${JSON.stringify(titleEn(c.id))}, vol: ${c.vol}, href: "zh/${c.file.replace(/\.md$/, ".html")}" },`).join("\n");
  const cards = EXERCISES.map((e) => {
    const en = EXERCISES_EN[e.id];
    const words = (v: WayEn) => `{${[v.scale && ` scale: ${JSON.stringify(v.scale)}`, v.why && ` why: ${JSON.stringify(v.why)}`].filter(Boolean).join(",")} }`.replace("{ }", "{}");
    const ways = en && PROJECT_KEYS.filter((p) => en.entries[p]?.some((v) => v.scale || v.why)).map((p) => `${p}: [${en.entries[p].map(words).join(", ")}]`);
    return `  "${e.id}": { title: ${JSON.stringify(titleEn(e.id))}${ways?.length ? `, words: { ${ways.join(", ")} }` : ""} },`;
  }).join("\n");
  return `// Written by tools/app-h.ts from zh/book.yml and the chapters' headings: each chapter that has
// design exercises, its title in both languages, its volume and its page; and each exercise's
// English title, with the English scale and token note of its ways. Do not edit by hand.

import type { CostWords, Project } from "./app-h-exercises.ts";

export const CHAPTER_INDEX: Record<number, { title: string; titleEn: string; vol: 1 | 2; href: string }> = {
${body}
};

export const EXERCISE_EN: Record<string, { title: string; words?: Partial<Record<Project, CostWords[]>> }> = {
${cards}
};
`;
}

// --- Reference commands --------------------------------------------------------------------

function runRefs() {
  const jobs = EXERCISES.filter((e) => !only.length || only.includes(e.id)).flatMap((e) =>
    PROJECT_KEYS.flatMap((p) => e.entries[p].flatMap((w, k) => (w.refs ?? []).flatMap((r, i) => {
      const x: RefEn | undefined = EXERCISES_EN[e.id]?.entries[p][k].refs?.[i];
      if (argLang === "en" && !x) return [];
      return [{ where: `${e.id} ${p}`, cmd: argLang === "en" ? `${r.cmd} --lang en` : r.cmd, expect: (argLang === "en" && x!.expect) || r.expect }];
    }))));
  const cmds = [...new Set(jobs.map((j) => j.cmd))];
  const outDir = new URL(".cache/app-h-refs/", root);
  mkdirSync(outDir, { recursive: true });
  const py = spawnSync("python3", ["tools/program_output.py", "--outputs"], { cwd: root, input: cmds.join("\n"), encoding: "utf8", maxBuffer: 1 << 28 });
  if (py.status !== 0) throw new Error(`tools/program_output.py --outputs failed:\n${py.stderr}`);
  const outputs = new Map<string, string>(Object.entries(JSON.parse(py.stdout)));
  let miss = 0;
  for (const j of jobs) {
    const text = outputs.get(j.cmd)!;
    for (const x of j.expect) if (!text.includes(x)) { miss++; console.log(`MISS ${j.where}: «${x}» not in the output of ${j.cmd}`); }
  }
  const dump = cmds.map((c) => `$ ${c}\n${outputs.get(c)}`).join("\n");
  const name = `${only.length ? `${only[0]}-${only.length}-${process.pid}` : "all"}${argLang === "en" ? ".en" : ""}.txt`;
  writeFileSync(new URL(name, outDir), dump);
  console.log(`${cmds.length} commands, ${jobs.reduce((s, j) => s + j.expect.length, 0)} expected strings, ${miss} missing; outputs in .cache/app-h-refs/${name}`);
  if (miss) process.exitCode = 1;
}

// --- Main ----------------------------------------------------------------------------------

const src = readFileSync(file, "utf8");
const next = render(src);
const index = indexModule();
// The English page, or its prose while exercises without English remain. With the rows
// complete, `en` is what the page has to be.
const has = existsSync(fileEn);
const nameEn = has ? "en/appendix/h-exercises.md" : "docs/en/h-exercises.md";
const srcEn = has ? readFileSync(fileEn, "utf8") : existsSync(draftEn) ? readFileSync(draftEn, "utf8") : undefined;
let en: string | undefined;
if (withoutEn.length) {
  if (has) problems.push(`en/appendix/h-exercises.md exists, and these exercises have no English: ${withoutEn.join(" ")}`);
  else console.log(`en/appendix/h-exercises.md is not written yet: ${EXERCISES.length - withoutEn.length} of ${EXERCISES.length} exercises have English; without it: ${withoutEn.join(" ")}`);
  for (const [k, re] of [["basis", /^::: \{\.table #tbl-app-h-basis/m], ["vol1", /^## .*\{#sec-app-exercises-vol1/m], ["vol2", /^## .*\{#sec-app-exercises-vol2/m]] as const)
    if (srcEn && !re.test(srcEn)) problems.push(`${nameEn} has no place for ${k}`);
} else if (srcEn === undefined) problems.push("every exercise has English, and the page's prose is missing: docs/en/h-exercises.md");
else en = render(srcEn, "en", nameEn);

if (problems.length || (check && pending.length)) {
  console.error([...problems, ...pending].join("\n"));
  process.exit(1);
}
if (pending.length) console.error(`${pending.length} exercises have no row yet`);
if (print) {
  for (const id of only) console.log(exerciseBlock(byId.get(id)!, argLang) + "\n");
} else if (refs) {
  runRefs();
} else if (check) {
  const oldIndex = existsSync(indexFile) ? readFileSync(indexFile, "utf8") : "";
  if (next !== src) { console.error("zh/appendix/h-exercises.md differs from src/figures/lib/app-h-exercises.ts; run node tools/app-h.ts"); process.exit(1); }
  if (en !== undefined && (!has || en !== srcEn)) { console.error("en/appendix/h-exercises.md differs from the rows and their English; run node tools/app-h.ts"); process.exit(1); }
  if (index !== oldIndex) { console.error("src/figures/lib/app-h-index.ts is out of date; run node tools/app-h.ts"); process.exit(1); }
  console.log(`appendix H matches its rows: ${EXERCISES.length} exercises, ${EXERCISES.length * PROJECT_KEYS.length} project entries`);
} else {
  writeFileSync(file, next);
  writeFileSync(indexFile, index);
  if (en !== undefined) {
    writeFileSync(fileEn, en);
    if (!has) unlinkSync(draftEn);
  }
  console.log(`wrote ${EXERCISES.length} exercises, ${EXERCISES.reduce((s, e) => s + PROJECT_KEYS.reduce((t, p) => t + e.entries[p].length, 0), 0)} ways${en === undefined ? "" : ", in both languages"}`);
}
