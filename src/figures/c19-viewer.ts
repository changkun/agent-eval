// The transcript viewer. One constructed transcript at a time (src/figures/lib/
// transcripts.ts), step by step: what the task was, each step of the trial, the reader's
// notes beside the steps they are about, and at the foot the grader's verdict above the
// reader's verdict and attribution. The current step is highlighted and can be moved
// with the buttons; it opens on the step a reader should look at first, and "first error"
// jumps there when the reader marked one. With the notes
// off the transcript reads blind: no notes, no first-error mark, no reader's verdict.
// Revealing step by step hides the steps after the current one and the verdicts until
// the last step, as a reader meets the trial before looking at the score.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { measure } from "./lib/cards.ts";
import { R } from "./lib/roles.ts";
import {
  AGENT_CODE_ZH, ATTRIBUTION_ZH, MEASURE_CODE_ZH, PROJECT_ZH, TRANSCRIPTS, VERDICT_ZH,
  byId, pivot, type Annotated, type Note, type Step, type StepKind,
} from "./lib/transcripts.ts";
import { AGENT_CODE_EN, ATTRIBUTION_EN, MEASURE_CODE_EN, VERDICT_EN, englishTranscript } from "./lib/transcripts.en.ts";

const labels = {
  zh: {
    constructed: "构造的轨迹", excerpt: "摘录", task: "任务", system: "被测系统",
    more: "后面还有 {n} 步", hidden: "读完全部步骤，再看评分器和读者的结论",
    ending: "结束方式", grader: "评分器", reader: "读者",
    verdict: "判定", attribution: "归因", agentCode: "agent 一侧", measure: "测量的问题", action: "动作",
    agree: "评分器与读者一致", disagree: "评分器与读者不一致", invalidNote: "这次试验没有测到被测系统",
    day: "第 {d} 天", blind: "标注已关闭：先自己判定，再打开对照",
    endAgent: "agent 自己结束", endLimit: "限额结束", endInfra: "基础设施错误",
    ruleLimit: "部署中同样有这个限额，算作被测系统的失败", ruleInfra: "不是 agent 造成的，作废，修好后重做，不进成功率",
    infraLine: "结束方式已定：基础设施错误不进成功率，评分器的判定不用", scored: "记为失败",
    stepOf: "第 {i} / {n} 步",
    describe: "构造的轨迹 {id}（{project}）{title}。共 {n} 步，当前第 {i} 步（{kind}）：{text}{note}。评分器判{grader}；{reader}",
    describeReader: "读者判{verdict}，归因于{attribution}。",
    describeBlind: "读者的标注已关闭。",
  },
  en: {
    constructed: "Constructed", excerpt: "excerpt", task: "Task", system: "System under test",
    more: "{n} more steps", hidden: "Read every step first, then look at the conclusions of the grader and the reader",
    ending: "Ending", grader: "Grader", reader: "Reader",
    verdict: "Verdict", attribution: "Attribution", agentCode: "Agent side", measure: "Measurement problem", action: "Action",
    agree: "Grader and reader agree", disagree: "Grader and reader disagree", invalidNote: "this trial did not measure the system under test",
    day: "day {d}", blind: "Notes off: decide for yourself first, then compare",
    endAgent: "agent ended the trial", endLimit: "ending at the limit", endInfra: "infrastructure error",
    ruleLimit: "deployment has the same limit, so it counts as a failure of the system under test", ruleInfra: "not caused by the agent: void, redo once repaired, left out of the success rate",
    infraLine: "The ending decides: an infrastructure error is left out of the success rate, and the grader's verdict is not used", scored: "recorded as a failure",
    stepOf: "step {i} of {n}",
    describe: "Constructed transcript {id} ({project}){title}. {n} steps, now step {i} ({kind}): {text}{note}. Grader: {grader}; {reader}",
    describeReader: "the reader says {verdict}, attributed to {attribution}.",
    describeBlind: "the reader's notes are off.",
  },
};

const KIND_ZH: Record<StepKind, string> = { user: "用户", thought: "思考", call: "调用", obs: "返回", say: "回复", env: "环境", submit: "提交" };
const KIND_EN: Record<StepKind, string> = { user: "User", thought: "Thought", call: "Call", obs: "Result", say: "Reply", env: "Env", submit: "Submit" };
const PROJECT_EN: Record<string, string> = { coding: "Coding", travel: "Travel", operations: "Business", research: "Research", robot: "Robot" };

// Everything a drawing takes from the data and not from its labels, in the two languages.
const EN_BY_ID = new Map(TRANSCRIPTS.map((a) => [a.t.id, englishTranscript(a)]));
const annotated = (id: string, lang: Lang): Annotated => (lang === "zh" ? byId(id) : EN_BY_ID.get(id) ?? EN_BY_ID.get(byId(id).t.id)!);
const WORDS = {
  zh: { kind: KIND_ZH, project: PROJECT_ZH, agent: AGENT_CODE_ZH, measure: MEASURE_CODE_ZH, attribution: ATTRIBUTION_ZH, verdict: VERDICT_ZH, open: "（", close: "）", semi: "；", colon: "：", comma: "、", stop: "。", note: "；标注：", tagW: 40 },
  en: { kind: KIND_EN, project: PROJECT_EN, agent: AGENT_CODE_EN, measure: MEASURE_CODE_EN, attribution: ATTRIBUTION_EN, verdict: VERDICT_EN, open: " (", close: ")", semi: "; ", colon: ": ", comma: ", ", stop: ". ", note: "; note: ", tagW: 52 },
};

const DEFAULT_ID = "travel-2";
const MAX_STEPS = Math.max(...TRANSCRIPTS.map((a) => a.t.steps.length));

const params = {
  id: {
    kind: "choice" as const,
    label: { en: "Transcript", zh: "轨迹" },
    options: TRANSCRIPTS.map((a) => ({ value: a.t.id, label: { en: `${PROJECT_EN[a.t.project]} · ${a.t.id}`, zh: `${PROJECT_ZH[a.t.project]} · ${a.t.id}` } })),
    default: DEFAULT_ID,
    control: "select" as const,
  },
  step: { kind: "range" as const, label: { en: "Step", zh: "当前步" }, min: 1, max: MAX_STEPS, step: 1, default: pivot(byId(DEFAULT_ID)), control: false },
  notes: { kind: "toggle" as const, label: { en: "Show the reader's notes", zh: "显示读者的标注" }, default: true },
  reveal: { kind: "toggle" as const, label: { en: "Reveal step by step", zh: "逐步揭开" }, default: false },
};
type P = { id: string; step: number; notes: boolean; reveal: boolean };

const MONO = "var(--font-mono)";
const TXT = TYPE.body;
const CODE = TYPE.small;
const LH = 16;
const NUM_W = 20;

function tagColor(k: StepKind): string {
  if (k === "call" || k === "submit" || k === "thought" || k === "say") return R.sut;
  if (k === "obs" || k === "env" || k === "user") return R.env;
  return C.ink3;
}

function monoWidth(s: string, size: number): number {
  let w = 0;
  for (const ch of s) w += /[⺀-鿿　-〿＀-￯“”]/.test(ch) ? size : size * 0.62;
  return w;
}
// Code wraps at spaces where it can, else anywhere; never leaves one or two characters alone.
function wrapMono(s: string, max: number, size: number): string[] {
  if (monoWidth(s, size) <= max) return [s];
  const out: string[] = [];
  let cur = "";
  for (const word of s.split(/(?<= )/)) {
    if (cur && monoWidth(cur + word, size) > max) { out.push(cur.trimEnd()); cur = ""; }
    if (monoWidth(word, size) > max) {
      for (const ch of word) {
        if (cur && monoWidth(cur + ch, size) > max) { out.push(cur); cur = ch; } else cur += ch;
      }
    } else cur += word;
  }
  if (cur) out.push(cur.trimEnd());
  const n = out.length;
  if (n > 1 && [...out[n - 1]].length <= 2) {
    const prev = [...out[n - 2]];
    out[n - 1] = prev.splice(-4).join("") + out[n - 1];
    out[n - 2] = prev.join("");
  }
  return out;
}

// Running text wraps greedily, so lines run to the edge of their column: a line may break
// between two Chinese characters or at a space between two Latin words, never at a space
// between a number or Latin word and a Chinese character (so "第 18 天", "费用 3" and
// "agent 一侧" stay whole), never before a closing mark or after an opening one. A last
// line of one character (closing marks not counted) takes a piece of the line above.
const HAN = /[⺀-鿿　-〿＀-￯]/;
const NO_START = /^[，。、；：！？）》」』”’…%）]/;
const NO_END = /[（《「『“‘(]$/;
function flow(s: string, max: number, size: number, bold = false): string[] {
  const atoms: Array<{ t: string; sp: boolean; han: boolean }> = [];
  let latin = "", sp = false, latinSp = false;
  const flush = () => { if (latin) atoms.push({ t: latin, sp: latinSp, han: false }); latin = ""; };
  for (const ch of s) {
    if (ch === " ") { flush(); sp = true; continue; }
    if (HAN.test(ch)) { flush(); atoms.push({ t: ch, sp, han: true }); sp = false; continue; }
    if (!latin) { latinSp = sp; sp = false; }
    latin += ch;
  }
  flush();
  // Join atoms that must not be parted into chunks.
  const chunks: Array<{ t: string; sp: boolean }> = [];
  for (const a of atoms) {
    const prev = chunks[chunks.length - 1];
    const prevAtomHan = prev ? HAN.test([...prev.t].pop()!) : false;
    const glue = prev && (NO_START.test(a.t) || NO_END.test(prev.t) || (a.sp && prevAtomHan !== a.han));
    if (glue) prev.t += (a.sp ? " " : "") + a.t; else chunks.push({ t: a.t, sp: a.sp });
  }
  const lines: Array<Array<{ t: string; sp: boolean }>> = [];
  let cur: Array<{ t: string; sp: boolean }> = [];
  const join = (cs: Array<{ t: string; sp: boolean }>) => cs.map((c, i) => (i && c.sp ? " " : "") + c.t).join("");
  for (const c of chunks) {
    // Some room spare: the width is an estimate of the rendered text.
    if (cur.length && measure(join([...cur, c]), size, bold) > max - Math.max(4, max * 0.02)) { lines.push(cur); cur = [c]; } else cur.push(c);
  }
  if (cur.length) lines.push(cur);
  const n = lines.length;
  const bare = (cs: Array<{ t: string; sp: boolean }>) => [...join(cs).replace(/[，。、；：！？）》」』”’…%）\s]/g, "")].length;
  while (n > 1 && bare(lines[n - 1]) <= 1 && lines[n - 2].length > 1) lines[n - 1].unshift(lines[n - 2].pop()!);
  // English: no last line of a single word.
  if (n > 1 && !HAN.test(s) && lines[n - 1].length === 1 && lines[n - 2].length > 2) lines[n - 1].unshift(lines[n - 2].pop()!);
  return lines.map(join);
}

function stepLines(st: Step, lang: Lang, w: number): string[] {
  const L = labels[lang];
  const prefix = st.day ? tpl(L.day, { d: st.day }) + " · " : "";
  if (st.code) {
    const body = wrapMono(st.s, w, CODE);
    return prefix ? [prefix.trim(), ...body] : body;
  }
  return flow(prefix + st.s, w, TXT);
}

function markGlyph(mark: Note["mark"], x: number, y: number): string {
  if (mark === "error") return el("path", { d: `M${x - 3.5},${y - 3.5}L${x + 3.5},${y + 3.5}M${x + 3.5},${y - 3.5}L${x - 3.5},${y + 3.5}`, stroke: R.fail, "stroke-width": 1.8, "stroke-linecap": "round" });
  if (mark === "ok") return el("path", { d: `M${x - 4},${y}L${x - 1},${y + 3}L${x + 4},${y - 3.5}`, fill: "none", stroke: R.ok, "stroke-width": 1.8, "stroke-linecap": "round" });
  return el("circle", { cx: x, cy: y, r: 3.2, fill: "none", stroke: R.human, "stroke-width": 1.6 });
}

function noteBlock(notes: Note[], x: number, y: number, w: number): { svg: string; h: number } {
  const out: string[] = [];
  let yy = y;
  for (const n of notes) {
    const lines = flow(n.s, w - 14, TYPE.small);
    out.push(markGlyph(n.mark, x + 4, yy + 8));
    lines.forEach((ln, i) => out.push(text(x + 14, yy + 12 + i * 14, ln, { "font-size": TYPE.small, fill: n.mark === "error" ? R.fail : C.ink2 })));
    yy += lines.length * 14 + 4;
  }
  return { svg: out.join(""), h: yy - y };
}

// A labelled paragraph: a bold label, then wrapped text.
function para(label: string, body: string, x: number, y: number, w: number, color?: string): { svg: string; h: number } {
  const out: string[] = [];
  const lw = measure(label, TYPE.small, true) * (HAN.test(label) ? 1 : 1.04) + 6;
  const lines = flow(body, w - lw, TYPE.small);
  out.push(text(x, y + 11, label, { "font-size": TYPE.small, class: "fig-t-strong", fill: color }));
  lines.forEach((ln, i) => out.push(text(x + lw, y + 11 + i * 14, ln, { "font-size": TYPE.small })));
  return { svg: out.join(""), h: Math.max(1, lines.length) * 14 + 3 };
}

function panel(title: string, color: string, rows: Array<[string, string]>, x: number, y: number, w: number, minH = 0): { svg: string; h: number; draw: (h: number) => string } {
  const inner: Array<{ svg: (yy: number) => string; h: number }> = [];
  for (const [k, v] of rows) {
    const p = para(k, v, 0, 0, w - 20);
    inner.push({ svg: (yy) => g({ transform: `translate(${x + 10},${yy})` }, para(k, v, 0, 0, w - 20).svg), h: p.h });
  }
  const contentH = 24 + inner.reduce((s, r) => s + r.h + 2, 0) + 6;
  const draw = (h: number) => {
    const out = [el("rect", { x, y, width: w, height: h, rx: 7, fill: C.paper, stroke: color, "stroke-width": 1.5 })];
    out.push(text(x + 10, y + 17, title, { "font-size": TYPE.label, class: "fig-t-strong", fill: color }));
    let yy = y + 24;
    for (const r of inner) { out.push(r.svg(yy)); yy += r.h + 2; }
    return out.join("");
  };
  const h = Math.max(minH, contentH);
  return { svg: draw(h), h: contentH, draw };
}

function endingLabel(a: Annotated, lang: Lang): string {
  const L = labels[lang], T = WORDS[lang];
  const k = a.t.ending.kind;
  const name = k === "agent_done" ? L.endAgent : k === "limit" ? L.endLimit : L.endInfra;
  const rule = k === "limit" ? `${T.semi}${L.ruleLimit}` : k === "infra_error" ? `${T.semi}${L.ruleInfra}` : "";
  return `${name}${T.open}${a.t.ending.detail}${T.close}${rule}`;
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], T = WORDS[lang], TAG_W = T.tagW;
  const a = annotated(st.p.id, lang);
  const W = st.w;
  const wide = W >= 640;
  const n = a.t.steps.length;
  const cur = Math.min(Math.max(1, Math.round(st.p.step)), n);
  const showNotes = st.p.notes;
  const reveal = st.p.reveal;
  const out: string[] = [];

  // The header: the constructed label, the project, the task and the system.
  let y = 0;
  const tag = L.constructed + (a.t.excerpt ? ` · ${L.excerpt}` : "");
  const tw = measure(tag, TYPE.small, true) + 14;
  out.push(el("rect", { x: 0.5, y: 0.5, width: tw, height: 18, rx: 9, fill: "none", stroke: R.human, "stroke-width": 1.2 }));
  out.push(text(tw / 2, 13, tag, { "font-size": TYPE.small, "text-anchor": "middle", fill: R.human, class: "fig-t-strong" }));
  const stepText = tpl(L.stepOf, { i: cur, n });
  const full = `${T.project[a.t.project]} · ${a.t.id}`;
  // On the narrowest phones the English line is too long for both; the id names the project.
  const fits = lang === "zh" || tw + 10 + measure(full, TYPE.small) + 10 + measure(stepText, TYPE.small) <= W;
  out.push(text(tw + 10, 13, fits ? full : a.t.id, { "font-size": TYPE.small, class: "fig-t-muted" }));
  out.push(text(W, 13, stepText, { "font-size": TYPE.small, class: "fig-t-muted", "text-anchor": "end" }));
  y = 26;
  const pt = para(L.task, a.t.task, 0, y, W);
  out.push(pt.svg);
  y += pt.h + 1;
  const ps = para(L.system, a.t.system, 0, y, W);
  out.push(ps.svg);
  y += ps.h + 8;
  out.push(el("line", { x1: 0, x2: W, y1: y, y2: y, stroke: C.rule }));
  y += 8;

  // The steps. Wide: the reader's notes in a margin column level with their step.
  const noteW = wide ? Math.min(250, Math.round(W * 0.34)) : W - NUM_W - TAG_W - 8;
  const stepW = wide && showNotes ? W - noteW - 18 : W;
  const textX = NUM_W + TAG_W + 8;
  const textW = stepW - textX;
  const notesBy = new Map<number, Note[]>();
  for (const nt of a.key.notes) notesBy.set(nt.step, [...(notesBy.get(nt.step) ?? []), nt]);
  const last = reveal ? cur : n;
  const stepsTop = y;
  for (let i = 1; i <= last; i++) {
    const s = a.t.steps[i - 1];
    const lines = stepLines(s, lang, textW);
    const textH = lines.length * LH + 2;
    const notes = showNotes ? notesBy.get(i) ?? [] : [];
    const nb = notes.length ? noteBlock(notes, wide ? stepW + 18 : textX, 0, noteW) : null;
    const rowH = wide ? Math.max(textH, nb ? nb.h : 0) : textH + (nb ? nb.h + 2 : 0);
    const isCur = i === cur;
    const isFirst = showNotes && a.key.firstError === i;
    if (isCur) out.push(el("rect", { x: 0, y: y - 3, width: W, height: rowH + 6, rx: 4, fill: R.sutBand }));
    out.push(text(NUM_W - 6, y + 12.5, String(i), { "font-size": TYPE.small, "text-anchor": "end", class: isCur ? "fig-t-strong" : "fig-t-muted" }));
    const col = tagColor(s.k);
    const solid = s.k === "submit";
    out.push(el("rect", { x: NUM_W, y: y + 1, width: TAG_W, height: 15, rx: 3, fill: solid ? col : C.paper, stroke: isFirst ? R.fail : col, "stroke-width": isFirst ? 2 : 1.1 }));
    out.push(text(NUM_W + TAG_W / 2, y + 12.5, T.kind[s.k], { "font-size": TYPE.small, "text-anchor": "middle", fill: solid ? C.paper : col }));
    lines.forEach((ln, j) => {
      const isDay = s.day && s.code && j === 0;
      const at: Record<string, string | number> = { "font-size": s.code && !isDay ? CODE : TXT };
      if (s.code && !isDay) at["font-family"] = MONO;
      if (s.k === "obs" || s.k === "env" || isDay) at.class = "fig-t-muted";
      out.push(text(textX, y + 12.5 + j * LH, s.code && !isDay ? ln.replace(/ /g, " ") : ln, at));
    });
    if (nb) out.push(g({ transform: `translate(0,${wide ? y : y + textH + 2})` }, nb.svg));
    y += rowH + 8;
  }
  if (reveal && cur < n) {
    out.push(text(textX, y + 11, tpl(L.more, { n: n - cur }), { "font-size": TYPE.small, class: "fig-t-muted" }));
    y += 22;
  }
  if (wide && showNotes) out.push(el("line", { x1: stepW + 9, x2: stepW + 9, y1: stepsTop - 4, y2: y - 6, stroke: C.rule }));

  // The verdicts.
  out.push(el("line", { x1: 0, x2: W, y1: y, y2: y, stroke: C.rule }));
  y += 10;
  if (reveal && cur < n) {
    for (const ln of flow(L.hidden, W, TYPE.small)) { out.push(text(0, y + 11, ln, { "font-size": TYPE.small, class: "fig-t-muted" })); y += 15; }
    return svg(W, Math.ceil(y + 4), describe(st, lang), ...out);
  }
  const pe = para(L.ending, endingLabel(a, lang), 0, y, W);
  out.push(pe.svg);
  y += pe.h + 6;
  const gv = a.t.grader.verdict;
  const infraEnd = a.t.ending.kind === "infra_error";
  const gRows: Array<[string, string]> = [[L.verdict, infraEnd ? L.scored : T.verdict[gv]], ["", a.t.grader.detail]];
  const k = a.key;
  const rRows: Array<[string, string]> = [[L.verdict, T.verdict[k.reader]], [L.attribution, T.attribution[k.attribution]]];
  const codes = [k.agent, ...(k.agentAlso ?? [])].filter((c): c is NonNullable<typeof c> => !!c).map((c) => T.agent[c]);
  if (codes.length) rRows.push([L.agentCode, codes.join(T.comma)]);
  if (k.measurement) rRows.push([L.measure, `${T.measure[k.measurement.code]}${T.stop}${k.measurement.s}`]);
  rRows.push([L.action, k.action]);
  if (showNotes) {
    const same = infraEnd || ((k.reader === "pass") === (gv === "pass") && k.reader !== "invalid");
    const line = infraEnd ? L.infraLine : k.reader === "invalid" ? `${L.disagree}${T.colon}${L.invalidNote}` : same ? L.agree : L.disagree;
    for (const ln of flow(line, W, TYPE.small, true)) {
      out.push(text(0, y + 11, ln, { "font-size": TYPE.small, class: "fig-t-strong", fill: same ? C.ink2 : R.fail }));
      y += 15;
    }
    y += 5;
  }
  // The grader's panel above the reader's, each as tall as its own text.
  const gp = panel(L.grader, R.grader, gRows, 0, y, W);
  out.push(gp.svg);
  y += gp.h + 10;
  if (showNotes) {
    const rp = panel(L.reader, R.human, rRows, 0, y, W);
    out.push(rp.svg);
    y += rp.h;
  } else {
    for (const ln of flow(L.blind, W, TYPE.small)) { out.push(text(0, y + 11, ln, { "font-size": TYPE.small, class: "fig-t-muted" })); y += 15; }
  }
  return svg(W, Math.ceil(y + 3), describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  const L = labels[lang], T = WORDS[lang];
  const a = annotated(st.p.id, lang);
  const n = a.t.steps.length;
  const i = Math.min(Math.max(1, Math.round(st.p.step)), n);
  const s = a.t.steps[i - 1];
  const notes = st.p.notes ? a.key.notes.filter((x) => x.step === i).map((x) => x.s) : [];
  const reader = st.p.notes
    ? tpl(L.describeReader, { verdict: T.verdict[a.key.reader], attribution: T.attribution[a.key.attribution] })
    : L.describeBlind;
  const note = notes.length ? `${T.note}${notes.join(T.semi)}` : "";
  // The template closes the sentence; an English note brings its own full stop.
  const bare = (x: string) => x.replace(/\.$/, "");
  return tpl(L.describe, {
    id: a.t.id, project: T.project[a.t.project], title: st.p.notes ? `${T.colon}${a.key.title}` : "", n, i,
    kind: T.kind[s.k], text: note ? s.s : bare(s.s), note: bare(note),
    grader: T.verdict[a.t.grader.verdict], reader,
  });
}

export default defineFigure({
  name: "c19-viewer",
  title: { en: "A constructed transcript, step by step, with the reader's notes", zh: "构造的带标注轨迹，逐步阅读" },
  labels,
  params,
  update(p, key) {
    const a = byId(p.id);
    if (key === "id") return { ...p, step: p.notes ? pivot(a) : 1 };
    if (key === "notes" && !p.notes) return { ...p, step: 1 };
    return { ...p, step: Math.min(Math.max(1, Math.round(p.step)), a.t.steps.length) };
  },
  actions: [
    { label: { en: "Previous step", zh: "上一步" }, run: (p) => ({ ...p, step: Math.max(1, Math.min(p.step, byId(p.id).t.steps.length) - 1) }), enabled: (p) => p.step > 1 },
    { label: { en: "Next step", zh: "下一步" }, primary: true, run: (p) => ({ ...p, step: Math.min(byId(p.id).t.steps.length, p.step + 1) }), enabled: (p) => p.step < byId(p.id).t.steps.length },
    { label: { en: "First error", zh: "第一处错误" }, run: (p) => ({ ...p, step: byId(p.id).key.firstError ?? p.step }), enabled: (p) => p.notes && byId(p.id).key.firstError !== null },
  ],
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    coding3: (p) => ({ ...p, id: "coding-3", step: pivot(byId("coding-3")) }),
    blind: (p) => ({ ...p, notes: false }),
    reveal: (p) => ({ ...p, reveal: true }),
  },
});
