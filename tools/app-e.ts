// Writes the tables of appendix E (zh/appendix/e-frameworks.md) from the catalogue in
// src/figures/lib/app-e-tools.ts, so every table comes from the same rows. Each table in the appendix is a block `::: {.table #tbl-app-e-<name> ...}`;
// everything between that line and the closing `:::` is replaced. The prose around the
// tables is not touched.
//
//   node tools/app-e.ts           rewrite the tables in place
//   node tools/app-e.ts --check   regenerate in memory and compare with the file; exit 1 if they differ
//
// Both stop when a section a tool points to does not name the tool (see sectionMap).

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { bookSections } from "./lib/book-sections.ts";
import {
  FNS, FUNCTIONS, GROUPS, NOT_LISTED, TOOLS, openLicence, zhDate, type Fn, type Group, type Tool,
} from "../src/figures/lib/app-e-tools.ts";

const file = new URL("../zh/appendix/e-frameworks.md", import.meta.url);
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
  zhDate([row(head), `|${head.map(() => "---").join("|")}|`, ...rows.map(row)].join("\n"));

const cites = (t: Tool) => (t.cite.length ? ` [${t.cite.map((k) => "@" + k).join("; ")}]` : "");
const see = (t: Tool) => "见 " + t.sections.map((s) => `[@${s}]`).join("、");
const bench = (t: Tool) =>
  !t.benchmark ? "" : `${t.benchmark === true ? "基准一面" : t.benchmark.zh.replace(/[A-Za-z0-9]$/, "$& ")}见 [@sec-app-benchmarks]。`;
const what = (t: Tool) =>
  `${t.what.zh}${t.label ? `（\`${t.name}\`）` : ""}${cites(t)}。${bench(t)}${see(t)}`;
const source = (t: Tool) =>
  t.region === "本书" ? "本书：随书代码" : `${t.region}：${t.maintainer.zh}；${t.licence}；${t.status}`;
const inGroup = (g: Group) => TOOLS.filter((t) => t.groups.includes(g));
// The book's own files are paths, set as code. A long path takes a short label in the
// tables of a group, and the path follows the text beside it.
const nameOf = (t: Tool) => (t.region === "本书" ? `\`${t.name}\`` : t.name);
const nameIn = (t: Tool) => t.label ?? nameOf(t);

// The general table of a group: what each tool does, and where it comes from. A short
// cell does not wrap (src/hooks.ts), so the region goes with the maintainer, not the name.
const groupTable = (g: Group) =>
  table(
    ["工具", "做什么", "地区：维护方；许可证；状态"],
    inGroup(g).map((t) => [nameIn(t), what(t), source(t)]),
  );

const fnName = (id: string) => (id === "hal" ? "HAL（已存档）" : byId.get(id)!.name);
const fnTable = (a: [string, keyof (typeof FUNCTIONS)[number]], b: [string, keyof (typeof FUNCTIONS)[number]]) =>
  table(["框架", a[0], b[0]], FUNCTIONS.map((f) => [fnName(f.id), f[a[1]], f[b[1]]]));

// Where a row's maintainer, licence and status were read: each repository with its
// default branch and newest commit, the PyPI release, or the documentation page.
const recordCell = (t: Tool) => {
  const parts = (t.repo ?? []).map((r) => {
    const arch = r.archived ? `，${r.archived} 存档` : "";
    return `[\`${r.path}\`](https://github.com/${r.path})，\`${r.branch}\`，提交 \`${r.commit}\`（${r.date}${arch}）`;
  });
  if (t.pkg) parts.push(`PyPI [\`${t.pkg.name}\`](https://pypi.org/project/${t.pkg.name}/) ${t.pkg.version}${t.pkg.date ? `（${t.pkg.date}）` : ""}`);
  if (t.page) parts.push(`[${t.page.label}](${t.page.url})`);
  return parts.join("；");
};

// Rows per group, and per region within it; a tool in two groups counts in both.
const REGION_ORDER = ["中国", "欧洲", "北美", "国际", "未注明", "本书"] as const;
const countsTable = () => {
  const rows = (Object.keys(GROUPS) as Group[]).map((g) => {
    const ts = inGroup(g);
    const by = REGION_ORDER.map((r) => [r, ts.filter((t) => t.region === r).length] as const)
      .filter(([, n]) => n > 0)
      .map(([r, n]) => `${r} ${n}`)
      .join("，");
    return [GROUPS[g].zh, String(ts.length), by];
  });
  const total = REGION_ORDER.map((r) => [r, TOOLS.filter((t) => t.region === r).length] as const)
    .filter(([, n]) => n > 0)
    .map(([r, n]) => `${r} ${n}`)
    .join("，");
  rows.push(["全部（不重复计）", String(TOOLS.length), total]);
  return table(["类别", "条目", "按地区"], rows);
};

const TABLES: Record<string, () => string> = {
  "tbl-app-e-counts": countsTable,
  "tbl-app-e-framework": () => groupTable("framework"),
  "tbl-app-e-platform": () => groupTable("platform"),
  "tbl-app-e-fn-tasks": () => fnTable(["任务定义", "tasks"], ["评分器", "graders"]),
  "tbl-app-e-fn-stats": () => fnTable(["重复试验与种子", "repeats"], ["统计与区间", "stats"]),
  "tbl-app-e-fn-online": () => fnTable(["线上监控", "online"], ["重评已有轨迹", "regrade"]),
  "tbl-app-e-transcripts": () => groupTable("transcripts"),
  "tbl-app-e-transcripts-usage": () =>
    table(["工具", "怎样开始"], inGroup("transcripts").map((t) => [nameIn(t), t.usage ?? "文档未说明"])),
  "tbl-app-e-robot": () => groupTable("robot"),
  "tbl-app-e-china": () =>
    table(
      ["工具", "发布机构", "类别与章节"],
      TOOLS.filter((t) => t.region === "中国").map((t) => [
        t.name, t.maintainer.zh, `${GROUPS[t.groups[0]].zh}；${see(t)}`,
      ]),
    ),
  "tbl-app-e-execution": () => groupTable("execution"),
  "tbl-app-e-generation": () => groupTable("generation"),
  "tbl-app-e-analysis": () => groupTable("analysis"),
  "tbl-app-e-companion": () =>
    table(["代码", "做什么", "章节"], inGroup("companion").map((t) => [nameOf(t), t.what.zh, t.sections.map((s) => `[@${s}]`).join("、")])),
  "tbl-app-e-record": () =>
    table(
      ["工具", "仓库、分支与最近提交；发布版本或页面"],
      TOOLS.filter((t) => t.basis === "live" && !t.partOf).map((t) => [t.name, recordCell(t)]),
    ),
  // The figure's filters, for the reading without JavaScript: which rows carry each
  // recorded function, and which have an open licence.
  "tbl-app-e-functions": () =>
    table(
      ["筛选项", "条目"],
      [
        ...(Object.keys(FNS) as Fn[]).map((f) => [FNS[f].zh, TOOLS.filter((x) => (x.does ?? []).includes(f)).map(nameIn).join("、")]),
        ["开源许可证", TOOLS.filter(openLicence).map(nameIn).join("、")],
      ],
    ),
  "tbl-app-e-unlisted": () => table(["名称", "为什么不单列"], NOT_LISTED.map((n) => [n.names, n.why])),
};

const src = readFileSync(file, "utf8");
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
  out.push(gen(), ":::");
  i = j;
}
const missing = Object.keys(TABLES).filter((k) => !seen.has(k));
if (missing.length) throw new Error(`tables not in the appendix: ${missing.join(", ")}`);

const next = out.join("\n");

// The figure links each tool to the sections that discuss it, with the page and the label
// tools/lib/book-sections.ts computes from zh/book.yml and the chapters' headings.
const sectionMap = () => {
  const { all, text, outline } = bookSections(new URL("../", import.meta.url));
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
    for (const s of used) {
      const { href, label } = all.get(s)!;
      const html = readFileSync(new URL(href.split("#")[0], site), "utf8");
      const m = new RegExp(`id="${s}"[^>]*>(?:<span class="(?:sec|chapter)-num">([^<]*)</span>)?`).exec(html);
      if (!m) throw new Error(`${s} is not in ${href}`);
      const built = m[1] ? (m[1].startsWith("第") ? m[1] : `第 ${m[1]} 节`) : undefined;
      if (built && built.replace(/\s/g, " ") !== label && !label.startsWith("附录")) throw new Error(`${s}: built "${built}", computed "${label}"`);
    }
  }
  const body = used.map((s) => `  "${s}": { href: "${all.get(s)!.href}", label: "${all.get(s)!.label}" },`).join("\n");
  return `// Written by tools/app-e.ts from zh/book.yml and the chapters' headings: where each section
// the catalogue names lives, and the label the book prints for it. Do not edit by hand.

export const SECTIONS: Record<string, { href: string; label: string }> = {
${body}
};
`;
};
const sections = sectionMap();
const oldSections = existsSync(sectionsFile) ? readFileSync(sectionsFile, "utf8") : "";

if (check) {
  if (next !== src) {
    console.error("zh/appendix/e-frameworks.md differs from src/figures/lib/app-e-tools.ts; run node tools/app-e.ts");
    process.exit(1);
  }
  if (sections !== oldSections) {
    console.error("src/figures/lib/app-e-sections.ts is out of date; run node tools/app-e.ts");
    process.exit(1);
  }
  console.log("appendix E tables and section map match the catalogue");
} else {
  writeFileSync(file, next);
  writeFileSync(sectionsFile, sections);
  console.log(`wrote ${seen.size} tables, ${TOOLS.length} tools, ${sections.split("\n").filter((l) => l.startsWith("  \"")).length} sections`);
}
