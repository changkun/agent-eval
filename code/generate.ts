// Writes the companion trial dataset to data/: for each project trials.csv, tasks.csv,
// systems.csv and truth.json, and for the long-running business agent daily.csv. The data
// is a seeded simulation (src/figures/lib/dataset.ts), not runs of real agents; the same
// module draws the book's figures, so the files and the figures agree. It also writes
// chapter 19's constructed transcripts (src/figures/lib/transcripts.ts) to
// data/transcripts/: one JSONL file of transcripts per project, the reader's annotations
// apart from them, and an example coding sheet, with the same files in English
// (src/figures/lib/transcripts.en.ts) under data/transcripts/en/; and chapter 38's simulated online sessions
// (src/figures/lib/online.ts) to data/online/.
//
//   node code/generate.ts           write data/<project>/*
//   node code/generate.ts --check   regenerate in memory and compare with data/ byte for byte

import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { dataset, PROJECTS } from "../src/figures/lib/dataset.ts";
import { EXAMPLE_CODES, PROJECT_ORDER, TRANSCRIPTS } from "../src/figures/lib/transcripts.ts";
import { englishCodes, englishTranscript } from "../src/figures/lib/transcripts.en.ts";
import { online } from "../src/figures/lib/online.ts";

const root = new URL("../data/", import.meta.url);
const check = process.argv.includes("--check");

// One header line, one line per row; an empty field is a missing value.
function csv(t: { columns: readonly string[]; rows: readonly object[] }): string {
  const cell = (v: unknown): string => {
    if (v === null || v === undefined) return "";
    const s = String(v);
    return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
  };
  const lines = [t.columns.join(",")];
  for (const r of t.rows) lines.push(t.columns.map((c) => cell((r as Record<string, unknown>)[c])).join(","));
  return lines.join("\n") + "\n";
}

let differ = 0;
// Write the files into data/<sub>/, or under --check compare them with what is there.
function emit(sub: string, files: [string, string][]): void {
  const dir = new URL(`${sub}/`, root);
  if (!check) mkdirSync(dir, { recursive: true });
  for (const [name, text] of files) {
    const url = new URL(name, dir);
    if (check) {
      const same = existsSync(url) && readFileSync(url, "utf8") === text;
      if (!same) { differ++; console.log(`differs: data/${sub}/${name}`); }
    } else writeFileSync(url, text);
  }
}

for (const p of PROJECTS) {
  const t0 = performance.now();
  const d = dataset(p);
  const ms = performance.now() - t0;
  const files: [string, string][] = [
    ["systems.csv", csv(d.systems)],
    ["tasks.csv", csv(d.tasks)],
    ["trials.csv", csv(d.trials)],
    ["truth.json", JSON.stringify(d.truth, null, 2) + "\n"],
  ];
  if (d.daily) files.push(["daily.csv", csv(d.daily)]);
  emit(p, files);
  console.log(`${p.padEnd(10)} ${String(d.trials.rows.length).padStart(5)} trials  generated in ${ms.toFixed(1)} ms`);
}
// The transcripts: the record of each trial in one file per project, the reader's key in
// another, so the transcripts can be coded blind and compared afterwards.
const lines = (xs: object[]) => xs.map((x) => JSON.stringify(x)).join("\n") + "\n";
for (const [dir, all, codes] of [
  ["transcripts", TRANSCRIPTS, EXAMPLE_CODES],
  ["transcripts/en", TRANSCRIPTS.map(englishTranscript), EXAMPLE_CODES.map(englishCodes)],
] as const) {
  emit(dir, [
    ...PROJECT_ORDER.map((p): [string, string] => [`${p}.jsonl`, lines(all.filter((a) => a.t.project === p).map((a) => a.t))]),
    ["annotations.jsonl", lines(all.map((a) => a.key))],
    ["codes-example.csv", csv({ columns: ["id", "task", "stratum", "reader", "attribution", "code", "measurement", "first_error", "note"], rows: codes })],
  ]);
}
console.log(`transcripts ${String(TRANSCRIPTS.length).padStart(5)} constructed, ${EXAMPLE_CODES.length} rows in the example coding sheet`);

// Chapter 38's online experiments: simulated users with the travel project's agent.
{
  const t0 = performance.now();
  const o = online();
  const ms = performance.now() - t0;
  emit("online", [
    ["configs.csv", csv(o.configs)],
    ["screening.csv", csv(o.screening)],
    ["sessions.csv", csv(o.sessions)],
    ["truth.json", JSON.stringify(o.truth, null, 2) + "\n"],
  ]);
  console.log(`online     ${String(o.sessions.rows.length).padStart(5)} A/B sessions, ${o.screening.rows.length} screening sessions  generated in ${ms.toFixed(1)} ms`);
}

if (check) {
  console.log(differ ? `${differ} file(s) differ` : "data/ matches the generator byte for byte");
  process.exit(differ ? 1 : 0);
}
