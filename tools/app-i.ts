// Writes four tables of appendix I (zh/appendix/i-regulation.md) from the rows in
// src/figures/lib/app-i-rules.ts, which the filterable figure app-i-rules also draws, so
// the tables and the figure cannot disagree. Each table is a block
// `::: {.table #tbl-app-i-<topic> ...}`; everything between that line and the closing
// `:::` is replaced. The prose and the other tables are not touched.
//
//   node tools/app-i.ts           rewrite the tables in place
//   node tools/app-i.ts --check   regenerate in memory and compare with the file; exit 1 if they differ

import { readFileSync, writeFileSync } from "node:fs";
import { REGIONS, RULES, zhDay, type Rule, type Topic } from "../src/figures/lib/app-i-rules.ts";

const file = new URL("../zh/appendix/i-regulation.md", import.meta.url);
const check = process.argv.includes("--check");

const cell = (s: string) => s.replaceAll("|", "\\|");
const row = (cells: string[]) => `| ${cells.map(cell).join(" | ")} |`;
const table = (head: string[], rows: string[][]) => [row(head), `|${head.map(() => "---").join("|")}|`, ...rows.map(row)].join("\n");
const cites = (r: Rule) => (r.cite?.length ? ` [${r.cite.map((k) => "@" + k).join("; ")}]` : "");

// One row per region: each clause with its text and article, joined by semicolons. The
// text is named once; a later clause from the same text gives only the article.
const byRegion = (topic: Topic) =>
  table(["地区", "文本里的条文"], REGIONS.map((g) => {
    const rs = RULES.filter((r) => r.topic === topic && r.region === g);
    if (!rs.length) throw new Error(`no ${topic} rows for ${g}`);
    const named = new Set<string>();
    return [g, rs.map((r) => {
      const where = named.has(r.law!.zh) ? r.art!.zh : `${r.law!.zh}${r.art?.zh ?? ""}`;
      named.add(r.law!.zh);
      return `${r.zh}（${where}）${cites(r)}`;
    }).join("；")];
  }));

// The dates in order.
const dates = () => {
  const rs = RULES.filter((r) => r.topic === "dates");
  for (let i = 1; i < rs.length; i++) if (rs[i].date! < rs[i - 1].date!) throw new Error(`dates out of order at ${rs[i].date}`);
  return table(["日期", "事项"], rs.map((r) => [zhDay(r.date!), `${r.zh}${cites(r)}`]));
};

for (const r of RULES) {
  if (r.topic === "dates" ? !r.date : !r.law) throw new Error(`row without ${r.topic === "dates" ? "date" : "text"}: ${r.zh}`);
}

const TABLES: Record<string, () => string> = {
  "tbl-app-i-access": () => byRegion("access"),
  "tbl-app-i-storage": () => byRegion("storage"),
  "tbl-app-i-retention": () => byRegion("retention"),
  "tbl-app-i-dates": dates,
};

const src = readFileSync(file, "utf8");
const lines = src.split("\n");
const out: string[] = [];
const seen = new Set<string>();
for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  out.push(line);
  const m = /^::: \{\.table #(tbl-app-i-[\w-]+)/.exec(line);
  if (!m || !TABLES[m[1]]) continue;
  seen.add(m[1]);
  let j = i + 1;
  while (j < lines.length && lines[j] !== ":::") j++;
  if (j === lines.length) throw new Error(`${m[1]} has no closing :::`);
  out.push(TABLES[m[1]](), ":::");
  i = j;
}
const missing = Object.keys(TABLES).filter((k) => !seen.has(k));
if (missing.length) throw new Error(`tables not in the appendix: ${missing.join(", ")}`);
const next = out.join("\n");

if (check) {
  if (next !== src) {
    console.error("zh/appendix/i-regulation.md differs from src/figures/lib/app-i-rules.ts; run node tools/app-i.ts");
    process.exit(1);
  }
  console.log("appendix I tables match the rules");
} else {
  writeFileSync(file, next);
  console.log(`wrote ${seen.size} tables from ${RULES.length} rows`);
}
