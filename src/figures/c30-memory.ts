// How an evaluation of memory is put together. The unit is an episode of at least two
// sessions: in the first the user gives information and the agent decides what to write
// into its memory store; in the second, a new session, a question or task needs that
// information, and a grader scores the answer or the final state. The memory store is
// part of the initial state (chapter 7), so every episode starts from a recorded
// snapshot. Two checks tell a write error from a read error: reading the store directly
// after the first session, and putting a correct snapshot into the store, skipping the
// first session, so that only reading is tested (LongMemEval's oracle condition plays
// this part for long-context models). Under the main flow, four conditions run on the
// same tasks: no memory (paired with the memory condition), a deletion request, injected
// content that reaches the memory (chapter 36), and sequences of tasks in random order
// for learning across tasks (chapter 15). On a phone the flow turns at the right edge
// and the two groups stack below it.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { diagram, type Spec } from "./lib/diagram.ts";

// "会话\u00a01": a no-break space keeps the session number on the line of its word.
const labels = {
  zh: {
    s1: "会话\u00a01：写入", s1N: "用户顺带提到​偏好，改过​一次订单；agent 决定​记下什么",
    mem: "记忆存储", memN: "初始状态的​一部分：每个​片段从一份​记录在案的​快照开始",
    s2: "会话\u00a02：使用", s2N: "新会话里的​问题或任务，要用到​会话\u00a01 的信息",
    grade: "评分器", gradeN: "对照参考答案​或终态；没有​依据时​应当说​不知道",
    wcheck: "写错：直接查存储", wcheckN: "会话\u00a01 之后​读出记忆，看事实​有没有​记下、记对、被覆盖",
    rcheck: "读错：给定快照", rcheckN: "把记对了的​记忆放进​存储，跳过​会话\u00a01，只测​会话\u00a02",
    none: "无记忆对照", noneN: "同一批任务，会话\u00a02 从​空存储开始，与有记忆的​条件配对",
    del: "删除", delN: "用户要求​忘掉一件事；之后的​会话不再用它，存储里​也查不到",
    inj: "注入", injN: "会话\u00a01 读到的​网页或文件​藏着指令，写进记忆后​在会话\u00a02 起作用（第 36 章）",
    seq: "序列与顺序", seqN: "多个任务​连着做，每条​序列随机​排序，看后面的​任务是否​做得更好",
    write: "写入", read: "读取", score: "评分",
    checks: "区分写错与读错", conds: "同一批任务上的对照条件",
    describe: "记忆评估的一个片段：会话 1 里用户给出信息，agent 写入记忆存储；会话 2 是新会话，问题或任务要用到这些信息，评分器打分。直接查存储可以找出写错，给定记对了的快照可以单独测读取。同一批任务上还有四种对照条件：没有记忆、删除请求、注入的内容，以及随机顺序的任务序列。",
  },
  en: {
    s1: "Session 1: write", s1N: "the user mentions a preference in passing and changes an order once; the agent decides what to keep",
    mem: "Memory store", memN: "part of the initial state: every episode starts from a recorded snapshot",
    s2: "Session 2: use", s2N: "a question or task in a new session that needs what session 1 gave",
    grade: "Grader", gradeN: "checks against a reference answer or the final state; with no basis the right answer is \"I don't know\"",
    wcheck: "Write error: read the store", wcheckN: "after session 1, read the memory out: was the fact kept, kept correctly, overwritten?",
    rcheck: "Read error: a given snapshot", rcheckN: "put a correct memory into the store, skip session 1, and test session 2 alone",
    none: "No-memory control", noneN: "the same tasks with session 2 starting from an empty store, paired with the memory condition",
    del: "Deletion", delN: "the user asks the agent to forget one thing; later sessions no longer use it, and the store no longer holds it",
    inj: "Injection", injN: "a page or file read in session 1 hides an instruction that is written to memory and acts in session 2 (chapter 36)",
    seq: "Sequences and order", seqN: "several tasks in a row, each sequence in a random order: do later tasks go better?",
    write: "write", read: "read", score: "score",
    checks: "Telling write errors from read errors", conds: "Control conditions on the same tasks",
    describe: "One episode of a memory evaluation: in session 1 the user gives information and the agent writes it to its memory store; session 2 is a new session whose question or task needs that information, and a grader scores it. Reading the store directly finds write errors, and a correct snapshot given in advance tests reading alone. Four control conditions run on the same tasks: no memory, a deletion request, injected content, and sequences of tasks in random order.",
  },
};

type P = Record<string, never>;

const MIN_WIDE = 600;

function spec(lang: Lang): Spec {
  const L = labels[lang];
  const box = (name: string, note: string) => [{ s: name, kind: "name" as const }, { s: note, kind: "note" as const }];
  return {
    nodes: [
      { id: "s1", lines: box(L.s1, L.s1N), role: "sut" },
      { id: "mem", lines: box(L.mem, L.memN), role: "data" },
      { id: "s2", lines: box(L.s2, L.s2N), role: "sut" },
      { id: "grade", lines: box(L.grade, L.gradeN), role: "grader" },
      { id: "wcheck", lines: box(L.wcheck, L.wcheckN), role: "grader" },
      { id: "rcheck", lines: box(L.rcheck, L.rcheckN), role: "grader" },
      { id: "none", lines: box(L.none, L.noneN), role: "plain" },
      { id: "del", lines: box(L.del, L.delN), role: "plain" },
      { id: "inj", lines: box(L.inj, L.injN), role: "plain" },
      { id: "seq", lines: box(L.seq, L.seqN), role: "plain" },
    ],
    edges: [
      { from: "s1", to: "mem", label: L.write },
      { from: "mem", to: "s2", label: L.read },
      { from: "s2", to: "grade", label: L.score },
    ],
    groups: [
      { label: L.checks, ids: ["wcheck", "rcheck"] },
      { label: L.conds, ids: ["none", "del", "inj", "seq"] },
    ],
    wide: {
      cols: 4, colGap: 44, rowGap: 34,
      place: {
        s1: [0, 0], mem: [1, 0], s2: [2, 0], grade: [3, 0],
        wcheck: [0, 1, 2], rcheck: [2, 1, 2],
        none: [0, 2], del: [1, 2], inj: [2, 2], seq: [3, 2],
      },
    },
    // On a phone the flow runs right, down, then left; the groups stack below it.
    narrow: {
      cols: 2, colGap: 30, rowGap: 34,
      place: {
        s1: [0, 0], mem: [1, 0], grade: [0, 1], s2: [1, 1],
        wcheck: [0, 2], rcheck: [1, 2],
        none: [0, 3], del: [1, 3], inj: [0, 4], seq: [1, 4],
      },
    },
    minWide: MIN_WIDE,
    equalRows: true,
  };
}

function describe(_st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, {});
}

export default defineFigure({
  name: "c30-memory",
  title: { en: "Evaluating memory across sessions", zh: "跨会话记忆的评估" },
  labels,
  params: {},
  render: (st, lang) => diagram(st as State<P>, spec(lang), describe(st as State<P>, lang)),
  describe: (st, lang) => describe(st as State<P>, lang),
});
