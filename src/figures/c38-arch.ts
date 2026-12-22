// The parts of an online controlled experiment of chapter 38. Real users reach the
// assignment service, which hashes the user id to A or B, so a returning user lands in
// the same arm, and writes the assignment record at that moment (before any reply).
// A, the current version, and B, the new one, serve the sessions; B falls back to A when
// it times out. Tracing records every session with the assigned arm and the version that
// served it. The analysis first checks the sample ratio (users per arm against the set
// split), then compares the arms as assigned: one primary metric, a few guardrails,
// intervals clustered by user. Dashed: shadow traffic, a copy of each request sent to a
// candidate version whose replies and actions are only recorded.
//
// On a phone the assignment record goes down a lane on the right and the copied requests
// down a lane on the left.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { diagram, type Edge, type Spec } from "./lib/diagram.ts";

const labels = {
  zh: {
    users: "真实用户", usersNote: "按用户编号进入实验；​回来时​还进同一组",
    assign: "分配服务", assignNote: "散列用户编号，​定 A 或 B；​分配的那一刻​写下分配记录",
    a: "A：现行版本", aNote: "B 超时时​由它回答",
    b: "B：新版本", bNote: "只对​分到 B 组的​用户回答",
    shadow: "影子：候选版本", shadowNote: "收到复制的请求；​回复不给用户，​写操作​改成空跑",
    trace: "追踪", traceNote: "每个会话的轨迹，​带分配的组​和实际回答的版本",
    srm: "样本比例检查", srmNote: "数两组的用户数，​与设定的比例​做卡方检验；​失衡就停下​查原因",
    cmp: "按分配的组比较", cmpNote: "一个主指标，​几个约束指标；​区间按用户聚类；​分新老用户、​分时段看",
    armA: "A 组", armB: "B 组", record: "分配记录", copy: "复制请求", only: "只记录", ok: "比例相符",
    describe: "线上实验的部件。真实用户进入分配服务，分配服务按用户编号把每个用户固定分到 A 或 B，并在分配的那一刻写下分配记录。A 是现行版本，B 是新版本，B 超时时由 A 回答。追踪系统记录每个会话的轨迹，带分配的组和实际回答的版本。分析先做样本比例检查，数两组的用户数与设定的比例比较，相符之后再按分配的组比较一个主指标和几个约束指标，区间按用户聚类。虚线是影子流量：请求复制一份给候选版本，它的回复和写操作只记录，不返回给用户。",
  },
  en: {
    users: "Real users", usersNote: "enter by user id; a returning user lands in the same arm",
    assign: "Assignment service", assignNote: "hashes the user id to A or B; writes the assignment record at that moment",
    a: "A: current version", aNote: "also answers when B times out",
    b: "B: new version", bNote: "answers only users assigned to B",
    shadow: "Shadow: candidate", shadowNote: "gets a copy of each request; replies not shown, writes turned into dry runs",
    trace: "Tracing", traceNote: "every session's transcript, with the assigned arm and the version that answered",
    srm: "Sample ratio check", srmNote: "count users per arm, chi-square test against the set split; on a mismatch, stop and find the cause",
    cmp: "Compare as assigned", cmpNote: "one primary metric, a few constraint metrics; intervals clustered by user; new and returning users, by time",
    armA: "arm A", armB: "arm B", record: "assignment record", copy: "copied requests", only: "recorded only", ok: "ratio as set",
    describe: "The parts of an online controlled experiment. Real users reach the assignment service, which fixes each user to A or B by user id and writes the assignment record at that moment. A is the current version, B the new one; when B times out, A answers. Tracing records every session's transcript with the assigned arm and the version that answered. The analysis first checks the sample ratio, the users per arm against the set split, and only then compares the arms as assigned on one primary metric and a few constraint metrics, with intervals clustered by user. Dashed: shadow traffic, a copy of each request sent to a candidate version whose replies and writes are only recorded, never returned to the user.",
  },
};

type P = Record<string, never>;
const MIN_WIDE = 640;

function spec(lang: Lang, narrow: boolean): Spec {
  const L = labels[lang];
  const n = (name: string, note: string) => [{ s: name, kind: "name" as const }, { s: note, kind: "note" as const }];
  const edges: Edge[] = [
    { from: "users", to: "assign" },
    { from: "assign", to: "a", label: L.armA },
    { from: "assign", to: "b", label: L.armB, route: narrow ? "auto" : "above" },
    { from: "assign", to: "trace", label: narrow ? undefined : L.record, route: narrow ? "right" : "auto" },
    { from: "a", to: "trace" },
    { from: "b", to: "trace" },
    { from: "users", to: "shadow", label: narrow ? undefined : L.copy, dashed: true, route: narrow ? "left" : "auto" },
    { from: "shadow", to: "trace", label: L.only, dashed: true },
    { from: "trace", to: "srm" },
    { from: "srm", to: "cmp", label: L.ok },
  ];
  return {
    nodes: [
      { id: "users", lines: n(L.users, L.usersNote), role: "human" },
      { id: "assign", lines: n(L.assign, L.assignNote), role: "plain" },
      { id: "a", lines: n(L.a, L.aNote), role: "sut" },
      { id: "b", lines: n(L.b, L.bNote), role: "sut" },
      { id: "shadow", lines: n(L.shadow, L.shadowNote), role: "ghost" },
      { id: "trace", lines: n(L.trace, L.traceNote), role: "data" },
      { id: "srm", lines: n(L.srm, L.srmNote), role: "grader" },
      { id: "cmp", lines: n(L.cmp, L.cmpNote), role: "grader" },
    ],
    edges,
    minWide: MIN_WIDE,
    wide: {
      cols: 4, colGap: 54, rowGap: 42,
      place: {
        users: [0, 0], assign: [1, 0], a: [2, 0], b: [3, 0],
        shadow: [0, 1], trace: [1, 1, 3],
        srm: [1, 2], cmp: [2, 2, 2],
      },
    },
    narrow: {
      cols: 2, colGap: 34, rowGap: 34,
      place: {
        users: [0, 0], assign: [1, 0],
        a: [0, 1], b: [1, 1],
        trace: [0, 2, 2],
        shadow: [0, 3], srm: [1, 3],
        cmp: [1, 4],
      },
    },
  };
}

function describe(_st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, {});
}

export default defineFigure({
  name: "c38-arch",
  title: { en: "The parts of an online experiment", zh: "线上实验的部件" },
  labels,
  params: {},
  render: (st, lang) => diagram(st as State<P>, spec(lang, st.w < MIN_WIDE), describe(st as State<P>, lang)),
  describe: (st, lang) => describe(st as State<P>, lang),
});
