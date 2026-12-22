// How fast published benchmarks reach a high score, and why the recent ones cannot show
// long times yet. Real data: Epoch AI's benchmark data (https://epoch.ai/benchmarks,
// benchmark_data.zip downloaded on 16 December 2026), licensed CC BY 4.0 with credit to
// Epoch AI; results Epoch collected from outside projects keep their own licences. Only
// derived facts are copied below: for each benchmark its release date
// (benchmark_metadata.csv), the date of its last result, the number of dated results, its
// best result, and the first model (by model release date) whose score reached 70%, 80%
// and 90%, with that score, as [date, share, model]. Model names are written as Epoch's
// files give them. SWE-bench Verified is Epoch's own runs (swe_bench_verified.csv,
// mean_score); Humanity's Last Exam is hle_external.csv (Accuracy).
//
// Which benchmarks: those with their own score file, scores between 0 and 1 after Epoch's
// scale (mostly success shares; DeepResearch Bench and GDPval score other things),
// Epoch's score ceiling at least 0.9, a random baseline under 0.5, at least 10 dated
// results, at least one result after release, and at least 3 results dated no later than
// 12 months after release. The last rule drops benchmarks whose record begins years after
// release (LAMBADA, TriviaQA, ARC AI2, OpenBookQA, HellaSwag, ANLI, ARC-AGI, MMLU,
// MATH Level 5): their apparent times would measure when Epoch's record starts. Terminal
// Bench is left out because its file holds Terminal-Bench 2.0 leaderboard rows under 1.0's
// release date; METR Time Horizons because its headline result is a time and its score
// column averages over task suites of different versions. 41 benchmarks remain.
//
// The time to a threshold is counted from the benchmark's release date to the release date
// of the first model in the record that reached it. A benchmark that has not reached it is
// censored at its last result (an open ring with an arrow: at least this long). A benchmark
// some model had already reached before its release (the model was evaluated later) gets
// no time and is drawn as a cross on the zero line. The Kaplan-Meier estimate is given
// twice: over the reached and censored ones only, and with the ones reached before release
// counted as reached at 0 months. Each median and share reached within 12 months carries a
// percentile bootstrap 95% interval over benchmarks (2,000 resamples, seeded). The dashed
// line is the longest time a benchmark released on a given date could show by 16 December
// 2026, the day the data were read: nothing can lie above it.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis, titledLeft } from "bookkit/figures/lib/axis.ts";
import { frame, hitArea, legend } from "bookkit/figures/lib/plot.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { rng } from "bookkit/figures/lib/random.ts";
import { el, g, linePath, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { enDay } from "./lib/english.ts";
import { R } from "./lib/roles.ts";
import { numWidth, readoutNum } from "./lib/intervals.ts";

type Hit = [string, number, string] | null;
type Row = [string, string, string, number, [string, number, string], [Hit, Hit, Hit]];
// [name, released, last result, dated results, best [date, share, model], first to reach [70%, 80%, 90%]]
const DATA: Row[] = [
  ["GSM8K", "2021-10-27", "2024-11-29", 162, ["2024-06-17",0.945,"DeepSeek-Coder-V2-Instruct"], [["2022-11-28",0.782,"text-davinci-003"],["2023-03-14",0.92,"gpt-4-0314"],["2023-03-14",0.92,"gpt-4-0314"]]],
  ["BBH", "2022-10-17", "2024-12-26", 88, ["2024-05-14",0.892,"gemini-1.5-pro-001"], [["2023-06-13",0.7512,"gpt-4-0613"],["2024-02-15",0.84,"gemini-1.5-pro-001-feb24"],null]],
  ["GPQA Diamond", "2023-11-20", "2026-12-11", 354, ["2026-11-17",0.9684,"gpt-6.2-astra_max"], [["2024-12-17",0.7424,"o1-2024-12-17_low"],["2025-03-25",0.8384,"gemini-2.5-pro-exp-03-25"],["2025-11-18",0.9261,"gemini-3-pro-preview"]]],
  ["OSWorld", "2024-04-11", "2026-02-17", 20, ["2026-02-17",0.721,"claude-sonnet-4-6"], [["2026-02-17",0.721,"claude-sonnet-4-6"],null,null]],
  ["SWE-bench Verified", "2024-08-13", "2026-06-16", 35, ["2026-04-16",0.8347,"claude-opus-4-7_max"], [["2025-05-22",0.7066,"claude-opus-4-20250514"],["2026-04-16",0.8347,"claude-opus-4-7_max"],null]],
  ["Cybench", "2024-08-15", "2026-02-05", 22, ["2026-02-05",0.93,"claude-opus-4-6_unknown"], [["2025-11-24",0.82,"claude-opus-4-5-20251101_unknown"],["2025-11-24",0.82,"claude-opus-4-5-20251101_unknown"],["2026-02-05",0.93,"claude-opus-4-6_unknown"]]],
  ["SimpleBench", "2024-10-31", "2026-11-18", 130, ["2026-11-09",0.949,"claude-fable-5-2_unknown"], [["2025-11-18",0.764,"gemini-3-pro-preview"],["2026-06-09",0.819,"claude-fable-5_max"],["2026-10-13",0.917,"gemini-4-argon_unknown"]]],
  ["BALROG", "2024-11-20", "2026-09-03", 41, ["2026-09-03",0.683,"gpt-6-astra_max"], [null,null,null]],
  ["The Agent Company", "2024-12-18", "2025-09-29", 16, ["2025-09-29",0.429,"DeepSeek-V3.2-Exp"], [null,null,null]],
  ["OTIS Mock AIME", "2024-12-19", "2026-12-11", 332, ["2026-04-23",1.0,"gpt-5.5-pre-release_xhigh"], [["2024-12-17",0.7333,"o1-2024-12-17_high"],["2025-04-16",0.8167,"o4-mini-2025-04-16_high"],["2025-08-07",0.9139,"gpt-5-2025-08-07_high"]]],
  ["Aider Polyglot", "2024-12-21", "2025-12-01", 72, ["2025-08-07",0.88,"gpt-5-2025-08-07_high"], [["2025-03-25",0.729,"gemini-2.5-pro-exp-03-25"],["2025-04-16",0.813,"o3-2025-04-16_high"],null]],
  ["WeirdML", "2025-01-16", "2026-09-03", 171, ["2026-09-03",0.9357,"gpt-6-astra_promax"], [["2025-12-11",0.7219,"gpt-5.2-2025-12-11_xhigh"],["2026-04-23",0.839,"gpt-5.5_high"],["2026-06-09",0.9194,"claude-fable-5_max"]]],
  ["Humanity's Last Exam", "2025-01-23", "2026-10-07", 56, ["2026-09-03",0.548,"gpt-6-astra_unknown"], [null,null,null]],
  ["VPCT", "2025-01-30", "2025-12-17", 38, ["2025-11-18",0.91,"gemini-3-pro-preview"], [["2025-11-18",0.91,"gemini-3-pro-preview"],["2025-11-18",0.91,"gemini-3-pro-preview"],["2025-11-18",0.91,"gemini-3-pro-preview"]]],
  ["Fiction.LiveBench", "2025-02-21", "2026-01-27", 61, ["2025-06-10",0.972,"o3-pro-2025-06-10_medium"], [["2024-12-17",0.833,"o1-2024-12-17_medium"],["2024-12-17",0.833,"o1-2024-12-17_medium"],["2025-06-05",0.917,"gemini-2.5-pro-preview-06-05"]]],
  ["GeoBench", "2025-03-01", "2026-09-21", 51, ["2026-06-09",0.89,"claude-fable-5_high"], [["2024-09-24",0.76,"gemini-1.5-flash-002"],["2024-12-17",0.8,"o1-2024-12-17_medium"],null]],
  ["ARC-AGI-2", "2025-03-24", "2026-11-20", 317, ["2026-11-17",0.9583,"gpt-6.2-astra_max"], [["2026-02-12",0.8458,"gemini-3-deep-think-preview"],["2026-02-12",0.8458,"gemini-3-deep-think-preview"],["2026-07-09",0.9,"gpt-5.6-sol_xhigh"]]],
  ["GSO", "2025-05-29", "2026-09-03", 42, ["2026-09-01",0.8824,"claude-fable-5-1_unknown"], [["2026-06-09",0.7843,"claude-fable-5_unknown"],["2026-09-01",0.8824,"claude-fable-5-1_unknown"],null]],
  ["DeepResearch Bench", "2025-06-13", "2026-05-28", 41, ["2026-02-05",0.553,"claude-opus-4-6_high"], [null,null,null]],
  ["SimpleQA Verified", "2025-09-09", "2026-12-11", 119, ["2026-11-09",0.94,"claude-fable-5-2_max"], [["2026-02-19",0.735,"gemini-3.1-pro-preview_high"],["2026-11-09",0.94,"claude-fable-5-2_max"],["2026-11-09",0.94,"claude-fable-5-2_max"]]],
  ["GDPval", "2025-09-25", "2025-12-11", 11, ["2025-12-11",0.497,"gpt-5.2-2025-12-11_none"], [null,null,null]],
  ["Remote Labor Index", "2025-10-29", "2026-11-10", 21, ["2026-11-09",0.4125,"claude-fable-5-2_unknown"], [null,null,null]],
  ["Chess Puzzles", "2025-12-10", "2026-12-11", 182, ["2026-12-11",0.85,"gpt-6.3-astra_max"], [["2026-09-03",0.74,"gpt-6-astra_max"],["2026-11-18",0.83,"gemini-4-neon_xhigh"],null]],
  ["APEX-Agents", "2026-01-21", "2026-12-11", 73, ["2026-11-10",0.842,"gemini-4-carbon_unknown"], [["2026-09-21",0.7,"grok-4.7_unknown"],["2026-10-13",0.824,"gemini-4-argon_unknown"],null]],
  ["ProofBench", "2026-01-30", "2026-11-09", 83, ["2026-09-01",1.0,"claude-fable-5-1_max"], [["2026-06-09",0.95,"claude-fable-5_max"],["2026-06-09",0.95,"claude-fable-5_max"],["2026-06-09",0.95,"claude-fable-5_max"]]],
  ["CL-bench", "2026-02-03", "2026-03-31", 22, ["2026-03-05",0.279,"gpt-5.4-2026-03-05_xhigh"], [null,null,null]],
  ["PostTrainBench", "2026-03-11", "2026-11-18", 25, ["2026-09-01",0.4465,"claude-fable-5-1_max"], [null,null,null]],
  ["FrontierCode", "2026-06-08", "2026-10-13", 46, ["2026-09-22",0.5464,"claude-opus-5-5_medium"], [null,null,null]],
  ["FrontierMath Tiers 1-3 v2", "2026-06-12", "2026-12-11", 137, ["2026-11-09",0.9509,"claude-fable-5-2_max"], [["2025-12-11",0.74,"gpt-5.2-pro-2025-12-11_xhigh"],["2026-03-05",0.8246,"gpt-5.4-pro-2026-03-05_xhigh"],["2026-09-01",0.9018,"claude-fable-5-1_max"]]],
  ["FrontierMath Tier 4 v2", "2026-06-12", "2026-12-11", 94, ["2026-09-29",1.0,"gpt-6.1-sol_max"], [["2026-04-23",0.725,"gpt-5.5_xhigh"],["2026-06-09",0.902,"claude-fable-5_max"],["2026-06-09",0.902,"claude-fable-5_max"]]],
  ["Surface Evolver Bench", "2026-06-19", "2026-10-06", 29, ["2026-06-09",0.95,"claude-fable-5_high"], [["2026-04-23",0.8125,"gpt-5.5_medium"],["2026-04-23",0.8125,"gpt-5.5_medium"],["2026-06-09",0.95,"claude-fable-5_high"]]],
  ["MirrorCode", "2026-06-26", "2026-11-18", 54, ["2026-11-09",0.9889,"claude-fable-5-2_max"], [["2026-06-09",0.7,"claude-fable-5_max"],["2026-07-24",0.8778,"claude-opus-5_max"],["2026-09-01",0.9333,"claude-fable-5-1_max"]]],
  ["OSWorld 2.0", "2026-06-26", "2026-07-24", 16, ["2026-07-24",0.3143,"claude-opus-5_max"], [null,null,null]],
  ["Earthborne Rangers (EBR-bench)", "2026-07-01", "2026-12-11", 40, ["2026-12-11",1.0,"gpt-6.3-astra_max"], [["2026-09-03",0.7619,"gpt-6-astra_max"],["2026-11-09",0.9048,"claude-fable-5-2_max"],["2026-11-09",0.9048,"claude-fable-5-2_max"]]],
  ["Mystery Game Puzzles", "2026-07-30", "2026-12-11", 162, ["2026-12-11",0.97,"gpt-6.3-astra_max"], [["2026-09-03",0.84,"gpt-6-astra_max"],["2026-09-03",0.84,"gpt-6-astra_max"],["2026-11-09",0.9,"claude-fable-5-2_max"]]],
  ["DTBench", "2026-08-12", "2026-11-18", 256, ["2026-11-09",0.992,"claude-fable-5-2_unknown"], [["2024-12-17",0.7467,"o1-2024-12-17_high"],["2025-04-16",0.848,"o3-2025-04-16_high"],["2025-08-07",0.9067,"gpt-5-2025-08-07_high"]]],
  ["FrontierSWE", "2026-09-02", "2026-11-18", 27, ["2026-11-09",0.6994,"claude-fable-5-2_max"], [null,null,null]],
  ["WeirdML v3", "2026-09-18", "2026-11-09", 27, ["2026-11-09",0.6528,"claude-fable-5-2_xhigh"], [null,null,null]],
  ["Furniture Assembly", "2026-09-23", "2026-12-11", 53, ["2026-11-17",0.9083,"gpt-6.2-sol_max"], [["2026-09-01",0.7,"claude-fable-5-1_max"],["2026-09-03",0.8,"gpt-6-astra_max"],["2026-11-09",0.9,"claude-fable-5-2_max"]]],
  ["SpireClimb", "2026-10-14", "2026-11-18", 18, ["2026-11-18",0.5117,"gemini-4-neon_xhigh"], [null,null,null]],
  ["CritPt v2", "2026-10-22", "2026-12-11", 144, ["2026-11-09",0.8629,"claude-fable-5-2_max"], [["2026-07-09",0.7714,"gpt-5.6-sol_max"],["2026-09-03",0.8314,"gpt-6-astra_max"],null]],
];

const READ = "2026-12-16";
const MONTH = 30.4375;
const THRESHOLDS = [0.7, 0.8, 0.9] as const;
const day = (s: string) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 86400000;
const months = (a: string, b: string) => (day(b) - day(a)) / MONTH;
const year = (s: string) => 1970 + day(s) / 365.2425;
const X0 = 2021.5, X1 = 2027.0, YMAX = 30;

type Status = "hit" | "cens" | "born";
interface Item { i: number; name: string; rel: string; x: number; t: number; st: Status; row: Row }

function items(thr: number): Item[] {
  const k = THRESHOLDS.indexOf(thr as 0.7 | 0.8 | 0.9);
  return DATA.map((row, i) => {
    const [name, rel, last] = row, hit = row[5][k];
    if (hit && day(hit[0]) <= day(rel)) return { i, name, rel, x: year(rel), t: 0, st: "born" as Status, row };
    if (hit) return { i, name, rel, x: year(rel), t: months(rel, hit[0]), st: "hit" as Status, row };
    return { i, name, rel, x: year(rel), t: months(rel, last), st: "cens" as Status, row };
  });
}

// Kaplan-Meier: the survival curve as [time, S] steps, events counted before censorings at
// the same time.
function km(obs: Array<[number, boolean]>): Array<[number, number]> {
  const s = [...obs].sort((a, b) => a[0] - b[0]);
  let at = s.length, S = 1, i = 0;
  const out: Array<[number, number]> = [];
  while (i < s.length) {
    const t = s[i][0];
    let d = 0, c = 0;
    while (i < s.length && s[i][0] === t) { if (s[i][1]) d++; else c++; i++; }
    if (d) { S *= 1 - d / at; out.push([t, S]); }
    at -= d + c;
  }
  return out;
}
const median = (curve: Array<[number, number]>) => { for (const [t, S] of curve) if (S <= 0.5) return t; return Infinity; };
const reachedBy = (curve: Array<[number, number]>, t0: number) => { let S = 1; for (const [t, v] of curve) if (t <= t0) S = v; return 1 - S; };
const pctile = (sorted: number[], q: number) => sorted[Math.min(sorted.length - 1, Math.max(0, Math.round(q * (sorted.length - 1))))];

interface Est { med: number; mlo: number; mhi: number; p12: number; plo: number; phi: number }
interface Summary { list: Item[]; hit: number; cens: number; born: number; ex: Est; zero: Est }
function estimate(obs: Array<[number, boolean]>, seed: number): Est {
  const curve = km(obs), r = rng(seed);
  const meds: number[] = [], p12s: number[] = [];
  for (let b = 0; b < 2000; b++) {
    const s = obs.map(() => obs[Math.floor(r() * obs.length)]), cv = km(s);
    meds.push(median(cv)); p12s.push(reachedBy(cv, 12));
  }
  meds.sort((a, b) => a - b); p12s.sort((a, b) => a - b);
  return {
    med: median(curve), mlo: pctile(meds, 0.025), mhi: pctile(meds, 0.975),
    p12: reachedBy(curve, 12), plo: pctile(p12s, 0.025), phi: pctile(p12s, 0.975),
  };
}
const cache = new Map<number, Summary>();
function summary(thr: number): Summary {
  const c = cache.get(thr);
  if (c) return c;
  const list = items(thr), seed = 4001 + Math.round(thr * 100);
  const obs = list.filter((it) => it.st !== "born").map((it) => [it.t, it.st === "hit"] as [number, boolean]);
  const all = list.map((it) => [it.t, it.st !== "cens"] as [number, boolean]);
  const out: Summary = {
    list, hit: list.filter((it) => it.st === "hit").length, cens: list.filter((it) => it.st === "cens").length,
    born: list.filter((it) => it.st === "born").length,
    ex: estimate(obs, seed), zero: estimate(all, seed + 7),
  };
  cache.set(thr, out);
  return out;
}

const labels = {
  zh: {
    x: "基准发布的时间", y: "距基准发布的月数",
    hit: "已有模型达到阈值", cens: "尚未达到（截至最后一条结果）", born: "发布前已有模型达到（不计时间）", edge: "到 2026 年 12 月 16 日能观察到的最长时间",
    outside: "观察期之外", picked: "圈出的是 {name}",
    read: "阈值 {thr}：{n} 个基准里，{hit} 个已有模型达到，{cens} 个尚未达到，{born} 个在发布前就有模型达到。不计这 {born} 个，Kaplan–Meier 估计的中位时间为 {med}（自助法 95% 区间 {mlo}到 {mhi}），发布后 12 个月内达到的比例为 {p12}（{plo} 到 {phi}）；把它们算作 0 个月，分别为 {zmed}（{zmlo}到 {zmhi}）和 {zp12}（{zplo} 到 {zphi}）。",
    mo: "{v} 个月", inf: "超出观察期",
    pickHit: "{name}：{rel}发布；第一个达到 {thr} 的是 {model}（{mrel}发布），得分 {score}，距基准发布 {t} 个月。",
    pickCens: "{name}：{rel}发布；到最后一条结果（{last}）为止还没有模型达到 {thr}，最高 {best}（{model}），按 {t} 个月截尾。",
    pickBorn: "{name}：{rel}发布；发布前已有模型达到 {thr}：{model}（{mrel}发布），得分 {score}。",
    date: "{y} 年 {m} 月",
    describe: "{n} 个基准从发布到第一个模型达到 {thr} 的时间：{hit} 个已达到，{cens} 个截尾，{born} 个发布前已达到；中位时间 {med}，12 个月内达到的比例 {p12}。",
  },
  en: {
    x: "Benchmark release date", y: "Months since the benchmark's release",
    hit: "a model reached the threshold", cens: "not yet reached (as of the last result)", born: "reached before release (no time counted)", edge: "longest time observable by December 16, 2026",
    outside: "outside the observed period", picked: "Circled: {name}",
    read: "Threshold {thr}: of {n} benchmarks, {hit} have been reached by a model, {cens} not yet, and {born} were reached before release. Leaving those {born} out, the Kaplan–Meier median time is {med} (bootstrap 95% interval {mlo} to {mhi}) and the proportion reached within 12 months of release {p12} ({plo} to {phi}); counting them at 0 months, {zmed} ({zmlo} to {zmhi}) and {zp12} ({zplo} to {zphi}).",
    mo: "{v} months", inf: "beyond the observed period",
    pickHit: "{name}: released {rel}; the first model to reach {thr} was {model} (released {mrel}) with {score}, {t} months after the benchmark's release.",
    pickCens: "{name}: released {rel}; no model reached {thr} by the last result ({last}); best {best} ({model}); censored at {t} months.",
    pickBorn: "{name}: released {rel}; a model had reached {thr} before release: {model} (released {mrel}) with {score}.",
    date: "{m} {y}",
    describe: "Time from release to the first model reaching {thr} for {n} benchmarks: {hit} reached, {cens} censored, {born} reached before release; median {med}, proportion reached within 12 months {p12}.",
  },
};

const params = {
  thr: {
    kind: "choice", label: { en: "Threshold", zh: "阈值" }, default: 0.8, control: "buttons",
    options: THRESHOLDS.map((v) => ({ value: v, label: { en: pct(v), zh: pct(v) } })),
  },
  pick: {
    kind: "choice", label: { en: "Benchmark", zh: "基准" }, default: "SWE-bench Verified", control: "select",
    options: DATA.map((d) => ({ value: d[0], label: { en: d[0], zh: d[0] } })),
  },
} as const;

type P = { thr: number; pick: string };

function dateStr(s: string, lang: Lang) { return lang === "en" ? enDay(s.slice(0, 7)) : tpl(labels[lang].date, { y: s.slice(0, 4), m: String(+s.slice(5, 7)) }); }
function mo(v: number, lang: Lang) { return Number.isFinite(v) ? tpl(labels[lang].mo, { v: v.toFixed(1) }) : labels[lang].inf; }

function vars(p: P, lang: Lang) {
  const s = summary(p.thr);
  return {
    thr: pct(p.thr), n: s.list.length, hit: s.hit, cens: s.cens, born: s.born,
    med: mo(s.ex.med, lang), mlo: mo(s.ex.mlo, lang), mhi: mo(s.ex.mhi, lang),
    p12: pct(s.ex.p12), plo: pct(s.ex.plo), phi: pct(s.ex.phi),
    zmed: mo(s.zero.med, lang), zmlo: mo(s.zero.mlo, lang), zmhi: mo(s.zero.mhi, lang),
    zp12: pct(s.zero.p12), zplo: pct(s.zero.plo), zphi: pct(s.zero.phi),
  };
}

function pickLine(p: P, lang: Lang): string {
  const L = labels[lang], s = summary(p.thr), it = s.list.find((x) => x.name === p.pick) ?? s.list[0];
  const k = THRESHOLDS.indexOf(p.thr as 0.7 | 0.8 | 0.9), hit = it.row[5][k], best = it.row[4];
  const base = { name: it.name, rel: dateStr(it.rel, lang), thr: pct(p.thr) };
  if (it.st === "cens") return tpl(L.pickCens, { ...base, last: dateStr(it.row[2], lang), best: pct(best[1], 1), model: best[2], t: it.t.toFixed(1) });
  const h = hit as [string, number, string];
  return tpl(it.st === "hit" ? L.pickHit : L.pickBorn, { ...base, model: h[2], mrel: dateStr(h[0], lang), score: pct(h[1], 1), t: it.t.toFixed(1) });
}

interface Box { x0: number; y0: number; x1: number; y1: number }
const overlaps = (a: Box, b: Box) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, p = st.p, narrow = W < 480;
  const s = summary(p.thr);
  const out: string[] = [];
  const lg = legend(8, 14, W - 16, [
    { kind: "dot", color: C.ink, label: L.hit },
    { kind: "ring", color: C.ink2, label: L.cens },
    { kind: "dash", color: C.ink3, label: L.edge },
  ]);
  // The cross is not a legend swatch kind; draw it as its own entry under the legend.
  const crossY = 14 + lg.height;
  out.push(lg.svg);
  out.push(cross(17, crossY - 1, C.ink2), text(32, crossY + 3, L.born, { "font-size": TYPE.small, class: "fig-t-muted" }));
  const H = narrow ? 240 : 280;
  const yScale = linear([0, YMAX], [H, 0]);
  const ticksY = [0, 6, 12, 18, 24, 30];
  const left = titledLeft({ scale: yScale, ticks: ticksY }, narrow ? 40 : 52) + 2;
  const f = frame({ w: W, top: crossY + 32, height: H, yDomain: [0, YMAX], xDomain: [X0, X1], left, right: W - 12 });
  out.push(axis({ scale: f.y, orient: "left", at: f.left, span: [f.left, f.right], title: L.y, ticks: ticksY }));
  out.push(axis({ scale: f.x, orient: "bottom", at: f.bottom, span: [f.top, f.bottom], title: L.x, ticks: [2022, 2023, 2024, 2025, 2026], format: (v) => String(v) }));
  // The observable limit: a benchmark released at x can show at most READ − x months.
  const xr = year(READ), xTop = xr - YMAX / (365.2425 / MONTH);
  const edgeY = (x: number) => (xr - x) * (365.2425 / MONTH);
  const pts: Array<[number, number]> = [];
  for (let k = 0; k <= 40; k++) { const x = Math.max(X0, xTop) + (Math.min(X1, xr) - Math.max(X0, xTop)) * k / 40; pts.push([f.x(x), f.y(Math.min(YMAX, edgeY(x)))]); }
  const shade = `M${f.x(Math.max(X0, xTop))},${f.top} ${pts.map(([a, b]) => `L${a},${b}`).join(" ")} L${f.x(xr)},${f.bottom} L${f.right},${f.bottom} L${f.right},${f.top} Z`;
  out.push(el("path", { d: shade, fill: C.panel, stroke: "none" }));
  out.push(el("path", { d: linePath(pts), fill: "none", stroke: C.ink3, "stroke-width": 1.4, "stroke-dasharray": "5 3" }));
  // Its label sits in the shaded corner, where no benchmark can be.
  const lx = f.right - 6, ly = f.top + 16;
  out.push(text(lx, ly, L.outside, { "font-size": TYPE.small, "text-anchor": "end", class: "fig-t-muted fig-t-halo" }));
  const obstacles: Box[] = [{ x0: lx - numWidth(L.outside) - 4, y0: ly - 12, x1: lx + 2, y1: ly + 4 }];
  // Benchmarks.
  const rad = narrow ? 3.2 : 3.8;
  const marks: string[] = [];
  for (const it of s.list) {
    const cx = f.x(it.x), cy = f.y(it.t);
    if (it.st === "hit") marks.push(el("circle", { cx, cy, r: rad, fill: C.ink, stroke: C.paper, "stroke-width": 1.2 }));
    else if (it.st === "cens") {
      marks.push(el("line", { x1: cx, x2: cx, y1: cy - rad - 1, y2: cy - rad - 7, stroke: C.ink2, "stroke-width": 1.2 }));
      marks.push(el("path", { d: `M${cx - 2.6},${cy - rad - 5} L${cx},${cy - rad - 8.5} L${cx + 2.6},${cy - rad - 5}`, fill: "none", stroke: C.ink2, "stroke-width": 1.2 }));
      marks.push(el("circle", { cx, cy, r: rad, fill: C.paper, stroke: C.ink2, "stroke-width": 1.5 }));
      obstacles.push({ x0: cx - 3, y0: cy - rad - 9, x1: cx + 3, y1: cy - rad });
    } else marks.push(cross(cx, cy, C.ink2));
    obstacles.push({ x0: cx - rad - 1, y0: cy - rad - 1, x1: cx + rad + 1, y1: cy + rad + 1 });
  }
  for (const [a, b] of pts) obstacles.push({ x0: a - 1, y0: b - 1, x1: a + 1, y1: b + 1 });
  // A gridline may pass under a haloed word but never through a digit or a symbol: for
  // names holding anything but letters and spaces (GSM8K, OSWorld 2.0, APEX-Agents,
  // "Earthborne Rangers (EBR-bench)") every gridline is an obstacle. A name that finds
  // no place in the plot is written above it instead.
  const gridX = [2022, 2023, 2024, 2025, 2026].map((v) => f.x(v));
  const gridY = ticksY.map((v) => f.y(v));
  out.push(g({}, ...marks));
  // The chosen benchmark: a ring in the mark colour and its name beside it, at the first
  // place that clears the other marks, the limit line and the plot's edges.
  const sel = s.list.find((it) => it.name === p.pick) ?? s.list[0];
  const sx = f.x(sel.x), sy = f.y(sel.t);
  out.push(el("circle", { cx: sx, cy: sy, r: rad + 4, fill: "none", stroke: R.mark, "stroke-width": 2 }));
  const tw = numWidth(sel.name, TYPE.small);
  const cands: Array<[number, number, "start" | "end"]> = [];
  for (const d of [0, 6, 12]) cands.push([sx + rad + 7, sy + 4 - d, "start"], [sx - rad - 7, sy + 4 - d, "end"], [sx + rad + 7, sy + 4 + d, "start"], [sx - rad - 7, sy + 4 + d, "end"]);
  // Then any place in the plot, nearest first, joined to the point by a leader.
  const far: Array<[number, number, "start" | "end", number]> = [];
  for (let gy = f.top + 14; gy <= f.bottom - 4; gy += 6) for (let gx = f.left + 4; gx <= f.right - 4; gx += 8) {
    far.push([gx, gy, "start", Math.hypot(gx - sx, gy - 4 - sy)], [gx, gy, "end", Math.hypot(gx - sx, gy - 4 - sy)]);
  }
  far.sort((p1, p2) => p1[3] - p2[3]);
  for (const [gx, gy, an] of far) cands.push([gx, gy, an]);
  // Where the name's non-letters fall: from the start for a name anchored at its start,
  // from the end for one anchored at its end. numWidth overestimates Latin text, so each
  // stretch runs from 0.8 of the estimated offset to the full estimate, plus 3 px.
  const chars = [...sel.name], hasDigit = /[0-9]/.test(sel.name);
  const symIdx = chars.flatMap((ch, k) => (/[^\p{L}\s]/u.test(ch) ? [k] : []));
  const symSpans = (tx: number, anchor: "start" | "end"): Array<[number, number]> => symIdx.map((k) => {
    const cw = numWidth(chars[k], TYPE.small);
    if (anchor === "start") { const a = numWidth(chars.slice(0, k).join(""), TYPE.small); return [tx + 0.8 * a - 3, tx + a + cw + 3]; }
    const S = numWidth(chars.slice(k).join(""), TYPE.small);
    return [tx - S - 3, tx - 0.8 * S + cw + 3];
  });
  let placed = false;
  for (const [tx, ty, anchor] of cands) {
    const x0 = anchor === "start" ? tx : tx - tw;
    const box: Box = { x0: x0 - 2, y0: ty - 11, x1: x0 + tw + 2, y1: ty + 3 };
    if (box.x0 < f.left + 2 || box.x1 > f.right - 2 || box.y0 < f.top + 1 || box.y1 > f.bottom - 2) continue;
    if (obstacles.some((o) => overlaps(o, box))) continue;
    // A horizontal gridline crosses every character, so any non-letter blocks it; a
    // vertical one blocks the whole name if it holds a digit (the name is then a value
    // label), otherwise only where a non-letter falls.
    if (symIdx.length && gridY.some((gy) => gy > box.y0 && gy < box.y1)) continue;
    if (hasDigit && gridX.some((gx) => gx > box.x0 && gx < box.x1)) continue;
    if (!hasDigit && symSpans(tx, anchor).some(([a0, a1]) => gridX.some((gx) => gx > a0 && gx < a1))) continue;
    // Far from its point, the name gets a thin leader from the ring to the name's near
    // end, drawn before the name so the name's halo covers its last pixel.
    const ly0 = ty - 4, nearX = anchor === "start" ? x0 - 3 : x0 + tw + 3;
    if (Math.hypot(nearX - sx, ly0 - sy) > rad + 16) {
      const ang = Math.atan2(ly0 - sy, nearX - sx), r0 = rad + 5;
      out.push(el("line", { x1: sx + r0 * Math.cos(ang), y1: sy + r0 * Math.sin(ang), x2: nearX, y2: ly0, stroke: R.mark, "stroke-width": 1 }));
    }
    out.push(text(tx, ty, sel.name, { "font-size": TYPE.small, "text-anchor": anchor, class: "fig-t-strong fig-t-halo", fill: R.mark }));
    placed = true;
    break;
  }
  if (!placed) out.push(text(f.left, f.top - 9, tpl(L.picked, { name: sel.name }), { "font-size": TYPE.small, class: "fig-t-strong", fill: R.mark }));
  out.push(hitArea(f, "plot"));
  const ro = readoutNum(`${tpl(L.read, vars(p, lang))}${lang === "zh" ? "" : " "}${pickLine(p, lang)}`, W, f.bottom + 52);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function cross(x: number, y: number, color: string): string {
  return el("path", { d: `M${x - 3.2},${y - 3.2} L${x + 3.2},${y + 3.2} M${x - 3.2},${y + 3.2} L${x + 3.2},${y - 3.2}`, stroke: color, "stroke-width": 1.6, fill: "none" });
}

function describe(st: State<P>, lang: Lang): string {
  return `${tpl(labels[lang].describe, vars(st.p, lang))}${lang === "zh" ? "" : " "}${pickLine(st.p, lang)}`;
}

export default defineFigure({
  name: "c40-saturation",
  title: { en: "Time from a benchmark's release to a high score", zh: "基准从发布到出现高分的时间" },
  labels,
  params,
  hint: { en: "Click a benchmark to read its record.", zh: "点击一个基准，读它的记录。" },
  // A click picks the nearest benchmark, measured in shares of the plot's width and height.
  pointer(p, e) {
    if (e.phase !== "click" || !e.data) return null;
    const { x, y } = e.data;
    let best: Item | null = null, bd = 0.05;
    for (const it of summary((p as P).thr).list) {
      const d = Math.hypot((x - it.x) / (X1 - X0), (y - it.t) / YMAX);
      if (d < bd) { bd = d; best = it; }
    }
    return best ? { ...p, pick: best.name } : null;
  },
  snapshots: {
    t70: (p) => ({ ...p, thr: 0.7 }),
    t90: (p) => ({ ...p, thr: 0.9 }),
    osworld: (p) => ({ ...p, pick: "OSWorld" }),
    rli: (p) => ({ ...p, pick: "Remote Labor Index" }),
    gpqa: (p) => ({ ...p, pick: "GPQA Diamond" }),
  },
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
