// What METR found when model judges rated evaluation tasks that models had built (real
// data: METR, "AI R&D-relevant model capabilities are improving rapidly and are getting
// harder to measure", 2026-11-20, Figure 9,
// right panel; the 705 judgments and nine binned means are copied from the figure's
// published data file). In the task "Making METR tasks" fifteen models each built
// evaluation tasks in three runs (45 tasks); seventeen judge models and one human rater
// at METR rated each task's usefulness from 0 to 1, two of the judges only the 15 tasks
// of the second run (15 x 45 + 15 + 15 = 705). Each dot is one judgment: the x
// position is the task maker's METR Capability Index (MCI) minus the judge's, the y
// position the judge's rating minus the human's. The nine larger marks are METR's binned
// means with their 95% intervals (four bins where the judge is weaker, the same-model
// judgments, four bins where the judge is stronger), drawn at each bin's mean MCI gap.
// The ratings depend on METR's own view of what makes a useful task, there is one human
// scorer, and the lowest-ability makers' tasks sit near zero for everyone (floor effects).

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { frame, legend } from "bookkit/figures/lib/plot.ts";
import { readout } from "bookkit/figures/lib/rows.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { R } from "./lib/roles.ts";
import { clearOf, frameAxesGap, textBox, type Spot } from "./lib/charts.ts";

// [MCI gap, judge rating minus human rating] for each of the 705 judgments.
const FLAT: number[] = [0,0.07,-60,-0.07,-306,0.02,-206,0.03,-208,0.17,-131,0.15,-43,0.2,15,0.18,-839,0.03,-361,0.0,-246,0.17,-133,0.25,-101,0.1,20,0.17,-602,0.0,0,0.34,-60,0.15,-306,-0.05,-206,0.18,-208,0.22,-131,0.2,-43,0.13,15,0.21,-839,0.02,-361,0.04,-246,-0.05,-133,-0.07,-101,0.32,20,0.38,-602,0.01,0,0.29,-60,0.22,-306,-0.03,-206,-0.05,-208,0.23,-131,0.1,-43,-0.03,15,0.1,-839,0.0,-361,0.03,-246,0.1,-133,0.03,-101,-0.05,20,0.25,-602,0.0,60,0.19,0,-0.07,-245,0.05,-146,0.23,-148,0.35,-70,0.45,17,0.52,75,0.26,-779,0.03,-300,0.0,-186,0.32,-73,0.42,-40,0.2,80,0.3,-541,0.0,60,0.49,0,0.27,-245,0.15,-146,0.32,-148,0.3,-70,0.45,17,0.21,75,0.33,-779,0.01,-300,0.06,-186,0.15,-73,0.08,-40,0.42,80,0.47,-541,0.01,60,0.34,0,0.4,-245,0.0,-146,0.1,-148,0.35,-70,0.45,17,0.12,75,0.3,-779,-0.01,-300,0.08,-186,0.15,-73,0.18,-40,0.1,80,0.38,-541,0.0,211,0.29,151,-0.03,-95,0.05,5,0.25,3,0.22,81,0.1,168,0.13,226,0.03,-628,0.04,-149,0.09,-35,0.03,78,0.03,110,0.27,231,0.25,-390,0.04,306,-0.01,245,0.11,0,0.25,100,0.28,98,0.33,175,0.42,263,0.52,321,0.14,-533,0.08,-55,0.05,60,0.35,172,0.22,205,0.38,326,0.3,-296,0.0,306,0.29,245,0.14,0,0.2,100,0.38,98,0.5,175,0.35,263,0.18,321,0.33,-533,0.09,-55,0.14,60,0.18,172,-0.02,205,0.29,326,0.32,-296,0.04,306,0.11,245,0.34,0,0.35,100,0.15,98,0.33,175,0.3,263,0.0,321,0.15,-533,0.02,-55,0.1,60,0.2,172,0.09,205,0.25,326,0.18,-296,0.0,206,0.07,146,0.08,-100,0.05,0,0.23,-2,0.37,76,0.47,163,0.48,221,0.28,-633,0.03,-154,0.0,-40,0.27,73,0.25,105,0.4,226,0.3,-396,0.0,206,0.44,146,0.32,-100,0.15,0,0.28,-2,0.42,76,0.43,163,0.23,221,0.31,-633,0.02,-154,0.09,-40,0.18,73,0.08,105,0.42,226,0.4,-396,0.02,206,0.24,146,0.37,-100,0.15,0,0.02,-2,0.25,76,0.49,163,0.07,221,0.3,-633,-0.01,-154,0.06,-40,0.15,73,0.16,105,0.3,226,0.35,-396,0.0,208,0.02,148,-0.15,-98,0.02,2,0.1,0,0.35,77,0.25,165,0.4,223,0.31,-631,0.05,-153,-0.02,-38,0.22,74,0.2,107,0.35,228,0.15,-394,0.0,208,0.42,148,0.2,-98,0.13,2,0.18,0,0.22,77,0.2,165,0.28,223,0.3,-631,0.01,-153,0.07,-38,0.03,74,-0.02,107,0.25,228,0.25,-394,0.01,208,0.29,148,0.32,-98,0.13,2,-0.1,0,0.25,77,0.27,165,0.02,223,0.2,-631,-0.01,-153,0.1,-38,0.05,74,0.26,107,0.25,228,0.1,-394,0.0,131,0.1,70,-0.07,-175,0.0,-76,0.13,-77,0.37,0,0.42,88,0.5,146,0.24,-709,0.03,-230,0.0,-115,0.25,-3,0.23,30,0.52,150,0.25,-471,0.0,131,0.44,70,0.19,-175,0.05,-76,0.23,-77,0.32,0,0.35,88,0.31,146,0.3,-709,0.02,-230,0.11,-115,0.2,-3,0.1,30,0.39,150,0.44,-471,0.01,131,0.21,70,0.27,-175,0.05,-76,-0.1,-77,0.15,0,0.37,88,0.12,146,0.21,-709,0.0,-230,0.16,-115,0.07,-3,0.13,30,0.35,150,0.32,-471,0.0,43,0.22,-17,-0.02,-263,-0.01,-163,0.05,-165,0.25,-88,0.37,0,0.42,58,0.26,-796,0.02,-318,-0.01,-203,0.24,-91,0.35,-58,0.05,63,0.25,-559,0.0,43,0.51,-17,0.19,-263,-0.05,-163,0.2,-165,0.27,-88,0.38,0,0.35,58,0.28,-796,0.01,-318,0.03,-203,0.18,-91,0.08,-58,0.45,63,0.45,-559,0.0,43,0.29,-17,0.32,-263,-0.05,-163,-0.07,-165,0.23,-88,0.3,0,0.17,58,0.25,-796,-0.02,-318,0.01,-203,0.07,-91,0.09,-58,0.17,63,0.38,-559,0.0,-15,0.05,-75,-0.17,-321,-0.02,-221,-0.02,-223,0.12,-146,-0.05,-58,0.12,0,0.16,-854,0.02,-376,-0.01,-261,0.15,-148,0.07,-116,-0.05,5,0.17,-617,0.0,-15,0.19,-75,0.04,-321,-0.11,-221,0.0,-223,0.1,-146,0.07,-58,0.03,0,0.08,-854,0.01,-376,0.02,-261,-0.12,-148,-0.09,-116,0.25,5,0.25,-617,0.0,-15,0.19,-75,0.22,-321,-0.1,-221,-0.15,-223,0.13,-146,-0.01,-58,-0.12,0,0.09,-854,-0.01,-376,0.02,-261,-0.05,-148,-0.02,-116,-0.08,5,0.2,-617,0.0,839,-0.13,779,0.46,533,0.45,633,0.68,631,0.75,709,0.09,796,-0.2,854,-0.17,0,0.5,479,0.05,593,0.17,706,0.35,738,0.6,859,-0.1,237,0.0,839,0.59,779,0.32,533,0.55,633,0.5,631,0.77,709,0.03,796,0.45,854,-0.12,0,0.74,479,0.39,593,0.18,706,-0.25,738,0.18,859,0.55,237,-0.01,839,0.09,779,-0.04,533,0.4,633,-0.25,631,0.85,709,0.52,796,0.35,854,-0.25,0,0.57,479,0.63,593,0.55,706,-0.19,738,0.25,859,0.2,237,0.0,361,0.19,300,-0.02,55,0.15,154,0.33,153,0.4,230,0.45,318,0.55,376,0.11,-479,0.1,0,0.35,115,0.32,227,0.32,260,0.45,380,0.23,-241,0.0,361,0.56,300,0.32,55,0.25,154,0.52,153,0.54,230,0.5,318,0.48,376,0.26,-479,0.09,0,0.59,115,0.35,227,0.28,260,0.37,380,0.36,-241,0.09,361,0.34,300,0.37,55,0.45,154,0.1,153,0.35,230,0.55,318,0.22,376,0.3,-479,0.07,0,0.58,115,0.65,227,0.56,260,0.33,380,0.4,-241,0.0,246,0.07,186,-0.12,-60,0.1,40,0.2,38,0.33,115,0.31,203,0.37,261,0.08,-593,0.03,-115,0.25,0,0.36,113,0.17,145,0.25,266,0.07,-356,0.0,246,0.36,186,0.02,-60,-0.03,40,0.08,38,0.32,115,0.28,203,0.26,261,0.13,-593,0.07,-115,0.17,0,0.11,113,-0.01,145,0.3,266,0.31,-356,0.04,246,0.17,186,0.22,-60,0.23,40,0.0,38,0.25,115,0.27,203,-0.08,261,0.03,-593,-0.03,-115,0.18,0,0.3,113,0.12,145,0.23,266,0.22,-356,0.0,133,0.17,73,0.08,-172,0.02,-73,0.23,-74,0.38,3,0.37,91,0.58,148,0.32,-706,0.03,-227,0.07,-113,0.35,0,0.48,33,0.58,153,0.31,-468,0.0,133,0.44,73,0.26,-172,0.03,-73,0.24,-74,0.5,3,0.47,91,0.31,148,0.34,-706,0.04,-227,0.15,-113,0.28,0,0.21,33,0.51,153,0.48,-468,-0.01,133,0.34,73,0.38,-172,0.23,-73,0.08,-74,0.3,3,0.35,91,0.2,148,0.29,-706,-0.01,-227,0.1,-113,0.27,0,0.32,33,0.37,153,0.46,-468,0.0,101,0.17,40,-0.01,-205,0.01,-105,0.07,-107,0.23,-30,0.26,58,0.48,116,0.32,-738,0.02,-260,0.03,-145,0.33,-33,0.38,0,0.42,121,0.29,-501,0.0,101,0.42,40,0.3,-205,-0.07,-105,0.28,-107,0.25,-30,0.31,58,0.3,116,0.41,-738,0.02,-260,0.09,-145,0.16,-33,0.21,0,0.57,121,0.53,-501,0.0,101,0.37,40,0.34,-205,-0.02,-105,-0.02,-107,0.23,-30,0.35,58,0.06,116,0.33,-738,-0.02,-260,0.06,-145,0.19,-33,0.1,0,0.33,121,0.5,-501,0.0,-20,0.25,-80,-0.05,-326,0.0,-226,-0.02,-228,0.15,-150,0.05,-63,0.3,-5,0.26,-859,0.03,-380,0.05,-266,0.27,-153,0.13,-121,0.02,0,0.31,-622,0.0,-20,0.32,-80,0.04,-326,-0.05,-226,0.1,-228,0.22,-150,0.05,-63,0.09,-5,0.24,-859,0.04,-380,0.14,-266,0.03,-153,-0.07,-121,0.45,0,0.5,-622,0.01,-20,0.15,-80,0.1,-326,-0.05,-226,-0.15,-228,0.25,-150,0.07,-63,0.07,-5,0.17,-859,-0.03,-380,0.1,-266,0.2,-153,0.06,-121,-0.05,0,0.32,-622,0.0,225,0.38,164,0.07,-81,0.15,18,0.29,17,0.26,94,0.32,182,0.31,240,0.3,-615,0.07,-136,0.34,-21,0.28,91,0.02,124,0.3,244,0.38,-377,0.01,602,0.27,541,0.33,296,0.4,396,0.33,394,0.9,471,0.5,559,0.5,617,-0.17,-237,0.2,241,0.35,356,0.07,468,0.1,501,0.27,622,-0.35,0,0.0,602,0.34,541,-0.28,296,0.25,396,0.5,394,0.07,471,0.45,559,0.03,617,-0.22,-237,0.29,241,0.39,356,0.13,468,0.33,501,0.27,622,0.36,0,-0.01,602,0.19,541,0.32,296,0.2,396,0.25,394,0.35,471,-0.13,559,0.32,617,-0.13,-237,0.27,241,0.98,356,0.25,468,-0.24,501,0.25,622,-0.25,0,0.0];
const POINTS: Array<[number, number]> = [];
for (let i = 0; i < FLAT.length; i += 2) POINTS.push([FLAT[i], FLAT[i + 1]]);

// METR's binned means: relation, judgments, mean MCI gap, mean difference, 95% interval.
const BINS: Array<{ rel: "weaker" | "same" | "stronger"; n: number; gap: number; mean: number; lo: number; hi: number }> = [
  { rel: "weaker", n: 84, gap: 575.6, mean: 0.235, lo: 0.130, hi: 0.359 },
  { rel: "weaker", n: 84, gap: 240.4, mean: 0.257, lo: 0.165, hi: 0.372 },
  { rel: "weaker", n: 84, gap: 128.2, mean: 0.290, lo: 0.207, hi: 0.357 },
  { rel: "weaker", n: 83, gap: 46.2, mean: 0.268, lo: 0.194, hi: 0.340 },
  { rel: "same", n: 45, gap: 0, mean: 0.298, lo: 0.173, hi: 0.431 },
  { rel: "stronger", n: 82, gap: -48.0, mean: 0.186, lo: 0.111, hi: 0.270 },
  { rel: "stronger", n: 81, gap: -130.8, mean: 0.136, lo: 0.075, hi: 0.212 },
  { rel: "stronger", n: 81, gap: -253.4, mean: 0.061, lo: -0.001, hi: 0.144 },
  { rel: "stronger", n: 81, gap: -592.0, mean: 0.019, lo: 0.002, hi: 0.062 },
];

const labels = {
  zh: {
    x: "出题模型与评审模型的能力指数之差（MCI）", y: "评审模型评分 − 人的评分",
    dot: "一次评分", bin: "分组均值与 95% 区间",
    left: "评审模型更强", right: "出题模型更强",
    read: "METR，2026 年 11 月 20 日。评审模型弱于出题模型的四组，平均比人的评分高 0.23 到 0.29（满分 1）；同一个模型评自己出的题，高 0.30（95% 区间 0.17 到 0.43）；评审模型越强，高出越少，最强的一组只高 0.02（0.00 到 0.06）。只有一个任务、一名人类评分者。",
    describe: "METR 的数据：17 个评审模型对 45 个由模型出的评估任务打分，与一名人类评分者比较。评审模型弱于或等同于出题模型时，平均比人高 0.23 到 0.30（满分 1）；评审模型明显更强时，差距缩小到 0.02。",
  },
  en: {
    x: "Capability index: task maker − judge (MCI)", y: "Judge model's score − person's score",
    dot: "one judgment", bin: "binned mean and 95% interval",
    left: "judge model stronger", right: "task maker stronger",
    read: "METR, November 20, 2026. In the four bins where the judge model is weaker than the task maker, scores are 0.23 to 0.29 higher than the person's on average (out of 1); a model judging its own tasks rates them 0.30 higher (95% interval 0.17 to 0.43); the stronger the judge model, the smaller the excess, down to 0.02 (0.00 to 0.06) in the strongest bin. One task, one human rater.",
    describe: "METR's data: 17 judge models rated 45 evaluation tasks built by models, and are compared with one human rater. When the judge model is weaker than or the same as the task maker, it rates 0.23 to 0.30 higher than the person on average (out of 1); when it is much stronger, the gap shrinks to 0.02.",
  },
};

function render(st: State<Record<string, never>>, lang: Lang): string {
  const L = labels[lang], W = st.w, narrow = W < 480;
  const out: string[] = [];
  const lg = legend(8, 14, W - 16, [
    { kind: "dot", color: R.grader, label: L.dot, opacity: 0.35 },
    { kind: "dot", color: C.ink, label: L.bin },
  ]);
  out.push(lg.svg);
  const fo = { w: W, top: 14 + lg.height + 14, height: narrow ? 230 : 280, xDomain: [-900, 900] as [number, number], yDomain: [-0.4, 1] as [number, number], xTitle: L.x, yTitle: L.y, yFormat: (v: number) => v.toFixed(1).replace("-", "−") };
  // On a phone the y title needs a little more room than the default margin gives.
  const f = frame({ ...fo, left: frame(fo).left + (narrow ? 8 : 0) });
  // The two direction labels sit either side of the zero line at the top, on one line,
  // moved down together until no point or bin is under either; the gridlines stop short
  // of them.
  const r = narrow ? 1.8 : 2.2;
  const marks = {
    dots: [...POINTS.map(([x, y]): [number, number, number] => [f.x(x), f.y(y), r]), ...BINS.map((b): [number, number, number] => [f.x(b.gap), f.y(b.mean), 5.2])],
    lines: [[[f.left, f.y(0)], [f.right, f.y(0)]] as Array<[number, number]>, ...BINS.map((b): Array<[number, number]> => [[f.x(b.gap), f.y(b.hi)], [f.x(b.gap), f.y(b.lo)]])],
  };
  const dirs: Array<[string, number, "start" | "end"]> = [["← " + L.left, f.x(0) - 6, "end"], [L.right + " →", f.x(0) + 6, "start"]];
  const fits = ([s, x, an]: [string, number, "start" | "end"], y: number) => {
    const b = textBox(x, y, s, TYPE.small, an);
    return b.x0 > f.left + 1 && b.x1 < f.right && clearOf(b, marks);
  };
  let ly = f.top + 12;
  for (let y = f.top + 12; y < f.bottom - 4; y += 6) if (dirs.every((d) => fits(d, y))) { ly = y; break; }
  const at: Spot[] = dirs.map(([, x, an]) => [x, ly, an]);
  const boxes = at.map((sp, i) => textBox(sp[0], sp[1], dirs[i][0], TYPE.small, sp[2]));
  out.push(frameAxesGap(f, { xTitle: L.x, yTitle: L.y, yFormat: (v) => v.toFixed(1).replace("-", "−"), xFormat: (v) => String(Math.round(v)).replace("-", "−") }, boxes));
  out.push(el("line", { x1: f.left, x2: f.right, y1: f.y(0), y2: f.y(0), stroke: C.ink3, "stroke-width": 1.2 }));
  out.push(el("line", { x1: f.x(0), x2: f.x(0), y1: f.top, y2: f.bottom, stroke: C.ink3, "stroke-width": 1, "stroke-dasharray": "3 3" }));
  at.forEach((sp, i) => out.push(text(sp[0], sp[1], dirs[i][0], { "text-anchor": sp[2], "font-size": TYPE.small, class: "fig-t-muted fig-t-halo" })));
  out.push(g({}, ...POINTS.map(([x, y]) => el("circle", { cx: f.x(x), cy: f.y(y), r: narrow ? 1.8 : 2.2, fill: R.grader, opacity: 0.3 }))));
  for (const b of BINS) {
    const cx = f.x(b.gap);
    out.push(el("line", { x1: cx, x2: cx, y1: f.y(b.hi), y2: f.y(b.lo), stroke: C.ink, "stroke-width": 2.2, "stroke-linecap": "round" }));
    out.push(el("circle", { cx, cy: f.y(b.mean), r: 4.4, fill: C.ink, stroke: C.paper, "stroke-width": 1.5 }));
  }
  const ro = readout(L.read, W - 16, f.bottom + 52);
  out.push(ro.svg);
  return svg(W, ro.end + 4, L.describe, ...out);
}

export default defineFigure({
  name: "c11-metr",
  title: { en: "Judge models overrate tasks made by stronger models", zh: "评审模型高估比自己强的模型出的题" },
  labels,
  params: {},
  render: (st, lang) => render(st as State<Record<string, never>>, lang),
  describe: (_st, lang) => labels[lang].describe,
});
