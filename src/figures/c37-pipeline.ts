// The online-grading path of chapter 37 as an architecture diagram. Production traffic
// writes traces into a trace store (spans and version columns in one place, message
// content kept apart under its own access rules). From the store, code checks run on
// every session, and a sample (a fixed random part plus risk strata, each session's
// inclusion probability recorded) goes to the judge model. User signals come from the
// same traffic and set the risk strata. Human labels on a random calibration sample,
// drawn from the sampled sessions, give the judge's error rates per stratum. Code checks
// and judge feed the dashboard and its alarms; an alarm, and the weekly batch, send a
// person to read traces; failures found there are restored into offline tasks, which the
// release gate runs before the next version reaches production.
//
// On a phone the store reaches the code checks down a lane on the right, and the offline
// tasks reach production down a lane on the left.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { diagram, type Edge, type Spec } from "./lib/diagram.ts";
import { R } from "./lib/roles.ts";

const labels = {
  zh: {
    prod: "生产流量", prodNote: "真实用户的 agent 会话；\u200bagent、\u200b模型、\u200b提示与\u200b工具定义\u200b都带版本号",
    store: "轨迹库", storeNote: "span\u00a0和版本列\u200b存在这里；\u200b消息内容另存，\u200b按角色授权；\u200b按字段定\u200b保存期限",
    code: "代码检查", codeNote: "每个会话都查：\u200b订单与\u200b用户确认的\u200b一致，\u200b扣款等于\u200b确认的金额，\u200b退款不超过\u200b政策上限，\u200b该转人工的\u200b转了",
    signals: "用户信号", signalsNote: "要求转人工、\u200b把话重说一遍、\u200b中途放弃、\u200b点踩；\u200b有自己的\u200b错误率",
    sample: "抽样", sampleNote: "固定的\u200b随机部分\u200b加风险分层，\u200b记下每个会话\u200b的抽样概率",
    judge: "评审模型", judgeNote: "只评\u200b抽中的会话；\u200b固定模型快照\u200b与提示版本，\u200b评分行带\u200b评分器版本",
    labels: "人工标注", labelsNote: "按评审模型的\u200b判定分层\u200b抽校准样本，\u200b判为正常的\u200b多抽；\u200b双人标注，\u200b估计\u200b各层的比例",
    dash: "看板与报警", dashNote: "按抽样概率\u200b加权的\u200b率与区间，\u200b按日也按周；\u200b界限按历史定，\u200b通知负责人",
    read: "人工抽查", readNote: "每周一批，\u200b报警时加查；\u200b读轨迹，\u200b归类失败",
    tasks: "离线任务集", tasksNote: "失败还原成任务，\u200b进回归集\u200b或保留集；\u200b下一版上线前\u200b先过发布门禁",
    risk: "风险层", errors: "比例", alarm: "报警", failures: "失败",
    describe: "在线评分的结构。生产流量写入轨迹库，span 与版本列放在一处，消息内容另存并按角色授权。代码检查读全部会话；抽样从轨迹库取一部分会话交给评审模型，抽样由固定的随机部分和按用户信号分出的风险层组成，并记下每个会话的抽样概率。人工标注按评审模型的判定，从评过的会话里分层抽校准样本，判为正常的多抽，给出各层里真有问题的比例。人工抽查和人工标注都从轨迹库读会话，这两条线没有画出。代码检查和评审模型的结果进入看板与报警；报警和每周的人工抽查让人去读轨迹，读出的失败还原成离线任务，下一个版本上线前先在发布门禁里跑这些任务。",
  },
  en: {
    prod: "Production traffic", prodNote: "agent sessions of real users; agent, model, prompt and tool definitions all carry versions",
    store: "Transcript store", storeNote: "spans and version columns stored here; message content stored separately, access by role; retention set per field",
    code: "Code checks", codeNote: "every session: order matches what the user confirmed, charge equals the confirmed amount, refund within the policy limit, transferred to a person when required",
    signals: "User signals", signalsNote: "asking for a person, rephrasing, giving up midway, thumbs down; each with its own error rates",
    sample: "Sampling", sampleNote: "a fixed random part plus risk strata; each session's inclusion probability recorded",
    judge: "Judge model", judgeNote: "grades sampled sessions only; model snapshot and prompt version fixed; grade rows carry the grader version",
    labels: "Human annotation", labelsNote: "calibration sample stratified by the judge's verdict, more from those judged normal; two annotators; estimates the share in each stratum",
    dash: "Dashboard and alarms", dashNote: "rates weighted by inclusion probability, with intervals, daily and weekly; limits from history; owners notified",
    read: "Manual spot check", readNote: "a batch every week, more after an alarm; read transcripts, sort the failures",
    tasks: "Offline task set", tasksNote: "failures restored as tasks, into the regression or held-out set; the release gate runs them before the next version ships",
    risk: "risk strata", errors: "shares", alarm: "alarm", failures: "failed",
    describe: "The structure of online grading. Production traffic is written into the transcript store, spans and version columns in one place, message content stored separately with access by role. Code checks read every session; sampling takes part of the sessions to the judge model, a fixed random part plus risk strata set by user signals, with each session's inclusion probability recorded. For human annotation, a calibration sample is drawn from the graded sessions, stratified by the judge's verdict, with more from those judged normal; it gives the share of real problems in each stratum. The manual spot check and human annotation both read sessions from the transcript store; these two lines are not drawn. The results of the code checks and the judge model go to the dashboard and its alarms; an alarm and the weekly batch send people to read transcripts, and the failures found there are restored as offline tasks, which the release gate runs before the next version ships.",
  },
};

type P = Record<string, never>;
const MIN_WIDE = 640;

function spec(lang: Lang, narrow: boolean): Spec {
  const L = labels[lang];
  const n = (name: string, note: string) => [{ s: name, kind: "name" as const }, { s: note, kind: "note" as const }];
  const edges: Edge[] = [
    { from: "prod", to: "store" },
    { from: "prod", to: "signals" },
    { from: "store", to: "code", route: narrow ? "right" : "auto" },
    { from: "store", to: "sample" },
    { from: "signals", to: "sample", label: L.risk, color: R.human },
    { from: "sample", to: "judge" },
    { from: "labels", to: "judge", label: L.errors, color: R.human },
    { from: "code", to: "dash" },
    { from: "judge", to: "dash" },
    { from: "dash", to: "read", label: L.alarm },
    { from: "read", to: "tasks", label: L.failures, route: narrow ? "auto" : "below" },
    { from: "tasks", to: "prod", route: "left" },
  ];
  return {
    nodes: [
      { id: "prod", lines: n(L.prod, L.prodNote), role: "sut" },
      { id: "store", lines: n(L.store, L.storeNote), role: "data" },
      { id: "code", lines: n(L.code, L.codeNote), role: "grader" },
      { id: "signals", lines: n(L.signals, L.signalsNote), role: "human" },
      { id: "sample", lines: n(L.sample, L.sampleNote), role: "plain" },
      { id: "judge", lines: n(L.judge, L.judgeNote), role: "grader" },
      { id: "labels", lines: n(L.labels, L.labelsNote), role: "human" },
      { id: "dash", lines: n(L.dash, L.dashNote), role: "plain" },
      { id: "read", lines: n(L.read, L.readNote), role: "human" },
      { id: "tasks", lines: n(L.tasks, L.tasksNote), role: "env" },
    ],
    edges,
    minWide: MIN_WIDE,
    wide: {
      cols: 4, colGap: 44, rowGap: 40,
      place: {
        prod: [0, 0], store: [1, 0], code: [2, 0],
        signals: [0, 1], sample: [1, 1], judge: [2, 1], dash: [3, 1],
        tasks: [0, 2], labels: [2, 2], read: [3, 2],
      },
    },
    narrow: {
      cols: 2, colGap: 40, rowGap: 34,
      place: {
        prod: [0, 0], store: [1, 0],
        signals: [0, 1], sample: [1, 1],
        labels: [0, 2], judge: [1, 2],
        dash: [0, 3], code: [1, 3],
        tasks: [0, 4], read: [1, 4],
      },
    },
  };
}

function describe(_st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, {});
}

export default defineFigure({
  name: "c37-pipeline",
  title: { en: "Online grading", zh: "在线评分的结构" },
  labels,
  params: {},
  render: (st, lang) => diagram(st as State<P>, spec(lang, st.w < MIN_WIDE), describe(st as State<P>, lang)),
  describe: (st, lang) => describe(st as State<P>, lang),
});
