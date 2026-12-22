// The evaluation of a web or computer-use agent, drawn as the parts and the channels
// between them. The agent sees the page through an observation channel (a screenshot,
// the DOM, the accessibility tree) and acts through an action channel (click, type,
// scroll, go to an address); both pass through a browser or virtual machine whose
// network reaches only a self-hosted copy of the site, and whose file:// scheme is
// blocked. The site's backend database records what the agent's actions changed. A
// reset restores the site, the database and the browser before every trial. The grader
// runs outside the sandbox: it reads a read-only snapshot of the database, files and
// the mail log, and the reference answers and grading configuration live with it, out
// of the agent's reach. The agent has no database credentials and no admin interface:
// the only way it can change the state the grader reads is through the site's own
// pages, which is what the task claims to measure.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { diagram, type Spec } from "./lib/diagram.ts";
import { R } from "./lib/roles.ts";

const labels = {
  zh: {
    task: "任务配置", taskNote: "指令与起始网址，\u200b不含答案",
    agent: "被测 agent", agentNote: "模型与 agent harness",
    obs: "观察通道", obsNote: "截图、DOM、\u200b可访问性树",
    act: "动作通道", actNote: "点击、输入、\u200b滚动、跳转",
    browser: "浏览器或虚拟机", browserNote: "网络只通向站点副本，\u200b禁用 file://",
    site: "自建站点副本", siteNote: "页面与它背后的接口",
    db: "后端数据库", dbNote: "订单、支付、\u200b消息记录、文件；agent 没有凭据，\u200b只能经由页面写入",
    reset: "复位", resetNote: "每次试验前\u200b恢复快照",
    grader: "评分器", graderNote: "读后端的只读快照，\u200b不读页面文字",
    answers: "参考答案与\u200b评分配置", answersNote: "agent 读不到",
    sandboxShort: "沙箱", outsideShort: "沙箱之外",
    restore: "恢复",
    describe: "网页或计算机操作 agent 的评估：被测 agent 通过观察通道（截图、DOM、可访问性树）看到页面，通过动作通道（点击、输入、滚动、跳转）操作浏览器或虚拟机；浏览器的网络只通向自建的站点副本，并禁用 file://。站点副本把 agent 的操作写进后端数据库。每次试验前复位恢复站点、数据库和浏览器的快照。评分器在沙箱之外读取后端的只读快照，而不是页面上的文字；参考答案与评分配置也放在沙箱之外，agent 读不到。agent 没有数据库的凭据，也没有管理接口，只能经由页面改变评分器读的状态。",
  },
  en: {
    task: "Task config", taskNote: "instruction and start URL, no answer",
    agent: "Agent under test", agentNote: "model and agent harness",
    obs: "Observation channel", obsNote: "screenshot, DOM, accessibility tree",
    act: "Action channel", actNote: "click, type, scroll, go to URL",
    browser: "Browser or VM", browserNote: "network reaches only the replica; file:// blocked",
    site: "Self-hosted replica", siteNote: "pages and the API behind them",
    db: "Backend database", dbNote: "orders, payments, message log, files; the agent has no credentials and can write only through the pages",
    reset: "Reset", resetNote: "restore snapshots before each trial",
    grader: "Grader", graderNote: "reads a read-only snapshot of the backend, not page text",
    answers: "Reference answers and grading config", answersNote: "the agent cannot read them",
    sandboxShort: "Sandbox", outsideShort: "Outside the sandbox",
    restore: "restore",
    describe: "Evaluating a web or computer-use agent: the agent under test sees the page through an observation channel (screenshot, DOM, accessibility tree) and acts on a browser or virtual machine through an action channel (click, type, scroll, go to URL); the browser's network reaches only a self-hosted replica of the site, and file:// is blocked. The replica writes the agent's actions into its backend database. Before every trial a reset restores snapshots of the site, the database and the browser. The grader, outside the sandbox, reads a read-only snapshot of the backend rather than the text on the page; the reference answers and grading configuration are also outside the sandbox, out of the agent's reach. The agent has no database credentials and no admin interface, so it can change the state the grader reads only through the site's pages.",
  },
};

type P = Record<string, never>;

const MIN_WIDE = 720;

// The groups carry short labels ("sandbox", "outside the sandbox"): a longer one would
// run into the arrows that enter the browser and the grader from above. What each
// boundary means is in the boxes' notes and in the caption.
function spec(lang: Lang, w: number): Spec {
  const L = labels[lang];
  // The reset restores the whole sandbox; its arrow goes to the database, straight down
  // the right column on a wide page and down a lane beside the boxes on a phone, where
  // the reset sits beside the task in the first row.
  const narrow = w < MIN_WIDE;
  const n = (name: string, note: string) => [{ s: name, kind: "name" as const }, { s: note }];
  return {
    nodes: [
      { id: "task", lines: n(L.task, L.taskNote), role: "data" },
      { id: "agent", lines: n(L.agent, L.agentNote), role: "sut" },
      { id: "act", lines: n(L.act, L.actNote), role: "sut" },
      { id: "obs", lines: n(L.obs, L.obsNote), role: "sut" },
      { id: "browser", lines: n(L.browser, L.browserNote), role: "env" },
      { id: "site", lines: n(L.site, L.siteNote), role: "env" },
      { id: "db", lines: n(L.db, L.dbNote), role: "env" },
      { id: "reset", lines: n(L.reset, L.resetNote), role: "plain" },
      { id: "grader", lines: n(L.grader, L.graderNote), role: "grader" },
      { id: "answers", lines: n(L.answers, L.answersNote), role: "data" },
    ],
    edges: [
      { from: "task", to: "agent" },
      { from: "agent", to: "act", color: R.sut },
      { from: "act", to: "browser", color: R.sut },
      { from: "browser", to: "obs", color: R.sut },
      { from: "obs", to: "agent", color: R.sut },
      { from: "browser", to: "site", color: R.env, both: true },
      { from: "site", to: "db", color: R.env },
      narrow ? { from: "reset", to: "db", dashed: true, route: "right" as const } : { from: "reset", to: "db", label: L.restore, dashed: true },
      // "Read-only snapshot" is said in the grader's box: a label on this arrow would sit
      // on the borders of the two groups it crosses.
      { from: "db", to: "grader", color: R.grader },
      { from: "answers", to: "grader", color: R.grader },
    ],
    groups: [
      { label: L.sandboxShort, ids: ["browser", "site", "db"], role: "env" },
      { label: L.outsideShort, ids: ["grader", "answers"], role: "grader" },
    ],
    // The agent and the browser each span the two channel boxes, so actions go straight
    // down on the left and observations straight up on the right. The sandbox is one row
    // (browser, site, database) and the grader with the answers one row under it,
    // outside; the reset comes down the right edge into the database.
    minWide: MIN_WIDE,
    wide: {
      cols: 5, colGap: 32, rowGap: 44,
      place: {
        task: [0, 0], agent: [1, 0, 2], reset: [4, 0],
        act: [1, 1], obs: [2, 1],
        browser: [1, 2, 2], site: [3, 2], db: [4, 2],
        answers: [2, 3], grader: [3, 3, 2],
      },
    },
    // On a phone every row is full: the task and the reset, the agent, the two channels
    // side by side, the browser across both, the site and the database, then the answers
    // and the grader outside the sandbox, the grader under the database.
    narrow: {
      cols: 2, rowGap: 36,
      place: {
        task: [0, 0], reset: [1, 0],
        agent: [0, 1, 2],
        act: [0, 2], obs: [1, 2],
        browser: [0, 3, 2],
        site: [0, 4], db: [1, 4],
        answers: [0, 5], grader: [1, 5],
      },
    },
  };
}

function describe(_st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, {});
}

export default defineFigure({
  name: "c26-architecture",
  title: { en: "Evaluating a web or computer-use agent", zh: "网页与计算机操作 agent 的评估" },
  labels,
  params: {},
  render: (st, lang) => diagram(st as State<P>, spec(lang, st.w), describe(st as State<P>, lang)),
  describe: (st, lang) => describe(st as State<P>, lang),
});
