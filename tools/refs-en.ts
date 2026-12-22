// The bibliography of the English edition. Entries of refs/*.bib that contain Chinese get a
// twin in refs/en.bib with the same key and "-en" after it; src/hooks.ts sends the citations
// of an English page to the twin. The words are in refs/en/words.tsv (refs/en/README.md).
//
//   node tools/refs-en.ts           write refs/en.bib
//   node tools/refs-en.ts --check   compare with the file; exit 1 if they differ
//
// Both stop at a clause, name or title without English, and when the English of an entry has
// other numbers than the Chinese.

import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";

const dir = new URL("../refs/", import.meta.url);
const out = new URL("en.bib", dir);
const HAN = /[\u3000-\u303f\u3400-\u9fff\uff00-\uffef]/;
const MONTHS = "January February March April May June July August September October November December".split(" ");
const problems: string[] = [];

const words: Record<string, Map<string, string>> = { author: new Map(), title: new Map(), howpublished: new Map(), clause: new Map() };
const used = new Set<string>();
readFileSync(new URL("en/words.tsv", dir), "utf8").trimEnd().split("\n").forEach((line, i) => {
  const [kind, zh, en] = line.split("\t");
  if (!words[kind] || !zh || !en) problems.push(`refs/en/words.tsv:${i + 1}: kind, Chinese and English expected`);
  else if (words[kind].has(zh)) problems.push(`refs/en/words.tsv:${i + 1}: ${zh} is listed twice`);
  else words[kind].set(zh, en);
});
const look = (kind: string, zh: string) => {
  const en = words[kind].get(zh);
  if (en) used.add(`${kind}\t${zh}`);
  return en;
};

const DATE = /(\d{4}) 年(?: (\d{1,2}) 月)?(?: (\d{1,2}) 日)?/g;
const date = (y: string, m?: string, d?: string) => (m ? `${MONTHS[+m - 1]} ${d ? `${d}, ` : ""}${y}` : y);
const names = (s: string) => {
  const n = s.split("、");
  return n.length < 3 ? n.join(" and ") : `${n.slice(0, -1).join(", ")}, and ${n.at(-1)}`;
};
// Clauses made by rule, after every date in them has become <D>.
const ACT = "查阅|访问|读取|下载|更新|发布|通过|生效|实施|施行|修订|批准|提出|公布|存档|译";
const ACTS: Record<string, string> = {
  查阅: "accessed", 访问: "accessed", 读取: "read", 下载: "downloaded", 更新: "updated", 发布: "released", 通过: "adopted", 生效: "in force from",
  实施: "in effect", 施行: "in effect", 修订: "revised", 批准: "approved", 提出: "proposed", 公布: "published", 存档: "archived", 译: "translated",
};
const ORDINAL: Record<string, string> = { 一: "1", 二: "2", 三: "3" };
const RULES: [RegExp, (...m: string[]) => string][] = [
  [new RegExp(`^<D>(${ACT})$`), (_, a) => `${ACTS[a]} <D>`],
  [/^(访问|更新)于 <D>$/, (_, a) => `${a === "访问" ? "accessed" : "updated"} <D>`],
  [/^(\d+) 月 (\d+) 日(更新|修复)$/, (_, m, d, a) => `${a === "更新" ? "updated" : "fixed"} ${MONTHS[+m - 1]} ${d}`],
  [/^第 (\d+) 版( <D>)?$/, (_, n, d) => `version ${n}${d ? ", <D>" : ""}`],
  [/^第([一二三])版( <D>)?$/, (_, n, d) => `version ${ORDINAL[n]}${d ? ", <D>" : ""}`],
  [/^(v\d+) 为 <D>$/, (_, v) => `${v}: <D>`],
  [/^(v\d+) 于 <D>发布$/, (_, v) => `${v} released <D>`],
  [/^<D>版$/, () => "version of <D>"],
  [/^征求意见至 <D>$/, () => "comments until <D>"],
  [/^第 (\d+)–(\d+) 页$/, (_, a, b) => `pp. ${a}–${b}`],
  [/^版本 (\S+)$/, (_, v) => `version ${v}`],
  [/^提交 (\w+)$/, (_, c) => `commit ${c}`],
  [/^(.+) 撰文$/, (_, n) => `by ${names(n)}`],
  [/^作者 (.+)$/, (_, n) => `by ${names(n)}`],
  [/^原题 “(.+)”$/, (_, t) => `original title "${t}"`],
];

const clause = (key: string, s: string): string => {
  if (!s) return s;
  const dates: string[] = [];
  const t = s.replace(DATE, (_, y, m, d) => { dates.push(date(y, m, d)); return "<D>"; });
  let en = look("clause", t);
  if (en === undefined && !HAN.test(t.replace(/<D>/g, ""))) en = t;
  if (en === undefined) for (const [re, f] of RULES) { const m = t.match(re); if (m) { en = f(...m); break; } }
  if (en === undefined || HAN.test(en)) { problems.push(`${key}: no English for the clause «${t}»`); return ""; }
  let i = 0;
  return en.replace(/<D(\d?)>/g, (_, n) => dates[n ? +n - 1 : i++]);
};
// 〔2023〕 and the like stay inside their clause: only the four separators divide.
const field = (key: string, s: string) =>
  s.split(/([，；（）])/).map((p, i) => (i % 2 ? { "，": ", ", "；": "; ", "（": " (", "）": ") " }[p]! : clause(key, p.trim())))
    .join("").replace(/\) (?=[,;)]|$)/g, ")").replace(/ {2,}/g, " ").trim();

// The numbers of a field, month names and Chinese ordinals counted as numbers.
const numbers = (s: string) => (s
  .replace(new RegExp(MONTHS.join("|"), "g"), (m) => ` ${MONTHS.indexOf(m) + 1} `).replace(/第([一二三])版/g, (_, n) => ` ${ORDINAL[n]} `)
  .replace(/\bNo\.|\bno\./g, " ").match(/\d+(?:\.\d+)*/g) ?? []).sort().join(" ");

const twins: string[] = [];
for (const f of readdirSync(dir).filter((n) => n.endsWith(".bib") && n !== "en.bib").sort()) {
  for (const [entry, type, key, body] of readFileSync(new URL(f, dir), "utf8").matchAll(/^@(\w+)\{([^,\s]+),\n([\s\S]*?)^\}/gm)) {
    if (!HAN.test(entry) && !/[“”‘’]/.test(entry)) continue;
    const lines = body.trimEnd().split("\n").map((line) => {
      const m = line.match(/^(\s*(\w+)\s*=\s*\{)(.*)(\},?)$/);
      if (!m) { if (HAN.test(line)) problems.push(`${key}: cannot read the line ${line.trim()}`); return line; }
      const [, open, name, value, close] = m;
      if (!HAN.test(value) && !/[“”‘’]/.test(value)) return line;
      let en: string | undefined;
      if (name === "author") {
        en = value.split(" and ").map((a) => { const zh = a.replace(/^\{|\}$/g, ""); return HAN.test(a) ? `{${look("author", zh) ?? (problems.push(`${key}: no English for the author «${zh}»`), "")}}` : a; }).join(" and ");
      } else if (name === "title") {
        en = look("title", key) ?? (HAN.test(value) ? undefined : value.replace(/[“”]/g, '"').replace(/[‘’]/g, "'"));
      } else en = look("howpublished", key) ?? field(key, value);
      if (en === undefined) { problems.push(`${key}: no English for the ${name} «${value}»`); en = ""; }
      if (name !== "author" && numbers(value) !== numbers(en)) problems.push(`${key}: ${name} has other numbers: «${value}» «${en}»`);
      return open + en + close;
    });
    twins.push(`@${type}{${key}-en,\n${lines.join("\n")}\n}\n`);
  }
}
for (const kind in words) for (const zh of words[kind].keys()) if (!used.has(`${kind}\t${zh}`)) problems.push(`refs/en/words.tsv: ${kind} ${zh} is used nowhere`);
if (problems.length) { console.error(problems.join("\n")); process.exit(1); }

const text = `% Written by tools/refs-en.ts from the entries of refs/*.bib that contain Chinese and refs/en/words.tsv.\n\n${twins.join("\n")}`;
if (process.argv.includes("--check")) {
  if (!existsSync(out) || readFileSync(out, "utf8") !== text) { console.error("refs/en.bib is out of date; run node tools/refs-en.ts"); process.exit(1); }
  console.log(`refs/en.bib: ${twins.length} entries, up to date`);
} else { writeFileSync(out, text); console.log(`refs/en.bib: ${twins.length} entries`); }
