// The expert grading process of chapter 12, as a pipeline: a written guide and the
// training it is taught with on the people's side; a stratified sample and its blinding
// on the material's side; both meet where each item is assigned to two graders, who
// grade it independently and blind (the dashed frame, whose short label stays clear of
// the arrows into the two boxes); an agreement check over all
// items; adjudication of the items the two disagree on; the final labels. Each box says
// what is recorded at that step. GDPval's blind setup (experts in the occupation rank
// unlabelled deliverables, three graders per item) is the case; the adjudication step
// is the book's design, not GDPval's.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { diagram, type Spec } from "./lib/diagram.ts";
import { R } from "./lib/roles.ts";

const labels = {
  zh: {
    guide: "评分指南", guideNote: "每档的定义、正反例、“无法判断”；记录：版本号",
    sample: "抽样", sampleNote: "按系统、任务、结果分层抽；记录：抽样方案",
    train: "培训与资格测验", trainNote: "练习样本对照参考标签；记录：成绩、是否通过",
    blind: "盲化", blindNote: "去掉系统名，打乱顺序，成对时随机左右；对照表另存",
    assign: "分配", assignNote: "每个样本随机交给两名评分者；记录：谁评了哪些",
    g1: "评分者甲", g2: "评分者乙", gNote: "不知道样本出自哪个系统，看不到对方的分数，按指南独立评分；记录：分数、理由、用时",
    blindGroup: "盲态",
    check: "一致性检查", checkNote: "一致率、kappa 与区间；低于事先定的线就修订指南、重新培训；记录：系数、分歧清单",
    adj: "仲裁", adjNote: "第三人读两份理由定标签；记录：分歧原因",
    final: "最终标签", finalNote: "用于成功率与排名；两人的原始分数一并保留",
    agree: "一致", disagree: "不一致",
    describe: "专家评分的流程：评分指南与培训，分层抽样与盲化，每个样本分配给两名评分者在盲态下独立评分，检查两人的一致性，不一致的样本由第三人仲裁，得到最终标签。每一步都写明要记录的内容。",
  },
  en: {
    guide: "Annotation guidelines", guideNote: "definition of each grade, positive and negative examples, 'cannot tell'; record: version number",
    sample: "Sampling", sampleNote: "stratified by system, task, and outcome; record: sampling plan",
    train: "Training and qualification test", trainNote: "practice samples checked against reference labels; record: score, passed or not",
    blind: "Blinding", blindNote: "system names removed, order shuffled, left and right random in pairs; comparison table kept apart",
    assign: "Assignment", assignNote: "each sample goes to two raters at random; record: who graded which",
    g1: "Rater A", g2: "Rater B", gNote: "does not know which system a sample is from or see the other's scores; grades independently by the guidelines; record: score, reason, time taken",
    blindGroup: "Blind",
    check: "Agreement check", checkNote: "percent agreement, kappa, and intervals; below the line set in advance, revise the guidelines and retrain; record: coefficients, list of disagreements",
    adj: "Adjudication", adjNote: "a third person reads both reasons and sets the label; record: cause of the disagreement",
    final: "Final labels", finalNote: "used for success rates and rankings; both raters' raw scores are kept too",
    agree: "agree", disagree: "disagree",
    describe: "The process of expert grading: annotation guidelines and training, stratified sampling and blinding, each sample assigned to two raters who grade it independently while blinded, a check of their agreement, adjudication by a third person where they disagree, and the final labels. Each step says what is recorded.",
  },
};

type P = Record<string, never>;

function spec(lang: Lang): Spec {
  const L = labels[lang];
  const n = (name: string, note: string) => [{ s: name, kind: "name" as const }, { s: note, kind: "note" as const }];
  return {
    nodes: [
      { id: "guide", lines: n(L.guide, L.guideNote), role: "grader" },
      { id: "sample", lines: n(L.sample, L.sampleNote), role: "data" },
      { id: "train", lines: n(L.train, L.trainNote), role: "human" },
      { id: "blind", lines: n(L.blind, L.blindNote), role: "plain" },
      { id: "assign", lines: n(L.assign, L.assignNote), role: "plain" },
      { id: "g1", lines: n(L.g1, L.gNote), role: "human" },
      { id: "g2", lines: n(L.g2, L.gNote), role: "human" },
      { id: "check", lines: n(L.check, L.checkNote), role: "grader" },
      { id: "adj", lines: n(L.adj, L.adjNote), role: "human" },
      { id: "final", lines: n(L.final, L.finalNote), role: "data" },
    ],
    edges: [
      { from: "guide", to: "train" },
      { from: "sample", to: "blind" },
      { from: "train", to: "assign" },
      { from: "blind", to: "assign" },
      { from: "assign", to: "g1", color: R.human },
      { from: "assign", to: "g2", color: R.human },
      { from: "g1", to: "check" },
      { from: "g2", to: "check" },
      { from: "check", to: "adj", label: L.disagree },
      { from: "check", to: "final", label: L.agree },
      { from: "adj", to: "final" },
    ],
    groups: [{ label: L.blindGroup, ids: ["g1", "g2"], role: "human" }],
    minWide: 560,
    wide: {
      cols: 4, colGap: 28, rowGap: 30,
      place: {
        guide: [0, 0, 2], sample: [2, 0, 2],
        train: [0, 1, 2], blind: [2, 1, 2],
        assign: [0, 2, 4],
        g1: [0, 3, 2], g2: [2, 3, 2],
        check: [0, 4, 4],
        adj: [0, 5, 2], final: [2, 5, 2],
      },
    },
    narrow: {
      cols: 2, colGap: 16, rowGap: 30,
      place: {
        guide: [0, 0], sample: [1, 0],
        train: [0, 1], blind: [1, 1],
        assign: [0, 2, 2],
        g1: [0, 3], g2: [1, 3],
        check: [0, 4, 2],
        adj: [0, 5], final: [1, 5],
      },
    },
  };
}

function describe(_st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, {});
}

export default defineFigure({
  name: "c12-process",
  title: { en: "How expert grading is run", zh: "专家评分的流程" },
  labels,
  params: {},
  render: (st, lang) => diagram(st as State<P>, spec(lang), describe(st as State<P>, lang)),
  describe: (st, lang) => describe(st as State<P>, lang),
});
