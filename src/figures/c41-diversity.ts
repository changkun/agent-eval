// Why content created with AI ideas can score higher piece by piece and still be less
// diverse as a whole: a constructed model in a two-dimensional "content space", made
// to illustrate the pattern Doshi and Hauser report for short stories, not fitted to
// their data.
//
// Forty writers each have an idea of their own, o_i ~ N(0, I). With AI help each also
// receives one AI idea, a_i = c + s z_i with z_i ~ N(0, I): the AI's ideas sit near one
// point c = (1.6, 1.0), and the spread s says how much they differ from writer to
// writer. A writer who leans on the AI idea by w writes the story (1 - w) o_i + w a_i;
// without AI the story is o_i itself, so the two conditions differ only in the AI idea.
// Readers rate a story from 1 to 9 by r(x) = 1 + 8 exp(-|x - c|^2 / (2 * 1.6^2)): the AI
// suggests ideas readers like. Collective diversity is measured as Doshi and Hauser
// measure similarity, against the rest of the condition: each story's distance to the
// centroid of the other 39, averaged over the stories.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { normal, rng } from "bookkit/figures/lib/random.ts";
import { readout, rows } from "bookkit/figures/lib/rows.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { el, g, svg } from "bookkit/figures/lib/svg.ts";
import { C } from "bookkit/figures/lib/theme.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { R } from "./lib/roles.ts";

type P = { w: number; s: number };

const N = 40;
const CX = 1.6, CY = 1.0, SR = 1.6;
const draw = (() => {
  const nrm = normal(rng(41));
  const own: Array<[number, number]> = [], z: Array<[number, number]> = [];
  for (let i = 0; i < N; i++) own.push([nrm(), nrm()]);
  for (let i = 0; i < N; i++) z.push([nrm(), nrm()]);
  return { own, z };
})();

const rating = ([x, y]: [number, number]) => 1 + 8 * Math.exp(-((x - CX) ** 2 + (y - CY) ** 2) / (2 * SR * SR));

function spread(S: Array<[number, number]>): number {
  let sx = 0, sy = 0;
  for (const [x, y] of S) { sx += x; sy += y; }
  let d = 0;
  for (const [x, y] of S) d += Math.hypot(x - (sx - x) / (S.length - 1), y - (sy - y) / (S.length - 1));
  return d / S.length;
}

export function model(w: number, s: number) {
  const ai = draw.z.map(([u, v]) => [CX + s * u, CY + s * v] as [number, number]);
  const story = draw.own.map(([x, y], i) => [(1 - w) * x + w * ai[i][0], (1 - w) * y + w * ai[i][1]] as [number, number]);
  const mean = (S: Array<[number, number]>) => S.reduce((a, q) => a + rating(q), 0) / S.length;
  return { ai, story, f0: mean(draw.own), f1: mean(story), d0: spread(draw.own), d1: spread(story) };
}

const labels = {
  zh: {
    own: "只靠自己写的故事", with: "用了 AI 点子的故事", idea: "AI 点子", ring: "读者打分的等高线（越往里越高）",
    score: "逐篇平均打分", diff: "故事之间的差异", alone: "只靠自己", helped: "用 AI 点子",
    down: "降到", up: "升到",
    fChange: "从 {f0} 升到 {f1}", fSame: "不变，都是 {f0}", dChange: "从 {d0} {dir} {d1}，变化 {dd}", dSame: "不变，都是 {d0}",
    read: "为说明而设。每位作者把故事向拿到的 AI 点子挪了 {w}。逐篇看，读者的平均打分{fs}（满分 9）；整体看，每篇故事到其余故事中心的平均距离{ds}。AI 点子彼此越像，整体的差异降得越多，而逐篇打分看不出这一点。",
    describe: "构造的例子：40 位作者各有自己的点子，用 AI 时每人另得一个 AI 点子，故事向它挪 {w}。读者的平均打分{fs}，故事之间的平均差异{ds}。",
  },
  en: {
    own: "stories written alone", with: "stories written with an AI idea", idea: "AI idea", ring: "contours of reader ratings (higher inside)",
    score: "Mean rating per story", diff: "Difference between stories", alone: "alone", helped: "with AI ideas",
    down: "falls to", up: "rises to",
    fChange: "rises from {f0} to {f1}", fSame: "stays at {f0}", dChange: "{dir} {d1} from {d0}, a change of {dd}", dSame: "stays at {d0}",
    read: "Set for illustration. Each writer moves the story {w} of the way to the AI idea received. Story by story, the mean reader rating {fs} (out of 9); as a whole, the mean distance of a story to the center of the others {ds}. The more alike the AI ideas, the more the whole loses in diversity, and ratings of single stories do not show it.",
    describe: "A constructed example: forty writers have ideas of their own; with AI each also receives one AI idea and moves the story {w} of the way to it. The mean reader rating {fs}, and the mean difference between stories {ds}.",
  },
};

const params = {
  w: { kind: "range", label: { en: "How far writers lean on the AI idea", zh: "作者向 AI 点子靠拢的程度" }, min: 0, max: 1, default: 0.4, step: 0.05, percent: true },
  s: { kind: "range", label: { en: "How much the AI ideas differ from each other", zh: "AI 点子彼此之间的差异" }, min: 0.1, max: 1.2, default: 0.3, step: 0.05 },
} as const;

function vars(p: P, lang: Lang) {
  const L = labels[lang], o = model(p.w, p.s);
  const dd = (o.d1 - o.d0) / o.d0;
  const v = {
    w: pct(p.w), f0: o.f0.toFixed(1), f1: o.f1.toFixed(1), d0: o.d0.toFixed(2), d1: o.d1.toFixed(2),
    dir: o.d1 <= o.d0 ? L.down : L.up, dd: (dd < 0 ? "−" : "+") + pct(Math.abs(dd)),
  };
  // Two values that print the same are reported as unchanged, not as a rise or a fall.
  return {
    ...v,
    fs: tpl(v.f0 === v.f1 ? L.fSame : L.fChange, v),
    ds: tpl(v.d0 === v.d1 ? L.dSame : L.dChange, v),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, p = st.p, o = model(p.w, p.s);
  const out: string[] = [];
  const lg = legend(8, 14, W - 16, [
    { kind: "ring", color: C.ink3, label: L.own },
    { kind: "dot", color: R.s1, label: L.with },
    { kind: "dot", color: R.s2, label: L.idea },
    { kind: "line", color: C.rule, label: L.ring, width: 1.4 },
  ]);
  out.push(lg.svg);
  // The space is abstract: no axes, a panel on one scale in both directions, with the
  // reader-rating contours around c. Wide, the bars stand beside the panel; on a phone,
  // under it. The domain holds every own idea and every AI idea at the widest spread, so
  // no dot is ever cut off (stories lie between the two).
  const side = W >= 640;
  const top = 14 + lg.height + 6, left = 8;
  const [X0, X1, Y0, Y1] = [-2.5, 5.4, -2.8, 3.7];
  const pw = side ? Math.round((W - 16) * 0.5) : W - 16, ph = Math.round(pw * (Y1 - Y0) / (X1 - X0));
  const x = linear([X0, X1], [left, left + pw]);
  const y = linear([Y0, Y1], [top + ph, top]);
  const k = pw / (X1 - X0);
  out.push(el("clipPath", { id: "c41-diversity-clip" }, el("rect", { x: left, y: top, width: pw, height: ph, rx: 4 })));
  const panel: string[] = [el("rect", { x: left, y: top, width: pw, height: ph, rx: 4, fill: C.panel })];
  for (const level of [7, 5, 3]) {
    const r = SR * Math.sqrt(2 * Math.log(8 / (level - 1)));
    panel.push(el("circle", { cx: x(CX), cy: y(CY), r: r * k, fill: "none", stroke: C.rule, "stroke-width": 1.4 }));
  }
  draw.own.forEach((q, i) => {
    const s = o.story[i];
    panel.push(el("line", { x1: x(q[0]), y1: y(q[1]), x2: x(s[0]), y2: y(s[1]), stroke: C.ink3, "stroke-width": 0.8, opacity: 0.6 }));
  });
  for (const q of draw.own) panel.push(el("circle", { cx: x(q[0]), cy: y(q[1]), r: 3.2, fill: "none", stroke: C.ink3, "stroke-width": 1.4 }));
  for (const q of o.ai) panel.push(el("circle", { cx: x(q[0]), cy: y(q[1]), r: 2.4, fill: R.s2 }));
  for (const q of o.story) panel.push(el("circle", { cx: x(q[0]), cy: y(q[1]), r: 3.6, fill: R.s1, stroke: C.paper, "stroke-width": 1 }));
  out.push(g({ "clip-path": "url(#c41-diversity-clip)" }, ...panel));

  // The two measures for the two conditions, as bars, each on its own scale.
  const bw = side ? W - (left + pw + 20) : W;
  const n = 4, rowH = 36;
  const by = side ? top + Math.max(0, Math.round((ph - n * rowH) / 2)) : top + ph + 14;
  const lay = rows({ w: bw, top: by, n, gutter: 196, noteGutter: 48, rowH: 26, narrowRowH: rowH });
  const bars: Array<[string, number, number, string]> = [
    [`${L.score} · ${L.alone}`, o.f0, 9, C.ink3],
    [`${L.score} · ${L.helped}`, o.f1, 9, R.s1],
    [`${L.diff} · ${L.alone}`, o.d0, 1.6, C.ink3],
    [`${L.diff} · ${L.helped}`, o.d1, 1.6, R.s1],
  ];
  const barParts: string[] = [];
  bars.forEach(([name, v, max, color], i) => {
    barParts.push(lay.label(i, name, { note: v.toFixed(i < 2 ? 1 : 2) }));
    const bx = linear([0, max], [lay.left, lay.right]);
    barParts.push(el("rect", { x: lay.left, y: lay.cy(i) - 6, width: Math.max(1, bx(Math.min(v, max)) - lay.left), height: 12, rx: 2, fill: color }));
  });
  barParts.push(lay.rule(1));
  out.push(g(side ? { transform: `translate(${W - bw},0)` } : {}, ...barParts));
  const bottom = Math.max(top + ph, lay.bottom);
  const ro = readout(tpl(L.read, vars(p, lang)), W - 16, bottom + 22);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), g({}, ...out));
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c41-diversity",
  title: { en: "Better piece by piece, less diverse as a whole", zh: "逐篇更好，整体更单一" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    none: (p) => ({ ...p, w: 0 }),
    heavy: (p) => ({ ...p, w: 0.8 }),
    varied: (p) => ({ ...p, w: 0.6, s: 1.1 }),
  },
});
