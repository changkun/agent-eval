// Where evaluation awareness enters an evaluation, the two directions in which it moves a
// score, and the four places an evaluation team can look for it. Awareness enters when
// the model reads the task and its environment and takes some cue (the format of the
// question, synthetic inputs, a simulated user who cooperates too readily, an answer that
// can be checked) as a sign that it is being tested. In a safety evaluation it can then
// behave more safely than it would in deployment: Schoen et al. (2025) removed and
// inserted awareness in the reasoning of o3 and saw covert actions rise and fall. In a
// capability evaluation it can underperform on purpose: shown when the model is told or
// trained to (van der Weij et al. 2024/2025, Taylor et al. 2025), seen without such an
// instruction only when the context gave a motive (Schoen et al., Appendix M.1), so that
// arrow is drawn dashed. The checks: measure awareness beside the score (ask afterwards,
// read the reasoning); compare with evaluations built from deployment and with internal
// use; change the elicitation (chapter 9); check the score against item difficulty
// (chapter 18). The last two catch only naive underperformance (Taylor et al. 2025).

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { diagram, type Spec } from "./lib/diagram.ts";
import { R } from "./lib/roles.ts";

const labels = {
  zh: {
    task: "任务与环境", taskNote: "题目格式、​合成的输入、​过于配合的​模拟用户、​可以核对的答案",
    model: "被测模型", modelNote: "从线索判断：​这可能是​一次评估",
    probe: "检查 1：附带测量", probeNote: "试验后​问它；​读它的推理",
    safety: "安全评估里", safetyNote: "表现得​比部署时​更安全",
    cap: "能力评估里", capNote: "故意​表现不佳，​分数低于​真实上限",
    sScore: "安全分偏高", sScoreNote: "通过了，​部署时​未必如此",
    cScore: "能力分偏低", cScoreNote: "风险被​低估",
    prod: "检查 2：对照部署", prodNote: "用部署数据​构造的评估，​内部试用​里的同一比例",
    elicit: "检查 3：换能力激发方式", elicitNote: "提示、​示范、​微调；​第 9 章",
    diff: "检查 4：分数对照难度", diffNote: "难题对、​易题错​是疑点；​第 18 章",
    cue: "线索",
    strong: "有干预实验",
    weak: "无指令时\n证据少",
    describe: "评估意识从哪里进入一次评估：被测模型从任务与环境里的线索（题目格式、合成输入、过于配合的模拟用户、可以核对的答案）判断这可能是评估。在安全评估里它可能表现得比部署时更安全，这一方向有在推理里删改评估意识的干预实验；在能力评估里它可能故意表现不佳，没有指令时只在情境给了动机时观察到，箭头画成虚线。四个可以检查的地方：附带测量评估意识；对照部署；换能力激发方式（第 9 章），只靠提示容易误导，用与评估同类的题目和示范做训练最有力；分数对照难度（第 18 章），只查得出粗糙的做法。",
  },
  en: {
    task: "Task and environment", taskNote: "question format, synthetic inputs, a simulated user who cooperates too readily, answers that can be checked",
    model: "Model under test", modelNote: "judges from the cues: this may be an evaluation",
    probe: "Check 1: side measurement", probeNote: "ask it after the trial; read its reasoning",
    safety: "In a safety evaluation", safetyNote: "may behave more safely than in deployment",
    cap: "In a capability eval", capNote: "may sandbag, scoring below its real ceiling",
    sScore: "Safety score too high", sScoreNote: "passes, but deployment may differ",
    cScore: "Capability score too low", cScoreNote: "risk underestimated",
    prod: "Check 2: compare with deployment", prodNote: "evaluations built from deployment data, the same rate in dogfooding",
    elicit: "Check 3: change the elicitation", elicitNote: "prompts, demonstrations, fine-tuning; Chapter 9",
    diff: "Check 4: score against difficulty", diffNote: "hard items right and easy ones wrong is suspicious; Chapter 18",
    cue: "cues",
    strong: "intervention experiments",
    weak: "little evidence\nuninstructed",
    describe: "Where evaluation awareness enters an evaluation: the model under test judges from cues in the task and environment (question format, synthetic inputs, a simulated user who cooperates too readily, answers that can be checked) that this may be an evaluation. In a safety evaluation it may behave more safely than in deployment, a direction with intervention experiments that edit evaluation awareness in the reasoning; in a capability eval it may sandbag, which without instructions was observed only when the context gave a motive, so that arrow is dashed. Four checks: measure evaluation awareness on the side; compare with deployment; change the elicitation (Chapter 9), where prompting alone easily misleads and training with items and demonstrations of the same kind as the evaluation is the strongest; check the score against difficulty (Chapter 18), which finds only crude methods.",
  },
};

type P = Record<string, never>;

function spec(lang: Lang, narrow: boolean): Spec {
  const L = labels[lang];
  const n = (name: string, note: string) => [{ s: name, kind: "name" as const }, { s: note }];
  return {
    nodes: [
      { id: "task", lines: n(L.task, L.taskNote), role: "env" },
      { id: "model", lines: n(L.model, L.modelNote), role: "sut" },
      { id: "probe", lines: n(L.probe, L.probeNote), role: "grader" },
      { id: "safety", lines: n(L.safety, L.safetyNote), role: "plain" },
      { id: "cap", lines: n(L.cap, L.capNote), role: "plain" },
      { id: "sScore", lines: n(L.sScore, L.sScoreNote), role: "data" },
      { id: "cScore", lines: n(L.cScore, L.cScoreNote), role: "data" },
      { id: "prod", lines: n(L.prod, L.prodNote), role: "grader" },
      { id: "elicit", lines: n(L.elicit, L.elicitNote), role: "grader" },
      { id: "diff", lines: n(L.diff, L.diffNote), role: "grader" },
    ],
    edges: [
      { from: "task", to: "model", label: L.cue },
      { from: "model", to: "probe", color: R.grader },
      { from: "model", to: "safety", label: L.strong },
      { from: "model", to: "cap", label: L.weak, dashed: true },
      { from: "safety", to: "sScore" },
      { from: "cap", to: "cScore" },
      { from: "prod", to: "sScore", color: R.grader },
      { from: "elicit", to: "cScore", color: R.grader },
      { from: "diff", to: "cScore", color: R.grader, route: narrow ? "right" : "auto" },
    ],
    // Wide: the cues and the model on the top row with the side measurement beside the
    // model, the two directions under them, the scores they bias, and the checks under
    // each score. Phone: two columns, the side measurement beside the task with its arrow
    // up from the model (which spans both columns, so both directions drop straight), the
    // difficulty check under the elicitation check with its arrow up the right lane.
    minWide: 560,
    wide: {
      cols: 4, colGap: 32, rowGap: 38,
      place: {
        task: [0, 0], model: [1, 0, 2], probe: [3, 0],
        safety: [0, 1, 2], cap: [2, 1, 2],
        sScore: [0, 2, 2], cScore: [2, 2, 2],
        prod: [0, 3, 2], elicit: [2, 3], diff: [3, 3],
      },
    },
    narrow: {
      cols: 2, colGap: 14, rowGap: 34,
      place: {
        task: [0, 0], probe: [1, 0],
        model: [0, 1, 2],
        safety: [0, 2], cap: [1, 2],
        sScore: [0, 3], cScore: [1, 3],
        prod: [0, 4], elicit: [1, 4],
        diff: [1, 5],
      },
    },
  };
}

function describe(_st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, {});
}

export default defineFigure({
  name: "c34-paths",
  title: { en: "Where evaluation awareness enters an evaluation, and where to look for it", zh: "评估意识从哪里进入评估，在哪里查" },
  labels,
  params: {},
  render: (st, lang) => diagram(st as State<P>, spec(lang, st.w < 560), describe(st as State<P>, lang)),
  describe: (st, lang) => describe(st as State<P>, lang),
});
