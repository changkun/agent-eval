// How many trials to run at once against a model API's rate limits. A constructed
// steady-state model, fed with the companion simulated data of the coding project: the 2,004
// trials of the standard resource setting that ended without an infrastructure error give
// each trial's duration, number of model calls (steps) and tokens; the readouts scale
// shares and means to a run of 2,280 trials. The limits are the three tiers that
// Anthropic's rate-limit page listed for Claude Opus 5.5 on 13 December 2026 (requests,
// uncached input tokens and output tokens per minute); M1 is not Claude, so the tiers
// only set a realistic scale.
//
// The model. A busy worker, unthrottled, asks for uncached input tokens, output tokens
// and requests at the mean rates of the data (cache reads do not count against the input
// limit, so the uncached share is 1 − h for a cache hit share h). W workers ask for W
// times that; the largest W whose demand fits under all three limits is found by trying
// every whole number from 1 to 5,000. Beyond it, the provider accepts only a share 1/ρ of
// the demand, where ρ is the largest ratio of demand to limit, and every trial takes ρ
// times as long (its calls wait). How often a request is refused depends on how long a
// refused call waits before trying again; with a mean wait of B = 10 s per refusal and a
// mean step of s seconds, a worker's cycle per step is s + B(1/q − 1) = ρs at the
// acceptance rate q, so q = 1 / (1 + (ρ − 1)s/B). Retry policies:
//   backoff: every call is retried until accepted; nothing fails, trials stretch by ρ.
//   capped at R retries (0 or 3): a call fails for good with probability (1 − q)^(R+1),
//   and a trial of n calls ends in a rate-limit error with probability
//   1 − (1 − (1 − q)^(R+1))^n. The capacity a failed trial frees is not given back to the
//   others, so the failure share is somewhat too high: an approximation.
// If the time limit (30 minutes, the coding project's) counts the waiting, a trial whose
// stretched duration exceeds it ends as a limit ending though nothing in the agent
// changed. The data's generator records a trial that ran into the limit just under it
// (at 1,799 s); the 101 trials within 10 s of the limit already ended there, so they are
// drawn at the limit and not counted as pushed past it. Bursts and the provider's ramp-up limits are left out, so in practice refusals
// begin before the mean demand reaches the limit.
//
// Cost uses Anthropic's prices for Claude Opus 5.5 on 13 December 2026: input $4, cache
// reads $0.20, output $20 per million tokens (cache writes, $5, are priced as input, so
// the sums are slightly low). A failed trial is taken to have used half its tokens, a
// trial pushed past the limit its tokens up to the limit; these are wasted and the trial
// must be rerun.
//
// Upper panel: trials started per hour, and trials per hour whose ending is a valid one
// (not a rate-limit error, not pushed past the limit), against W. Lower panel: the
// distribution of the trials' durations at the chosen W, stacked by how they end.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis, titledLeft } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { el, linePath, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { R } from "./lib/roles.ts";
import { dataset } from "./lib/dataset.ts";
import { readoutNum } from "./lib/intervals.ts";

const RUN = 2280; // trials in the coding project's run
const LIMIT_S = 1800; // the coding project's time limit
const AT_LIMIT_S = LIMIT_S - 10; // trials recorded this close to the limit already ended at it
const WAIT_S = 10; // mean wait per refused request
const WMAX = 200; // slider and axis
const SEARCH = 5000; // whole numbers tried for the largest W within the limits
const BIN_MIN = 2, XMAX_MIN = 90; // histogram bins and axis
const PRICE = { input: 4, cacheRead: 0.2, output: 20 }; // dollars per million tokens

type Tier = "start" | "build" | "scale";
const TIERS: Record<Tier, { rpm: number; itpm: number; otpm: number }> = {
  start: { rpm: 4000, itpm: 2_000_000, otpm: 400_000 },
  build: { rpm: 10_000, itpm: 5_000_000, otpm: 1_000_000 },
  scale: { rpm: 13_000, itpm: 10_000_000, otpm: 2_000_000 },
};
type Retry = "none" | "three" | "backoff";

interface Profile { sec: number[]; steps: number[]; tin: number[]; tout: number[] }

const PROFILE: Profile = (() => {
  const out: Profile = { sec: [], steps: [], tin: [], tout: [] };
  for (const r of dataset("coding").trials.rows as Record<string, unknown>[]) {
    if (r.resource !== "standard" || r.infra_error) continue;
    out.sec.push(Number(r.seconds)); out.steps.push(Number(r.steps));
    out.tin.push(Number(r.tokens_in)); out.tout.push(Number(r.tokens_out));
  }
  return out;
})();
const N = PROFILE.sec.length;
const sum = (xs: number[]) => xs.reduce((s, v) => s + v, 0);
const SEC = sum(PROFILE.sec), STEPS = sum(PROFILE.steps), TIN = sum(PROFILE.tin), TOUT = sum(PROFILE.tout);
const MEAN_S = SEC / N, STEP_S = SEC / STEPS;

type P = { w: number; tier: string; h: number; retry: string; wait: boolean };

function model(p: P, w = p.w) {
  const t = TIERS[(p.tier as Tier) in TIERS ? (p.tier as Tier) : "start"];
  // One busy worker's demand per minute, unthrottled.
  const d = { itpm: (60 * TIN * (1 - p.h)) / SEC, otpm: (60 * TOUT) / SEC, rpm: (60 * STEPS) / SEC };
  const ratio = (k: number) => Math.max(k * d.itpm / t.itpm, k * d.otpm / t.otpm, k * d.rpm / t.rpm);
  let wFit = 0;
  for (let k = 1; k <= SEARCH; k++) if (ratio(k) <= 1) wFit = k;
  const bind = d.itpm / t.itpm >= d.otpm / t.otpm && d.itpm / t.itpm >= d.rpm / t.rpm ? "itpm" : d.otpm / t.otpm >= d.rpm / t.rpm ? "otpm" : "rpm";
  const rho = Math.max(1, ratio(w));
  const q = 1 / (1 + ((rho - 1) * STEP_S) / WAIT_S);
  const R = p.retry === "none" ? 0 : p.retry === "three" ? 3 : Infinity;
  const perCall = R === Infinity ? 0 : Math.pow(1 - q, R + 1);
  let fail = 0, pushed = 0, waste = 0;
  const fails: number[] = [], durs: number[] = [];
  for (let i = 0; i < N; i++) {
    const f = perCall === 0 ? 0 : 1 - Math.pow(1 - perCall, PROFILE.steps[i]);
    const atLimit = PROFILE.sec[i] >= AT_LIMIT_S;
    const dur = atLimit && p.wait ? PROFILE.sec[i] : PROFILE.sec[i] * rho;
    const tok = PROFILE.tin[i] + PROFILE.tout[i];
    fails.push(f); durs.push(dur);
    fail += f; waste += 0.5 * tok * f;
    if (p.wait && !atLimit && dur > LIMIT_S) { pushed += 1 - f; waste += (1 - f) * tok * (LIMIT_S / dur); }
  }
  const started = ((w / rho) * 3600) / MEAN_S; // trials started per hour
  const valid = started * (1 - (fail + pushed) / N);
  const costOf = (tin: number, tout: number) => (tin * (p.h * PRICE.cacheRead + (1 - p.h) * PRICE.input) + tout * PRICE.output) / 1e6;
  const base = (costOf(TIN, TOUT) / N) * RUN;
  const wasteCost = (costOf(TIN, TOUT) / (TIN + TOUT)) * (waste / N) * RUN;
  return { wFit, bind, rho, q, fail: fail / N, pushed: pushed / N, started, valid, hours: RUN / started, base, wasteCost, fails, durs };
}

const labels = {
  zh: {
    yTop: "每小时的试验数", xTop: "并发的工作进程数 W", started: "开始的试验", valid: "结束方式有效的试验",
    fit: "限额内最大的并发数",
    yLow: "试验数", xLow: "一次试验的墙钟时间（分钟；最右一格含 {m} 分钟以上）", limit: "时间限额 30 分钟",
    okL: "结束方式有效", pushedL: "被挤过时间限额", failL: "以限流错误结束（期望次数）",
    read: "{w} 个并发，缓存命中 {h}，Claude Opus 5.5 的 {tier}（2026 年 12 月 13 日）：先到的限额是{bind}，限额内最多 {fit} 个并发。每小时开始约 {tph} 次试验，跑完 {run} 次约 {wall} 小时。{effect}按同一天的价格，整次运行约 {base} 美元{waste}。模型与参数为说明而设；试验的时长、步数和 token 取自编码项目的随书模拟数据，M1 不是 Claude。",
    under: "需求在限额之内，没有请求被拒。",
    backoffWait: "被拒的请求约占 {rej}，每次试验拉长到 {rho} 倍；约 {pushed} 次试验（{pp}）被挤过 30 分钟的时间限额，会被记成限额结束，其实是基础设施错误。",
    backoffWork: "被拒的请求约占 {rej}，每次试验拉长到 {rho} 倍；时间限额不计等待，结束方式不受影响，代价只是墙钟时间。",
    backoffNone: "被拒的请求约占 {rej}，每次试验拉长到 {rho} 倍；还没有试验被挤过时间限额。",
    capped: "被拒的请求约占 {rej}，约 {fail} 次试验（{fp}）以限流错误结束，要重做{andPushed}。",
    andPushed: "；另有约 {pushed} 次被挤过时间限额",
    waste: "，另外重做与白花约 {cost} 美元",
    noWaste: "",
    describe: "按构造的稳态模型，编码项目的 {run} 次试验用 {w} 个并发跑：限额内最多 {fit} 个并发，每小时约 {tph} 次，共约 {wall} 小时；{effect}",
  },
  en: {
    yTop: "Trials per hour", xTop: "Workers running in parallel, W", started: "trials started", valid: "trials with a valid ending",
    fit: "most workers within the limits",
    yLow: "Trials", xLow: "Wall-clock minutes per trial (last bin: {m} and more)", limit: "time limit 30 min",
    okL: "valid ending", pushedL: "pushed past the time limit", failL: "ended by a rate-limit error (expected)",
    read: "{w} workers, cache hits {h}, Claude Opus 5.5's {tier} (December 13, 2026): the {bind} limit binds first; at most {fit} workers fit within the limits. About {tph} trials start per hour, so {run} take about {wall} hours. {effect} At the same day's prices the run costs about ${base}{waste}. The model and its parameters are set for illustration; the trials' durations, steps and tokens come from the companion simulated data of the coding project, and M1 is not Claude.",
    under: "Demand stays within the limits; no request is refused.",
    backoffWait: "About {rej} of requests are refused and each trial takes {rho} times as long; about {pushed} trials ({pp}) are pushed past the 30-minute limit and would be recorded as endings at the limit, though they are infrastructure errors.",
    backoffWork: "About {rej} of requests are refused and each trial takes {rho} times as long; the time limit leaves out waiting, so endings are unaffected and only wall-clock time is lost.",
    backoffNone: "About {rej} of requests are refused and each trial takes {rho} times as long; no trial is pushed past the time limit yet.",
    capped: "About {rej} of requests are refused; about {fail} trials ({fp}) end in a rate-limit error and must be rerun{andPushed}.",
    andPushed: "; about {pushed} more are pushed past the time limit",
    waste: ", plus about ${cost} for reruns and wasted attempts",
    noWaste: "",
    describe: "In a constructed steady-state model, the coding project's {run} trials run with {w} workers: at most {fit} fit within the limits, about {tph} trials start per hour, about {wall} hours in all; {effect}",
  },
};

const bindNames = {
  zh: { itpm: "每分钟未命中缓存的输入 token", otpm: "每分钟输出 token", rpm: "每分钟请求数" },
  en: { itpm: "uncached input tokens per minute", otpm: "output tokens per minute", rpm: "requests per minute" },
} as const;
const tierNames = {
  zh: { start: "Start 档限额", build: "Build 档限额", scale: "Scale 档限额" },
  en: { start: "Start-tier limits", build: "Build-tier limits", scale: "Scale-tier limits" },
} as const;

const params = {
  w: { kind: "range", label: { en: "Workers in parallel", zh: "并发数" }, min: 1, max: WMAX, default: 120, step: 1 },
  tier: {
    kind: "choice", label: { en: "Rate-limit tier", zh: "限额档位" }, default: "start", control: "buttons",
    options: [
      { value: "start", label: { en: "Start", zh: "Start 档" } },
      { value: "build", label: { en: "Build", zh: "Build 档" } },
      { value: "scale", label: { en: "Scale", zh: "Scale 档" } },
    ],
  },
  h: { kind: "range", label: { en: "Share of input read from cache", zh: "输入命中缓存的比例" }, min: 0, max: 0.95, default: 0.8, step: 0.05, percent: true },
  retry: {
    kind: "choice", label: { en: "Retries when refused", zh: "被拒后重试" }, default: "backoff", control: "buttons",
    options: [
      { value: "none", label: { en: "None", zh: "不重试" } },
      { value: "three", label: { en: "Up to 3", zh: "最多 3 次" } },
      { value: "backoff", label: { en: "Back off", zh: "一直退避" } },
    ],
  },
  wait: { kind: "toggle", label: { en: "Time limit counts waiting", zh: "时间限额计入等待" }, default: true },
} as const;

const num = (v: number, lang: Lang) => Math.round(v).toLocaleString(lang === "zh" ? "zh-CN" : "en-US");
const one = (v: number) => (v >= 100 ? String(Math.round(v)) : v >= 10 ? v.toFixed(1) : v.toFixed(2));

function vars(p: P, lang: Lang) {
  const L = labels[lang], m = model(p);
  const fail = m.fail * RUN, pushed = m.pushed * RUN;
  let effect: string;
  if (m.rho <= 1) effect = L.under;
  else if (p.retry === "backoff") effect = tpl(p.wait ? (pushed < 0.5 ? L.backoffNone : L.backoffWait) : L.backoffWork, { rej: pct(1 - m.q), rho: m.rho.toFixed(2), pushed: num(pushed, lang), pp: pct(m.pushed, 1) });
  else effect = tpl(L.capped, { rej: pct(1 - m.q), fail: num(fail, lang), fp: pct(m.fail, 1), andPushed: p.wait && pushed >= 0.5 ? tpl(L.andPushed, { pushed: num(pushed, lang) }) : "" });
  return {
    w: p.w, h: pct(p.h), tier: tierNames[lang][(p.tier as Tier) in TIERS ? (p.tier as Tier) : "start"], bind: bindNames[lang][m.bind as "itpm"], fit: num(m.wFit, lang),
    tph: num(m.started, lang), run: num(RUN, lang), wall: one(m.hours), effect, base: num(m.base, lang),
    waste: m.wasteCost >= 0.5 ? tpl(L.waste, { cost: num(m.wasteCost, lang) }) : L.noWaste,
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, p = st.p, narrow = W < 480;
  const m = model(p);
  const out: string[] = [];
  const lg = legend(10, 14, W - 20, [
    { kind: "line", color: C.ink3, label: L.started, width: 1.5 },
    { kind: "line", color: R.sut, label: L.valid },
    { kind: "line", color: C.ink3, label: L.fit, dash: "2 3", width: 1 },
  ]);
  out.push(lg.svg);
  // Upper panel: trials per hour against W, every whole number.
  const ws = Array.from({ length: WMAX }, (_, i) => i + 1);
  const curves = ws.map((k) => model(p, k));
  const yMax = Math.max(60, ...curves.map((c) => c.started)) * 1.08;
  // Lower panel's counts: the trials' durations at the chosen W, stacked by ending.
  const nb = XMAX_MIN / BIN_MIN;
  const ok = new Array(nb).fill(0), pushed = new Array(nb).fill(0), failed = new Array(nb).fill(0);
  for (let i = 0; i < N; i++) {
    const b = Math.min(nb - 1, Math.floor(m.durs[i] / 60 / BIN_MIN));
    const f = m.fails[i];
    failed[b] += f;
    if (p.wait && m.durs[i] > LIMIT_S) pushed[b] += 1 - f; else ok[b] += 1 - f;
  }
  const hMax = Math.max(...ok.map((v, i) => v + pushed[i] + failed[i]));
  const nice = hMax <= 100 ? Math.ceil(hMax / 20) * 20 : hMax <= 400 ? Math.ceil(hMax / 50) * 50 : Math.ceil(hMax / 100) * 100;
  // One left margin for both panels, wide enough for the wider of their tick labels.
  const h1 = narrow ? 130 : 150, h2 = narrow ? 130 : 150;
  const left = Math.max(
    titledLeft({ scale: linear([0, yMax], [h1, 0]), count: 4 }, narrow ? 44 : 56),
    titledLeft({ scale: linear([0, nice], [h2, 0]), count: 4 }, narrow ? 44 : 56),
  ), right = W - 12;
  const top = 14 + lg.height + 8;
  const x = linear([0, WMAX], [left, right]);
  const y = linear([0, yMax], [top + h1, top]);
  out.push(axis({ scale: y, orient: "left", at: left, span: [left, right], title: L.yTop, count: 4 }));
  out.push(axis({ scale: x, orient: "bottom", at: top + h1, span: [top, top + h1], title: L.xTop, count: narrow ? 4 : 5 }));
  if (m.wFit >= 1 && m.wFit <= WMAX) out.push(el("line", { x1: x(m.wFit), x2: x(m.wFit), y1: top, y2: top + h1, stroke: C.ink3, "stroke-dasharray": "2 3" }));
  out.push(el("path", { d: linePath(ws.map((k, i) => [x(k), y(curves[i].started)])), fill: "none", stroke: C.ink3, "stroke-width": 1.5 }));
  out.push(el("path", { d: linePath(ws.map((k, i) => [x(k), y(curves[i].valid)])), fill: "none", stroke: R.sut, "stroke-width": 2 }));
  out.push(el("line", { x1: x(p.w), x2: x(p.w), y1: top, y2: top + h1, stroke: R.mark, "stroke-width": 1.5, "stroke-dasharray": "4 3" }));
  out.push(el("circle", { cx: x(p.w), cy: y(m.valid), r: 4.4, fill: R.sut, stroke: C.paper, "stroke-width": 1.5 }));

  // Lower panel. The limit's label sits above the plot, clear of the grid lines.
  const top2 = top + h1 + 74;
  const x2 = linear([0, XMAX_MIN], [left, right]);
  const y2 = linear([0, nice], [top2 + h2, top2]);
  out.push(axis({ scale: y2, orient: "left", at: left, span: [left, right], title: L.yLow, count: 4 }));
  out.push(axis({ scale: x2, orient: "bottom", at: top2 + h2, span: [top2, top2 + h2], title: tpl(L.xLow, { m: XMAX_MIN - BIN_MIN }), count: narrow ? 4 : 6 }));
  const bw = x2(BIN_MIN) - x2(0);
  for (let b = 0; b < nb; b++) {
    let yy = top2 + h2;
    for (const [v, color] of [[ok[b], R.sut], [pushed[b], R.warn], [failed[b], R.fail]] as const) {
      if (v <= 0) continue;
      const hh = (top2 + h2) - y2(v);
      out.push(el("rect", { x: x2(b * BIN_MIN) + 0.5, y: yy - hh, width: Math.max(0.5, bw - 1), height: hh, fill: color }));
      yy -= hh;
    }
  }
  const lx = x2(LIMIT_S / 60);
  out.push(el("line", { x1: lx, x2: lx, y1: top2 - 14, y2: top2 + h2, stroke: R.mark, "stroke-width": 1.5, "stroke-dasharray": "4 3" }));
  out.push(text(lx + 5, top2 - 6, L.limit, { "font-size": TYPE.small, fill: R.mark }));
  const lg2 = legend(10, top2 + h2 + 44, W - 20, [
    { kind: "band", color: R.sut, label: L.okL },
    { kind: "band", color: R.warn, label: L.pushedL },
    { kind: "band", color: R.fail, label: L.failL },
  ]);
  out.push(lg2.svg);
  const ro = readoutNum(tpl(L.read, vars(p, lang)), W, top2 + h2 + 44 + lg2.height + 6);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c22-throughput",
  title: { en: "Concurrency against rate limits", zh: "并发数与速率限制" },
  labels,
  params,
  actions: [
    { label: { en: "Within the limits: 60 workers", zh: "限额之内：60 个并发" }, run: (p) => ({ ...p, w: 60 }) },
    { label: { en: "Working limit", zh: "改用只计工作时间的限额" }, run: (p) => ({ ...p, wait: false }) },
  ],
  snapshots: {
    fit: (p) => ({ ...p, w: 60 }),
    work: (p) => ({ ...p, wait: false }),
    none: (p) => ({ ...p, retry: "none", w: 95 }),
    three: (p) => ({ ...p, retry: "three", w: 100 }),
    nocache: (p) => ({ ...p, h: 0, w: 200 }),
    scale: (p) => ({ ...p, tier: "scale", w: 200, h: 0.95 }),
    one: (p) => ({ ...p, w: 1 }),
  },
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
