// τ-Voice (Ray et al., arXiv 2603.13686, March 2026), Table 6: pass@1 of two text
// agents and three voice agents under clean and realistic audio, per domain, on the
// 278 τ²-bench tasks (Retail 114, Airline 50, Telecom 114). The paper gives rounded
// percentages without intervals; the intervals here are the book's: a Wilson interval
// per domain on the number of tasks (one run per condition, so the task count is the
// sample size), and for the three-domain mean (the paper's All column is the unweighted
// mean of the three domains, not the pooled rate) a normal interval whose variance is
// the sum of the three domain variances over nine. Rounded inputs make these intervals
// approximate. The voice providers are gpt-realtime-1.5 (OpenAI), gemini-live-2.5-flash-
// native-audio (Google) and grok-voice-agent (xAI); the text rows are "GPT-5 (reasoning)",
// which the paper elsewhere calls GPT-5.2, and GPT-4.1. code/taubench/voice.py gap
// recomputes the realistic and GPT-5.2 rows from the public per-task files. Text rows in
// the neutral ink, the three providers in the comparison colors s2..s4.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { rows } from "bookkit/figures/lib/rows.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { el, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { wilson } from "bookkit/figures/lib/stats.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { R } from "./lib/roles.ts";
import { readoutFit } from "./lib/budget.ts";

type Dom = "all" | "retail" | "airline" | "telecom";
const N: Record<Exclude<Dom, "all">, number> = { retail: 114, airline: 50, telecom: 114 };
// [retail, airline, telecom] in percent, from Table 6.
const T6: Record<string, [number, number, number]> = {
  gpt5: [81, 83, 90], gpt41: [76, 53, 34],
  googleC: [45, 28, 20], googleR: [30, 30, 18],
  openaiC: [71, 48, 28], openaiR: [45, 40, 21],
  xaiC: [48, 46, 58], xaiR: [39, 36, 40],
};
const ROWS: { key: string; color: string; hollow?: boolean; group: number }[] = [
  { key: "gpt5", color: C.ink2, group: 0 }, { key: "gpt41", color: C.ink2, hollow: true, group: 0 },
  { key: "googleC", color: R.s2, group: 1 }, { key: "googleR", color: R.s2, hollow: true, group: 1 },
  { key: "openaiC", color: R.s3, group: 2 }, { key: "openaiR", color: R.s3, hollow: true, group: 2 },
  { key: "xaiC", color: R.s4, group: 3 }, { key: "xaiR", color: R.s4, hollow: true, group: 3 },
];
const DI: Record<Exclude<Dom, "all">, number> = { retail: 0, airline: 1, telecom: 2 };

const labels = {
  zh: {
    gpt5: "文字 GPT-5（推理）", gpt41: "文字 GPT-4.1",
    googleC: "Google 安静", googleR: "Google 真实", openaiC: "OpenAI 安静", openaiR: "OpenAI 真实", xaiC: "xAI 安静", xaiR: "xAI 真实",
    filled: "文字推理模型 / 安静音频", hollow: "文字非推理模型 / 真实音频",
    x: "成功率（pass@1）", ref: "文字 GPT-5",
    dom_all: "三个领域的平均", dom_retail: "零售（114 个任务）", dom_airline: "航空（50 个任务）", dom_telecom: "电信（114 个任务）",
    read: "{dom}：文字 GPT-5 为 {t}（95% 区间 {tl} 到 {th}）；三个语音系统在安静音频下为 {cmin} 到 {cmax}，在加了噪声、口音和打断的真实音频下为 {rmin} 到 {rmax}。安静条件下最好的语音系统 {best} 为 {bv}，文字 GPT-4.1 为 {g41}。数值取自论文表 6（2026 年 3 月，取整的百分数，每个条件一次评估运行）；区间是本书按任务数算的 Wilson 区间，{how}",
    how_all: "三域平均的区间由三个领域的方差合成。",
    how_one: "每个领域一个。",
    describe: "τ-Voice 论文表 6：278 个任务上，文字 GPT-5 成功率 85%，三个语音系统在安静音频下 31% 到 51%，在真实音频下 26% 到 38%；文字 GPT-4.1 为 54%，安静条件下最好的语音系统 xAI 为 51%。区间为本书按任务数计算。",
  },
  en: {
    gpt5: "Text GPT-5 (reasoning)", gpt41: "Text GPT-4.1",
    googleC: "Google clean", googleR: "Google realistic", openaiC: "OpenAI clean", openaiR: "OpenAI realistic", xaiC: "xAI clean", xaiR: "xAI realistic",
    filled: "text reasoning model / clean audio", hollow: "text non-reasoning model / realistic audio",
    x: "Success rate (pass@1)", ref: "text GPT-5",
    dom_all: "Mean of three domains", dom_retail: "Retail (114 tasks)", dom_airline: "Airline (50 tasks)", dom_telecom: "Telecom (114 tasks)",
    read: "{dom}: text GPT-5 at {t} (95% interval {tl} to {th}); the three voice agents at {cmin} to {cmax} with clean audio and {rmin} to {rmax} with noise, accents, and interruptions. The best voice agent with clean audio, {best}, reaches {bv}; text GPT-4.1 reaches {g41}. Values from the paper's Table 6 (March 2026, rounded percentages, one evaluation run per condition); intervals are this book's Wilson intervals on the task count, {how}",
    how_all: "combined from the three domains for the mean.",
    how_one: "one per domain.",
    describe: "τ-Voice, Table 6: on 278 tasks text GPT-5 succeeds 85% of the time, the three voice agents 31% to 51% with clean audio and 26% to 38% with realistic audio; text GPT-4.1 reaches 54%, the best clean voice agent (xAI) 51%. Intervals computed by this book on the task counts.",
  },
};

const params = {
  domain: {
    kind: "choice", label: { en: "Domain", zh: "领域" }, default: "all", control: "buttons",
    options: [
      { value: "all", label: { en: "Mean", zh: "三域平均" } },
      { value: "retail", label: { en: "Retail", zh: "零售" } },
      { value: "airline", label: { en: "Airline", zh: "航空" } },
      { value: "telecom", label: { en: "Telecom", zh: "电信" } },
    ],
  },
} as const;
type P = { domain: Dom };

interface Est { est: number; lo: number; hi: number }
function estimate(key: string, d: Dom): Est {
  const v = T6[key].map((x) => x / 100);
  if (d !== "all") {
    const p = v[DI[d]], n = N[d];
    const [lo, hi] = wilson(p * n, n);
    return { est: p, lo, hi };
  }
  const ns = [N.retail, N.airline, N.telecom];
  const est = (v[0] + v[1] + v[2]) / 3;
  const se = Math.sqrt(v.reduce((s, p, i) => s + (p * (1 - p)) / ns[i], 0) / 9);
  return { est, lo: est - 1.96 * se, hi: est + 1.96 * se };
}

function vars(p: P, lang: Lang) {
  const L = labels[lang], d = p.domain;
  const e = (k: string) => estimate(k, d).est;
  const clean = ["googleC", "openaiC", "xaiC"].map(e), real = ["googleR", "openaiR", "xaiR"].map(e);
  const bi = clean.indexOf(Math.max(...clean));
  const t = estimate("gpt5", d);
  return {
    dom: L[`dom_${d}`], t: pct(t.est), tl: pct(t.lo), th: pct(t.hi),
    cmin: pct(Math.min(...clean)), cmax: pct(Math.max(...clean)), rmin: pct(Math.min(...real)), rmax: pct(Math.max(...real)),
    best: ["Google", "OpenAI", "xAI"][bi], bv: pct(clean[bi]), g41: pct(e("gpt41")),
    how: d === "all" ? L.how_all : L.how_one,
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], p = st.p, W = st.w;
  const lg = legend(10, 14, W - 20, [
    { kind: "dot", color: C.ink2, label: L.filled },
    { kind: "ring", color: C.ink2, label: L.hollow },
  ]);
  const top = 14 + lg.height + 10;
  const lay = rows({ w: W, top, n: ROWS.length, gutter: lang === "zh" ? 150 : 176, noteGutter: 50 });
  const x = linear([0, 1], [lay.left, lay.right]);
  const out: string[] = [lg.svg];
  [1, 3, 5].forEach((i) => out.push(lay.rule(i)));
  // On a phone the names sit above their rows, so the gridlines would cross them.
  out.push(axis({ scale: x, orient: "bottom", at: lay.bottom + 4, span: [lay.top, lay.bottom + 4], grid: !lay.narrow, title: L.x, count: lay.narrow ? 4 : 5, format: (v) => pct(v) }));
  const ref = estimate("gpt5", p.domain).est;
  const rx = x(ref);
  out.push(el("line", { x1: rx, x2: rx, y1: lay.top, y2: lay.bottom + 4, stroke: C.ink3, "stroke-width": 1.1, "stroke-dasharray": "4 3" }));
  ROWS.forEach((r, i) => {
    const e = estimate(r.key, p.domain), cy = lay.cy(i);
    out.push(lay.label(i, L[r.key as keyof typeof L] as string, { note: pct(e.est) }));
    const x1 = x(Math.max(0, e.lo)), x2 = x(Math.min(1, e.hi));
    out.push(el("line", { x1, x2, y1: cy, y2: cy, stroke: r.color, "stroke-width": 2.2, "stroke-linecap": "round" }));
    out.push(el("line", { x1, x2: x1, y1: cy - 5, y2: cy + 5, stroke: r.color, "stroke-width": 1.6 }));
    out.push(el("line", { x1: x2, x2, y1: cy - 5, y2: cy + 5, stroke: r.color, "stroke-width": 1.6 }));
    out.push(el("circle", { cx: x(e.est), cy, r: 4.8, fill: r.hollow ? C.paper : r.color, stroke: r.hollow ? r.color : C.paper, "stroke-width": r.hollow ? 2 : 1.5 }));
  });
  const end = lay.bottom + 4 + 40;
  const ro = readoutFit(tpl(L.read, vars(p, lang)), W, end + 6);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c27-gap",
  title: { en: "Text and voice agents on the same 278 tasks", zh: "同一组 278 个任务上的文字 agent 与语音 agent" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    retail: (p) => ({ ...p, domain: "retail" }),
    telecom: (p) => ({ ...p, domain: "telecom" }),
  },
});
