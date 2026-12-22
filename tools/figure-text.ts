// The words of the figures in both languages, side by side.
//
//   node tools/figure-text.ts c14-intervals c14-unit    their labels: key, Chinese, English
//   node tools/figure-text.ts --check [name …]          English labels with something to fix, by kind:
//                                                       Chinese, curly quotes, dashes, British spelling,
//                                                       day before month, words outside docs/en/TERMS.en.tsv,
//                                                       Chinese put into the drawing by code, and (as
//                                                       a note, not a fault) text that may leave the drawing at the width of a phone (330) or the page (660)
//
// Without names, --check goes through every module of src/figures/.

import { readdirSync } from "node:fs";
import { measure } from "../src/figures/lib/cards.ts";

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
// Text drawn past an edge, by estimated width (measure() runs some 8% wide for English), in the first state and the snapshots. A text inside a
// moved group is not judged, so a figure that passes still has to be looked at.
const past: Row[] = [], drawn: Row[] = [];
const edges = (fig: string, m: any): void => {
  if (!m.render) return;
  const first = Object.fromEntries(Object.entries(m.params ?? {}).map(([k, v]: any) => [k, v.default]));
  const seen = new Set<string>();
  for (const p of [first, ...Object.values(m.snapshots ?? {}).map((s: any) => s(first))]) for (const w of [330, 660]) {
    const svg = String(m.render({ p, w, t: 0, uid: "x", lang: "en" }, "en")).replace(/<g [^>]*transform[\s\S]*?<\/g>/g, "");
    for (const [, words] of svg.matchAll(/<(?:text|tspan)[^>]*>([^<]*)</g))
      if (/[\u3000-\u303f\u3400-\u9fff\uff00-\uffef]/.test(words) && !seen.has(words)) { seen.add(words); drawn.push([fig, "drawn", "", words]); }
    for (const [, attrs, words] of svg.matchAll(/<text ([^>]*)>([^<]*)<\/text>/g)) {
      const at = (k: string) => new RegExp(`(?:^| )${k}="([^"]*)"`).exec(attrs)?.[1];
      if (at("transform") || seen.has(words)) continue;
      const wide = 0.92 * measure(words.replace(/&\w+;/g, "x"), Number(at("font-size") ?? 12)), x = Number(at("x") ?? 0);
      const left = at("text-anchor") === "middle" ? x - wide / 2 : at("text-anchor") === "end" ? x - wide : x;
      if (left < -2 || left + wide > w + 2) { seen.add(words); past.push([fig, `at width ${w}`, "", words]); }
    }
  }
};
for (const n of names) {
  // A figure's file is named after its id, sometimes with the chapter's prefix left off.
  const m = (await import(new URL(`${n}.ts`, dir).href)).default;
  walk(n, "", { title: m.title, params: m.params, labels: m.labels, hint: m.hint, actions: m.actions });
  if (check) edges(n, m);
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
  n += drawn.length;
  if (drawn.length) console.log(`Chinese characters or punctuation in the drawing: ${drawn.length} in ${new Set(drawn.map((r) => r[0])).size} figures`);
  for (const [f, k, , en] of drawn) console.log(`  ${f} ${k}: ${en}`);
  if (past.length) console.log(`may run past the edge, look at a screenshot: ${past.length} in ${new Set(past.map((r) => r[0])).size} figures`);
  for (const [f, k, , en] of past) console.log(`  ${f} ${k}: ${en}`);
  console.log(`${rows.length} labels, ${n} to look at`);
  process.exit(n && named.length ? 1 : 0);
}
