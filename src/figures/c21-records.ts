// The data model of an evaluation: four kinds of record and their keys. A task row is
// keyed by its id and its version; a trial row points at one task version and carries
// the configuration it ran with (model snapshot requested and returned, both harness
// versions, image digest, seed, simulated-user version), its attempt and its ending; a
// transcript belongs to one trial; a grade row is keyed by the trial and the grader
// version, so a regrade adds rows and never overwrites one. The buttons pick a change
// (a grader fixed, a model snapshot replaced, a task corrected, an image rebuilt): the
// records that get new rows are framed in magenta, the field that changed is magenta,
// and the readout says what is added, what is kept, and what it costs on the coding
// project's simulated companion data (token sums from data/coding/trials.csv, main
// design; one image per repository is an assumption for the illustration).

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { arrowMarker, el, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { wrap } from "./lib/cards.ts";
import { readoutNum } from "./lib/intervals.ts";
import { dataset } from "./lib/dataset.ts";
import { R } from "./lib/roles.ts";

type Rec = "task" | "trial" | "transcript" | "grade";
const RECS: Rec[] = ["task", "trial", "transcript", "grade"];
type Change = "none" | "grader" | "model" | "task" | "image";

// Fields of each record; the index of a field that a change touches is listed in HIT.
interface RecText { name: string; fields: string[] }
interface Texts {
  rec: Record<Rec, RecText>;
  one: string; many: string; added: string;
  read: Record<Change, string>;
  describe: string;
}

const zh: Texts = {
  rec: {
    task: { name: "任务", fields: ["键：任务 id ＋ 任务版本", "版本是任务内容的哈希", "评分器定义的 id", "属于哪个任务集，是否保留集"] },
    trial: { name: "试验", fields: ["键：试验 id", "指向：任务 id ＋ 任务版本", "请求的模型标识与返回的模型标识", "服务方、推理设置", "agent harness 版本", "评估 harness 版本", "镜像的摘要值、数据快照、种子", "模拟用户的模型快照与提示版本", "第几次试验、第几次尝试", "终止方式", "token、花费、时长"] },
    transcript: { name: "轨迹", fields: ["键：试验 id", "格式版本", "内容哈希", "终态快照与产物清单"] },
    grade: { name: "评分", fields: ["键：试验 id ＋ 评分器 id ＋ 评分器版本", "评审模型快照与提示版本", "结果：成功、失败或评分失败", "分数与评分时间"] },
  },
  one: "1 对 1", many: "1 对多", added: "＋新行",
  read: {
    none: "四种记录，每一行结果都能追到它的任务版本、环境、被测系统和评分器。选一种改动，看哪些记录要加新行。",
    grader: "评分器修好了：只加评分行。每份轨迹用新版本的评分器再评一次，旧评分行保留，试验与轨迹不动，不调用被测系统。随书编码项目（模拟数据）的 {all} 份轨迹全部重评，被测系统的 token 是 0；重做全部试验要约 {allTok} 亿 token。两个评分器版本的分数不放进同一张表里比较。",
    model: "模型快照换了：这个被测系统的试验、轨迹、评分都是新行；旧行留着，记的是旧快照。新旧快照只能靠同一组任务上的配对比较连起来。编码项目一个被测系统的主设计是 60 个任务 × 5 次试验 = 300 次，{sys} 约 {sysTok} 亿 token，串行约 {sysH} 小时（模拟数据）。",
    task: "一个任务改了（例如修正了参考答案）：任务升版本，这个任务在每个被测系统上重做；旧版本的试验保留，不与新版本的合并计算。编码项目一个任务在 7 个被测系统上各做 5 次，共 35 次试验，平均约 {taskTok} 万 token（模拟数据）。",
    image: "镜像重建了，摘要值变了：Dockerfile 一字没改，基础镜像和依赖也可能变了，用这个镜像的任务都要重做。设想每个代码仓库一个镜像：编码项目最大的仓库 {repo} 有 {repoTasks} 个任务，重做 {repoTrials} 次试验，约 {repoTok} 亿 token（模拟数据）。",
  },
  describe: "评估的数据模型：任务（键为任务 id 与版本）一对多地连到试验，试验一对一地连到轨迹、一对多地连到评分（键为试验与评分器版本）。{read}",
};

const en: Texts = {
  rec: {
    task: { name: "Task", fields: ["Key: task id + task version", "The version is a hash of the content", "Grader definition id", "Task set, held out or not"] },
    trial: { name: "Trial", fields: ["Key: trial id", "Points to: task id + task version", "Requested and returned model id", "Provider, reasoning settings", "Agent harness version", "Evaluation harness version", "Image digest, data snapshot, seed", "Simulated user's model snapshot and prompt version", "Trial number, attempt number", "Ending kind", "Tokens, cost, duration"] },
    transcript: { name: "Transcript", fields: ["Key: trial id", "Format version", "Content hash", "Final-state snapshot and artifact manifest"] },
    grade: { name: "Grade", fields: ["Key: trial id + grader id + grader version", "Judge model snapshot and prompt version", "Outcome: success, failure or grading failure", "Score and time graded"] },
  },
  one: "1 to 1", many: "1 to many", added: "+ new rows",
  read: {
    none: "Four kinds of record; every result row traces back to its task version, environment, system under test and grader. Pick a change to see which records get new rows.",
    grader: "A grader is fixed: only grade rows are added. Every transcript is graded again with the new grader version; old grade rows stay, trials and transcripts are untouched, and the system under test is not called. On the coding project's simulated data all {all} transcripts are regraded with 0 tokens of the system under test; rerunning every trial would take about {allTokEn} billion tokens. Scores from two grader versions do not go into one comparison.",
    model: "A model snapshot is replaced: this system's trials, transcripts and grades are new rows; old rows stay, recording the old snapshot. Old and new are linked only by a paired comparison on the same tasks. One system's main design in the coding project is 60 tasks × 5 trials = 300; {sys} takes about {sysTokEn} million tokens and about {sysH} hours run one after another (simulated data).",
    task: "A task is corrected (its reference answer fixed, say): the task gets a new version and is rerun on every system; trials of the old version stay but are not pooled with the new. One coding task on 7 systems × 5 trials is 35 trials, about {taskTokEn} million tokens on average (simulated data).",
    image: "An image is rebuilt and its digest changes: even with the Dockerfile untouched, the base image and dependencies may differ, so every task on that image is rerun. Suppose one image per repository: the coding project's largest repository {repo} has {repoTasks} tasks, {repoTrials} trials to rerun, about {repoTokEn} million tokens (simulated data).",
  },
  describe: "The data model of an evaluation: a task (keyed by id and version) has many trials; a trial has one transcript and many grades (keyed by trial and grader version). {read}",
};
const TEXTS: Record<Lang, Texts> = { zh, en };

// Which records get new rows, and which field indices are the change, per change.
const NEW: Record<Change, Rec[]> = {
  none: [], grader: ["grade"], model: ["trial", "transcript", "grade"], task: ["task", "trial", "transcript", "grade"], image: ["trial", "transcript", "grade"],
};
const HIT: Record<Change, Partial<Record<Rec, number[]>>> = {
  none: {}, grader: { grade: [0] }, model: { trial: [2] }, task: { task: [0, 1], trial: [1] }, image: { trial: [6] },
};

// The coding project's sizes, from the simulated companion data (main design).
const memo: { v?: Record<string, string> } = {};
function sizes(): Record<string, string> {
  if (memo.v) return memo.v;
  const d = dataset("coding");
  const rows = d.trials.rows as Record<string, unknown>[];
  const tok = (r: Record<string, unknown>) => Number(r.tokens_in) + Number(r.tokens_out);
  const main = rows.filter((r) => r.resource === "standard");
  const allTok = rows.reduce((s, r) => s + tok(r), 0);
  const sys = "M1-H1";
  const sysRows = main.filter((r) => r.system === sys);
  const sysTok = sysRows.reduce((s, r) => s + tok(r), 0);
  const sysH = sysRows.reduce((s, r) => s + Number(r.seconds), 0) / 3600;
  const byTask = new Map<string, number>();
  for (const r of main) byTask.set(r.task as string, (byTask.get(r.task as string) ?? 0) + tok(r));
  const taskTok = [...byTask.values()].reduce((s, x) => s + x, 0) / byTask.size;
  const repoOf = new Map((d.tasks.rows as Record<string, unknown>[]).map((t) => [t.task as string, t.repo as string]));
  const byRepo = new Map<string, { n: number; tok: number; tasks: Set<string> }>();
  for (const r of main) {
    const k = repoOf.get(r.task as string) as string;
    const a = byRepo.get(k) ?? { n: 0, tok: 0, tasks: new Set<string>() };
    a.n++; a.tok += tok(r); a.tasks.add(r.task as string); byRepo.set(k, a);
  }
  const [repo, big] = [...byRepo.entries()].sort((a, b) => b[1].tasks.size - a[1].tasks.size || a[0].localeCompare(b[0]))[0];
  const f1 = (x: number) => x.toFixed(1);
  memo.v = {
    all: rows.length.toLocaleString("en-US"), allTok: f1(allTok / 1e8), allTokEn: f1(allTok / 1e9),
    sys, sysTok: f1(sysTok / 1e8), sysTokEn: String(Math.round(sysTok / 1e6)), sysH: String(Math.round(sysH)),
    taskTok: (Math.round(taskTok / 1e4 / 100) * 100).toLocaleString("en-US"), taskTokEn: String(Math.round(taskTok / 1e6)),
    repo, repoTasks: String(big.tasks.size), repoTrials: String(big.n), repoTok: f1(big.tok / 1e8), repoTokEn: String(Math.round(big.tok / 1e6)),
  };
  return memo.v;
}

const labels = {
  zh: { title: "任务、试验、轨迹、评分：四种记录与它们的键" },
  en: { title: "Task, trial, transcript, grade: four records and their keys" },
};

const params = {
  change: {
    kind: "choice", label: { en: "What changed", zh: "改了什么" }, default: "none", control: "buttons",
    options: [
      { value: "none", label: { en: "Nothing", zh: "没改" } },
      { value: "grader", label: { en: "Grader fixed", zh: "评分器修好了" } },
      { value: "model", label: { en: "New model snapshot", zh: "模型快照换了" } },
      { value: "task", label: { en: "Task corrected", zh: "任务改了" } },
      { value: "image", label: { en: "Image rebuilt", zh: "镜像重建了" } },
    ],
  },
} as const;

type P = { change: Change };

interface Box { x: number; y: number; w: number; h: number; lines: { s: string; hit: boolean; first: boolean }[] }

function layoutBox(T: Texts, r: Rec, ch: Change, x: number, y: number, w: number): Box {
  const hits = new Set(HIT[ch][r] ?? []);
  const lines: Box["lines"] = [];
  T.rec[r].fields.forEach((f, i) => wrap(f, w - 30, TYPE.body).forEach((s, k) => lines.push({ s, hit: hits.has(i), first: k === 0 })));
  return { x, y, w, h: 30 + lines.length * 16 + 8, lines };
}

function drawBox(T: Texts, r: Rec, b: Box, ch: Change): string {
  const isNew = NEW[ch].includes(r);
  const out = [el("rect", { x: b.x, y: b.y, width: b.w, height: b.h, rx: 7, fill: r === "task" ? C.panel : C.paper, stroke: isNew ? R.mark : C.ink3, "stroke-width": isNew ? 2.2 : 1.2 })];
  out.push(text(b.x + 10, b.y + 20, T.rec[r].name, { "font-size": TYPE.label, class: "fig-t-strong" }));
  if (isNew) out.push(text(b.x + b.w - 10, b.y + 20, T.added, { "font-size": TYPE.small, fill: R.mark, "text-anchor": "end" }));
  let y = b.y + 30;
  for (const ln of b.lines) {
    y += 16;
    if (ln.first) out.push(text(b.x + 12, y - 4, "·", { "font-size": TYPE.body, class: ln.hit ? undefined : "fig-t-muted", fill: ln.hit ? R.mark : undefined }));
    out.push(text(b.x + 20, y - 4, ln.s, { "font-size": TYPE.body, class: ln.hit ? undefined : "fig-t-muted", fill: ln.hit ? R.mark : undefined }));
  }
  return out.join("");
}

function readText(T: Texts, ch: Change): string {
  return tpl(T.read[ch], sizes());
}

function render(st: State<P>, lang: Lang): string {
  const T = TEXTS[lang];
  const W = st.w, ch = st.p.change;
  const narrow = W < 560;
  const mk = `${st.uid}-a`;
  const out: string[] = [el("defs", {}, arrowMarker(mk, C.ink3))];
  const arrow = (pts: [number, number][]) => el("path", { d: "M" + pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join("L"), fill: "none", stroke: C.ink3, "stroke-width": 1.2, "marker-end": `url(#${mk})` });
  const lab = (x: number, y: number, s: string, anchor = "middle") => text(x, y, s, { "font-size": TYPE.small, class: "fig-t-muted fig-t-halo", "text-anchor": anchor });
  let bottom: number;
  if (!narrow) {
    const gap = 46;
    const w0 = (W - 2 - 2 * gap) * 0.29, w1 = (W - 2 - 2 * gap) * 0.37, w2 = (W - 2 - 2 * gap) * 0.34;
    const x0 = 1, x1 = x0 + w0 + gap, x2 = x1 + w1 + gap;
    const task = layoutBox(T, "task", ch, x0, 4, w0);
    const trial = layoutBox(T, "trial", ch, x1, 4, w1);
    const tr = layoutBox(T, "transcript", ch, x2, 4, w2);
    const gr = layoutBox(T, "grade", ch, x2, tr.y + tr.h + 30, w2);
    for (const [r, b] of [["task", task], ["trial", trial], ["transcript", tr], ["grade", gr]] as [Rec, Box][]) out.push(drawBox(T, r, b, ch));
    const y1 = task.y + 24;
    out.push(arrow([[x0 + w0, y1], [x1 - 2, y1]]), lab((x0 + w0 + x1) / 2, y1 - 5, T.many));
    const y2 = tr.y + tr.h / 2;
    out.push(arrow([[x1 + w1, y2], [x2 - 2, y2]]), lab((x1 + w1 + x2) / 2, y2 - 5, T.one));
    const y3 = Math.min(gr.y + gr.h / 2, trial.y + trial.h - 14);
    out.push(arrow([[x1 + w1, y3], [x2 - 2, y3]]), lab((x1 + w1 + x2) / 2, y3 - 5, T.many));
    bottom = Math.max(trial.y + trial.h, gr.y + gr.h, task.y + task.h);
  } else {
    const side = 16, w = W - 2 * side;
    const task = layoutBox(T, "task", ch, side, 4, w);
    const trial = layoutBox(T, "trial", ch, side, task.y + task.h + 32, w);
    const tr = layoutBox(T, "transcript", ch, side, trial.y + trial.h + 32, w);
    const gr = layoutBox(T, "grade", ch, side, tr.y + tr.h + 32, w);
    for (const [r, b] of [["task", task], ["trial", trial], ["transcript", tr], ["grade", gr]] as [Rec, Box][]) out.push(drawBox(T, r, b, ch));
    const xc = W / 2;
    out.push(arrow([[xc, task.y + task.h], [xc, trial.y - 2]]), lab(xc + 6, (task.y + task.h + trial.y) / 2 + 4, T.many, "start"));
    out.push(arrow([[xc, trial.y + trial.h], [xc, tr.y - 2]]), lab(xc + 6, (trial.y + trial.h + tr.y) / 2 + 4, T.one, "start"));
    const ya = trial.y + trial.h - 18, yb = gr.y + gr.h / 2;
    out.push(arrow([[side + w, ya], [W - 5, ya], [W - 5, yb], [side + w + 2, yb]]));
    out.push(lab(W - 9, gr.y - 9, T.many, "end"));
    bottom = gr.y + gr.h;
  }
  const ro = readoutNum(readText(T, ch), W, bottom + 22);
  out.push(ro.svg);
  return svg(W, Math.ceil(ro.end + 6), describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  const T = TEXTS[lang];
  return tpl(T.describe, { read: readText(T, st.p.change) });
}

export default defineFigure({
  name: "c21-records",
  title: { en: labels.en.title, zh: labels.zh.title },
  labels,
  params,
  snapshots: {
    grader: (p) => ({ ...p, change: "grader" }),
    model: (p) => ({ ...p, change: "model" }),
    image: (p) => ({ ...p, change: "image" }),
  },
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
