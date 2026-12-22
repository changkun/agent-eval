// What the generators of the appendices check about an English string beside its Chinese:
// that it is there, that it holds no Chinese character, full-width mark, curly quotation
// mark or em dash, and that it states the same numbers.

export const NOT_ENGLISH = /[\u3000-\u303f\u3400-\u9fff\uff00-\uffef\u2014\u2018\u2019\u201c\u201d]/;

const MONTHS = "January February March April May June July August September October November December".split(" ");
/** 2026-12-16 becomes December 16, 2026; 2026-12 becomes December 2026; a year stays. */
export const enDay = (d: string) => {
  const [y, m, day] = d.split("-");
  return !m ? y : day ? `${MONTHS[Number(m) - 1]} ${Number(day)}, ${y}` : `${MONTHS[Number(m) - 1]} ${y}`;
};
/** Every ISO date in a text, written the English way. */
export const enDates = (s: string) => s.replace(/\b\d{4}-\d{2}-\d{2}\b/g, enDay);
/** a; a and b; a, b, and c. */
export const andList = (xs: string[]) =>
  xs.length < 3 ? xs.join(" and ") : `${xs.slice(0, -1).join(", ")}, and ${xs[xs.length - 1]}`;

const WORDS = "zero one two three four five six seven eight nine ten eleven twelve".split(" ");
const EXTRA: Record<string, number> = { zeros: 0, first: 1, second: 2, third: 3, fourth: 4, fifth: 5, both: 2, once: 1, twice: 2, half: 0.5, single: 1 };
const HAN = "零一二三四五六七八九十";
const value = (s: string) => Number(s.replaceAll(",", ""));
const DIGITS = /\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?/g;
/** A product without the last binary digits: 8.2 × 1e9 is 8200000000. */
const exact = (n: number) => Number(n.toPrecision(12));
/** Round quantities in characters, which English writes in digits: 八成 is 80%, 一百万 is 1 million. */
const zhQuantities = (s: string) =>
  [...s.matchAll(/([一二两三四五六七八九十])(成|十万|百万|千万|万|亿)/g)].map((m) =>
    (m[1] === "两" ? 2 : HAN.indexOf(m[1])) * { 成: 10, 万: 1e4, 十万: 1e5, 百万: 1e6, 千万: 1e7, 亿: 1e8 }[m[2]]!);
const zhNumbers = (s: string) =>
  [...s.matchAll(new RegExp(`(${DIGITS.source})\\s*(?:多\\s*)?(百万|[万亿]?)`, "g"))].map((m) => exact(value(m[1]) * ({ 万: 1e4, 百万: 1e6, 亿: 1e8 }[m[2]] ?? 1)));
// 上册 and 下册 are Volume 1 and Volume 2 in English.
const enNumbers = (text: string) => {
  const s = text.replace(/\bVolume [12]\b/g, "");
  const months = [...s.matchAll(new RegExp(`\\b(${MONTHS.join("|")})\\b`, "g"))].map((m) => MONTHS.indexOf(m[1]) + 1);
  const scale: Record<string, number> = { thousand: 1e3, million: 1e6, billion: 1e9 };
  const digits = [...s.matchAll(new RegExp(`(${DIGITS.source})(?: (thousand|million|billion))?`, "g"))]
    .map((m) => exact(value(m[1]) * (scale[m[2]] ?? 1)));
  return { months, digits };
};

/** What is wrong with the English of a string, or nothing. */
export function faults(zh: string, en: string | undefined): string[] {
  if (!en) return [`no English for: ${zh}`];
  const out: string[] = [];
  const m = NOT_ENGLISH.exec(en);
  if (m) out.push(`"${m[0]}" in the English: ${en}`);
  const { months, digits } = enNumbers(en);
  const have = [...months, ...digits];
  const words = en.toLowerCase().split(/[^a-z]+/).map((w) => (w in EXTRA ? EXTRA[w] : WORDS.indexOf(w))).filter((n) => n >= 0);
  const left = [...have];
  for (const n of zhNumbers(zh)) {
    const i = left.indexOf(n);
    if (i >= 0) left.splice(i, 1);
    else if (!words.includes(n)) out.push(`the English lacks ${n}: ${zh} | ${en}`);
  }
  // A number only the English has must stand in the Chinese in characters, or be repeated.
  const said = new Set([...zhNumbers(zh), ...zhQuantities(zh), ...[...zh].map((c) => HAN.indexOf(c)).filter((n) => n >= 0)]);
  for (const n of left) if (!said.has(n) && !(months.includes(n) && new RegExp(`-0?${n}-`).test(zh)))
    out.push(`the English has ${n}, which the Chinese does not: ${zh} | ${en}`);
  return out;
}
