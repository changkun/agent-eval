// Appendix H's rows: every design exercise of the book, and how each of the five
// projects does it, with its scale, its cost and, where it uses the companion data, the
// values the scripts print. The single source of the appendix's text (written by
// tools/app-h.ts into zh/appendix/h-exercises.md) and of its filterable figure
// (src/figures/app-h-exercises.ts), so the two cannot disagree.
//
// What a row holds. An exercise (`id` and `title` as the chapter has them, checked by
// tools/app-h.ts) has one entry per project; an entry has one or more ways of doing the
// exercise in that project, the first being the main one (chapter 3's table
// tbl-c03-exercises lists the first exercise of each volume-1 chapter, and its words
// 运行, 数据, 替换, 纸面 are the modes here). A way says what to do (`how`), how big it is
// (`scale`), which trials it runs (`runs`), the person hours it takes (`person`), and the
// reference values the companion scripts print (`refs`).
//
// Costs are computed, never typed: the tokens and machine hours of a way are its runs
// times one trial of the project's starter version (PROJECTS, from chapter 3's
// tbl-c03-scale), so every exercise is costed by the same rule. A run group may cap the
// tokens of a trial (a budget tier), call no model (a scripted fake agent), or take its
// own minutes per trial (a fake agent is faster than a real one); a way that spends
// tokens outside trials (a judge model grading stored transcripts) says so in
// `tokens.why`. The page and the figure print the result in one form (formatTokens,
// formatHours).
//
// Reference values: `cmd` is the command as the book prints it, run from the
// repository's root; `expect` holds strings its output contains today, which
// `node tools/app-h.ts --refs` checks by running every command; `says` is what the page
// prints, after the command and a label for its source: 模拟数据 for the trial data under
// data/, 构造的轨迹 for chapter 19's constructed transcripts, 不读数据 for a formula
// (`calc`). Numbers in `how` that are the book's own illustration carry 为说明而设 in the
// text.
//
// The English of the rows is in app-h-rows-NN.en.ts, gathered by app-h-exercises.en.ts; the
// words of the cost line, which the page and the figure share, are here in both languages.

// The rows themselves, by chapter: 1 to 12, 13 to 18, 19 to 30, 31 to 43.
import { ROWS as ROWS_01 } from "./app-h-rows-01.ts";
import { ROWS as ROWS_13 } from "./app-h-rows-13.ts";
import { ROWS as ROWS_19 } from "./app-h-rows-19.ts";
import { ROWS as ROWS_31 } from "./app-h-rows-31.ts";

export type Project = "coding" | "travel" | "operations" | "research" | "robot";
export const PROJECT_KEYS: Project[] = ["coding", "travel", "operations", "research", "robot"];

export interface ProjectSpec {
  // The project's name in chapter 3, and the short name of chapter 3's table.
  zh: string;
  short: string;
  en: string;
  // One trial of the starter version (tbl-c03-scale): tokens counted as billed (every
  // call's input, the system prompt and tools sent again each time included, output, and
  // the simulated user's and judge model's use), and wall-clock minutes. The robot's
  // tokens are those of the language model with a skill library; a learned policy spends
  // none. The research project's minutes include its experiments on one GPU.
  tokens: [number, number];
  minutes: [number, number];
  gpu: boolean;
  // How tbl-c03-scale puts it, for the appendix's table of the basis.
  scaleZh: string;
  timeZh: string;
  scaleEn: string;
  timeEn: string;
}

export const PROJECTS: Record<Project, ProjectSpec> = {
  coding: {
    zh: "无人审批的编码与运维 agent", short: "编码与运维", en: "Coding and operations",
    tokens: [1e5, 1e6], minutes: [3, 30], gpu: false,
    scaleZh: "十万到一百万 token", timeZh: "几分钟到几十分钟，按 3 到 30 分钟计",
    scaleEn: "100,000 to 1 million tokens", timeEn: "a few minutes to several tens of minutes, counted as 3 to 30 minutes",
  },
  travel: {
    zh: "旅行预订与客服 agent", short: "旅行预订", en: "Travel booking",
    tokens: [1e5, 1e6], minutes: [3, 30], gpu: false,
    scaleZh: "十万到一百万 token，模拟用户的用量在内", timeZh: "几分钟，与编码项目同样按 3 到 30 分钟计",
    scaleEn: "100,000 to 1 million tokens, the usage of the simulated user included", timeEn: "a few minutes, counted as 3 to 30 minutes like the coding project",
  },
  operations: {
    zh: "长期经营 agent", short: "长期经营", en: "Long-running business",
    tokens: [1e6, 1e7], minutes: [60, 300], gpu: false,
    scaleZh: "一百万到一千万 token（起步版本，经营 30 个模拟日）", timeZh: "一到数小时，按 1 到 5 小时计",
    scaleEn: "1 million to 10 million tokens (starter version, 30 simulated days of business)", timeEn: "one to several hours, counted as 1 to 5 hours",
  },
  research: {
    zh: "开放式研究 agent", short: "开放式研究", en: "Open-ended research",
    tokens: [1e6, 1e7], minutes: [60, 300], gpu: true,
    scaleZh: "一百万到一千万 token", timeZh: "连同实验计算数小时，按 1 到 5 小时计，另需一块 GPU",
    scaleEn: "1 million to 10 million tokens", timeEn: "several hours including the compute of the experiments, counted as 1 to 5 hours; a GPU is needed as well",
  },
  robot: {
    zh: "移动操作机器人", short: "机器人", en: "Robot",
    tokens: [1e4, 5e5], minutes: [3, 6], gpu: true,
    scaleZh: "语言模型加技能库一万到五十万 token；学习得到的策略不消耗 token", timeZh: "几分钟仿真，按 3 到 6 分钟计，另需一块 GPU",
    scaleEn: "10,000 to 500,000 tokens for a language model with a skill library; a learned policy uses no tokens", timeEn: "a few minutes of simulation, counted as 3 to 6 minutes; a GPU is needed as well",
  },
};

// How a way does the exercise in a project, in chapter 3's words.
//   run    build the environment and run the agent
//   data   work on the companion simulated data (0 tokens)
//   swap   do the substitute the entry describes
//   paper  design on paper only, nothing runs
export type Mode = "run" | "data" | "swap" | "paper";
export const MODES: Record<Mode, { zh: string; en: string }> = {
  run: { zh: "运行", en: "Run" },
  data: { zh: "数据", en: "Data" },
  swap: { zh: "替换", en: "Substitute" },
  paper: { zh: "纸面", en: "Paper" },
};

// A group of trials. `n` trials of the project's starter version, each capped at `cap`
// tokens when a budget tier caps it; `free` when the agent calls no model (a scripted or
// fake agent), `minutes` when one trial takes other than the project's minutes; `sim` when
// a scripted run still runs in the project's simulator or experiment environment, and so
// needs its GPU.
export interface Runs { n: number; cap?: number; free?: boolean; sim?: boolean; minutes?: [number, number] }

export interface Ref {
  cmd: string;
  expect: string[];
  says: string;
  // A value the command computes from a formula, reading no data (code/stats/sizes.py):
  // printed as 计算值, not as 模拟数据.
  calc?: true;
}

export interface Way {
  mode: Mode;
  // For the robot: which scheme the way is for. Without it, a run counts the language
  // model with a skill library and says the learned policy spends no tokens.
  scheme?: "lm" | "learned";
  how: string;
  // The design, as the book writes it: "20 × 3", "4 档预算 × 20 × 3，两个 harness".
  scale?: string;
  runs?: Runs[];
  // Tokens spent outside trials, with what they are.
  tokens?: { range: [number, number]; why: string };
  // Machine hours that are not the runs' own (a long script, a simulation without a model).
  hours?: [number, number];
  person: [number, number];
  refs?: Ref[];
}

export interface Exercise {
  id: string;
  title: string;
  // The exercise's own requirement in one or two sentences, as the chapter sets it for
  // every project.
  general: string;
  entries: Record<Project, Way[]>;
}

// --- Costs ------------------------------------------------------------------------------

export interface Cost { trials: number; tokens: [number, number]; hours: [number, number] }

export function cost(p: Project, w: Way): Cost {
  const spec = PROJECTS[p];
  let trials = 0, lo = 0, hi = 0, hLo = 0, hHi = 0;
  for (const r of w.runs ?? []) {
    trials += r.n;
    const learned = p === "robot" && w.scheme === "learned";
    if (!r.free && !learned) {
      lo += r.n * Math.min(spec.tokens[0], r.cap ?? Infinity);
      hi += r.n * Math.min(spec.tokens[1], r.cap ?? Infinity);
    }
    const m = r.minutes ?? spec.minutes;
    hLo += (r.n * m[0]) / 60;
    hHi += (r.n * m[1]) / 60;
  }
  if (w.tokens) { lo += w.tokens.range[0]; hi += w.tokens.range[1]; }
  if (w.hours) { hLo += w.hours[0]; hHi += w.hours[1]; }
  return { trials, tokens: [lo, hi], hours: [hLo, hHi] };
}

// --- Numbers in the book's form -----------------------------------------------------------

// Two significant figures; a number of four or more digits takes a thousands comma.
const sig = (x: number, d = 2) => {
  if (x === 0) return 0;
  const k = Math.pow(10, d - 1 - Math.floor(Math.log10(Math.abs(x))));
  return Number((Math.round(x * k) / k).toPrecision(12)); // so that 1 million is not 999,999.99…
};
const grouped = (x: number) => {
  const [i, f] = String(x).split(".");
  return i.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + (f ? "." + f : "");
};

export type Lang = "zh" | "en";

// A token count the way the chapters write it: 4,500, 60 万, 6,000 万, 1.6 亿; in English
// 4,500, 600,000, 60 million, 160 million.
export function formatCount(n: number, lang: Lang = "zh"): string {
  if (n === 0) return "0";
  const s = sig(n);
  if (lang === "en") return s < 1e6 ? grouped(s) : s < 1e9 ? `${grouped(sig(s / 1e6))} million` : `${grouped(sig(s / 1e9))} billion`;
  if (s < 1e4) return grouped(s);
  if (s < 1e8) return `${grouped(sig(s / 1e4))} 万`;
  return `${grouped(sig(s / 1e8))} 亿`;
}

export function formatTokens([lo, hi]: [number, number], lang: Lang = "zh"): string {
  if (lang === "en")
    return hi === 0 ? "0 tokens" : sig(lo) === sig(hi) ? `about ${formatCount(hi, lang)} tokens` : `${formatCount(lo, lang)} to ${formatCount(hi, lang)} tokens`;
  if (hi === 0) return "0 token";
  if (sig(lo) === sig(hi)) return `约 ${formatCount(hi)} token`;
  return `${formatCount(lo)}到 ${formatCount(hi)} token`.replace(/(\d)到/, "$1 到");
}

// Hours: two significant figures, one decimal below 1; under an hour at both ends reads
// "不到 1 小时", in English "less than 1 hour".
export function formatHours([lo, hi]: [number, number], lang: Lang = "zh"): string {
  const h = (x: number) => (x < 1 ? String(Math.max(0.1, Math.round(x * 10) / 10)) : grouped(sig(x)));
  if (lang === "en")
    return hi < 1 ? "less than 1 hour" : h(lo) === h(hi) ? `about ${h(hi)} ${h(hi) === "1" ? "hour" : "hours"}` : `about ${h(lo)} to ${h(hi)} hours`;
  if (hi < 1) return "不到 1 小时";
  if (h(lo) === h(hi)) return `约 ${h(hi)} 小时`;
  return `约 ${h(lo)} 到 ${h(hi)} 小时`;
}

// The cost line of a way, the same on the page and in the figure: trials and their
// design, tokens, machine hours (sequential), person hours.
// Cross-references in a row's text (@exr-c07-1) as plain words, for the figure,
// which draws text outside the page's reference resolution.
export function plainRefs(s: string, lang: Lang = "zh"): string {
  if (lang === "en") return s.replace(/@exr-c(\d\d)-(\d)/g, (_, c: string, k: string) => `Exercise ${Number(c)}.${k}`);
  // “沿用 @exr-c02-1” reads “沿用练习 2.1”: no space between two Chinese words.
  return s.replace(/(\p{Script=Han}) (?=@exr-)/gu, "$1").replace(/@exr-c(\d\d)-(\d)/g, (_, c: string, k: string) => `练习 ${Number(c)}.${k}`);
}

// The English words a cost line takes from a row: its scale, and what the tokens outside
// the trials are. A way without them prints its numbers only.
export interface CostWords { scale?: string; why?: string }

function costLineEn(p: Project, w: Way, words: CostWords): string {
  const c = cost(p, w);
  const parts: string[] = [];
  const trials = c.trials ? `${grouped(c.trials)} ${c.trials === 1 ? "trial" : "trials"}` : w.mode === "run" ? "0 new trials" : "0 trials";
  parts.push(trials + (words.scale ? ` (${words.scale})` : ""));
  if (p === "robot" && c.trials && !w.scheme && !w.tokens && w.runs?.some((r) => !r.free)) {
    parts.push(`${formatTokens(c.tokens, "en")} for a language model with a skill library, 0 for a learned policy`);
  } else {
    parts.push(formatTokens(c.tokens, "en") + (words.why ? ` (${words.why})` : ""));
  }
  if (c.hours[1] > 0) {
    const gpu = PROJECTS[p].gpu && c.trials > 0 && w.runs?.some((r) => !r.free || r.sim) ? ", and a GPU is needed as well" : "";
    parts.push(`${formatHours(c.hours, "en")} ${c.trials ? "in sequence" : "of computing"}${gpu}`);
  }
  parts.push(`${formatHours(w.person, "en")} of human work`);
  return parts.join("; ");
}

export function costLine(p: Project, w: Way, lang: Lang = "zh", words: CostWords = {}): string {
  if (lang === "en") return costLineEn(p, w, words);
  const c = cost(p, w);
  const parts: string[] = [];
  // A run that reuses an earlier exercise's trials runs no new ones; its scale names them.
  const none = w.mode === "run" ? "0 次新试验" : "0 次试验";
  parts.push(c.trials ? `试验 ${grouped(c.trials)} 次${w.scale ? `（${w.scale}）` : ""}` : `${none}${w.scale ? `（${w.scale}）` : ""}`);
  if (p === "robot" && c.trials && !w.scheme && !w.tokens && w.runs?.some((r) => !r.free)) {
    parts.push(`token：语言模型加技能库 ${formatTokens(c.tokens)}，学习得到的策略 0`);
  } else {
    parts.push(formatTokens(c.tokens) + (w.tokens ? `（${w.tokens.why}）` : ""));
  }
  if (c.hours[1] > 0) {
    // A run of the agent or the policy needs the project's GPU, and so does a scripted run
    // in the simulator or the experiment environment; a scripted run outside them does not.
    const gpu = PROJECTS[p].gpu && c.trials > 0 && w.runs?.some((r) => !r.free || r.sim) ? "，另需一块 GPU" : "";
    parts.push(`${c.trials ? "顺序执行" : "计算"}${formatHours(c.hours)}${gpu}`);
  }
  parts.push(`人工${formatHours(w.person)}`);
  return parts.join("；");
}

// --- The exercises ------------------------------------------------------------------------


export const EXERCISES: Exercise[] = [...ROWS_01, ...ROWS_13, ...ROWS_19, ...ROWS_31].sort((a, b) => a.id.localeCompare(b.id));
