// Where bookkit's build calls into this book (book.config.ts lists these hooks): the
// English form of the bibliography, the titles of pages not translated yet, the head tags
// of pages without a synopsis, the author's name in the English footer, line breaks, and
// the pages around the parts in the landing page's contents.

import { cpSync, existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { EditionRender, Hooks } from "bookkit/config.ts";

// The book's name in full, title and subtitle, as an edition punctuates it.
const fullName = (ed: EditionRender) => ed.book.subtitle ? `${ed.book.title}${ed.lang === "zh" ? "：" : ": "}${ed.book.subtitle}` : ed.book.title;

// What a page says about itself in its head tags where the engine's defaults fall short
// for this book. The landing page is titled by the book's title alone, which here is one
// common word, so its title carries the name in full. A page without a synopsis (the
// landing page, a part's opening, the bibliography) is described by the subtitle, which
// here is a phrase that names the book's range, so it carries a sentence about the book.
// A browser tab, a search result and a link preview show both.
export function head(sentences: Record<string, string>): Hooks {
  const attr = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  return {
    html(html, p, ed) {
      if (p.kind === "index") {
        const name = attr(fullName(ed));
        html = html.replace(/<title>[^<]*<\/title>/, `<title>${name}</title>`)
          .replace(/(<meta property="og:title" content=")[^"]*(">)/, (_m, open, close) => open + name + close);
      }
      const s = sentences[ed.lang];
      if (!s || p.meta.synopsis) return html;
      return html.replace(/(<meta (?:name="description"|property="og:description") content=")[^"]*(">)/g, (_m, open, close) => open + attr(s) + close);
    },
  };
}

// Many entries of refs/*.bib carry Chinese (an institution's name, "2026 年 12 月查阅"),
// and the engine reads one bibliography for every edition. refs/en.bib, written by
// tools/refs-en.ts, holds the same works in English under the same key with "-en" after it.
// A page of the English edition cites the plain key; here the key is sent to its English
// entry where there is one.
export function englishRefs(file = "refs/en.bib"): Hooks {
  const keys = new Set(existsSync(file) ? [...readFileSync(file, "utf8").matchAll(/^@\w+\{(.+)-en,$/gm)].map((m) => m[1]) : []);
  return {
    source(src, _page, lang) {
      return lang !== "en" ? src : src.replace(/(?<![\w@])@([A-Za-z0-9_][\w:.+-]*\w)/g, (m, k: string) => (keys.has(k) ? `@${k}-en` : m));
    },
    // The engine writes "Li, X., and Chen, W., et al."; a list that goes on has no "and" yet.
    html(html, _page, ed) {
      return ed.lang !== "en" ? html : html.replace(/, and ([^<>,]+, (?:[^<>,\s]{1,3}\.[\s\u00a0-]*)+), et al\./g, ", $1, et al.");
    },
  };
}

// While a page has no English yet, the English edition shows the Chinese one in its place.
// Its title in the contents, the side list and the pager is the English one all the same,
// from docs/en/HEADINGS.en.tsv.
export function untranslatedTitles(file = "docs/en/HEADINGS.en.tsv"): Hooks {
  const title = new Map<string, string>();
  if (existsSync(file)) for (const line of readFileSync(file, "utf8").split("\n")) {
    const [page, level, , , en] = line.split("\t");
    if (level === "#" && en) title.set(page, en);
  }
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  return {
    edition(ed) {
      if (ed.lang !== "en") return;
      for (const p of ed.book.pages) {
        const t = p.untranslated && title.get(p.file.replace(/^\w+\//, ""));
        if (t) ed.titles.set(p.href, esc(t));
      }
    },
  };
}

// The footer's author line takes the name from book.config.ts, which has one
// name for the book. An edition that writes the name differently is given here.
export function footerAuthor(names: Record<string, string>): Hooks {
  return {
    html(html, _p, ed) {
      const name = names[ed.lang];
      if (!name) return html;
      // The author line and the copyright line of the footer both carry the name.
      return html.replace(/<footer class="site-footer[\s\S]*?<\/footer>/, (footer) => footer.split("欧长坤").join(name));
    },
  };
}

// Line breaks that a stylesheet cannot decide (tools/lastline.ts measures the result).
// The stylesheet asks the browser to avoid a short last line; where a browser does not
// do that, or cannot (a narrow table column, a paragraph with mathematics), the page
// itself keeps a block's last characters together:
//   - a heading's anchor stays on the line of the heading's last word;
//   - a short table cell is one line, so a narrow column is never one character wide;
//   - a short cross-reference ("Section 2.4", "第 2.4 节") does not break inside;
//   - a block that ends in a Han character keeps its last two characters on one line,
//     and one that ends in a word of one or two characters keeps it with the word before.
//   - a locator keeps its number ("p. 3", "Theorem 2", "第 3 页", "定理 2");
//   - a closing mark after mathematics stays on the line of the mathematics.
// A Chinese title that wraps breaks after a punctuation mark before it breaks inside a
// phrase: in the contents lists, the page title and the links to the neighbouring pages,
// each phrase between marks is a piece that moves to the next line whole.
export function lines(): Hooks {
  const NBSP = " ";
  const HAN = /[⺀-鿿＀-￯]/;
  const units = (text: string) => { let n = 0; for (const ch of text) n += HAN.test(ch) ? 2 : 1; return n; };
  const plain = (body: string) => body
    .replace(/<span class="katex-mathml">[\s\S]*?<\/span>/g, "")
    .replace(/<[^>]+>/g, "")
    .replace(/&[a-z#0-9]+;/g, "x")
    .trim();
  const BLOCK = "p|li|figcaption|td|th|dd|dt";
  // Where the unbreakable end of a block's last run of text starts: far enough back to
  // hold two letters, digits or symbols, and never inside a word in Latin letters. -1 when
  // the run is too short, or when its end is one such word, which does not break anyway.
  const COUNTED = /[\p{L}\p{N}\p{S}]/u;
  const LATIN = /[A-Za-z0-9\u00c0-\u024f]/;
  const tail = (text: string) => {
    if (text.includes("&")) return -1;
    let n = 0;
    let i = text.length;
    while (i > 0 && n < 2) { i--; if (COUNTED.test(text[i])) n++; }
    if (n < 2) return -1;
    while (i > 0 && LATIN.test(text[i - 1]) && LATIN.test(text[i])) i--;
    const end = text.slice(i);
    if (end.length > 24 || (!HAN.test(end) && !/\s/.test(end.trim()))) return -1;
    return i;
  };
  const NAMED = /\b(pp?\.|§§?|Ch\.|Sections?|Chapters?|Theorems?|Lemmas?|Definitions?|Tables?|Figures?|Parts?|Propositions?|Algorithms?|Steps?|steps?|Appendix|Examples?|Exercises?|Corollary|Equation) (\d|[IVX]+\b)/g;
  const NAMED_ZH = /(定理|引理|推论|命题|定义|算法|表|图|例|习题|练习|步骤|公式|附录) (\d)/g;
  const ORDINAL_ZH = /第 (\d[\d.\-–—]*) (页|节|章|讲|部分|步|卷|版|轮|行|条|期)/g;
  // The end of each rendered formula: a closing mark that follows it is joined to it.
  const WJ = "\u2060";
  const CLOSING = /[，。；：、！？）】」』”’,.;:!?)\]]/;
  const bindMath = (html: string) => {
    let out = "";
    let from = 0;
    for (;;) {
      const start = html.indexOf('<span class="katex">', from);
      if (start < 0) break;
      const tag = /<span\b|<\/span>/g;
      tag.lastIndex = start;
      let depth = 0;
      let end = -1;
      for (let m = tag.exec(html); m; m = tag.exec(html)) {
        depth += m[0] === "</span>" ? -1 : 1;
        if (depth === 0) { end = m.index + m[0].length; break; }
      }
      if (end < 0) break;
      // A short formula and its mark are one unbreakable piece; a long one, which may
      // break between its own parts, only has the mark joined to it.
      let stop = end;
      while (CLOSING.test(html[stop] ?? "")) stop++;
      if (stop === end) { out += html.slice(from, end); from = end; continue; }
      const formula = html.slice(start, end);
      if (plain(formula).length <= 14) out += `${html.slice(from, start)}<span class="nb">${formula}${html.slice(end, stop)}</span>`;
      else out += html.slice(from, end) + WJ + html.slice(end, stop);
      from = stop;
    }
    return out + html.slice(from);
  };
  const care = (html: string) => html
    .replace(NAMED, `$1${NBSP}$2`)
    .replace(NAMED_ZH, `$1${NBSP}$2`)
    .replace(ORDINAL_ZH, `第${NBSP}$1${NBSP}$2`)
    .replace(/ (<a class="anchor")/g, `${NBSP}$1`)
    .replace(/(<a class="xref"[^>]*>)([^<]*)(<\/a>)/g, (m, open, text, close) =>
      units(text) <= 14 && text.includes(" ") ? open + text.replace(/ /g, NBSP) + close : m)
    .replace(/<(td|th)((?:\s[^>]*)?)>((?:(?!<\/?(?:td|th|p|ul|ol|div|table|br)\b)[\s\S])*?)<\/\1>/g, (m, tag, attrs, body) => {
      const text = plain(body);
      if (!text || units(text) > 16) return m;
      const withClass = /\sclass="/.test(attrs) ? attrs.replace(/\sclass="/, ' class="cell-short ') : `${attrs} class="cell-short"`;
      return `<${tag}${withClass}>${body}</${tag}>`;
    })
    .replace(new RegExp(`([^<>]+)(</(?:${BLOCK})>)`, "g"), (m, text: string, close: string) => {
      const at = tail(text);
      return at < 0 ? m : `${text.slice(0, at)}<span class="nb">${text.slice(at)}</span>${close}`;
    });
  const phrases = (text: string) => {
    const parts = text.match(/[^：，、；]+[：，、；]?/g) ?? [];
    return parts.length < 2 ? text : parts.map((p) => `<span class="ph">${p}</span>`).join("");
  };
  const titles = (html: string) => html
    .replace(/(<span class="(?:nav-title|part-ch-title|pager-label|xref-title)">)([^<]+)(<\/span>)/g, (_m, open, text, close) => open + phrases(text) + close)
    .replace(/(<span class="bt-n">[^<]*<\/span><span>)([^<]+)(<\/span>)/g, (_m, open, text, close) => open + phrases(text) + close)
    .replace(/(<h1[^>]*>(?:<span class="chapter-num">[^<]*<\/span>)?)([^<]+)(<\/h1>)/g, (_m, open, text, close) => open + phrases(text) + close);
  // Scripts, styles, code and drawings are left as they are.
  const SKIP = /(<(script|style|pre|svg|code|textarea|math)\b[\s\S]*?<\/\2>)/g;
  return {
    html(html, _p, ed) {
      if (ed.lang === "zh") html = titles(html);
      return bindMath(html.split(SKIP).map((part, i) => (i % 3 === 0 ? care(part) : i % 3 === 1 ? part : "")).join(""));
    },
  };
}

// The landing page's table of contents lists the parts and their lectures; the engine
// leaves out the pages before and after them. The preface stands above the parts and
// the closing pages below them, each under its own title, so the contents show where
// the book begins and where it ends.
export function frameInContents(): Hooks {
  return {
    html(html, page, ed) {
      if (page.kind !== "index") return html;
      const row = (pages: typeof ed.book.front) => pages.length
        ? `<p class="toc-frame">${pages.map((p) => `<a href="@@ROOT@@${p.href}">${ed.titles.get(p.href) ?? ""}</a>`).join("")}</p>`
        : "";
      const before = row(ed.book.front.filter((p) => p.kind !== "index"));
      const after = row(ed.book.back);
      return html.replace(/(<nav class="book-toc"[\s\S]*?<\/nav>)/, `${before}$1${after}`);
    },
  };
}

// A wide table in a callout marked .stack keeps its grid on wide screens; on a phone the
// stylesheet (book-extra.css) sets each row as a block of labelled lines. For that, each
// body cell carries its column's heading in data-label, and the line breaks between cells
// go, so that a row run as one paragraph (.stack-wide) has no stray space between cells.
export function stackTables(): Hooks {
  const text = (s: string) => s.replace(/<[^>]+>/g, "").replace(/"/g, "&quot;").trim();
  return {
    html(html) {
      return html.replace(/(<(?:div|details) class="callout callout-table[^"]*\bstack\b[^"]*"[^>]*>)([\s\S]*?<\/table>)/g, (_m, open: string, body: string) => {
        const heads = [...(body.match(/<thead>[\s\S]*?<\/thead>/)?.[0] ?? "").matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/g)].map((m) => text(m[1]));
        return open + body.replace(/<tbody>[\s\S]*?<\/tbody>/, (tb) => tb.replace(/<tr>([\s\S]*?)<\/tr>/g, (_t, cells: string) => {
          let i = 0;
          return `<tr>${cells.replace(/<\/td>\s+<td/g, "</td><td").replace(/<td\b/g, () => `<td data-label="${heads[i++] ?? ""}"`)}</tr>`;
        }));
      });
    },
  };
}

// The screen videos of the starter projects. In Markdown a video is its poster, linked to
// the file: `[![what it shows](film.jpg)](film.mp4)`, which works on GitHub too. On the site
// it becomes a player with the description below it, and it loads nothing but the poster
// until it is started. The poster and the film have the same name and lie side by side; the
// engine copies the poster and `write` the film, both to files/ and the path in the
// repository. All of them are recorded at 1280 by 720.
export function films(): Hooks {
  const copies = new Map<string, string>();
  return {
    source: (src) => src.replace(/^\[(!\[[^\]]*\]\((\S+)\.jpg\))\]\((\S+)\.mp4\)$/gm, (all, image, poster, film) => poster === film ? image : all),
    page(r) {
      r.body = r.body.replace(/<p><img src="(@@ROOT@@([^"]*\/files\/([^"]+\/video\/[^"]+)))\.jpg" alt="([^"]*)"[^>]*><\/p>/g, (_m, at, to, from, text) => {
        copies.set(`${from}.mp4`, `${to}.mp4`);
        return `<figure class="film"><video controls playsinline preload="none" width="1280" height="720" poster="${at}.jpg" src="${at}.mp4" aria-label="${text}"></video><figcaption>${text}</figcaption></figure>`;
      });
    },
    write(ctx) {
      for (const [from, to] of copies) {
        if (existsSync(from)) cpSync(from, join(ctx.out, to));
        else throw new Error(`${from}: a page shows this film, and there is no such file`);
      }
    },
  };
}
