// The words of the figures in both languages, side by side.
//
//   node tools/figure-text.ts c14-intervals c14-unit    their labels: key, Chinese, English
//   node tools/figure-text.ts --check [name …]          English labels with something to fix, by kind:
//                                                       Chinese, curly quotes, dashes, British spelling,
//                                                       day before month, words outside docs/en/TERMS.en.tsv
//
// Without names, --check goes through every module of src/figures/.

import { readdirSync } from "node:fs";

const dir = new URL("../src/figures/", import.meta.url);
const args = process.argv.slice(2);
const check = args.includes("--check");
const named = args.filter((a) => !a.startsWith("--"));
const all = readdirSync(dir).filter((n) => n.endsWith(".ts")).map((n) => n.slice(0, -3)).sort();
const names = named.length ? named : check ? all : [];

type Row = [figure: string, key: string, zh: string, en: string];
const rows: Row[] = [];
const pair = (fig: string, key: string, en: any, zh: any): void => {
  if (typeof en === "string" || typeof zh === "string") rows.push([fig, key, zh, en].map((x) => String(x ?? "").replace(/\s+/g, " ")) as Row);
  else if (en && zh && typeof zh === "object") for (const k of new Set([...Object.keys(zh), ...Object.keys(en)])) pair(fig, `${key}.${k}`, en[k], zh[k]);
};
const walk = (fig: string, key: string, v: any, depth = 0): void => {
  if (!v || typeof v !== "object" || depth > 9) return;
  if ("en" in v && "zh" in v) return pair(fig, key, v.en, v.zh);
  for (const k of Object.keys(v)) walk(fig, key ? `${key}.${k}` : k, v[k], depth + 1);
};
for (const n of names) {
  // A figure's file is named after its id, sometimes with the chapter's prefix left off.
  const m = (await import(new URL(`${n}.ts`, dir).href)).default;
  walk(n, "", { title: m.title, params: m.params, labels: m.labels, hint: m.hint, actions: m.actions });
}

const MONTH = "January|February|March|April|May|June|July|August|September|October|November|December";
const KINDS: [kind: string, re: RegExp][] = [
  ["Chinese characters or punctuation", /[\u3400-\u9fff\u3000-\u303f\uff00-\uffef]/],
  ["curly quotation marks", /[\u2018\u2019\u201c\u201d]/],
  ["em dash", /\u2014/],
  ["British spelling", /\b\w*(?:behaviour|colour|favour|labell(?:ed|ing)|modell(?:ed|ing)|cancell(?:ed|ing)|organis|randomis|summaris|normalis|optimis|recognis|judgement|catalogue|defence|licence|centre|analyse|grey\b|artefact|programme\b)\w*/i],
  ["day before month", new RegExp(`\\b\\d{1,2} (?:${MONTH})\\b`)],
  ["another word than the term table's", /long-running operations|\bfalse block and pass|\bset by hand\b|\billustrative\b|\bfalse blocks and misses\b/i],
];
if (!check) for (const r of rows) console.log(r.join("\t"));
else {
  let n = 0;
  for (const [kind, re] of KINDS) {
    const hit = rows.filter((r) => re.test(r[3]));
    n += hit.length;
    if (hit.length) console.log(`${kind}: ${hit.length} labels in ${new Set(hit.map((r) => r[0])).size} figures`);
    for (const [f, k, , en] of hit) console.log(`  ${f} ${k}: …${en.slice(Math.max(0, en.search(re) - 30), en.search(re) + 50)}…`);
  }
  console.log(`${rows.length} labels, ${n} to look at`);
  process.exit(n && named.length ? 1 : 0);
}
