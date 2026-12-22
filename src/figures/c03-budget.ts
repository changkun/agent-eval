// What one exercise costs on each running project: trials to run (horizontal, log
// scale) against tokens per trial (vertical, log scale). A project is a bar from the
// low to the high end of its estimated tokens per trial; the dashed diagonals are
// totals, so a bar's position against them reads as the exercise's whole token bill.
// Where an exercise is done on the simulated companion dataset instead, the bar is
// drawn hollow at the trials running it would take. The per-trial ranges are the
// chapter's order-of-magnitude estimates; only the long-running business project's
// full version leans on a published number (a Vending-Bench run, about 25 million
// tokens), which the toggle marks.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis, titledLeft } from "bookkit/figures/lib/axis.ts";
import { log } from "bookkit/figures/lib/scale.ts";
import { el, labelWidth, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { readout } from "bookkit/figures/lib/rows.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { R } from "./lib/roles.ts";
import { axisGrid, gapLines, textBox, type Box } from "./lib/charts.ts";

type Key = "coding" | "travel" | "operations" | "research" | "robot";
const KEYS: Key[] = ["coding", "travel", "operations", "research", "robot"];
const COLOR: Record<Key, string> = { coding: R.s1, travel: R.s2, operations: R.s3, research: R.s4, robot: C.c1 };
// Tokens per trial of the starter version, low and high end of the estimate.
const PER: Record<Key, [number, number]> = {
  coding: [1e5, 1e6], travel: [1e5, 1e6], operations: [1e6, 1e7], research: [1e6, 1e7], robot: [1e4, 1e5],
};
const FULL_OPS: [number, number] = [1e7, 1e8];
const VENDING = 2.5e7; // "Most runs consume around 25 million tokens" (Vending-Bench)

// Trials each exercise asks of a project: a number to run, or [number, "data"] when
// the exercise is done on the simulated dataset (the number is what running would take).
type Need = number | [number, "data"];
const EXERCISES: Record<string, Record<Key, Need>> = {
  c02: { coding: 60, travel: 60, operations: 10, research: 10, robot: 60 },
  c09: { coding: 240, travel: 240, operations: [240, "data"], research: [240, "data"], robot: 240 },
  c15: { coding: 150, travel: 150, operations: [150, "data"], research: [150, "data"], robot: 150 },
  c17: { coding: 180, travel: 180, operations: [180, "data"], research: [180, "data"], robot: [180, "data"] },
};

const words = {
  zh: {
    letters: ["编", "旅", "经", "研", "机"],
    names: ["编码与运维", "旅行预订与客服", "长期经营", "开放式研究", "机器人（LLM 加技能库）"],
    ex: {
      c02: "第 2 章，第一次评估：20 个任务 × 3 次试验；长期经营与开放式研究减为 5 × 2",
      c09: "第 9 章，被测系统配置：4 档预算 × 20 个任务 × 3 次试验",
      c15: "第 15 章，一个系统的结果：30 个任务 × 5 次试验",
      c17: "第 17 章，比较两个系统：2 个版本 × 30 个任务 × 3 次试验",
    } as Record<string, string>,
  },
  en: {
    letters: ["C", "T", "B", "R", "M"],
    names: ["Coding and operations", "Travel booking", "Long-running business", "Open-ended research", "Robot (LLM with a skill library)"],
    ex: {
      c02: "Chapter 2, first evaluation: 20 tasks × 3 trials; long-running business and open-ended research reduced to 5 × 2",
      c09: "Chapter 9, configuration of the system under test: 4 budget levels × 20 tasks × 3 trials",
      c15: "Chapter 15, one system: 30 tasks × 5 trials",
      c17: "Chapter 17, comparing two systems: 2 versions × 30 tasks × 3 trials",
    } as Record<string, string>,
  },
};

const labels = {
  zh: {
    x: "要运行的试验次数（对数刻度）", y: "单次试验的 token（对数刻度）",
    total: "合计 {v}", data: "用模拟数据", full: "长期经营完整版本", vending: "原版 Vending-Bench 一次试验约 2500 万 token",
    run: "{name} {n} 次，合计约 {lo} 到 {hi} token", useData: "{name}用模拟数据，按通用规模运行要 {n} 次",
    read: "{ex}。{items}。学习得到的机器人策略不消耗 token，按仿真时间计。",
    describe: "单次试验 token 的估计范围乘以试验次数，得到一个练习的总量。{ex}。{items}。",
  },
  en: {
    x: "Trials to run (log scale)", y: "Tokens per trial (log scale)",
    total: "total {v}", data: "simulated data", full: "business, full version", vending: "one trial of the original Vending-Bench, about 25M tokens",
    run: "{name}: {n} trials, about {lo} to {hi} tokens", useData: "{name}: simulated data; running it at the general scale would take {n} trials",
    read: "{ex}. {items}. A learned robot policy uses no tokens and is counted by simulation time.",
    describe: "The estimated range of tokens per trial times the number of trials gives the total of an exercise. {ex}. {items}.",
  },
};

const params = {
  exercise: {
    kind: "choice", label: { en: "Exercise", zh: "练习" }, default: "c02", control: "buttons",
    options: [
      { value: "c02", label: { en: "Ch. 2", zh: "第 2 章" } },
      { value: "c09", label: { en: "Ch. 9", zh: "第 9 章" } },
      { value: "c15", label: { en: "Ch. 15", zh: "第 15 章" } },
      { value: "c17", label: { en: "Ch. 17", zh: "第 17 章" } },
    ],
  },
  full: { kind: "toggle", label: { en: "Business, full version", zh: "长期经营的完整版本" }, default: false },
} as const;

type P = { exercise: string; full: boolean };

// 1e6 -> "100 万", 2.4e8 -> "2.4 亿", 6e4 -> "6 万"; English: 1M, 240M, 60K.
function amount(v: number, lang: Lang): string {
  const r = (x: number) => (x >= 10 ? String(Math.round(x)) : String(Math.round(x * 10) / 10));
  if (lang === "zh") {
    if (v >= 1e8) return `${r(v / 1e8)} 亿`;
    if (v >= 1e4) return `${r(v / 1e4)} 万`;
    return r(v);
  }
  if (v >= 1e9) return `${r(v / 1e9)}B`;
  if (v >= 1e6) return `${r(v / 1e6)}M`;
  if (v >= 1e3) return `${r(v / 1e3)}K`;
  return r(v);
}

function need(k: Key, ex: string): { n: number; data: boolean } {
  const v = (EXERCISES[ex] ?? EXERCISES.c02)[k];
  return typeof v === "number" ? { n: v, data: false } : { n: v[0], data: true };
}

function items(st: State<P>, lang: Lang): string {
  const L = labels[lang], ws = words[lang];
  const sep = lang === "zh" ? "；" : "; ";
  return KEYS.map((k, j) => {
    const { n, data } = need(k, st.p.exercise);
    if (data) return tpl(L.useData, { name: ws.names[j], n });
    return tpl(L.run, { name: ws.names[j], n, lo: amount(PER[k][0] * n, lang), hi: amount(PER[k][1] * n, lang) });
  }).join(sep);
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], ws = words[lang], W = st.w, narrow = W < 520;
  const top = 12, height = narrow ? 230 : 270;
  const yS = log([1e3, 1e9], [top + height, top]);
  const yFmt = (v: number) => amount(v, lang);
  const left = titledLeft({ scale: yS, count: 6, format: yFmt }, narrow ? 50 : 60);
  const right = W - 12;
  const XMIN = 2, XMAX = 500;
  const xS = log([XMIN, XMAX], [left, right]);
  const out: string[] = [];
  // Where the labels go, first: the gridlines and the dashed totals stop short of them.
  const boxes: Box[] = [];
  // Totals: x · y = T is a straight diagonal on two log axes, labelled at its upper-left
  // end, left of where the bars stand.
  const totals: Array<{ seg: [number, number, number, number]; px: number; py: number; s: string }> = [];
  for (const T of [1e6, 1e7, 1e8, 1e9, 1e10]) {
    const x0 = Math.max(XMIN, T / 1e9), x1 = Math.min(XMAX, T / 1e3);
    if (x0 >= x1) continue;
    const px = xS(x0), py = yS(T / x0);
    const s = tpl(L.total, { v: amount(T, lang) });
    totals.push({ seg: [px, py, xS(x1), yS(T / x1)], px, py, s });
    boxes.push(textBox(px + 4, py + 12, s));
  }
  const gap = narrow ? 13 : 17;
  const bars = KEYS.map((k, j) => {
    const { n, data } = need(k, st.p.exercise);
    const x = xS(n) + (j - 2) * gap;
    const [lo, hi] = PER[k];
    boxes.push(textBox(x, yS(hi) - 5, ws.letters[j], TYPE.small, "middle"));
    return { k, j, data, x, y1: yS(hi), y2: yS(lo) };
  });
  // The full version of the business project: a year simulated, at the trials the
  // chapter 2 exercise would run, with the published Vending-Bench run marked. The
  // Vending-Bench run is named in the key below: next to the bar its label would cover
  // the letters of the bars beside it.
  const fullX = xS(need("operations", st.p.exercise).n) + 3 * gap;
  const anchorRight = fullX + 12 + labelWidth(L.full, 5.8, 11) + 4 < right;
  if (st.p.full) boxes.push(textBox(fullX, yS(FULL_OPS[1]) - 5, L.full, TYPE.small, anchorRight ? "start" : "end"));
  out.push(...axisGrid(yS, "left", [left, right], {}, boxes));
  out.push(...axisGrid(xS, "bottom", [top, top + height], {}, boxes));
  out.push(axis({ scale: yS, orient: "left", at: left, span: [left, right], grid: false, title: L.y, format: yFmt }));
  out.push(axis({ scale: xS, orient: "bottom", at: top + height, span: [top, top + height], grid: false, title: L.x }));
  for (const t of totals) {
    out.push(...gapLines([t.seg], boxes, { stroke: C.ink3, "stroke-width": 1, "stroke-dasharray": "3 4" }));
    out.push(text(t.px + 4, t.py + 12, t.s, { "font-size": TYPE.small, class: "fig-t-muted" }));
  }
  for (const { k, j, data, x, y1, y2 } of bars) {
    const c = COLOR[k];
    out.push(el("rect", {
      x: x - 4, y: y1, width: 8, height: y2 - y1, rx: 3,
      fill: data ? C.paper : c, "fill-opacity": data ? undefined : 0.85,
      stroke: c, "stroke-width": data ? 1.6 : 1, "stroke-dasharray": data ? "3 2" : undefined,
    }));
    out.push(text(x, y1 - 5, ws.letters[j], { "font-size": TYPE.small, "text-anchor": "middle", class: "fig-t-strong fig-t-halo", fill: c }));
  }
  if (st.p.full) {
    const x = fullX;
    const y1 = yS(FULL_OPS[1]), y2 = yS(FULL_OPS[0]);
    out.push(el("rect", { x: x - 4, y: y1, width: 8, height: y2 - y1, rx: 3, fill: "none", stroke: COLOR.operations, "stroke-width": 1.6 }));
    const vy = yS(VENDING);
    out.push(el("line", { x1: x - 8, x2: x + 8, y1: vy, y2: vy, stroke: C.ink, "stroke-width": 2 }));
    out.push(text(x, y1 - 5, L.full, { "font-size": TYPE.small, "text-anchor": anchorRight ? "start" : "end", class: "fig-t-muted" }));
  }
  // Key: letter, colour and name of each project, and the hollow bar.
  let ky = top + height + 52;
  let kx = 8;
  const keyParts: string[] = [];
  KEYS.forEach((k, j) => {
    const lab = `${ws.letters[j]} ${ws.names[j]}`;
    const w = lab.length * (lang === "zh" ? 11.5 : 6.4) + 26;
    if (kx + w > W - 8) { kx = 8; ky += 18; }
    keyParts.push(el("rect", { x: kx, y: ky - 9, width: 8, height: 11, rx: 2, fill: COLOR[k] }));
    keyParts.push(text(kx + 13, ky, lab, { "font-size": TYPE.small, class: "fig-t-muted" }));
    kx += w;
  });
  const dw = 120;
  if (kx + dw > W - 8) { kx = 8; ky += 18; }
  keyParts.push(el("rect", { x: kx, y: ky - 9, width: 8, height: 11, rx: 2, fill: C.paper, stroke: C.ink3, "stroke-dasharray": "3 2" }));
  keyParts.push(text(kx + 13, ky, L.data, { "font-size": TYPE.small, class: "fig-t-muted" }));
  kx += dw;
  if (st.p.full) {
    const vw = labelWidth(L.vending, 5.8, 11) + 26;
    if (kx + vw > W - 8) { kx = 8; ky += 18; }
    keyParts.push(el("line", { x1: kx - 2, x2: kx + 10, y1: ky - 4, y2: ky - 4, stroke: C.ink, "stroke-width": 2 }));
    keyParts.push(text(kx + 15, ky, L.vending, { "font-size": TYPE.small, class: "fig-t-muted" }));
  }
  out.push(...keyParts);
  const ro = readout(tpl(L.read, { ex: ws.ex[st.p.exercise] ?? ws.ex.c02, items: items(st, lang) }), W, ky + 24);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  const ws = words[lang];
  return tpl(labels[lang].describe, { ex: ws.ex[st.p.exercise] ?? ws.ex.c02, items: items(st, lang) });
}

export default defineFigure({
  name: "c03-budget",
  title: { en: "What one exercise costs on each project", zh: "一个练习在各项目上的花费" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
