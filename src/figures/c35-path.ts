// From evaluation to a deployment decision. The top row is the evidence: dangerous-
// capability evaluations, propensity evaluations, and evaluations of the safeguards
// (monitors, permissions). They support an argument, which supports the claim that the
// risk of deploying is acceptable: the claim / argument / evidence layers of a safety
// case (Goemans et al. 2024, goemans2024safety). The capability results are also
// compared with thresholds written in advance into a developer's safety framework
// (OpenAI's Preparedness Framework, version 2 of 15 April 2025, openai2025preparedness):
// crossing a threshold, or being unable to rule it out, calls for stronger safeguards
// before deployment, and at the highest level a halt. The deployment decision takes
// both the claim and the safeguards. The capability arrow runs down a lane on the left,
// past the argument and the claim, to the threshold.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { diagram, type Spec } from "./lib/diagram.ts";
import { R } from "./lib/roles.ts";

const labels = {
  zh: {
    cap: "危险能力​评估", capNote: "充分激发下​能做到什么：​网络攻击、​化学生物、​AI 研发",
    prop: "行为倾向​评估", propNote: "给定情境里​会不会去做：​欺骗、破坏、​自保",
    guard: "防护评估", guardNote: "监控能抓到​多少已知的​坏行为，​包括加强后的防护",
    arg: "论证", argNote: "例如：能力不足以​造成这类伤害；​或者能力在，​但倾向低、​防护拦得住",
    claim: "论断", claimNote: "部署这个模型的​风险可以接受",
    thr: "能力阈值", thrNote: "评估结果与​事先定好的​阈值比较",
    safe: "加强防护", safeNote: "越过或不能排除时：​监控、权限、​权重安保；​最高一级时暂停",
    deploy: "部署决策", deployNote: "部署、​限制部署​或暂停",
    evidence: "证据：评估结果", framework: "开发者的安全框架",
    describe: "从评估到部署决策。上面一排是证据：危险能力评估（充分激发下能做到什么）、行为倾向评估（给定情境里会不会去做）和防护评估（监控能抓到多少已知的坏行为）。证据支撑论证，例如能力不足以造成这类伤害，或者能力在但倾向低、防护拦得住；论证支撑论断：部署这个模型的风险可以接受。这是安全论证的三层：论断、论证、证据。危险能力的结果还要与开发者安全框架里事先定好的阈值比较，越过或不能排除时先加强防护（监控、权限、权重安保），最高一级时暂停。部署决策同时看论断和防护。",
  },
  en: {
    cap: "Dangerous capability evaluation", capNote: "what it can do under full elicitation: cyberattack, chemistry and biology, AI R&D",
    prop: "Propensity evaluation", propNote: "whether it does it in a given situation: deception, sabotage, self-​preservation",
    guard: "Safeguard evaluation", guardNote: "how many known bad actions the monitors catch, including strengthened safeguards",
    arg: "Argument", argNote: "e.g. not capable enough to cause this harm; or capable, but with low propensity and safeguards that hold",
    claim: "Claim", claimNote: "the risk of deploying this model is acceptable",
    thr: "Capability threshold", thrNote: "results compared with a threshold set in advance",
    safe: "Stronger safeguards", safeNote: "if crossed or not ruled out: monitoring, permissions, weight security; a halt at the top level",
    deploy: "Deployment decision", deployNote: "deploy, deploy with limits, or halt",
    evidence: "Evidence: evaluation results", framework: "Developer's safety framework",
    describe: "From evaluation to a deployment decision. The top row is the evidence: dangerous capability evaluations (what the model can do under full elicitation), propensity evaluations (whether it does it in a given situation), and safeguard evaluations (how many known bad actions the monitors catch). The evidence supports an argument, such as that the model is not capable enough to cause the harm, or that it is capable but has low propensity and the safeguards hold; the argument supports the claim that the risk of deploying is acceptable. These are the three layers of a safety case: claim, argument, evidence. The capability results are also compared with a threshold set in advance in the developer's safety framework; crossing it, or failing to rule it out, calls for stronger safeguards (monitoring, permissions, weight security) first, and at the top level a halt. The deployment decision weighs both the claim and the safeguards.",
  },
};

type P = Record<string, never>;

function spec(lang: Lang): Spec {
  const L = labels[lang];
  const n = (name: string, note: string) => [{ s: name, kind: "name" as const }, { s: note }];
  const place = {
    cap: [0, 0], prop: [1, 0], guard: [2, 0],
    arg: [0, 1, 3],
    claim: [0, 2, 3],
    thr: [0, 3], safe: [1, 3], deploy: [2, 3],
  } as Record<string, [number, number, number?]>;
  return {
    nodes: [
      { id: "cap", lines: n(L.cap, L.capNote), role: "grader" },
      { id: "prop", lines: n(L.prop, L.propNote), role: "grader" },
      { id: "guard", lines: n(L.guard, L.guardNote), role: "grader" },
      { id: "arg", lines: n(L.arg, L.argNote), role: "plain" },
      { id: "claim", lines: n(L.claim, L.claimNote), role: "emph" },
      { id: "thr", lines: n(L.thr, L.thrNote), role: "human" },
      { id: "safe", lines: n(L.safe, L.safeNote), role: "human" },
      { id: "deploy", lines: n(L.deploy, L.deployNote), role: "data" },
    ],
    edges: [
      { from: "cap", to: "arg", color: R.grader },
      { from: "prop", to: "arg", color: R.grader },
      { from: "guard", to: "arg", color: R.grader },
      { from: "arg", to: "claim" },
      { from: "cap", to: "thr", color: R.grader, route: "left" },
      { from: "thr", to: "safe", color: R.human },
      { from: "safe", to: "deploy", color: R.human },
      { from: "claim", to: "deploy" },
    ],
    groups: [
      { label: L.evidence, ids: ["cap", "prop", "guard"], role: "grader" },
      { label: L.framework, ids: ["thr", "safe"], role: "human" },
    ],
    minWide: 560,
    wide: { cols: 3, colGap: 40, rowGap: 46, place },
    narrow: { cols: 3, colGap: 12, rowGap: 40, place },
  };
}

function describe(_st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, {});
}

export default defineFigure({
  name: "c35-path",
  title: { en: "From evaluation to a deployment decision", zh: "从评估到部署决策" },
  labels,
  params: {},
  render: (st, lang) => diagram(st, spec(lang), describe(st, lang)),
  describe: (st, lang) => describe(st, lang),
});
