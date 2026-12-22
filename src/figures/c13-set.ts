// A set of metrics for the travel booking agent: four sources (the grader, the
// environment's logs, the harness's counters, human review), the metrics they feed (one
// main metric, two constraint metrics, diagnostic metrics), and the release decision that
// the main and the constraint metrics gate together. The diagnostics explain results and
// do not enter the rule, so they have no arrow into it. Wide: sources on the left, metrics
// in the middle, the decision on the right. Narrow: the decision sits in the middle row,
// the grader and the environment above it; below it the total cost with the counters
// beside it, and human review under the cost with the diagnostics beside it, so human
// review's two arrows leave from different sides and the dashed one is never covered.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { diagram, type Spec } from "./lib/diagram.ts";
import { R } from "./lib/roles.ts";

const labels = {
  zh: {
    grader: "评分器", graderNote: "程序核对终态；评审模型按评分标准判断答复",
    env: "环境日志", envNote: "订单、支付与退款状态的变化",
    harness: "harness 计数器", harnessNote: "token、时间、步数、重试",
    human: "人工复核", humanNote: "人工介入的时间；抽查与失败分类",
    main: "一次对话解决问题的比例", mainNote: "主指标：每位顾客一次机会，按任务平均",
    refund: "退款与扣款出错率", refundNote: "约束：单侧 95% 上限不超过 1%",
    cost: "每个任务的总花费", costNote: "约束：含人工，不超过 0.5 美元",
    diag: "失败类型、转人工的原因", diagNote: "诊断：只用来解释结果",
    rule: "上线决策", ruleNote: "主指标非劣效，并且每条约束都满足",
    describe: "一组指标的结构：评分器给出主指标（一次对话解决问题的比例，每位顾客只有一次机会），环境日志给出退款与扣款出错率，harness 计数器和人工复核给出每个任务的总花费，这三项进入上线决策；人工复核还给出失败类型、转人工的原因等诊断指标，它们不进入决策规则。",
  },
  en: {
    grader: "Grader", graderNote: "code checks the final state; a judge model judges the reply by the rubric",
    env: "Environment logs", envNote: "changes to orders, payments, and refunds",
    harness: "Harness counters", harnessNote: "tokens, time, steps, and retries",
    human: "Human review", humanNote: "time spent on intervention; spot checks and failure types",
    main: "Share of conversations that resolve the issue", mainNote: "primary metric: one chance per customer, averaged by task",
    refund: "Error rate of refunds and charges", refundNote: "constraint: one-sided 95% upper bound no more than 1%",
    cost: "Total cost per task", costNote: "constraint: with human time, no more than 0.5 dollars",
    diag: "Failure types, reasons for transfers", diagNote: "diagnostic: only explains the results",
    rule: "Release decision", ruleNote: "primary metric non-inferior, and every constraint met",
    describe: "A set of metrics: the grader gives the primary metric (share of conversations that resolve the issue, with one chance per customer), the environment logs give the error rate of refunds and charges, and the harness counters and human review give the total cost per task; these three enter the release decision. Human review also gives diagnostic metrics such as failure types and the reasons for transfers to a person, which do not enter the decision rule.",
  },
};

type P = Record<string, never>;

function spec(lang: Lang): Spec {
  const L = labels[lang];
  const n = (name: string, note: string) => [{ s: name, kind: "name" as const }, { s: note }];
  return {
    nodes: [
      { id: "grader", lines: n(L.grader, L.graderNote), role: "grader" },
      { id: "env", lines: n(L.env, L.envNote), role: "env" },
      { id: "harness", lines: n(L.harness, L.harnessNote), role: "plain" },
      { id: "human", lines: n(L.human, L.humanNote), role: "human" },
      { id: "main", lines: n(L.main, L.mainNote), role: "sut" },
      { id: "refund", lines: n(L.refund, L.refundNote), role: "emph" },
      { id: "cost", lines: n(L.cost, L.costNote), role: "emph" },
      { id: "diag", lines: n(L.diag, L.diagNote), role: "ghost" },
      { id: "rule", lines: n(L.rule, L.ruleNote), role: "data" },
    ],
    edges: [
      { from: "grader", to: "main", color: R.grader },
      { from: "env", to: "refund", color: R.env },
      { from: "harness", to: "cost" },
      { from: "human", to: "cost", color: R.human },
      { from: "human", to: "diag", color: R.human, dashed: true },
      { from: "main", to: "rule" },
      { from: "refund", to: "rule" },
      { from: "cost", to: "rule" },
    ],
    minWide: 600,
    wide: {
      cols: 3, colGap: 44, rowGap: 22,
      place: {
        grader: [0, 0], main: [1, 0],
        env: [0, 1], refund: [1, 1], rule: [2, 1],
        harness: [0, 2], cost: [1, 2],
        human: [0, 3], diag: [1, 3],
      },
    },
    narrow: {
      cols: 2, rowGap: 30, colGap: 30,
      place: {
        grader: [0, 0], env: [1, 0],
        main: [0, 1], refund: [1, 1],
        rule: [0, 2, 2],
        cost: [0, 3], harness: [1, 3],
        human: [0, 4], diag: [1, 4],
      },
    },
  };
}

function describe(_st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, {});
}

export default defineFigure({
  name: "c13-set",
  title: { en: "One primary metric, constraint metrics, and diagnostic metrics", zh: "一个主指标、约束指标与诊断指标" },
  labels,
  params: {},
  render: (st, lang) => diagram(st as State<P>, spec(lang), describe(st as State<P>, lang)),
  describe: (st, lang) => describe(st as State<P>, lang),
});
