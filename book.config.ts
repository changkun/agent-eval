// What this book tells bookkit, the engine in a checkout beside this repository
// (../bookkit; its README documents every key). The structure of each edition is
// <lang>/book.yml; this file holds the rest.

import { existsSync } from "node:fs";
import { defineBook } from "bookkit/config.ts";
import { englishRefs, films, footerAuthor, frameInContents, head, lines, stackTables, untranslatedTitles } from "./src/hooks.ts";

// Appendices are numbered 附录一 to 附录九, as the chapters are numbered in words of
// their own (第 3 章); the engine's letters stay in the file's address only.
const HAN = ["一", "二", "三", "四", "五", "六", "七", "八", "九", "十"];
const appendixZh = (n: string) => `附录${HAN[n.charCodeAt(0) - 65] ?? n}`;

export default defineBook({
  bookkit: "9ad028e08c7d82760858d69e752e47dc8e9f3622",
  // The Chinese edition is the original; the English one is built once it has a book.yml.
  editions: existsSync(new URL("./en/book.yml", import.meta.url)) ? ["zh", "en"] : ["zh"],
  original: "zh",
  cover: "src/cover.ts",
  css: ["src/styles/book-extra.css"],
  titleNumber: true,
  // A comma, a full stop or a parenthesis stays on the line of the formula it touches.
  math: { mark: 24 },
  callouts: {
    // The public event, benchmark or document a chapter opens with, in a dated box.
    case: { label: "Case" },
    // The chapter's question, the principle that carries to other domains, and the
    // simplest design that would do.
    principle: { label: "Question and principle" },
    // The formal treatment for readers with probability and statistics; closed until
    // opened, and nothing later depends on it.
    advanced: { label: "Advanced", collapsed: true },
    // A business scenario worked as a design card: the nine design variables and the
    // questions only that scenario raises.
    scenario: { label: "Scenario" },
  },
  i18n: {
    zh: {
      callout: { case: "事例", principle: "问题与原则", advanced: "进阶", scenario: "业务场景", exercise: "设计练习" },
      kind: { exr: (n: string) => `设计练习 ${n}` },
      appendix: appendixZh,
      pagerLabel: (kind: string, num: string, title: string, roman?: string) => {
        const PART = ["", "一", "二", "三", "四", "五", "六", "七", "八"];
        const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII"];
        if (kind === "part") return `第${PART[ROMAN.indexOf(roman ?? "")] ?? roman}部分：${title}`;
        if (kind === "chapter") return `第 ${num} 章 ${title}`;
        if (kind === "appendix") return `${appendixZh(num)} ${title}`;
        return title;
      },
    },
    // Chapters, sections and Appendix A to I are named as the engine names them in English.
    en: {
      callout: { case: "Case", principle: "Question and principle", advanced: "Advanced", scenario: "Scenario" },
      untranslated: "This page is not translated yet. The Chinese original is shown below.",
      pagerLabel: (kind: string, num: string, title: string, roman?: string) => {
        if (kind === "part") return `Part ${roman}: ${title}`;
        if (kind === "chapter") return `Chapter ${num}: ${title}`;
        if (kind === "appendix") return `Appendix ${num}: ${title}`;
        return title;
      },
    },
  },
  // Both editions are whole: a page without its English fails the build.
  checks: { status: true, brief: false, translated: true },
  // A link from a chapter to a file of this repository (the scripts under code/, the
  // data under data/) becomes a page of the site showing the file.
  sources: true,
  // Petrol, the blue-green of an instrument's dial: links, the few colored controls,
  // and in figures the system under test (src/figures/lib/ink.ts).
  theme: {
    accent: "#0d6670", "accent-ink": "#0a5058", "accent-soft": "#e4f0f1",
    "fig-band-sut": "rgba(13, 102, 112, 0.16)",
    dark: { accent: "#72c6cf", "accent-ink": "#9ad8de", "accent-soft": "#17302f", "fig-band-sut": "rgba(114, 198, 207, 0.2)" },
  },
  header: { logo: "src/styles/logo.svg", repo: false },
  footer: {
    author: { name: "欧长坤", url: "https://changkun.de" },
    org: { name: "Latere AI", url: "https://latere.ai", mark: "src/styles/latere-mark.svg" },
    source: false,
  },
  hooks: [films(), englishRefs(), untranslatedTitles(), footerAuthor({ en: "Changkun Ou" }), stackTables(), lines(), frameInContents(), head({
    zh: "把 agent 评估当作测量来设计：一个分数能支持什么结论，任务、环境、评分与统计怎样设计，以及同一套原则在各领域怎样取舍。",
    en: "Agent evaluation designed as measurement: what conclusion a score can support, how to design the tasks, the environment, the grading and the statistics, and how the same principles are weighed in each domain.",
  })],
});
