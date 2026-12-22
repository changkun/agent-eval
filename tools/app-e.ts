// Writes the tables of appendix E (zh/appendix/e-frameworks.md, and en/ once that page
// exists) from the catalogue in src/figures/lib/app-e-tools.ts and its English in
// app-e-tools.en.ts, so every table comes from the same rows. Each table in the appendix is a block `::: {.table #tbl-app-e-<name> ...}`;
// everything between that line and the closing `:::` is replaced. The prose around the
// tables is not touched.
//
//   node tools/app-e.ts           rewrite the tables in place
//   node tools/app-e.ts --check   regenerate in memory and compare with the files; exit 1 if they differ
//
// Both stop when a section a tool points to does not name the tool (see sectionMap), and
// when an English string is missing, holds Chinese, or states other numbers.

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { bookSections, type Lang } from "./lib/book-sections.ts";
import {
  FNS, FUNCTIONS, GROUPS, NOT_LISTED, REGION_EN, TOOLS, openLicence, zhDate, type Fn, type Group, type Tool,
} from "../src/figures/lib/app-e-tools.ts";
import {
  FUNCTIONS_EN, NOT_DOCUMENTED, NOT_LISTED_EN, TOOLS_EN, labelEn, licenceEn, nameEn, pageEn, pairs, statusEn, usageEn,
} from "../src/figures/lib/app-e-tools.en.ts";
import { andList, enDates, faults } from "../src/figures/lib/english.ts";

const PAGE = "appendix/e-frameworks.md";
const sectionsFile = new URL("../src/figures/lib/app-e-sections.ts", import.meta.url);
const check = process.argv.includes("--check");

const byId = new Map(TOOLS.map((t) => [t.id, t]));
// Code in a cell that is a command, a command-line flag or a path of the book's own code
// breaks only at a space or after a slash, so a flag ("--project"), a subcommand
// ("evaluate-trajs") or a file name ("transcripts.py") stays on one line; the build keeps
// a span of class nb whole (src/styles/book-extra.css). Other code breaks where the
// book's stylesheet lets it.
const escHtml = (s: string) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const whole = (s: string) => s.replace(/`([^`]+)`/g, (m, c: string) =>
  /\s/.test(c) || /^--?[A-Za-z]/.test(c) || c.startsWith("code/")
    ? `<code>${c.split(/([ /])/).map((p) => (p.length > 1 ? `<span class="nb">${escHtml(p)}</span>` : escHtml(p))).join("")}</code>`
    : m);
const cell = (s: string) => whole(s).replaceAll("|", "\\|");
const row = (cells: string[]) => `| ${cells.map(cell).join(" | ")} |`;
const table = (head: string[], rows: string[][]) =>
  [row(head), `|${head.map(() => "---").join("|")}|`, ...rows.map(row)].join("\n");

// The English of every string is there and says the same numbers; no entry is left over.
const wrong = pairs(TOOLS).filter(([, zh]) => zh).flatMap(([id, zh, en]) => faults(zh, en).map((f) => `${id}: ${f}`));
for (const id of Object.keys(TOOLS_EN)) if (!byId.has(id)) wrong.push(`app-e-tools.en.ts: no tool ${id}`);
if (FUNCTIONS_EN.length !== FUNCTIONS.length || FUNCTIONS_EN.some((f, k) => f.id !== FUNCTIONS[k].id)) wrong.push("FUNCTIONS_EN does not follow FUNCTIONS");
if (NOT_LISTED_EN.length !== NOT_LISTED.length) wrong.push("NOT_LISTED_EN does not follow NOT_LISTED");
if (wrong.length) throw new Error(`English of appendix E:\n  ${wrong.join("\n  ")}`);

// The tables of one edition.
const tables = (lang: Lang): Record<string, () => string> => {
  const zh = lang === "zh";
  const sep = zh ? "、" : ", ";
  const semi = zh ? "；" : "; ";
  const cites = (t: Tool) => (t.cite.length ? ` [${t.cite.map((k) => "@" + k).join("; ")}]` : "");
  const secs = (t: Tool) => t.sections.map((s) => `[@${s}]`);
  const see = (t: Tool) => (zh ? "见 " + secs(t).join("、") : `see ${andList(secs(t))}`);
  const bench = (t: Tool) => {
    if (!t.benchmark) return "";
    if (zh) return `${t.benchmark === true ? "基准一面" : t.benchmark.zh.replace(/[A-Za-z0-9]$/, "$& ")}见 [@sec-app-benchmarks]。`;
    const s = `${t.benchmark === true ? "its benchmark side is" : t.benchmark.en} in [@sec-app-benchmarks]. `;
    return s[0].toUpperCase() + s.slice(1);
  };
  const what = (t: Tool) =>
    zh ? `${t.what.zh}${t.label ? `（\`${t.name}\`）` : ""}${cites(t)}。${bench(t)}${see(t)}`
      : `${t.what.en}${t.label ? ` (\`${t.name}\`)` : ""}${cites(t)}. ${bench(t)}See ${andList(secs(t))}`;
  const maintainer = (t: Tool) => (zh ? t.maintainer.zh : t.maintainer.en);
  const region = (r: Tool["region"]) => (zh ? r : REGION_EN[r]);
  const source = (t: Tool) =>
    t.region === "本书" ? (zh ? "本书：随书代码" : "This book: companion code")
      : zh ? `${t.region}：${t.maintainer.zh}；${t.licence}；${t.status}`
        : `${region(t.region)}: ${maintainer(t)}; ${licenceEn(t)}; ${statusEn(t)}`;
  const inGroup = (g: Group) => TOOLS.filter((t) => t.groups.includes(g));
  const group = (g: Group) => (zh ? GROUPS[g].zh : GROUPS[g].en);
  // The book's own files are paths, set as code. A long path takes a short label in the
  // tables of a group, and the path follows the text beside it.
  const title = (t: Tool) => (zh ? t.name : nameEn(t));
  const nameOf = (t: Tool) => (t.region === "本书" ? `\`${t.name}\`` : title(t));
  const nameIn = (t: Tool) => (zh ? t.label : labelEn(t)) ?? nameOf(t);

  // The general table of a group: what each tool does, and where it comes from. A short
  // cell does not wrap (src/hooks.ts), so the region goes with the maintainer, not the name.
  const groupTable = (g: Group) =>
    table(
      zh ? ["工具", "做什么", "地区：维护方；许可证；状态"] : ["Tool", "What it does", "Region: maintainer; license; status"],
      inGroup(g).map((t) => [nameIn(t), what(t), source(t)]),
    );

  const functions = zh ? FUNCTIONS : FUNCTIONS_EN;
  const fnName = (id: string) => (id === "hal" ? (zh ? "HAL（已存档）" : "HAL (archived)") : title(byId.get(id)!));
  type Column = [head: { zh: string; en: string }, key: keyof (typeof FUNCTIONS)[number]];
  const fnTable = (a: Column, b: Column) =>
    table([zh ? "框架" : "Framework", a[0][lang], b[0][lang]], functions.map((f) => [fnName(f.id), f[a[1]], f[b[1]]]));

  // Where a row's maintainer, licence and status were read: each repository with its
  // default branch and newest commit, the PyPI release, or the documentation page.
  const recordCell = (t: Tool) => {
    const parts = (t.repo ?? []).map((r) => {
      const arch = !r.archived ? "" : zh ? `，${r.archived} 存档` : `, archived ${r.archived}`;
      const link = `[\`${r.path}\`](https://github.com/${r.path})`;
      return zh ? `${link}，\`${r.branch}\`，提交 \`${r.commit}\`（${r.date}${arch}）` : `${link}, \`${r.branch}\`, commit \`${r.commit}\` (${r.date}${arch})`;
    });
    if (t.pkg) parts.push(`PyPI [\`${t.pkg.name}\`](https://pypi.org/project/${t.pkg.name}/) ${t.pkg.version}${t.pkg.date ? (zh ? `（${t.pkg.date}）` : ` (${t.pkg.date})`) : ""}`);
    if (t.page) parts.push(`[${zh ? t.page.label : pageEn(t)}](${t.page.url})`);
    return parts.join(semi);
};

// Rows per group, and per region within it; a tool in two groups counts in both.
const REGION_ORDER = ["中国", "欧洲", "北美", "国际", "未注明", "本书"] as const;
const byRegion = (ts: Tool[]) => REGION_ORDER.map((r) => [r, ts.filter((t) => t.region === r).length] as const)
  .filter(([, n]) => n > 0)
  .map(([r, n]) => `${region(r)} ${n}`)
  .join(zh ? "，" : ", ");
const countsTable = () => {
  const rows = (Object.keys(GROUPS) as Group[]).map((g) => {
    const ts = inGroup(g);
    return [group(g), String(ts.length), byRegion(ts)];
  });
  rows.push([zh ? "全部（不重复计）" : "All (each counted once)", String(TOOLS.length), byRegion(TOOLS)]);
  return table(zh ? ["类别", "条目", "按地区"] : ["Group", "Entries", "By region"], rows);
};

return {
  "tbl-app-e-counts": countsTable,
  "tbl-app-e-framework": () => groupTable("framework"),
  "tbl-app-e-platform": () => groupTable("platform"),
  "tbl-app-e-fn-tasks": () => fnTable([{ zh: "任务定义", en: "Task definition" }, "tasks"], [{ zh: "评分器", en: "Graders" }, "graders"]),
  "tbl-app-e-fn-stats": () => fnTable([{ zh: "重复试验与种子", en: "Repeated trials and seeds" }, "repeats"], [{ zh: "统计与区间", en: "Statistics and intervals" }, "stats"]),
  "tbl-app-e-fn-online": () => fnTable([{ zh: "线上监控", en: "Production monitoring" }, "online"], [{ zh: "重评已有轨迹", en: "Regrading existing transcripts" }, "regrade"]),
  "tbl-app-e-transcripts": () => groupTable("transcripts"),
  "tbl-app-e-transcripts-usage": () =>
    table(zh ? ["工具", "怎样开始"] : ["Tool", "How to start"], inGroup("transcripts").map((t) => [nameIn(t), (zh ? t.usage : usageEn(t)) ?? (zh ? "文档未说明" : NOT_DOCUMENTED)])),
  "tbl-app-e-robot": () => groupTable("robot"),
  "tbl-app-e-china": () =>
    table(
      zh ? ["工具", "发布机构", "类别与章节"] : ["Tool", "Released by", "Group and sections"],
      TOOLS.filter((t) => t.region === "中国").map((t) => [
        title(t), maintainer(t), `${group(t.groups[0])}${semi}${see(t)}`,
      ]),
    ),
  "tbl-app-e-execution": () => groupTable("execution"),
  "tbl-app-e-generation": () => groupTable("generation"),
  "tbl-app-e-analysis": () => groupTable("analysis"),
  "tbl-app-e-companion": () =>
    table(zh ? ["代码", "做什么", "章节"] : ["Code", "What it does", "Sections"],
      inGroup("companion").map((t) => [nameOf(t), zh ? t.what.zh : t.what.en, secs(t).join(sep)])),
  "tbl-app-e-record": () =>
    table(
      zh ? ["工具", "仓库、分支与最近提交；发布版本或页面"] : ["Tool", "Repository, branch, and latest commit; released version or page"],
      TOOLS.filter((t) => t.basis === "live" && !t.partOf).map((t) => [title(t), recordCell(t)]),
    ),
  // The figure's filters, for the reading without JavaScript: which rows carry each
  // recorded function, and which have an open licence.
  "tbl-app-e-functions": () =>
    table(
      zh ? ["筛选项", "条目"] : ["Filter", "Entries"],
      [
        ...(Object.keys(FNS) as Fn[]).map((f) => [zh ? FNS[f].zh : FNS[f].en, TOOLS.filter((x) => (x.does ?? []).includes(f)).map(nameIn).join(sep)]),
        [zh ? "开源许可证" : "Open license", TOOLS.filter(openLicence).map(nameIn).join(sep)],
      ],
    ),
  "tbl-app-e-unlisted": () => table(zh ? ["名称", "为什么不单列"] : ["Name", "Why it is not listed separately"], (zh ? NOT_LISTED : NOT_LISTED_EN).map((n) => [n.names, n.why])),
};
};

// A page with its tables written anew; dates are printed the way of its language.
const fillPage = (src: string, lang: Lang) => {
  const TABLES = tables(lang);
  const dates = lang === "zh" ? zhDate : enDates;
  const lines = src.split("\n");
  const out: string[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    out.push(line);
    const m = /^::: \{\.table #(tbl-app-e-[\w-]+)/.exec(line);
    if (!m) continue;
    const gen = TABLES[m[1]];
    if (!gen) throw new Error(`no generator for ${m[1]}`);
    seen.add(m[1]);
    let j = i + 1;
    while (j < lines.length && lines[j] !== ":::") j++;
    if (j === lines.length) throw new Error(`${m[1]} has no closing :::`);
    out.push(dates(gen()), ":::");
    i = j;
  }
  const missing = Object.keys(TABLES).filter((k) => !seen.has(k));
  if (missing.length) throw new Error(`tables not in ${lang}/${PAGE}: ${missing.join(", ")}`);
  return out.join("\n");
};

const pages = (["zh", "en"] as const).map((lang) => ({ lang, file: new URL(`../${lang}/${PAGE}`, import.meta.url) }))
  .filter(({ lang, file }) => lang === "zh" || existsSync(file) || (console.log(`en/${PAGE} is not written yet`), false))
  .map(({ lang, file }) => {
    const src = readFileSync(file, "utf8");
    return { lang, file, src, next: fillPage(src, lang) };
  });

// The figure links each tool to the sections that discuss it, with the page and the label
// tools/lib/book-sections.ts computes from zh/book.yml and the chapters' headings.
const sectionMap = () => {
  const root = new URL("../", import.meta.url);
  const { all, text, outline } = bookSections(root);
  const english = bookSections(root, "en").all;
  // The figure's cards also point to appendix D where a project has a row there.
  const used = [...new Set([
    ...TOOLS.flatMap((tool) => tool.sections),
    ...(TOOLS.some((tool) => tool.benchmark) ? ["sec-app-benchmarks"] : []),
  ])].sort();
  const lost = used.filter((s) => !all.has(s));
  if (lost.length) throw new Error(`sections not found as # or ## headings: ${lost.join(", ")}`);
  // Each section a tool points to names it: by the tool's name, its label, one of its
  // shorter names or one of its cite keys, as a whole word ("MAST" is not "master").
  // Sections of a page still in outline are left out until their text arrives.
  const re = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const names = (t: Tool, body: string) =>
    [t.name, t.label, ...(t.aka ?? [])].some((n) => n && new RegExp(`(?<![A-Za-z])${re(n)}(?![A-Za-z])`).test(body))
    || t.cite.some((key) => new RegExp(`@${re(key)}(?![\\w:-])`).test(body));
  const silent = TOOLS.flatMap((t) => t.sections
    .filter((s) => !outline.has(s) && !names(t, text.get(s)!.join("\n")))
    .map((s) => `${t.id} -> ${s}`));
  if (silent.length) throw new Error(`sections that do not name the tool pointing to them:\n  ${silent.join("\n  ")}`);
  // Against the built site, when there is one: the label the engine printed.
  const site = new URL("../_site/", import.meta.url);
  if (existsSync(site)) {
    for (const [s, { href, label }] of [all, english].flatMap((m) => used.map((s) => [s, m.get(s)!] as const))) {
      const html = readFileSync(new URL(href.split("#")[0], site), "utf8");
      const m = new RegExp(`id="${s}"[^>]*>(?:<span class="(?:sec|chapter)-num">([^<]*)</span>)?`).exec(html);
      if (!m) throw new Error(`${s} is not in ${href}`);
      const built = m[1] ? (/^(第|附录|Chapter|Appendix)/.test(m[1]) ? m[1] : href.startsWith("zh/") ? `第 ${m[1]} 节` : `Section ${m[1]}`) : undefined;
      if (built && built.replace(/\s/g, " ") !== label && !label.startsWith("附录")) throw new Error(`${s}: built "${built}", computed "${label}"`);
    }
  }
  const body = (m: typeof all) => used.map((s) => `  "${s}": { href: "${m.get(s)!.href}", label: "${m.get(s)!.label}" },`).join("\n");
  return `// Written by tools/app-e.ts from zh/book.yml and the chapters' headings: where each section
// the catalogue names lives, and the label the book prints for it. Do not edit by hand.

export const SECTIONS: Record<string, { href: string; label: string }> = {
${body(all)}
};

export const SECTIONS_EN: typeof SECTIONS = {
${body(english)}
};
`;
};
const sections = sectionMap();
const oldSections = existsSync(sectionsFile) ? readFileSync(sectionsFile, "utf8") : "";

if (check) {
  for (const { lang, src, next } of pages) if (next !== src) {
    console.error(`${lang}/${PAGE} differs from src/figures/lib/app-e-tools.ts and its English; run node tools/app-e.ts`);
    process.exit(1);
  }
  if (sections !== oldSections) {
    console.error("src/figures/lib/app-e-sections.ts is out of date; run node tools/app-e.ts");
    process.exit(1);
  }
  console.log("appendix E tables and section map match the catalogue");
} else {
  for (const { file, next } of pages) writeFileSync(file, next);
  writeFileSync(sectionsFile, sections);
  console.log(`wrote the tables of ${pages.map((p) => p.lang).join(" and ")}, ${TOOLS.length} tools, ${sections.split("\n").filter((l) => l.startsWith("  \"")).length / 2} sections`);
}
