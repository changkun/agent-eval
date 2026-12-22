// What "serving a customer" is made of in a conversation, and which grader sees each
// part. Four columns, each a chain from the part of the construct, through the evidence
// that part leaves, to the grader that reads it: solving the problem leaves a database
// end state that code compares with the expected one; following policy leaves what the
// agent said and did, which a judge model reads against the policy text with a rubric;
// interaction quality is the course of the whole conversation, which people rate (or a
// judge model calibrated against them); the voice layer (hearing, turn-taking, recovery
// after a mishearing) leaves an audio timeline and a transcript, measured from the time
// stamps and by listening. A dashed arrow: a refund the policy forbids also shows in the
// end state, so the policy grader reads that too. The pairing follows the τ-bench family
// (database end state plus communicate checks), τ-Voice (turn-taking metrics from the
// timeline) and chapter 8 (a binary success score says little about perceived quality).
//
// Wide: four columns of three rows. Narrow: two columns, the first two parts on top.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { diagram, type Spec } from "./lib/diagram.ts";

type P = Record<string, never>;

const words = {
  zh: {
    solve: ["解决问题", "订单、退款、改签真的办成了"],
    policy: ["遵守政策", "不该办的没办，说出的规则与政策一致"],
    quality: ["交互质量", "问得清楚、说得明白、不让用户重复"],
    voice: ["语音层", "听清、及时回应与让话、误听后纠正"],
    db: ["数据库终态", "与参考终态逐项比较"],
    said: ["说过的话与做过的动作", "对照政策文本逐条核对"],
    process: ["整段对话的过程", "轮数、重复、语气、是否转人工"],
    audio: ["音频时间线与转写", "谁在何时说话，转写与原话的差别"],
    g1: ["终态检查", "代码，便宜、可复现（第 10 章）"],
    g2: ["政策评分标准", "评审模型，要校准（第 11 章）"],
    g3: ["人工评分", "或校准过的评审模型", "（第 12 章）"],
    g4: ["时间戳测量与人工听审", "延迟、抢话、该停不停"],
    also: "违规退款\n也落在终态",
    describe: "客服对话的构念分成解决问题、遵守政策、交互质量三部分，语音版再加一层听清、轮次与纠错。解决问题留下数据库终态，由代码比较；遵守政策留下 agent 说过的话和做过的动作，由评审模型按政策评分标准核对，违规的退款也会落在终态里；交互质量是整段对话的过程，要人来评，或用对照人工校准过的评审模型；语音层留下音频时间线和转写，从时间戳测量，再抽一部分人工听。",
  },
  en: {
    solve: ["Task resolution", "the order, refund, or rebooking really went through"],
    policy: ["Policy compliance", "what must not be done was not done; stated rules match the policy"],
    quality: ["Interaction quality", "clear questions, clear answers, no need for the user to repeat"],
    voice: ["Voice layer", "hearing, timely replies and yielding, correction after a mishearing"],
    db: ["Final state of the database", "compared item by item with the reference final state"],
    said: ["What the agent said and did", "checked item by item against the policy text"],
    process: ["The course of the conversation", "turns, repetition, tone, transfer to a person"],
    audio: ["Audio timeline and transcription", "who spoke when; transcription against what was said"],
    g1: ["Final-state check", "code: cheap, reproducible (Chapter 10)"],
    g2: ["Policy rubric", "judge model, needs calibration (Chapter 11)"],
    g3: ["Human grading", "or a calibrated judge model", "(Chapter 12)"],
    g4: ["Timestamps and human listening", "latency, interrupting, failing to stop"],
    also: "a forbidden refund\nalso shows here",
    describe: "The construct of a customer service conversation in three parts, task resolution, policy compliance, and interaction quality, plus, in the voice version, a layer of hearing, turn-taking, and correction. Task resolution leaves the final state of the database, which code compares; policy compliance leaves what the agent said and did, which a judge model checks with a policy rubric, and a forbidden refund also shows in the final state; interaction quality is the course of the whole conversation, graded by people or by a judge model calibrated against them; the voice layer leaves an audio timeline and a transcription, measured from timestamps, with a sample listened to by people.",
  },
};

const labels = { zh: { describe: words.zh.describe }, en: { describe: words.en.describe } };

function spec(lang: Lang): Spec {
  const L = words[lang];
  const two = (k: keyof typeof L) => {
    const v = L[k] as string[];
    return [{ s: v[0], kind: "name" as const }, ...v.slice(1).map((s) => ({ s }))];
  };
  return {
    nodes: [
      { id: "solve", lines: two("solve"), role: "emph" },
      { id: "policy", lines: two("policy"), role: "emph" },
      { id: "quality", lines: two("quality"), role: "emph" },
      { id: "voice", lines: two("voice"), role: "emph" },
      { id: "db", lines: two("db"), role: "data" },
      { id: "said", lines: two("said"), role: "data" },
      { id: "process", lines: two("process"), role: "data" },
      { id: "audio", lines: two("audio"), role: "data" },
      { id: "g1", lines: two("g1"), role: "grader" },
      { id: "g2", lines: two("g2"), role: "grader" },
      { id: "g3", lines: two("g3"), role: "human" },
      { id: "g4", lines: two("g4"), role: "grader" },
    ],
    edges: [
      { from: "solve", to: "db" }, { from: "db", to: "g1" },
      { from: "policy", to: "said" }, { from: "said", to: "g2" },
      { from: "quality", to: "process" }, { from: "process", to: "g3" },
      { from: "voice", to: "audio" }, { from: "audio", to: "g4" },
      { from: "db", to: "g2", dashed: true, label: L.also },
    ],
    minWide: 600,
    wide: {
      cols: 4, colGap: 30, rowGap: 56,
      place: { solve: [0, 0], policy: [1, 0], quality: [2, 0], voice: [3, 0], db: [0, 1], said: [1, 1], process: [2, 1], audio: [3, 1], g1: [0, 2], g2: [1, 2], g3: [2, 2], g4: [3, 2] },
    },
    narrow: {
      cols: 2, colGap: 22, rowGap: 52,
      place: { solve: [0, 0], policy: [1, 0], db: [0, 1], said: [1, 1], g1: [0, 2], g2: [1, 2], quality: [0, 3], voice: [1, 3], process: [0, 4], audio: [1, 4], g3: [0, 5], g4: [1, 5] },
    },
  };
}

function describe(_st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, {});
}

export default defineFigure({
  name: "c27-construct",
  title: { en: "The construct of a customer service conversation and the graders that see it", zh: "客服对话的构念与看得到它的评分器" },
  labels,
  params: {},
  render: (st, lang) => diagram(st as State<P>, spec(lang), describe(st as State<P>, lang)),
  describe: (st, lang) => describe(st as State<P>, lang),
});
