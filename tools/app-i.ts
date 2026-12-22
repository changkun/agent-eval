// Writes four tables of appendix I (zh/appendix/i-regulation.md, and en/ once that page
// exists) from the rows in src/figures/lib/app-i-rules.ts, which the filterable figure
// app-i-rules also draws, so the tables and the figure cannot disagree. Each row carries
// both languages. Each table is a block
// `::: {.table #tbl-app-i-<topic> ...}`; everything between that line and the closing
// `:::` is replaced. The prose and the other tables are not touched.
//
//   node tools/app-i.ts           rewrite the tables in place
//   node tools/app-i.ts --check   regenerate in memory and compare with the files; exit 1 if they differ

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { REGION_EN, REGIONS, RULES, enDay, zhDay, type Rule, type Topic } from "../src/figures/lib/app-i-rules.ts";

type Lang = "zh" | "en";
const PAGE = "appendix/i-regulation.md";
const check = process.argv.includes("--check");

const cell = (s: string) => s.replaceAll("|", "\\|");
const row = (cells: string[]) => `| ${cells.map(cell).join(" | ")} |`;
const table = (head: string[], rows: string[][]) => [row(head), `|${head.map(() => "---").join("|")}|`, ...rows.map(row)].join("\n");
const cites = (r: Rule) => (r.cite?.length ? ` [${r.cite.map((k) => "@" + k).join("; ")}]` : "");

// One row per region: each clause with its text and article, joined by semicolons. The
// text is named once; a later clause from the same text gives only the article.
const byRegion = (topic: Topic, lang: Lang) =>
  table(lang === "zh" ? ["地区", "文本里的条文"] : ["Jurisdiction", "Provisions of the texts"], REGIONS.map((g) => {
    const rs = RULES.filter((r) => r.topic === topic && r.region === g);
    if (!rs.length) throw new Error(`no ${topic} rows for ${g}`);
    const named = new Set<string>();
    const clauses = rs.map((r) => {
      const [law, art] = [r.law![lang], r.art?.[lang] ?? ""];
      const where = named.has(law) ? art : lang === "zh" ? law + art : [law, art].filter(Boolean).join(", ");
      named.add(law);
      return (lang === "zh" ? `${r.zh}（${where}）` : `${r.en} (${where})`) + cites(r);
    });
    return lang === "zh" ? [g, clauses.join("；")] : [REGION_EN[g], clauses.join("; ")];
  }));

// The dates in order.
const dates = (lang: Lang) => {
  const rs = RULES.filter((r) => r.topic === "dates");
  for (let i = 1; i < rs.length; i++) if (rs[i].date! < rs[i - 1].date!) throw new Error(`dates out of order at ${rs[i].date}`);
  return lang === "zh"
    ? table(["日期", "事项"], rs.map((r) => [zhDay(r.date!), `${r.zh}${cites(r)}`]))
    : table(["Date", "Event"], rs.map((r) => [enDay(r.date!), `${r.en}${cites(r)}`]));
};

for (const r of RULES) {
  if (r.topic === "dates" ? !r.date : !r.law) throw new Error(`row without ${r.topic === "dates" ? "date" : "text"}: ${r.zh}`);
  for (const en of [r.en, r.law?.en, r.art?.en]) if (en === "" || /[\u3000-\u303f\u3400-\u9fff\uff00-\uffef]/.test(en ?? "")) throw new Error(`row without English: ${r.zh}`);
}

const TABLES: Record<string, (lang: Lang) => string> = {
  "tbl-app-i-access": (lang) => byRegion("access", lang),
  "tbl-app-i-storage": (lang) => byRegion("storage", lang),
  "tbl-app-i-retention": (lang) => byRegion("retention", lang),
  "tbl-app-i-dates": dates,
};

let stale = 0;
for (const lang of ["zh", "en"] as const) {
  const file = new URL(`../${lang}/${PAGE}`, import.meta.url);
  if (lang === "en" && !existsSync(file)) { console.log(`en/${PAGE} is not written yet`); continue; }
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
    if (j === lines.length) throw new Error(`${lang}/${PAGE}: ${m[1]} has no closing :::`);
    out.push(TABLES[m[1]](lang), ":::");
    i = j;
  }
  const missing = Object.keys(TABLES).filter((k) => !seen.has(k));
  if (missing.length) throw new Error(`tables not in ${lang}/${PAGE}: ${missing.join(", ")}`);
  const next = out.join("\n");
  if (!check) {
    writeFileSync(file, next);
    console.log(`${lang}/${PAGE}: wrote ${seen.size} tables from ${RULES.length} rows`);
  } else if (next !== src) {
    console.error(`${lang}/${PAGE} differs from src/figures/lib/app-i-rules.ts; run node tools/app-i.ts`);
    stale++;
  } else console.log(`${lang}/${PAGE}: the tables match the rules`);
}
if (stale) process.exit(1);
