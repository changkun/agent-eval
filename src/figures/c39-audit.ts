// A published bias audit under New York City's Local Law 144 (PwC, "Independent Bias
// Audit", completed 21 May 2026, read 16 December 2026, pwc2026biasaudit). The counts
// are the page's Table 1: applications and selected applications per category, by sex,
// by race and by the intersection of the two. The page computes each category's
// selection rate and its impact ratio, the rate divided by the rate of the most
// selected category; the book recomputed every printed rate and ratio from the counts
// and adds the intervals: Wilson for a rate, and for a ratio the Katz log interval,
// which treats both rates as estimated (the reference category's own rate is noisy
// too). The data are PwC's own application records from before the tool was used
// (1 June 2025 to 6 April 2026), so the rates describe the earlier process, not the
// tool's output. The unit is the application record. Applications marked unknown in a
// category are left out of that category's table, so the three tables have different
// totals. The dashed line is four fifths: 0.8 for a ratio, and in the rate view four
// fifths of the reference category's rate.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { svg, g } from "bookkit/figures/lib/svg.ts";
import { wilson } from "bookkit/figures/lib/stats.ts";
import { forest, type IntervalRow } from "./lib/charts.ts";
import { readoutNum, Z95 } from "./lib/intervals.ts";
import { R } from "./lib/roles.ts";

type Row = [string, number, number]; // [key, applications, selected]
const SEX: Row[] = [["m", 53448, 41972], ["f", 33578, 25627]];
const RACE: Row[] = [
  ["two", 3955, 3410], ["white", 24464, 21081], ["black", 6550, 5450], ["hisp", 6674, 5357], ["asian", 41715, 29312],
];
const INTER: Row[] = [
  ["m_white", 16204, 14038], ["m_two", 2520, 2178], ["f_white", 8201, 6986], ["m_black", 4108, 3452],
  ["f_black", 2429, 1989], ["m_hisp", 4242, 3468], ["f_hisp", 2410, 1873], ["m_asian", 24043, 16931], ["f_asian", 17531, 12268],
];
const SETS: Record<string, Row[]> = { sex: SEX, race: RACE, inter: INTER };

const labels = {
  zh: {
    headRatio: "影响比：各类别的选择率除以选择率最高的类别（参照），点为审计页面的计数重算的值，横线为 95% 区间",
    headRate: "选择率：申请记录里被选中的比例，横线为 95% Wilson 区间",
    m: "男性", f: "女性", two: "两个及以上种族", white: "白人", black: "黑人或非洲裔", hisp: "西班牙裔或拉丁裔", asian: "亚裔",
    m_white: "男性 · 白人", m_two: "男性 · 两个及以上种族", f_white: "女性 · 白人", m_black: "男性 · 黑人或非洲裔",
    f_black: "女性 · 黑人或非洲裔", m_hisp: "男性 · 西班牙裔或拉丁裔", f_hisp: "女性 · 西班牙裔或拉丁裔",
    m_asian: "男性 · 亚裔", f_asian: "女性 · 亚裔",
    sex: "按性别", race: "按种族", inter: "性别与种族的交叉类别",
    xRatio: "影响比", xRate: "选择率",
    refRatio: "五分之四（0.8）", refRate: "参照选择率的五分之四",
    refNote: "参照",
    readRatio: "{set}，参照是{ref}（选择率 {refRate}，{refN} 条申请）。影响比最低的是{min}：{ir}，95% 区间 {lo} 到 {hi}。区间这样窄，是因为每个类别有几千到几万条申请；参照类别的选择率也是估计值，区间把它的误差算在内。",
    readRate: "{set}：选择率从{min}的 {minRate}（{lo} 到 {hi}）到{max}的 {maxRate}。虚线是参照选择率的五分之四，{cut}；点在虚线左边，对应的影响比就低于 0.8。",
    describe: "PwC 按纽约市第 144 号地方法公布的偏差审计（2026 年 5 月 21 日完成，2026 年 12 月 16 日查阅），{set}，{view}。影响比最低的是{min}，{ir}，95% 区间 {lo} 到 {hi}。",
    vRatio: "影响比及 Katz 区间", vRate: "选择率及 Wilson 区间",
  },
  en: {
    headRatio: "Impact ratio: each category's selection rate divided by that of the most selected category (the reference); dots recomputed from the audit page's counts, bars 95% intervals",
    headRate: "Selection rate: share of application records selected, bars 95% Wilson intervals",
    m: "Male", f: "Female", two: "Two or more races", white: "White", black: "Black or African American", hisp: "Hispanic or Latino", asian: "Asian",
    m_white: "Male · White", m_two: "Male · Two or more", f_white: "Female · White", m_black: "Male · Black",
    f_black: "Female · Black", m_hisp: "Male · Hispanic", f_hisp: "Female · Hispanic",
    m_asian: "Male · Asian", f_asian: "Female · Asian",
    sex: "By sex", race: "By race", inter: "Intersection of sex and race",
    xRatio: "Impact ratio", xRate: "Selection rate",
    refRatio: "four fifths (0.8)", refRate: "four fifths of the reference rate",
    refNote: "ref.",
    readRatio: "{set}, the reference is {ref} (selection rate {refRate}, {refN} applications). The lowest impact ratio is {min}'s: {ir}, 95% interval {lo} to {hi}. The intervals are this narrow because each category has thousands to tens of thousands of applications; the reference category's rate is an estimate too, and the interval includes its error.",
    readRate: "{set}: selection rates run from {min}'s {minRate} ({lo} to {hi}) to {max}'s {maxRate}. The dashed line is four fifths of the reference rate, {cut}; a dot left of it means an impact ratio below 0.8.",
    describe: "PwC's bias audit under New York City Local Law 144 (completed May 21, 2026, accessed December 16, 2026), {set}, {view}. The lowest impact ratio is {min}'s, {ir}, 95% interval {lo} to {hi}.",
    vRatio: "impact ratios with Katz intervals", vRate: "selection rates with Wilson intervals",
  },
};

const params = {
  set: {
    kind: "choice" as const, label: { en: "Categories", zh: "类别" },
    options: [
      { value: "sex", label: { en: "Sex", zh: "性别" } },
      { value: "race", label: { en: "Race", zh: "种族" } },
      { value: "inter", label: { en: "Intersection", zh: "交叉" } },
    ],
    default: "race", control: "buttons" as const,
  },
  view: {
    kind: "choice" as const, label: { en: "Show", zh: "显示" },
    options: [{ value: "ratio", label: { en: "Impact ratio", zh: "影响比" } }, { value: "rate", label: { en: "Selection rate", zh: "选择率" } }],
    default: "ratio", control: "buttons" as const,
  },
};
type P = { set: string; view: string };

interface Stat { key: string; n: number; k: number; rate: number; rlo: number; rhi: number; ir: number; lo: number; hi: number; ref: boolean }

// Rates, Wilson intervals, impact ratios against the highest rate, and the Katz log
// interval for each ratio: log(IR) ± z·sqrt((1−p1)/k1 + (1−p2)/k2).
function stats(rows: Row[]): Stat[] {
  const rates = rows.map(([, n, k]) => k / n);
  const iref = rates.indexOf(Math.max(...rates));
  const [, nr, kr] = rows[iref], pr = kr / nr;
  return rows.map(([key, n, k], i) => {
    const p = k / n, [rlo, rhi] = wilson(k, n, Z95), ir = p / pr;
    const se = Math.sqrt((1 - p) / k + (1 - pr) / kr);
    const ref = i === iref;
    return {
      key, n, k, rate: p, rlo, rhi, ir, ref,
      lo: ref ? 1 : ir * Math.exp(-Z95 * se), hi: ref ? 1 : ir * Math.exp(Z95 * se),
    };
  });
}

const pc = (v: number) => `${(v * 100).toFixed(1)}%`;
const r3 = (v: number) => v.toFixed(3);
const nn = (v: number) => v.toLocaleString("en-US");

function vars(p: P, lang: Lang) {
  const L = labels[lang] as Record<string, string>;
  const st = stats(SETS[p.set] ?? RACE);
  const ref = st.find((s) => s.ref)!;
  const min = st.reduce((a, b) => (b.ir < a.ir ? b : a));
  const max = st.reduce((a, b) => (b.rate > a.rate ? b : a));
  return {
    set: L[p.set], view: p.view === "rate" ? L.vRate : L.vRatio,
    ref: L[ref.key], refRate: pc(ref.rate), refN: nn(ref.n),
    min: L[min.key], ir: r3(min.ir), lo: r3(min.lo), hi: r3(min.hi),
    minRate: pc(min.rate), max: L[max.key], maxRate: pc(max.rate),
    rlo: pc(min.rlo), rhi: pc(min.rhi), cut: pc(0.8 * ref.rate),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang] as Record<string, string>, W = st.w;
  const ratio = st.p.view !== "rate";
  const data = stats(SETS[st.p.set] ?? RACE);
  const ref = data.find((s) => s.ref)!;
  const v = vars(st.p, lang);
  const out: string[] = [];
  const head = readoutNum(ratio ? L.headRatio : L.headRate, W, 12);
  out.push(head.svg);
  // The category with the lowest ratio is drawn in the accent color in both views; in
  // the ratio view its row is the highlighted one, in the rate view the reference's is.
  const minKey = data.reduce((a, b) => (b.ir < a.ir ? b : a)).key;
  const items: IntervalRow[] = data.map((s) => {
    const name = lang === "zh" ? `${L[s.key]}（${nn(s.n)}）` : `${L[s.key]} (${nn(s.n)})`;
    const color = s.key === minKey ? R.s1 : R.s2;
    if (ratio) {
      return {
        label: name, est: s.ir, lo: s.lo, hi: s.hi, hollow: s.ref, color,
        strong: s.key === minKey, note: s.ref ? L.refNote : r3(s.ir),
      };
    }
    return { label: name, est: s.rate, lo: s.rlo, hi: s.rhi, color, strong: s.ref, note: pc(s.rate) };
  });
  const domain: [number, number] = ratio ? [0.75, 1.02] : [0.6, 0.92];
  const refAt = ratio ? 0.8 : 0.8 * ref.rate;
  // forest() puts the dashed line's label above the rows, in the room left above `top`.
  const top = head.end + 34;
  const gutter = lang === "zh" ? 222 : 200, noteGutter = 58;
  const fo = forest(items, {
    w: W, top, domain, xTitle: ratio ? L.xRatio : L.xRate,
    format: ratio ? (x) => x.toFixed(2) : (x) => `${Math.round(x * 100)}%`,
    ref: { at: refAt, label: ratio ? L.refRatio : L.refRate }, gutter, noteGutter,
  });
  out.push(fo.svg);
  const ro = readoutNum(tpl(ratio ? L.readRatio : L.readRate, ratio ? v : { ...v, lo: v.rlo, hi: v.rhi }), W, fo.end + 14);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), g({}, ...out));
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c39-audit",
  title: { en: "Selection rates and impact ratios in a published bias audit", zh: "一份公布的偏差审计里的选择率与影响比" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
