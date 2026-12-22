// Where each chapter, appendix and ## section of the book lives, and the label the book
// prints for it. A figure renders without the book's cross-references, so the target
// page and the label ("第 21.6 节", "附录三") are computed here from the sources:
// chapters are numbered in the order of zh/book.yml, appendices 附录一 to 附录九 in
// theirs, and a numbered section counts the numbered ## headings of its page.
// tools/app-e.ts and tools/catalogue.ts write their figures' section maps from it.

import { readFileSync } from "node:fs";

export interface Target { href: string; label: string }
export interface BookSections {
  all: Map<string, Target>;
  // The text of each section: a chapter's or appendix's whole page, a ## section's lines
  // up to the next # or ## heading.
  text: Map<string, string[]>;
  // Sections of a page still in outline, which has no text to hold yet.
  outline: Set<string>;
}

const HAN = ["一", "二", "三", "四", "五", "六", "七", "八", "九", "十"];

export function bookSections(root: URL): BookSections {
  const yml = readFileSync(new URL("zh/book.yml", root), "utf8");
  const chapters = [...yml.matchAll(/^ {6}- (\S+\/\d\d-[\w-]+\.md)$/gm)].map((m) => m[1]);
  const appendices = [...yml.matchAll(/^ {2}- (appendix\/[a-z]-[\w-]+\.md)$/gm)].map((m) => m[1]);
  const all = new Map<string, Target>();
  const pages: Array<[string, string, boolean]> = [
    ...chapters.map((f, i) => [f, String(i + 1), false] as [string, string, boolean]),
    ...appendices.map((f, i) => [f, String.fromCharCode(65 + i), true] as [string, string, boolean]),
  ];
  const text = new Map<string, string[]>();
  const outline = new Set<string>();
  for (const [f, num, isApp] of pages) {
    const href = `zh/${f.replace(/\.md$/, ".html")}`;
    const page = readFileSync(new URL(`zh/${f}`, root), "utf8");
    const draft = /^---\n[\s\S]*?^status: outline$/m.test(page.split(/^# /m)[0]);
    let k = 0, fence = false, h1id = "", h2id = "";
    for (const line of page.split("\n")) {
      if (/^(```|~~~)/.test(line)) fence = !fence;
      if (!fence) {
        const h1 = /^# .*\{#(sec-[\w-]+)/.exec(line);
        if (h1) {
          all.set(h1[1], { href, label: isApp ? `附录${HAN[num.charCodeAt(0) - 65]}` : `第 ${num} 章` });
          h1id = h1[1];
          h2id = "";
          text.set(h1id, []);
          if (draft) outline.add(h1id);
        }
        const h2 = /^## (.*?)\s*\{#(sec-[\w-]+)([^}]*)\}/.exec(line);
        if (h2) {
          if (h2[3].includes(".unnumbered")) all.set(h2[2], { href: `${href}#${h2[2]}`, label: h2[1] });
          else { k++; all.set(h2[2], { href: `${href}#${h2[2]}`, label: `第 ${num}.${k} 节` }); }
          h2id = h2[2];
          text.set(h2id, []);
          if (draft) outline.add(h2id);
        } else if (/^#{1,2} /.test(line)) h2id = "";
      }
      if (h1id) text.get(h1id)!.push(line);
      if (h2id) text.get(h2id)!.push(line);
    }
  }
  return { all, text, outline };
}
