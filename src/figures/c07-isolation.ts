// Where the isolation boundary sits in one trial. The evaluation harness and the agent
// harness (with its model calls) run outside the sandbox; only the agent's tool calls
// go in, and their output comes back. The reference answers and hidden tests stay
// outside too, and reach the grader only after the trial. The sandbox's network is
// closed except for a package mirror. What sits between the agent's commands and the
// host kernel depends on the mechanism the reader picks: a container calls the host
// kernel directly (namespaces and cgroups limit what it sees and uses); gVisor puts a
// user-space kernel in between; a microVM and a full VM give each trial its own guest
// kernel behind a virtual machine monitor, minimal (Firecracker) or general (QEMU).
// The boxes carry no timings: the start-up and memory numbers come from two sources
// measured in different ways and are drawn apart in c07-startup. The device counts are
// from Firecracker's paper (NSDI 2020), the gVisor notes from its documentation.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { diagram, type Spec } from "./lib/diagram.ts";
import { R } from "./lib/roles.ts";

type Mech = "container" | "gvisor" | "microvm" | "vm";

const words = {
  zh: {
    mech: {
      container: ["容器", "命名空间与 cgroup", "agent 的命令直接调用宿主内核，所有容器共用这一个内核"],
      gvisor: ["gVisor", "用户态内核", "gVisor 拦截系统调用，自己充当客户内核；兼容性较低，每次系统调用的开销更大"],
      microvm: ["微虚拟机", "客户内核与精简 VMM", "每次试验有自己的内核；Firecracker 只模拟网络、块设备、串口等少数几种设备"],
      vm: ["完整虚拟机", "客户内核与通用 VMM", "每次试验有自己的内核；QEMU 支持四十多种模拟设备"],
    } as Record<Mech, [string, string, string]>,
  },
  en: {
    mech: {
      container: ["container", "namespaces and cgroups", "the agent's commands call the host kernel directly, one kernel shared by all containers"],
      gvisor: ["gVisor", "a user-space kernel", "gVisor intercepts system calls and acts as the guest kernel; lower compatibility, more overhead per system call"],
      microvm: ["microVM", "guest kernel and a minimal VMM", "each trial has its own kernel; Firecracker emulates only a few devices: network, block, serial"],
      vm: ["full VM", "guest kernel and a general-purpose VMM", "each trial has its own kernel; QEMU supports more than 40 emulated devices"],
    } as Record<Mech, [string, string, string]>,
  },
};

const labels = {
  zh: {
    evalh: "评估 harness", evalhNote: "调度试验，记录轨迹和执行日志",
    agent: "agent harness", agentNote: "在沙箱外运行；模型调用在这里，只把工具调用送进沙箱",
    model: "模型接口", modelNote: "供应商的 API，密钥不进沙箱",
    sandbox: "沙箱", sandboxNote: "仓库、数据和 agent 执行的命令",
    host: "宿主内核", hostNote: "同一台机器上的所有试验共用",
    grader: "评分器", graderNote: "试验结束后读终态，这时才放入隐藏测试",
    secret: "参考答案与隐藏测试", secretNote: "始终放在沙箱之外",
    net: "外部网络", netNote: "默认不通，只放行包镜像",
    tool: "工具调用与输出", task: "任务", state: "终态",
    group: "隔离边界",
    describe: "一次试验中，评估 harness、agent harness 和模型调用都在沙箱之外，只有工具调用进入沙箱；参考答案与隐藏测试也在沙箱之外，试验结束后才交给评分器。所选的隔离方式是{m}：{note}。",
  },
  en: {
    evalh: "Evaluation harness", evalhNote: "schedules trials, records transcripts and execution logs",
    agent: "Agent harness", agentNote: "runs outside the sandbox; model calls happen here, only tool calls go in",
    model: "Model API", modelNote: "the provider's API; keys stay out of the sandbox",
    sandbox: "Sandbox", sandboxNote: "repository, data and the commands the agent runs",
    host: "Host kernel", hostNote: "shared by every trial on the machine",
    grader: "Grader", graderNote: "reads the final state after the trial; hidden tests go in only then",
    secret: "Reference answers and hidden tests", secretNote: "always outside the sandbox",
    net: "External network", netNote: "closed by default, package mirror only",
    tool: "tool calls and output", task: "task", state: "final state",
    group: "Isolation boundary",
    describe: "In one trial the evaluation harness, the agent harness and the model calls stay outside the sandbox; only tool calls go in. Reference answers and hidden tests stay outside as well and reach the grader after the trial. The chosen isolation is {m}: {note}.",
  },
};

const params = {
  mech: {
    kind: "choice", label: { en: "Isolation", zh: "隔离方式" }, default: "container", control: "buttons",
    options: [
      { value: "container", label: { en: "Container", zh: "容器" } },
      { value: "gvisor", label: { en: "gVisor", zh: "gVisor" } },
      { value: "microvm", label: { en: "MicroVM", zh: "微虚拟机" } },
      { value: "vm", label: { en: "Full VM", zh: "完整虚拟机" } },
    ],
  },
} as const;

type P = { mech: string };

function spec(st: State<P>, lang: Lang): Spec {
  const L = labels[lang], W = words[lang];
  const m = W.mech[(st.p.mech as Mech) in W.mech ? (st.p.mech as Mech) : "container"];
  const n = (name: string, note: string) => [{ s: name, kind: "name" as const }, { s: note }];
  return {
    nodes: [
      { id: "evalh", lines: n(L.evalh, L.evalhNote), role: "plain" },
      { id: "agent", lines: n(L.agent, L.agentNote), role: "sut" },
      { id: "model", lines: n(L.model, L.modelNote), role: "sut" },
      { id: "sandbox", lines: n(L.sandbox, L.sandboxNote), role: "env" },
      { id: "layer", lines: n(m[1], m[2]), role: "env" },
      { id: "host", lines: n(L.host, L.hostNote), role: "plain" },
      { id: "grader", lines: n(L.grader, L.graderNote), role: "grader" },
      { id: "secret", lines: n(L.secret, L.secretNote), role: "data" },
      { id: "net", lines: n(L.net, L.netNote), role: "ghost" },
    ],
    edges: [
      { from: "evalh", to: "agent", label: L.task },
      { from: "agent", to: "model", both: true },
      { from: "agent", to: "sandbox", label: L.tool, color: R.env, both: true },
      { from: "sandbox", to: "net", dashed: true },
      { from: "sandbox", to: "grader", label: L.state, color: R.grader },
      { from: "secret", to: "grader", color: R.grader },
      { from: "sandbox", to: "layer" },
      { from: "layer", to: "host" },
    ],
    groups: [{ label: L.group, ids: ["sandbox", "layer"], role: "env" }],
    minWide: 560,
    // The agent's column carries the sandbox and what sits under it; the grader and
    // the answers it keeps are to the left, the network to the right.
    wide: {
      cols: 3, colGap: 56, rowGap: 56,
      place: { evalh: [0, 0], agent: [1, 0], model: [2, 0], grader: [0, 1], sandbox: [1, 1], net: [2, 1], secret: [0, 2], layer: [1, 2], host: [1, 3] },
    },
    narrow: {
      cols: 2, colGap: 22, rowGap: 56,
      place: { evalh: [0, 0], model: [1, 0], agent: [0, 1, 2], sandbox: [0, 2], net: [1, 2], layer: [0, 3], grader: [1, 3], host: [0, 4], secret: [1, 4] },
    },
  };
}

function describe(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = words[lang];
  const m = W.mech[(st.p.mech as Mech) in W.mech ? (st.p.mech as Mech) : "container"];
  return tpl(L.describe, { m: m[0], note: m[2] });
}

export default defineFigure({
  name: "c07-isolation",
  title: { en: "Where the isolation boundary sits in a trial", zh: "一次试验中隔离边界的位置" },
  labels,
  params,
  snapshots: {
    gvisor: (p) => ({ ...p, mech: "gvisor" }),
    microvm: (p) => ({ ...p, mech: "microvm" }),
    vm: (p) => ({ ...p, mech: "vm" }),
  },
  render: (st, lang) => diagram(st as State<P>, spec(st as State<P>, lang), describe(st as State<P>, lang)),
  describe: (st, lang) => describe(st as State<P>, lang),
});
