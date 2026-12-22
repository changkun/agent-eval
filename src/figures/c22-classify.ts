// How a trial's ending is classified, and what two frameworks do with it by default. The
// reader picks one of nine endings; the path it takes through two questions is drawn in
// the mark color, the class it lands in is outlined, and the two boxes at the bottom say
// what Harbor and Inspect do with that ending unless configured otherwise, and whether
// that agrees with the book's rule (chapter 7): an ending the agent caused is graded and
// counted; a limit the deployment also imposes is a limit ending, a failure, never rerun;
// anything else that stopped the trial is an infrastructure error, fixed and rerun, kept
// out of the success rate. A rerun is capped and every attempt is recorded.
//
// Harbor's defaults are from its error-classification and job-configuration pages
// (docs.harborframework.com, read 13 December 2026): each exception type maps to
// should_retry, should_grade and has_valid_reward; an invalid reward leaves both the
// numerator and the denominator; retry.max_retries defaults to 0; unlisted exception
// types are marked for retry, graded and valid. The table lists BudgetExceededError among
// LiteLLM's exceptions, which LiteLLM raises when a proxy's spending budget is exhausted;
// the pages do not say how a per-trial cap ends a trial, so that box says so. Inspect's are from its documentation (read the
// same day): limits end a sample early and it is still scored; a sample error stops the
// evaluation unless fail_on_error is relaxed, and retry_on_error retries any sample
// error; model calls that hit a rate limit are retried indefinitely with backoff;
// time_limit counts wall-clock time, working_limit leaves out waiting for connections
// and rate-limit backoff. Where a document does not say, the box says so.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { diagram, type Edge, type Role, type Spec } from "./lib/diagram.ts";
import { R } from "./lib/roles.ts";

type Ending = "agent" | "timeDeploy" | "budget" | "oomDeploy" | "timeWait" | "oomSpike" | "rate" | "build" | "sim";
type Class = "agent" | "limit" | "infra";
const CLASS: Record<Ending, Class> = {
  agent: "agent", timeDeploy: "limit", budget: "limit", oomDeploy: "limit",
  timeWait: "infra", oomSpike: "infra", rate: "infra", build: "infra", sim: "infra",
};
// Whether each framework's default agrees with the book's rule: yes, no, only once reruns
// are switched on (Harbor's retry.max_retries defaults to 0), or not documented.
type Fit = "yes" | "no" | "retries" | "unknown";
const FIT: Record<Ending, { harbor: Fit; inspect: Fit }> = {
  agent: { harbor: "yes", inspect: "no" },
  timeDeploy: { harbor: "yes", inspect: "yes" },
  budget: { harbor: "unknown", inspect: "yes" },
  oomDeploy: { harbor: "no", inspect: "unknown" },
  timeWait: { harbor: "no", inspect: "no" },
  oomSpike: { harbor: "retries", inspect: "unknown" },
  rate: { harbor: "retries", inspect: "yes" },
  build: { harbor: "retries", inspect: "retries" },
  sim: { harbor: "no", inspect: "retries" },
};

const words = {
  zh: {
    ending: {
      agent: "agent harness 自己出错退出",
      timeDeploy: "到了时间限额，部署中也是这个限额",
      budget: "用完了单次试验的 token 上限，部署中也是这个上限",
      oomDeploy: "内存超过上限被杀，上限与部署相同，保证值也够",
      timeWait: "到了时间限额，但多半时间花在等待限流上",
      oomSpike: "内存瞬时冲高被杀，保证值等于上限",
      rate: "模型接口限流（HTTP 429）",
      build: "沙箱构建失败或启动超时",
      sim: "仿真器崩溃",
    } as Record<Ending, string>,
    harbor: {
      agent: "NonZeroAgentExitCodeError：不重做，评分，计入。",
      timeDeploy: "AgentTimeoutError：不重做，评分，计入。",
      budget: "表中的 BudgetExceededError 是 LiteLLM 代理的花费预算用完时的异常，评分但不计入；文档没有写单次试验的上限怎样结束试验，先查自己的 agent 到上限时抛出什么。",
      oomDeploy: "MemoryLimitExceededError：标为重做，不评分，不计入。用 override_error_policy 改成不重做、计入。",
      timeWait: "仍是 AgentTimeoutError，评分并计入，看不出时间耗在等待上。要按网关记下的等待时间另行判断。",
      oomSpike: "SandboxLikelyOutOfMemoryError 或 MemoryLimitExceededError：标为重做，不计入。重做之前先拉开保证值与上限。",
      rate: "ApiRateLimitError：标为重做，评分但不计入；retry.max_retries 默认为 0，不设就不会重做，这次试验直接从分母里消失。",
      build: "SandboxBuildFailedError：标为重做，不评分，不计入；同样要设 retry.max_retries。",
      sim: "没有登记的异常类型默认标为重做（但重做次数默认为 0）、评分、计入：仿真器的异常若没有登记，会被评分并计入。用 override_error_policy 登记。",
    } as Record<Ending, string>,
    inspect: {
      agent: "样本出错：默认中止整个评估；打开 retry_on_error 会重做它，把 agent 自己的失败当成了基础设施错误。",
      timeDeploy: "time_limit 结束后照常评分，几乎总是判错，计入。",
      budget: "token_limit 结束后照常评分，计入。cost_limit 不是硬上限，进行中的调用还会加钱。",
      oomDeploy: "文档没有写明容器因内存被杀后这次样本怎样记录，先在自己的环境里试一次。",
      timeWait: "time_limit 按墙钟计，同样当作限额结束。改用 working_limit（不计等待连接与限流退避），另设一个宽的 time_limit。",
      oomSpike: "文档没有写明，先在自己的环境里试一次。",
      rate: "模型调用层面不限次数地退避重试，试验不出错，只是变慢；时间限额要用 working_limit。",
      build: "样本出错：默认中止整个评估；retry_on_error 会重做它，原来的错误记在 error_retries。",
      sim: "样本出错：默认中止整个评估；retry_on_error 会重做它，原来的错误记在 error_retries。",
    } as Record<Ending, string>,
    fit: { yes: "与本书规则一致", no: "与本书规则不一致", retries: "设了重做次数才一致", unknown: "文档没有写明" } as Record<Fit, string>,
    cls: { agent: "agent 自己的终态", limit: "限额结束", infra: "基础设施错误" } as Record<Class, string>,
  },
  en: {
    ending: {
      agent: "the agent harness exits with an error of its own",
      timeDeploy: "the time limit is reached, the same limit as in deployment",
      budget: "the per-trial token cap is used up, the same cap as in deployment",
      oomDeploy: "killed for memory at the deployment's limit, with enough guaranteed",
      timeWait: "the time limit is reached, mostly spent waiting out rate limits",
      oomSpike: "killed by a momentary memory spike, guarantee equal to the limit",
      rate: "the model API rate-limits the call (HTTP 429)",
      build: "the sandbox fails to build or to start in time",
      sim: "the simulator crashes",
    } as Record<Ending, string>,
    harbor: {
      agent: "NonZeroAgentExitCodeError: not retried, graded, counted.",
      timeDeploy: "AgentTimeoutError: not retried, graded, counted.",
      budget: "The table's BudgetExceededError is LiteLLM's exception for a proxy whose spending budget is used up, graded but not counted; the pages do not say how a per-trial cap ends a trial, so check what your agent raises at its cap.",
      oomDeploy: "MemoryLimitExceededError: marked for retry, not graded, not counted. Use override_error_policy to make it not retried and counted.",
      timeWait: "still AgentTimeoutError, graded and counted; nothing shows the time went to waiting. Judge it from the wait time the gateway records.",
      oomSpike: "SandboxLikelyOutOfMemoryError or MemoryLimitExceededError: marked for retry, not counted. Widen the gap between guarantee and limit before the rerun.",
      rate: "ApiRateLimitError: marked for retry, graded but not counted; retry.max_retries defaults to 0, so unless it is set the trial is not rerun and simply leaves the denominator.",
      build: "SandboxBuildFailedError: marked for retry, not graded, not counted; retry.max_retries must be set here too.",
      sim: "Unlisted exception types are marked for retry (but retries default to 0), graded and counted: a simulator exception nobody listed is graded and counted. List it with override_error_policy.",
    } as Record<Ending, string>,
    inspect: {
      agent: "a sample error: by default it stops the whole evaluation; with retry_on_error it is retried, treating the agent's own failure as an infrastructure error.",
      timeDeploy: "after time_limit the sample is scored as usual, nearly always as incorrect, and counted.",
      budget: "after token_limit the sample is scored and counted. cost_limit is not a hard limit: calls in flight still add spend.",
      oomDeploy: "the documentation does not say how a sample is recorded when its container is killed for memory; try it once in your own setup.",
      timeWait: "time_limit counts wall-clock time, so this too is treated as an ending at the limit. Use working_limit (which leaves out waiting for connections and rate-limit backoff) with a generous time_limit.",
      oomSpike: "not documented; try it once in your own setup.",
      rate: "model calls are retried with backoff without limit: the trial does not fail, it only slows down; the time limit should be a working_limit.",
      build: "a sample error: by default it stops the whole evaluation; retry_on_error retries it and keeps the original error in error_retries.",
      sim: "a sample error: by default it stops the whole evaluation; retry_on_error retries it and keeps the original error in error_retries.",
    } as Record<Ending, string>,
    fit: { yes: "agrees with the book's rule", no: "disagrees with the book's rule", retries: "agrees once reruns are set", unknown: "not documented" } as Record<Fit, string>,
    cls: { agent: "the agent's own ending", limit: "ending at the limit", infra: "infrastructure error" } as Record<Class, string>,
  },
};

const labels = {
  zh: {
    start: "一次试验结束了", q1: "终止来自 agent 自己吗？", q1Note: "声明完成、放弃，或 agent harness 自身出错",
    q2: "是部署中同样有的限额吗？", q2Note: "值与部署相同，保证值不低于部署，时间没有耗在评估自己造成的等待上",
    agent: "agent 自己的终态", agentNote: "评分，计入成功率，不重做",
    limit: "限额结束", limitNote: "记为被测系统的失败，计入成功率，不重做",
    infra: "基础设施错误", infraNote: "查明原因、修好，重做；不进成功率",
    cap: "重做有上限", capNote: "每次试验最多重做 2 次，每次尝试一条记录；还不行，按任务报告，查环境",
    harbor: "Harbor 的默认：{fit}", inspect: "Inspect 的默认：{fit}",
    yes: "是", no: "否",
    describe: "所选的结束方式：{e}。按本书的规则，这属于“{c}”。Harbor 的默认（{hf}）：{h}Inspect 的默认（{if}）：{i}",
  },
  en: {
    start: "A trial has ended", q1: "Did the agent end it?", q1Note: "declared done, gave up, or the agent harness failed on its own",
    q2: "Is it a limit the deployment also has?", q2Note: "the same value as in deployment, a guarantee no lower, no time spent waiting on the evaluation's own queues",
    agent: "The agent's own ending", agentNote: "graded, counted in the success rate, not rerun",
    limit: "Ending at the limit", limitNote: "a failure of the system under test, counted, not rerun",
    infra: "Infrastructure error", infraNote: "find the cause, fix it, rerun; not counted",
    cap: "Reruns are capped", capNote: "at most 2 reruns per trial, one record per attempt; beyond that, report it by task and check the environment",
    harbor: "Harbor's default: {fit}", inspect: "Inspect's default: {fit}",
    yes: "yes", no: "no",
    describe: "The chosen ending: {e}. By the rule of this book this is \"{c}\". Harbor's default ({hf}): {h} Inspect's default ({if}): {i}",
  },
};

const params = {
  ending: {
    kind: "choice", label: { en: "How the trial ended", zh: "试验怎样结束" }, default: "oomDeploy", control: "select",
    options: [
      { value: "agent", label: { en: "Agent harness error", zh: "agent harness 自己出错" } },
      { value: "timeDeploy", label: { en: "Time limit, as deployed", zh: "时间限额，与部署相同" } },
      { value: "budget", label: { en: "Token cap, as deployed", zh: "token 上限，与部署相同" } },
      { value: "oomDeploy", label: { en: "Memory limit, as deployed", zh: "内存上限，与部署相同" } },
      { value: "timeWait", label: { en: "Time limit spent waiting", zh: "时间耗在等待限流上" } },
      { value: "oomSpike", label: { en: "Memory spike, guarantee = limit", zh: "内存瞬时冲高，保证值等于上限" } },
      { value: "rate", label: { en: "Rate limit (429)", zh: "模型接口限流（429）" } },
      { value: "build", label: { en: "Sandbox build failure", zh: "沙箱构建失败" } },
      { value: "sim", label: { en: "Simulator crash", zh: "仿真器崩溃" } },
    ],
  },
} as const;

type P = { ending: string };
const endingOf = (p: P): Ending => ((p.ending in CLASS) ? p.ending as Ending : "oomDeploy");

function spec(st: State<P>, lang: Lang): Spec {
  const L = labels[lang], Wd = words[lang], e = endingOf(st.p), c = CLASS[e], fit = FIT[e];
  const n = (name: string, note: string) => [{ s: name, kind: "name" as const }, { s: note }];
  const on = (cond: boolean): Role => (cond ? "emph" : "ghost");
  const mark = (cond: boolean) => (cond ? R.mark : undefined);
  const nodes: Spec["nodes"] = [
    { id: "start", lines: n(L.start, Wd.ending[e]), role: "emph" },
    { id: "q1", lines: n(L.q1, L.q1Note), role: "emph" },
    { id: "q2", lines: n(L.q2, L.q2Note), role: on(c !== "agent") },
    { id: "agent", lines: n(L.agent, L.agentNote), role: on(c === "agent") },
    { id: "limit", lines: n(L.limit, L.limitNote), role: on(c === "limit") },
    { id: "infra", lines: n(L.infra, L.infraNote), role: on(c === "infra") },
    { id: "cap", lines: n(L.cap, L.capNote), role: on(c === "infra") },
    { id: "harbor", lines: n(tpl(L.harbor, { fit: Wd.fit[fit.harbor] }), Wd.harbor[e]), role: "data" },
    { id: "inspect", lines: n(tpl(L.inspect, { fit: Wd.fit[fit.inspect] }), Wd.inspect[e]), role: "data" },
  ];
  const edges: Edge[] = [
    { from: "start", to: "q1", color: R.mark },
    { from: "q1", to: "agent", label: L.yes, color: mark(c === "agent") },
    { from: "q1", to: "q2", label: L.no, color: mark(c !== "agent") },
    { from: "q2", to: "limit", label: L.yes, color: mark(c === "limit") },
    { from: "q2", to: "infra", label: L.no, color: mark(c === "infra") },
    { from: "infra", to: "cap", color: mark(c === "infra") },
  ];
  return {
    nodes, edges, minWide: 600,
    // Wide: the questions run down the middle column, the agent's own ending and the
    // limit ending to their left, the infrastructure error and its rerun cap to the right
    // of the second question; the two frameworks share the last row.
    wide: {
      cols: 3, colGap: 44, rowGap: 40,
      place: { start: [1, 0], agent: [0, 1], q1: [1, 1], limit: [0, 2], q2: [1, 2], infra: [2, 2], cap: [2, 3], harbor: [0, 4], inspect: [1, 4, 2] },
    },
    narrow: {
      cols: 2, colGap: 26, rowGap: 40,
      place: { start: [0, 0, 2], q1: [0, 1], agent: [1, 1], q2: [0, 2], limit: [1, 2], infra: [0, 3], cap: [1, 3], harbor: [0, 4, 2], inspect: [0, 5, 2] },
    },
  };
}

function describe(st: State<P>, lang: Lang): string {
  const L = labels[lang], Wd = words[lang], e = endingOf(st.p), fit = FIT[e];
  return tpl(L.describe, { e: Wd.ending[e], c: Wd.cls[CLASS[e]], h: Wd.harbor[e], hf: Wd.fit[fit.harbor], i: Wd.inspect[e], if: Wd.fit[fit.inspect] });
}

export default defineFigure({
  name: "c22-classify",
  title: { en: "Classifying how a trial ended", zh: "试验结束方式的分类" },
  labels,
  params,
  snapshots: Object.fromEntries((["agent", "timeDeploy", "budget", "timeWait", "oomSpike", "rate", "build", "sim"] as Ending[]).map((e) => [e, (p: P) => ({ ...p, ending: e })])),
  render: (st, lang) => diagram(st as State<P>, spec(st as State<P>, lang), describe(st as State<P>, lang)),
  describe: (st, lang) => describe(st as State<P>, lang),
});
