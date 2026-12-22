// Four ways to give an agent an external dependency (a web search, a supplier's API, a
// market) during evaluation: call the live service; record its responses once and
// replay them by request; run a copy of the same software inside the environment; or
// simulate it with rules or a model. The agent's tool calls come in at the top; each
// way answers them from a different place. The reader picks one: its column is drawn
// in the environment color, and the two boxes below say what that way holds fixed
// from trial to trial and what it gives up, with an example from the book's running
// projects or a published benchmark. On a phone only the chosen way is drawn.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { diagram, type Layout, type Node, type Spec } from "./lib/diagram.ts";
import { R } from "./lib/roles.ts";

type Way = "live" | "replay" | "replica" | "sim";
const WAYS: Way[] = ["live", "replay", "replica", "sim"];

const words = {
  zh: {
    way: {
      live: ["真实访问", "直接调用线上服务"],
      replay: ["录制回放", "按请求查找录下的响应"],
      replica: ["自建副本", "在环境里运行同一套软件"],
      sim: ["模拟", "按规则或由模型生成响应"],
    } as Record<Way, [string, string]>,
    back: {
      live: ["线上服务", "内容、价格、延迟随时在变"],
      replay: ["录制文件", "带录制时刻的时间戳"],
      replica: ["副本的镜像与初始数据", "每次试验从同一个镜像启动"],
      sim: ["模拟器", "规则、随机种子和时钟"],
    } as Record<Way, [string, string]>,
    fixed: {
      live: "什么都不固定。保留了真实的内容、延迟和故障",
      replay: "响应的内容；同一个请求总得到同一个回答，可以无限次重放",
      replica: "软件版本和数据；写操作真的生效，试验后可以整个复位",
      sim: "规则、种子和时钟；可以构造线上少见的情况，例如中途涨价",
    } as Record<Way, string>,
    lost: {
      live: "可复现性：两个系统不在同一时刻测，看到的内容不同；可能产生真实的副作用，受限流和验证码阻挡",
      replay: "录制之外的请求没有回答，要记为环境错误；写操作的后果（订票后座位变少）回放不出来",
      replica: "真实的数据量、流量和第三方的行为；镜像和数据要有人维护",
      sim: "模拟器之外的行为一概没有；结论要外推到真实服务时，需要模拟与真实一致的证据",
    } as Record<Way, string>,
    ex: {
      live: "联网检索的研究 agent：BrowseComp 依赖线上搜索接口，结果随时间变化",
      replay: "旅行项目的供应商接口：在某一时刻录下航班、价格和座位查询的响应，评估时按请求回放",
      replica: "WebArena 用 Docker 自建四类网站；编码项目在环境里放一个本地镜像的远程仓库",
      sim: "旅行项目的模拟支付与政策服务，长期经营项目的模拟市场，机器人项目的仿真器",
    } as Record<Way, string>,
  },
  en: {
    way: {
      live: ["Live access", "call the production service"],
      replay: ["Record and replay", "look up the recorded response by request"],
      replica: ["Self-hosted replica", "run the same software in the environment"],
      sim: ["Simulation", "rules or a model produce the responses"],
    } as Record<Way, [string, string]>,
    back: {
      live: ["Live service", "content, prices, and latency keep changing"],
      replay: ["Recording", "stamped with the time it was made"],
      replica: ["Replica image and seed data", "every trial starts from the same image"],
      sim: ["Simulator", "rules, random seeds, and a clock"],
    } as Record<Way, [string, string]>,
    fixed: {
      live: "Nothing. Real content, latency, and failures are kept",
      replay: "The content of responses: the same request always gets the same answer, replayable any number of times",
      replica: "Software versions and data; writes really take effect and the whole thing resets after a trial",
      sim: "Rules, seeds, and the clock; rare situations can be built, such as a price rising mid-task",
    } as Record<Way, string>,
    lost: {
      live: "Reproducibility: two systems are not measured at the same moment and see different content; real side effects are possible; rate limits and CAPTCHAs get in the way",
      replay: "Requests outside the recording have no answer and must count as environment errors; the effects of writes (fewer seats after a booking) are not replayed",
      replica: "Real data volume, traffic, and third-party behavior; images and data need upkeep",
      sim: "Anything the simulator does not model; carrying a result over to the real service needs evidence that simulation and reality agree",
    } as Record<Way, string>,
    ex: {
      live: "A research agent searching the web: BrowseComp relies on live search APIs whose results change over time",
      replay: "The travel project's supplier API: responses to flight, price, and seat queries recorded at one moment and replayed by request",
      replica: "WebArena hosts four kinds of websites in Docker; the coding project keeps a local mirror of the remote repository",
      sim: "The travel project's simulated payment and policy services, the business project's simulated market, the robot project's simulator",
    } as Record<Way, string>,
  },
};

const labels = {
  zh: {
    agent: "agent 的工具调用", agentNote: "搜索、查询价格、下单、读写数据",
    fixedT: "每次试验都一样的", lostT: "放弃了的", exT: "例子",
    describe: "外部依赖的四种处理方式：真实访问、录制回放、自建副本和模拟。所选的是{w}：{n}。每次试验都一样的是{f}；放弃了的是{l}。例子：{e}。",
  },
  en: {
    agent: "The agent's tool calls", agentNote: "search, price queries, bookings, reads and writes",
    fixedT: "Same in every trial", lostT: "Given up", exT: "Example",
    describe: "Four ways to handle an external dependency: live access, record and replay, a self-hosted replica, and simulation. The chosen one is {w}: {n}. Same in every trial: {f}. Given up: {l}. Example: {e}.",
  },
};

const params = {
  way: {
    kind: "choice", label: { en: "Way", zh: "做法" }, default: "replay", control: "buttons",
    options: [
      { value: "live", label: { en: "Live", zh: "真实访问" } },
      { value: "replay", label: { en: "Record and replay", zh: "录制回放" } },
      { value: "replica", label: { en: "Replica", zh: "自建副本" } },
      { value: "sim", label: { en: "Simulation", zh: "模拟" } },
    ],
  },
} as const;

type P = { way: string };
const pick = (p: P): Way => (WAYS.includes(p.way as Way) ? (p.way as Way) : "replay");

function spec(st: State<P>, lang: Lang): Spec {
  const L = labels[lang], W = words[lang], w = pick(st.p);
  const n = (name: string, note: string) => [{ s: name, kind: "name" as const }, { s: note }];
  const nodes: Node[] = [{ id: "agent", lines: n(L.agent, L.agentNote), role: "sut" }];
  for (const k of WAYS) {
    nodes.push({ id: `w-${k}`, lines: n(...W.way[k]), role: k === w ? "env" : "plain" });
    nodes.push({ id: `b-${k}`, lines: n(...W.back[k]), role: k === w ? "env" : "ghost" });
  }
  nodes.push({ id: "fixed", lines: n(L.fixedT, W.fixed[w]), role: "data" });
  nodes.push({ id: "lost", lines: n(L.lostT, W.lost[w]), role: "data" });
  nodes.push({ id: "ex", lines: n(L.exT, W.ex[w]), role: "plain" });
  const edges = WAYS.flatMap((k) => [
    { from: "agent", to: `w-${k}`, color: k === w ? R.env : undefined, dashed: k !== w },
    { from: `w-${k}`, to: `b-${k}`, color: k === w ? R.env : undefined, dashed: k !== w },
  ]);
  const widePlace: Layout["place"] = { agent: [0, 0, 4], fixed: [0, 3, 2], lost: [2, 3, 2], ex: [0, 4, 4] };
  WAYS.forEach((k, i) => { widePlace[`w-${k}`] = [i, 1]; widePlace[`b-${k}`] = [i, 2]; });
  // On a phone the chosen way alone, as a column under the agent.
  const narrowPlace: Layout["place"] = {
    agent: [0, 0], [`w-${w}`]: [0, 1], [`b-${w}`]: [0, 2], fixed: [0, 3], lost: [0, 4], ex: [0, 5],
  };
  return {
    nodes,
    edges,
    minWide: 600,
    wide: { cols: 4, colGap: 18, rowGap: 30, place: widePlace },
    narrow: { cols: 1, rowGap: 26, place: narrowPlace },
  };
}

function describe(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = words[lang], w = pick(st.p);
  return tpl(L.describe, { w: W.way[w][0], n: W.way[w][1], f: W.fixed[w], l: W.lost[w], e: W.ex[w] });
}

export default defineFigure({
  name: "c07-deps",
  title: { en: "Four ways to handle an external dependency", zh: "外部依赖的四种处理方式" },
  labels,
  params,
  snapshots: {
    live: (p) => ({ ...p, way: "live" }),
    replica: (p) => ({ ...p, way: "replica" }),
    sim: (p) => ({ ...p, way: "sim" }),
  },
  render: (st, lang) => diagram(st as State<P>, spec(st as State<P>, lang), describe(st as State<P>, lang)),
  describe: (st, lang) => describe(st as State<P>, lang),
});
