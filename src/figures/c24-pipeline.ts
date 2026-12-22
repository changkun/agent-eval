// Evaluation in the development process: the three tiers (a smoke set on every commit, the
// regression set each night behind a gate against the anchor version, the full set and the
// held-out set before a release), the result store whose rows carry chapter 21's version
// columns, the anchor set that runs beside the regression set to catch drift and is
// rerun inside a hosted model's retirement notice, the improvement loop that reads
// transcripts and changes either the agent or the evaluation, and production failures that
// come back as tasks into a task store with owners. Every tier writes its trial rows to
// the result store; only the regression set's arrow is drawn.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { diagram, type Spec } from "./lib/diagram.ts";
import { R } from "./lib/roles.ts";

const labels = {
  zh: {
    change: "改动", changeNote: "提示、工具、​harness、模型快照",
    smoke: "冒烟集", smokeNote: "每次提交，​十几分钟：​十几个已毕业的任务​各 1 次，​加评估的自测",
    nightly: "回归集", nightlyNote: "每晚：​固定的任务，​与锚定版本做​非劣效门禁",
    release: "完整集与保留集", releaseNote: "发布前：​报告区间；​保留集的分数​高出一个步长才公布",
    loop: "改进循环", loopNote: "读轨迹、​给失败编码；​改 agent 或改评估，​每轮记一行",
    results: "结果库", resultsNote: "每行带版本列：​任务、镜像、​两个 harness、​评分器、模型快照",
    anchor: "锚定集", anchorNote: "随回归集每晚运行，​检出漂移",
    notice: "下线通知", noticeNote: "托管模型下线前，​在通知期内​重建基线",
    prod: "线上失败", prodNote: "存下轨迹、​去掉个人数据、​还原输入与环境、​写成功条件",
    suite: "任务库", suiteNote: "每个任务有负责人；​新任务经复核加入，​退役留记录；​各层从这里取任务",
    tiers: "三层运行",
    eCommit: "每次提交", eMerge: "合入后", eCand: "发布候选", eRows: "试验行", eDrift: "漂移",
    eNotice: "重跑", eRead: "读轨迹", eAgent: "改 agent", eEval: "改评估", eTask: "写成任务",
    describe: "评估怎样进入开发流程。每次提交运行冒烟集：十几个已毕业的任务各做 1 次，加上评估自己的检查。合入后，每晚运行回归集，与锚定版本做非劣效门禁；锚定集随回归集运行，用来检出漂移，托管模型发出下线通知后在通知期内重跑以重建基线。发布前运行完整集与保留集，保留集的分数比上次公布的高出一个步长才公布。各层的试验行进入结果库，每行带任务、镜像、两个 harness、评分器和模型快照的版本。改进循环读轨迹、给失败编码，改 agent 或改评估。线上失败经过存轨迹、去掉个人数据、还原输入与环境、写成功条件，成为任务库里的新任务；任务库里的每个任务有负责人，新任务经复核加入，退役留记录。",
  },
  en: {
    change: "Change", changeNote: "prompt, tools, harness, model snapshot",
    smoke: "Smoke test set", smokeNote: "every commit, about ten minutes: a dozen or so graduated tasks, one trial each, plus the evaluation's self-tests",
    nightly: "Regression set", nightlyNote: "nightly: fixed tasks, a non-inferiority gate against the anchor version",
    release: "Full and held-out sets", releaseNote: "before a release: intervals reported; the held-out score is published only when it beats the last by a step",
    loop: "Improvement loop", loopNote: "read transcripts, code failures; change the agent or the evaluation, one log row a round",
    results: "Result store", resultsNote: "version columns on every row: task, image, both harnesses, grader, model snapshot",
    anchor: "Anchor set", anchorNote: "runs nightly beside the regression set; catches drift",
    notice: "Retirement notice", noticeNote: "before a hosted model retires, re-baseline inside the notice window",
    prod: "Production failure", prodNote: "save the transcript, strip personal data, restore inputs and environment, write the success condition",
    suite: "Task store", suiteNote: "every task has an owner; new tasks are reviewed, retirements recorded; every tier draws from here",
    tiers: "Three tiers",
    eCommit: "every\ncommit", eMerge: "after merge", eCand: "release\ncandidate", eRows: "trial rows", eDrift: "drift",
    eNotice: "rerun", eRead: "read transcripts", eAgent: "change agent", eEval: "change evaluation", eTask: "make a task",
    describe: "How evaluation enters the development process. Every commit runs the smoke test set: a dozen or so graduated tasks, one trial each, plus the evaluation's own checks. After merging, the regression set runs nightly behind a non-inferiority gate against the anchor version; the anchor set runs beside it to catch drift, and is rerun inside a hosted model's retirement notice to re-baseline. Before a release the full set and the held-out set run; the held-out score is published only when it beats the last published one by a step. Every tier's trial rows enter the result store, each carrying the versions of task, image, both harnesses, grader and model snapshot. The improvement loop reads transcripts, codes failures, and changes the agent or the evaluation. A production failure becomes a new task in the task store after its transcript is saved, personal data stripped, inputs and environment restored and a success condition written; every task there has an owner, new ones are reviewed and retirements recorded.",
  },
};

type P = Record<string, never>;

function spec(lang: Lang, narrow: boolean): Spec {
  const L = labels[lang];
  const n = (name: string, note: string) => [{ s: name, kind: "name" as const }, { s: note }];
  return {
    nodes: [
      { id: "change", lines: n(L.change, L.changeNote), role: "sut" },
      { id: "smoke", lines: n(L.smoke, L.smokeNote), role: "plain" },
      { id: "nightly", lines: n(L.nightly, L.nightlyNote), role: "emph" },
      { id: "release", lines: n(L.release, L.releaseNote), role: "plain" },
      { id: "loop", lines: n(L.loop, L.loopNote), role: "human" },
      { id: "results", lines: n(L.results, L.resultsNote), role: "data" },
      { id: "anchor", lines: n(L.anchor, L.anchorNote), role: "data" },
      { id: "notice", lines: n(L.notice, L.noticeNote), role: "ghost" },
      { id: "prod", lines: n(L.prod, L.prodNote), role: "plain" },
      { id: "suite", lines: n(L.suite, L.suiteNote), role: "data" },
    ],
    edges: [
      { from: "change", to: "smoke", label: L.eCommit },
      { from: "smoke", to: "nightly", label: L.eMerge },
      { from: "nightly", to: "release", label: L.eCand },
      { from: "nightly", to: "results", label: L.eRows },
      { from: "anchor", to: "results", label: L.eDrift },
      { from: "notice", to: "anchor", label: L.eNotice, dashed: true },
      { from: "results", to: "loop", label: L.eRead, color: R.human },
      { from: "loop", to: "change", label: L.eAgent, color: R.human },
      { from: "loop", to: "suite", label: L.eEval, color: R.human },
      { from: "prod", to: "suite", label: L.eTask },
    ],
    groups: narrow ? [] : [{ label: L.tiers, ids: ["smoke", "nightly", "release"] }],
    minWide: 720,
    wide: {
      cols: 4, colGap: 64, rowGap: 52,
      place: { change: [0, 0], smoke: [1, 0], nightly: [2, 0], release: [3, 0], loop: [0, 1], results: [1, 1], anchor: [2, 1], notice: [3, 1], prod: [0, 2], suite: [1, 2, 3] },
    },
    narrow: {
      cols: 2, colGap: 56, rowGap: 44,
      // The loop sits beside the change it makes and above the store it reads, so both of
      // its return edges are drawn on a phone too; the cell under it stays empty for the
      // arrow from the result store.
      place: { suite: [0, 0], prod: [1, 0], loop: [0, 1], change: [1, 1], smoke: [1, 2], results: [0, 3], nightly: [1, 3], anchor: [0, 4], release: [1, 4], notice: [0, 5] },
    },
  };
}

function describe(_st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, {});
}

export default defineFigure({
  name: "c24-pipeline",
  title: { en: "Evaluation in the development process", zh: "评估进入开发流程" },
  labels,
  params: {},
  render: (st, lang) => diagram(st as State<P>, spec(lang, st.w < 720), describe(st as State<P>, lang)),
  describe: (st, lang) => describe(st as State<P>, lang),
});
