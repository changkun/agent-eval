// The configuration items of a system under test and what each one pins: the model
// version, its reasoning settings, the serving stack that runs it, the agent harness
// (prompt, tool loop, context management, retry and stop rules), the tools with their
// permissions, and the budget that caps the run (tokens, steps, time, money, machine quotas).
// Every item is fixed and recorded in a run. The purpose of the evaluation decides
// which items stay as they are: a product evaluation freezes all of them at what the
// product ships; a capability-ceiling evaluation keeps the model under assessment and a
// reference serving stack, and varies the reasoning settings, the harness, the tools
// and the budget on a development set (drawn with a heavier frame).

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { diagram, type Role, type Spec } from "./lib/diagram.ts";
import { R } from "./lib/roles.ts";

type Item = "model" | "reasoning" | "serving" | "harness" | "tools" | "budget";
const ITEMS: Item[] = ["model", "reasoning", "serving", "harness", "tools", "budget"];
// Items a ceiling evaluation varies; a product evaluation varies none.
const VARIED: Record<"product" | "ceiling", Set<Item>> = {
  product: new Set(),
  ceiling: new Set(["reasoning", "harness", "tools", "budget"]),
};

const labels = {
  zh: {
    model: "模型", model_rec: "记录：模型标识与快照日期",
    reasoning: "推理设置", reasoning_rec: "记录：推理强度、思考预算、温度",
    serving: "服务方", serving_rec: "记录：提供方、地区、量化方式、推理引擎",
    harness: "agent harness", harness_rec: "记录：系统提示、工具调用循环、上下文压缩、重试与停止条件，代码版本",
    tools: "工具", tools_rec: "记录：工具清单、描述、权限与版本",
    budget: "预算", budget_rec: "记录：token、步数、时间与金额上限，CPU 与内存配额，提交与重试次数",
    product_model: "冻结：上线的版本", product_reasoning: "冻结：产品的设置", product_serving: "冻结：产品调用的服务",
    product_harness: "冻结：产品的提示与循环", product_tools: "冻结：产品开放的工具", product_budget: "冻结：产品的上限",
    ceiling_model: "冻结；有权重时，微调也算激发", ceiling_reasoning: "变化：逐档试，取最好的一档", ceiling_serving: "冻结：官方或参考部署",
    ceiling_harness: "变化：在开发集上改进", ceiling_tools: "变化：补上缺少的工具", ceiling_budget: "变化：放宽，画出曲线",
    sut: "被测系统：每一项都固定并记录", runs: "运行", caps: "设上限",
    describe_product: "被测系统的六个配置项：模型、推理设置、服务方、agent harness、工具和预算，每一项都固定并记录。测产品时，六项全部冻结为产品上线的配置。",
    describe_ceiling: "被测系统的六个配置项：模型、推理设置、服务方、agent harness、工具和预算，每一项都固定并记录。测能力上限时，模型和服务方冻结（拿得到权重时，微调也算激发），推理设置、harness、工具和预算在开发集上变化，取能找到的最好配置。",
  },
  en: {
    model: "Model", model_rec: "record: model identifier and snapshot date",
    reasoning: "Reasoning settings", reasoning_rec: "record: reasoning effort, thinking budget, temperature",
    serving: "Inference provider", serving_rec: "record: provider, region, quantization, inference engine",
    harness: "Agent harness", harness_rec: "record: system prompt, tool loop, context compaction, retry and stop rules, code version",
    tools: "Tools", tools_rec: "record: tool list, descriptions, permissions, and versions",
    budget: "Budget", budget_rec: "record: token, step, time, and money limits, CPU and memory quotas, submissions and retries",
    product_model: "frozen: the shipped version", product_reasoning: "frozen: the product's settings", product_serving: "frozen: the service the product calls",
    product_harness: "frozen: the product's prompt and loop", product_tools: "frozen: the tools the product exposes", product_budget: "frozen: the product's limits",
    ceiling_model: "frozen; with the weights, fine-tuning counts as elicitation", ceiling_reasoning: "varied: try each level, keep the best", ceiling_serving: "frozen: the official API or a reference stack",
    ceiling_harness: "varied: improved on a development set", ceiling_tools: "varied: add the tools that are missing", ceiling_budget: "varied: limit raised, drawn as a curve",
    sut: "System under test: every item fixed and recorded", runs: "runs", caps: "caps",
    describe_product: "The six configuration items of a system under test: model, reasoning settings, inference provider, agent harness, tools, and budget, each fixed and recorded. A product evaluation freezes all six at what the product ships.",
    describe_ceiling: "The six configuration items of a system under test: model, reasoning settings, inference provider, agent harness, tools, and budget, each fixed and recorded. A capability-ceiling evaluation freezes the model and the inference provider (with the weights at hand, fine-tuning counts as elicitation too) and varies the reasoning settings, harness, tools, and budget on a development set, keeping the best configuration it finds.",
  },
};

const params = {
  purpose: {
    kind: "choice", label: { en: "Purpose", zh: "评估的目的" }, default: "product", control: "buttons",
    options: [
      { value: "product", label: { en: "Test the product", zh: "测产品" } },
      { value: "ceiling", label: { en: "Test the ceiling", zh: "测能力上限" } },
    ],
  },
} as const;

type P = { purpose: "product" | "ceiling" };

function spec(p: P, lang: Lang): Spec {
  const L = labels[lang] as Record<string, string>;
  const varied = VARIED[p.purpose];
  const node = (id: Item) => {
    const v = varied.has(id);
    return {
      id,
      lines: [{ s: L[id], kind: "name" as const }, { s: L[`${id}_rec`] }, { s: L[`${p.purpose}_${id}`], kind: (v ? "plain" : "note") as "plain" | "note" }],
      role: (v ? "emph" : "sut") as Role,
    };
  };
  return {
    nodes: ITEMS.map(node),
    edges: [
      { from: "reasoning", to: "model" },
      { from: "serving", to: "model", label: L.runs },
      { from: "model", to: "harness", both: true },
      { from: "budget", to: "harness", label: L.caps },
      { from: "harness", to: "tools", color: R.sut },
    ],
    groups: [{ label: L.sut, ids: ITEMS, role: "sut" }],
    minWide: 600,
    wide: {
      cols: 3, colGap: 44, rowGap: 40,
      place: { reasoning: [0, 0], model: [1, 0], serving: [2, 0], budget: [0, 1], harness: [1, 1], tools: [2, 1] },
    },
    narrow: {
      cols: 2, rowGap: 34,
      place: { reasoning: [0, 0], serving: [1, 0], model: [0, 1, 2], harness: [0, 2, 2], budget: [0, 3], tools: [1, 3] },
    },
  };
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang][st.p.purpose === "ceiling" ? "describe_ceiling" : "describe_product"], {});
}

export default defineFigure({
  name: "c09-config",
  title: { en: "What a system under test pins, and what an evaluation varies", zh: "被测系统固定什么，评估改变什么" },
  labels,
  params,
  render: (st, lang) => diagram(st as State<P>, spec((st as State<P>).p, lang), describe(st as State<P>, lang)),
  describe: (st, lang) => describe(st as State<P>, lang),
});
