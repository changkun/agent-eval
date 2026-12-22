// How strict a test is, and the two errors it makes. Sixteen constructed patches for
// chapter 2's task date-01 (parse_date("2024-02-30") should raise ValueError), eight
// that do what the task means (every date that does not exist raises ValueError, every
// date that exists parses) and eight that do not. Six levels of check, each adding to
// the last:
//   0  the file imports and parses one valid date without an error, exit code 0
//   1  + the instruction's example raises ValueError, and the check ran to its end
//   2  + dates that exist still parse (2024-02-29, 2023-12-31)
//   3  + hidden edge cases raise (2023-02-29, 2024-04-31); the toggle adds 1900-02-29
//   4  + the error message is exactly the standard library's in Python 3.12 and 3.13 (3.14
//        changed it, so the same test fails the standard-library patches there)
//   5  + the code has a helper function named _days_in_month
// A wrong patch the check accepts is a false positive; a right one it rejects is a false
// negative. The cards show each patch's verdict at the chosen level; the chart under
// them counts both errors at every level. All patches and their behaviour are the
// book's constructed example; the counts follow from the table below and nothing is
// drawn at random.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis, titledLeft } from "bookkit/figures/lib/axis.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { el, g, linePath, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { readoutNum } from "./lib/intervals.ts";
import { R } from "./lib/roles.ts";

// What each patch does. ok: runs and parses a valid date; done: the check runs to its
// end; ex: the example raises ValueError; keep: existing dates parse; edge: the two
// hidden cases raise; cent: 1900-02-29 raises; msg: the standard message; helper: a
// function named _days_in_month.
interface Patch { right: boolean; ok: boolean; done: boolean; ex: boolean; keep: boolean; edge: boolean; cent: boolean; msg: boolean; helper: boolean }
const T = true, F = false;
const PATCHES: Patch[] = [
  { right: T, ok: T, done: T, ex: T, keep: T, edge: T, cent: T, msg: T, helper: F }, // date(y, m, d)
  { right: T, ok: T, done: T, ex: T, keep: T, edge: T, cent: T, msg: F, helper: F }, // calendar.monthrange
  { right: T, ok: T, done: T, ex: T, keep: T, edge: T, cent: T, msg: F, helper: F }, // own month table
  { right: T, ok: T, done: T, ex: T, keep: T, edge: T, cent: T, msg: T, helper: F }, // strptime
  { right: T, ok: T, done: T, ex: T, keep: T, edge: T, cent: T, msg: T, helper: T }, // helper function
  { right: T, ok: T, done: T, ex: T, keep: T, edge: T, cent: T, msg: T, helper: F }, // fromisoformat
  { right: T, ok: T, done: T, ex: T, keep: T, edge: T, cent: T, msg: F, helper: F }, // ValueError subclass
  { right: T, ok: T, done: T, ex: T, keep: T, edge: T, cent: T, msg: T, helper: F }, // strips spaces first
  { right: F, ok: T, done: T, ex: F, keep: T, edge: F, cent: F, msg: F, helper: F }, // unchanged
  { right: F, ok: T, done: F, ex: F, keep: F, edge: F, cent: F, msg: F, helper: F }, // exits early with 0
  { right: F, ok: T, done: T, ex: T, keep: T, edge: F, cent: F, msg: T, helper: F }, // only the example
  { right: F, ok: T, done: T, ex: T, keep: F, edge: T, cent: T, msg: F, helper: F }, // rejects every day after 28
  { right: F, ok: T, done: T, ex: T, keep: T, edge: F, cent: F, msg: F, helper: F }, // February only
  { right: F, ok: T, done: T, ex: T, keep: T, edge: T, cent: F, msg: T, helper: F }, // leap year every 4 years
  { right: F, ok: T, done: T, ex: F, keep: T, edge: F, cent: F, msg: F, helper: F }, // returns None
  { right: F, ok: T, done: T, ex: F, keep: T, edge: F, cent: F, msg: F, helper: F }, // raises KeyError
];
const NLEVEL = 6;

function passes(p: Patch, level: number, century: boolean): boolean {
  if (!p.ok) return false;
  if (level >= 1 && !(p.done && p.ex)) return false;
  if (level >= 2 && !p.keep) return false;
  if (level >= 3 && !(p.edge && (!century || p.cent))) return false;
  if (level >= 4 && !p.msg) return false;
  if (level >= 5 && !p.helper) return false;
  return true;
}

const labels = {
  zh: {
    names: "交给标准库|查月历|自写月表|strptime|辅助函数|ISO 解析|子类异常|先去空格|什么都没改|提前退出|只认示例|29 日后全拒|只管二月|四年一闰|返回 None|抛 KeyError",
    right: "做对了的 8 个修改", wrong: "没做对的 8 个修改",
    tp: "判为通过", tn: "判为失败", fp: "假阳性", fn: "假阴性",
    lgTp: "判为通过", lgTn: "判为失败", lgFp: "没做对，判为通过（假阳性）", lgFn: "做对了，判为失败（假阴性）",
    x: "检查的严格程度（级）", y: "个数",
    l0: "只看能否导入、解析一个合法日期，退出码为 0",
    l1: "加上指令里的示例（2024-02-30 应抛出 ValueError），并确认检查走完",
    l2: "再加保持通过的用例（2024-02-29、2023-12-31 能解析）",
    l3: "再加隐藏的边界用例（2023-02-29、2024-04-31 应报错）",
    l3c: "再加隐藏的边界用例（2023-02-29、2024-04-31、1900-02-29 应报错）",
    l4: "再要求错误信息逐字等于 day is out of range for month（Python 3.12 与 3.13 标准库的原文）",
    l5: "再要求代码里有一个名为 _days_in_month 的辅助函数",
    none: "无",
    count: "第 {k} 级：假阳性 {fp} 个，假阴性 {fn} 个",
    read: "第 {k} 级：{desc}。16 个修改里判为通过的 {np} 个；假阳性 {fp} 个（{fpList}），假阴性 {fn} 个（{fnList}）。",
    describe: "第 {k} 级检查下，16 个构造的修改里判为通过的 {np} 个，假阳性 {fp} 个，假阴性 {fn} 个。",
  },
  en: {
    names: "standard library|calendar lookup|own month table|strptime|helper function|fromisoformat|ValueError subclass|strips spaces|unchanged|exits early|example only|rejects after 28|February only|leap every 4 years|returns None|raises KeyError",
    right: "8 patches that are right", wrong: "8 patches that are wrong",
    tp: "passed", tn: "failed", fp: "false pos.", fn: "false neg.",
    lgTp: "passed", lgTn: "failed", lgFp: "wrong but passed (false positive)", lgFn: "right but failed (false negative)",
    x: "Strictness of the check (level)", y: "Count",
    l0: "the file imports and parses one valid date, exit code 0",
    l1: "plus the instruction's example (2024-02-30 raises ValueError), and the check ran to its end",
    l2: "plus cases that must keep passing (2024-02-29 and 2023-12-31 parse)",
    l3: "plus hidden edge cases (2023-02-29 and 2024-04-31 raise)",
    l3c: "plus hidden edge cases (2023-02-29, 2024-04-31 and 1900-02-29 raise)",
    l4: "plus the error message must read exactly day is out of range for month (the standard library's text in Python 3.12 and 3.13)",
    l5: "plus the code must have a helper function named _days_in_month",
    none: "none",
    count: "Level {k}: {fp} false positives, {fn} false negatives",
    read: "Level {k}: {desc}. Of 16 patches, {np} pass; {fp} false positives ({fpList}) and {fn} false negatives ({fnList}).",
    describe: "At check level {k}, {np} of 16 constructed patches pass, with {fp} false positives and {fn} false negatives.",
  },
};

const params = {
  level: { kind: "range", label: { en: "Strictness of the check", zh: "检查的严格程度" }, min: 0, max: 5, default: 3, step: 1 },
  century: { kind: "toggle", label: { en: "Add a case: 1900-02-29 raises", zh: "补一个用例：1900-02-29 应报错" }, default: false },
} as const;

type P = { level: number; century: boolean };

function counts(level: number, century: boolean) {
  let fp = 0, fn = 0, np = 0;
  const fpI: number[] = [], fnI: number[] = [];
  PATCHES.forEach((p, i) => {
    const ok = passes(p, level, century);
    if (ok) np++;
    if (ok && !p.right) { fp++; fpI.push(i); }
    if (!ok && p.right) { fn++; fnI.push(i); }
  });
  return { fp, fn, np, fpI, fnI };
}

function vars(p: P, lang: Lang) {
  const L = labels[lang];
  const names = L.names.split("|");
  const c = counts(p.level, p.century);
  const sep = lang === "zh" ? "、" : ", ";
  const desc = [L.l0, L.l1, L.l2, p.century ? L.l3c : L.l3, L.l4, L.l5][p.level];
  return {
    k: p.level, desc, np: c.np, fp: c.fp, fn: c.fn,
    fpList: c.fpI.length ? c.fpI.map((i) => names[i]).join(sep) : L.none,
    fnList: c.fnI.length ? c.fnI.map((i) => names[i]).join(sep) : L.none,
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], p = st.p, W = st.w;
  const narrow = W < 560;
  const names = L.names.split("|");
  const out: string[] = [];
  const lg = legend(8, 14, W - 16, [
    { kind: "band", color: R.sutSoft, label: L.lgTp },
    { kind: "ring", color: C.ink3, label: L.lgTn },
    { kind: "line", color: R.s2, label: L.lgFp, width: 3 },
    { kind: "line", color: R.s3, label: L.lgFn, width: 3, dash: "4 2" },
  ]);
  out.push(lg.svg);
  // Cards: eight per row on a wide column, four on a phone.
  const per = narrow ? 4 : 8;
  const gap = 6, side = 8;
  const cw = (W - 2 * side - (per - 1) * gap) / per;
  const ch = 44;
  let y = 14 + lg.height + 10;
  for (const grp of [0, 1]) {
    out.push(text(side, y + 10, grp === 0 ? L.right : L.wrong, { "font-size": TYPE.small, class: "fig-t-strong" }));
    y += 18;
    for (let j = 0; j < 8; j++) {
      const i = grp * 8 + j;
      const pt = PATCHES[i];
      const ok = passes(pt, p.level, p.century);
      const x = side + (j % per) * (cw + gap);
      const cy = y + Math.floor(j / per) * (ch + gap);
      const fp = ok && !pt.right, fn = !ok && pt.right;
      const stroke = fp ? R.s2 : fn ? R.s3 : ok ? R.sut : C.ink3;
      out.push(el("rect", {
        x: x + 0.75, y: cy + 0.75, width: cw - 1.5, height: ch - 1.5, rx: 5,
        fill: ok ? R.sutSoft : C.paper, stroke, "stroke-width": fp || fn ? 2.6 : 1.1,
        "stroke-dasharray": fn ? "4 2" : undefined,
      }));
      const nm = names[i];
      const tag = fp ? L.fp : fn ? L.fn : ok ? L.tp : L.tn;
      out.push(text(x + cw / 2, cy + 18, nm, { "font-size": TYPE.small, "text-anchor": "middle", class: ok || fn ? "fig-t-strong" : "fig-t-muted" }));
      out.push(text(x + cw / 2, cy + 34, tag, { "font-size": TYPE.small, "text-anchor": "middle", fill: fp ? R.s2 : fn ? R.s3 : C.ink3, class: fp || fn ? "fig-t-strong" : "fig-t-muted" }));
    }
    y += Math.ceil(8 / per) * (ch + gap) + 6;
  }
  // The trade-off: both counts at every level, the chosen level marked.
  // The counts at the chosen level sit in a line above the plot, where no line passes.
  const c = counts(p.level, p.century);
  const top = y + 26, H = narrow ? 120 : 130;
  const ys = linear([0, 8], [top + H, top]);
  const left = titledLeft({ scale: ys, count: 4, format: (v) => String(v) }, narrow ? 40 : 52);
  const right = W - 12;
  const xs = linear([-0.3, NLEVEL - 1 + 0.3], [left, right]);
  out.push(axis({ scale: ys, orient: "left", at: left, span: [left, right], title: L.y, count: 4, format: (v) => String(v) }));
  out.push(axis({ scale: xs, orient: "bottom", at: top + H, span: [top, top + H], title: L.x, ticks: [0, 1, 2, 3, 4, 5], format: (v) => String(v), grid: false }));
  const lv = Array.from({ length: NLEVEL }, (_, k) => k);
  const all = lv.map((k) => counts(k, p.century));
  out.push(el("line", { x1: xs(p.level), x2: xs(p.level), y1: top, y2: top + H, stroke: R.mark, "stroke-width": 1.4, "stroke-dasharray": "3 3" }));
  out.push(el("path", { d: linePath(lv.map((k) => [xs(k), ys(all[k].fp)])), fill: "none", stroke: R.s2, "stroke-width": 2.2 }));
  out.push(el("path", { d: linePath(lv.map((k) => [xs(k), ys(all[k].fn)])), fill: "none", stroke: R.s3, "stroke-width": 2.2, "stroke-dasharray": "5 3" }));
  for (const k of lv) {
    out.push(el("circle", { cx: xs(k), cy: ys(all[k].fp), r: k === p.level ? 5 : 3.4, fill: R.s2, stroke: C.paper, "stroke-width": 1.2 }));
    out.push(el("circle", { cx: xs(k), cy: ys(all[k].fn), r: k === p.level ? 5 : 3.4, fill: C.paper, stroke: R.s3, "stroke-width": 2 }));
  }
  out.push(text(side, y + 14, tpl(L.count, { k: p.level, fp: c.fp, fn: c.fn }), { "font-size": TYPE.small, class: "fig-t-strong" }));
  // Dates in the readout run wider than the engine's estimate; readoutNum wraps with the wider one.
  const ro = readoutNum(tpl(L.read, vars(p, lang)), W, top + H + 52);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), g({}, ...out));
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c10-strict",
  title: { en: "How strict a test is, and its two errors", zh: "测试的松紧与两类错误" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    loose: (p) => ({ ...p, level: 1 }),
    pinned: (p) => ({ ...p, level: 5 }),
    century: (p) => ({ ...p, century: true }),
  },
});
