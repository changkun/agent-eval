// What checkpoints save when a long trial is interrupted. The operations project's
// simulated companion data has 240 trials of a simulated year; 12 of them were cut short
// by an infrastructure error (8 rate-limit errors, 4 simulator errors). Each row is one of
// them, drawn from day 0 to the simulated day it reached (days_completed). Without
// checkpoints a rerun starts again from day 0, so all the tokens and hours the trial had
// used are lost; with a checkpoint every k simulated days it resumes from the latest one
// and loses only the days since. Tokens and hours are spread evenly over the days a trial
// reached, an approximation. With the gateway toggle on, the model gateway retries
// rate-limited calls with backoff, so the 8 rate-limit errors become waits instead of
// interruptions (the trial runs longer, nothing is lost); the 4 simulator errors remain.
// A resumed trial is marked as resumed, with the day it resumed from, so that the report
// can list resumed trials apart and compare them with uninterrupted ones.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { el, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { R } from "./lib/roles.ts";
import { dataset } from "./lib/dataset.ts";
import { readoutNum } from "./lib/intervals.ts";

const YEAR = 365;

interface Cut { system: string; task: string; trial: number; kind: "rate_limit" | "sim_error"; day: number; tokens: number; hours: number }

const ALL = (() => {
  const rows = dataset("operations").trials.rows as Record<string, unknown>[];
  let tokens = 0;
  const cuts: Cut[] = [];
  for (const r of rows) {
    const tok = Number(r.tokens_in) + Number(r.tokens_out);
    tokens += tok;
    if (!r.infra_error) continue;
    cuts.push({ system: String(r.system), task: String(r.task), trial: Number(r.trial), kind: r.infra_error as Cut["kind"], day: Number(r.days_completed), tokens: tok, hours: Number(r.seconds) / 3600 });
  }
  cuts.sort((a, b) => a.day - b.day);
  return { cuts, tokens, trials: rows.length };
})();

type P = { k: number; gateway: boolean };

function loss(p: P) {
  let tokNo = 0, hNo = 0, tokCk = 0, hCk = 0, n = 0, resumed = 0;
  for (const c of ALL.cuts) {
    if (p.gateway && c.kind === "rate_limit") continue;
    n++;
    tokNo += c.tokens; hNo += c.hours;
    const since = c.day % p.k, share = c.day > 0 ? since / c.day : 0;
    tokCk += c.tokens * share; hCk += c.hours * share;
    if (c.day >= p.k) resumed++;
  }
  return { n, tokNo, hNo, tokCk, hCk, resumed, perTrial: Math.floor((YEAR - 1) / p.k) };
}

// Tokens in the units of each edition: 亿 or 万 in Chinese, millions in English.
function tok(v: number, lang: Lang): string {
  if (lang === "en") return `${v >= 1e7 ? Math.round(v / 1e6) : (v / 1e6).toFixed(1)} million`;
  if (v >= 1e8) return `${(v / 1e8).toFixed(2)} 亿`;
  return `${v >= 1e5 ? Math.round(v / 1e4).toLocaleString("en-US") : (v / 1e4).toFixed(1)} 万`;
}
// A short system tag for the phone's row labels: M2-H1+ becomes M2+.
const shortSys = (s: string) => s.replace(/-H\d+/, "");
const labels = {
  zh: {
    x: "中断时到达的模拟日", rate: "因限流中断", sim: "因仿真器出错中断", waits: "限流改为等待，不中断",
    kept: "检查点保住的部分", lost: "中断后要重跑的部分", ck: "检查点",
    row: "{s} · {t} · 第 {i} 次", rowShort: "{ss} {t}/{i}",
    read: "长期经营项目的随书模拟数据中，240 次试验有 {all} 次被基础设施错误中断{gw}。没有检查点，{n} 次都从第 0 天重跑，白花约 {tokNo} token、{hNo} 小时。每 {k} 个模拟日存一个检查点，{lossText}，其中 {resumed} 次从检查点续跑，结果里标为续跑并写明从第几天续起；没到第一个检查点的从头重跑。一次完整的试验要写 {per} 个检查点。token 和用时按到达的天数平均分摊，是近似。",
    gwOn: "；限流交给模型网关退避重试后，8 次限流不再中断，剩下 4 次仿真器出错",
    gwOff: "（8 次限流，4 次仿真器出错）",
    lossSome: "只丢最后一个检查点之后的部分：约 {tokCk} token、{hCk} 小时（{share}）",
    lossNone: "中断的那一天刚存过检查点，几乎不丢",
    describe: "长期经营项目的模拟数据中被中断的试验，每 {k} 个模拟日一个检查点：没有检查点时重跑要白花约 {tokNo} token、{hNo} 小时，有检查点时{lossShort}。",
  },
  en: {
    x: "Simulated day reached when interrupted", rate: "cut by a rate limit", sim: "cut by a simulator error", waits: "rate limit becomes a wait",
    kept: "kept by checkpoints", lost: "to be rerun after the interruption", ck: "checkpoint",
    row: "{s} · {t} · trial {i}", rowShort: "{ss} {t}/{i}",
    read: "In the companion simulated data of the long-running business project, {all} of 240 trials were cut short by an infrastructure error{gw}. Without checkpoints all {n} rerun from day 0, wasting about {tokNo} tokens and {hNo} hours. With a checkpoint every {k} simulated days {lossText}; {resumed} of them resume from a checkpoint and are marked as resumed, with the day they resumed from; those that had not reached the first checkpoint rerun from the start. A full trial writes {per} checkpoints. Tokens and hours are spread evenly over the days reached, an approximation.",
    gwOn: "; once the model gateway retries rate-limited calls with backoff, the 8 rate-limit errors no longer interrupt, leaving 4 simulator errors",
    gwOff: " (8 rate-limit errors, 4 simulator errors)",
    lossSome: "only the part after the latest checkpoint is lost: about {tokCk} tokens and {hCk} hours ({share})",
    lossNone: "a checkpoint was written on the very day of each interruption, so almost nothing is lost",
    describe: "The interrupted trials of the simulated data of the long-running business project with a checkpoint every {k} simulated days: rerunning without checkpoints wastes about {tokNo} tokens and {hNo} hours, with checkpoints {lossShort}.",
  },
};

const params = {
  k: {
    kind: "range", label: { en: "Checkpoint every (simulated days)", zh: "每隔几个模拟日存一个检查点" }, min: 1, max: 365, default: 30, step: 1,
    marks: [{ value: 7, label: { en: "week", zh: "一周" } }, { value: 30, label: { en: "month", zh: "一月" } }, { value: 91, label: { en: "quarter", zh: "一季" } }],
  },
  gateway: { kind: "toggle", label: { en: "Gateway retries rate-limited calls", zh: "限流交给网关退避重试" }, default: false },
} as const;

function vars(p: P, lang: Lang) {
  const L = labels[lang], l = loss(p);
  const ck = { tokCk: tok(l.tokCk, lang), hCk: l.hCk.toFixed(1), share: pct(l.tokNo > 0 ? l.tokCk / l.tokNo : 0) };
  const none = l.tokCk < 5e3;
  return {
    all: ALL.cuts.length, gw: p.gateway ? L.gwOn : L.gwOff, n: l.n, tokNo: tok(l.tokNo, lang), hNo: l.hNo.toFixed(1),
    k: p.k, ...ck, resumed: l.resumed, per: l.perTrial,
    lossText: none ? L.lossNone : tpl(L.lossSome, ck),
    lossShort: none ? (lang === "zh" ? "几乎不丢" : "almost nothing") : lang === "zh" ? `约 ${ck.tokCk} token、${ck.hCk} 小时` : `about ${ck.tokCk} tokens and ${ck.hCk} hours`,
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, p = st.p, narrow = W < 520;
  const out: string[] = [];
  const lg = legend(10, 14, W - 20, [
    { kind: "band", color: C.rule, label: L.kept },
    { kind: "band", color: R.warn, label: L.lost },
    { kind: "line", color: R.sut, label: L.ck, width: 1.5 },
    p.gateway ? { kind: "dash", color: C.ink3, label: L.waits, width: 1 } : { kind: "dot", color: C.ink2, label: L.rate },
    { kind: "ring", color: C.ink2, label: L.sim },
  ]);
  out.push(lg.svg);
  const labW = narrow ? 84 : 176, left = labW + 12, right = W - 18;
  const top = 14 + lg.height + 14, rowH = narrow ? 24 : 26;
  const x = linear([0, YEAR], [left, right]);
  const h = ALL.cuts.length * rowH;
  out.push(axis({ scale: x, orient: "bottom", at: top + h + 4, span: [top, top + h + 4], title: L.x, count: narrow ? 4 : 6 }));
  ALL.cuts.forEach((c, i) => {
    const y = top + i * rowH + rowH / 2;
    const off = p.gateway && c.kind === "rate_limit";
    const name = tpl(narrow ? L.rowShort : L.row, { s: c.system, ss: shortSys(c.system), t: c.task, i: c.trial });
    out.push(text(left - 8, y + 4, name, { "font-size": TYPE.small, "text-anchor": "end", class: off ? "fig-t-muted" : undefined, opacity: off ? 0.55 : undefined }));
    if (off) {
      out.push(el("line", { x1: x(0), x2: x(c.day), y1: y, y2: y, stroke: C.ink3, "stroke-dasharray": "3 3", opacity: 0.6 }));
      return;
    }
    const last = c.day - (c.day % p.k);
    out.push(el("rect", { x: x(0), y: y - 6, width: x(last) - x(0), height: 12, fill: C.rule }));
    out.push(el("rect", { x: x(last), y: y - 6, width: Math.max(1, x(c.day) - x(last)), height: 12, fill: R.warn }));
    for (let d = p.k; d <= c.day && p.k >= 3; d += p.k) out.push(el("line", { x1: x(d), x2: x(d), y1: y - 8, y2: y + 8, stroke: R.sut, "stroke-width": 1.5 }));
    // The cause, at the end of the bar: a dot for a rate limit, a ring for the simulator.
    const ex = x(c.day) + 7;
    if (c.kind === "rate_limit") out.push(el("circle", { cx: ex, cy: y, r: 4, fill: C.ink2, stroke: C.paper, "stroke-width": 1.5 }));
    else out.push(el("circle", { cx: ex, cy: y, r: 3.6, fill: C.paper, stroke: C.ink2, "stroke-width": 1.8 }));
  });
  const ro = readoutNum(tpl(L.read, vars(p, lang)), W, top + h + 4 + 50);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c22-resume",
  title: { en: "Interrupted long trials and checkpoints", zh: "被中断的长时程试验与检查点" },
  labels,
  params,
  snapshots: {
    week: (p) => ({ ...p, k: 7 }),
    daily: (p) => ({ ...p, k: 1 }),
    none: (p) => ({ ...p, k: 365 }),
    gateway: (p) => ({ ...p, gateway: true }),
  },
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
