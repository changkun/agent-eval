// Last lines that hold a single character.
//
//   node tools/lastline.ts [--site _site] [--widths 390,820,1100,1440] [--max 40] [page.html ...]
//
// A heading, a contents entry, a caption or a paragraph that wraps must not end in a
// line of one character. Each page of the built site is opened in headless Chromium
// at each width, and every block of text is measured by its own geometry: the
// characters of its last line are counted from the end, and a block of two or more
// lines whose last line holds at most one letter, digit, Han character or symbol is
// reported. Punctuation does not count: a closing mark belongs to what stands before it.
// Without pages, every page of the site is measured, except one that only redirects.
// Exit status 1 when anything is found.
// The browser is the headless Chromium that Playwright has cached (CHROME=/path overrides).

import { chromium } from "playwright-core";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { join, relative, resolve } from "node:path";

const args = process.argv.slice(2);
const opt = (name: string, fallback: string) => {
  const i = args.indexOf(name);
  if (i < 0) return fallback;
  const v = args[i + 1];
  args.splice(i, 2);
  return v;
};
const site = resolve(opt("--site", "_site"));
const widths = opt("--widths", "390,820,1100,1440").split(",").map(Number);
const max = Number(opt("--max", "40"));

function pages(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir).sort()) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) { if (name !== "assets" && name !== "films" && name !== "source") out.push(...pages(p)); }
    // A page that only sends the reader on (the root, to the first edition) has no text
    // to measure, and leaves while it is being measured.
    else if (name.endsWith(".html") && !/<meta http-equiv="refresh"/.test(readFileSync(p, "utf8").slice(0, 600))) out.push(relative(site, p));
  }
  return out;
}
const list = args.length ? args : pages(site);

type Found = { where: string; tail: string };

function measure(): Found[] {
  const WORD = /[\p{L}\p{N}\p{S}]/u;
  const BLOCKS = /^(P|UL|OL|DL|DIV|TABLE|FIGURE|PRE|BLOCKQUOTE|DETAILS|SECTION|H1|H2|H3|H4|H5|LI)$/;
  const found: Found[] = [];
  const seen = new Set<Node>();
  const range = document.createRange();
  const sel = "p, li, h1, h2, h3, h4, h5, figcaption, caption, td, th, dd, dt, summary, a > span, .callout-title, .fig-hint, label";
  for (const el of document.querySelectorAll<HTMLElement>(sel)) {
    if (el.closest("pre, svg, .katex, script, style, [hidden], .search-panel")) continue;
    if ([...el.children].some((c) => BLOCKS.test(c.tagName))) continue;
    const box = el.getBoundingClientRect();
    if (box.width === 0 || box.height === 0) continue;
    const style = getComputedStyle(el);
    if (style.visibility === "hidden" || style.whiteSpace === "nowrap" || style.display === "inline") continue;

    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes: Text[] = [];
    while (walker.nextNode()) nodes.push(walker.currentNode as Text);
    let last: DOMRect | null = null;
    let lastNode: Node | null = null;
    let count = 0;
    let wrapped = false;
    let tail = "";
    outer: for (let i = nodes.length - 1; i >= 0; i--) {
      const node = nodes[i];
      const parent = node.parentElement!;
      if (parent.closest(".katex-mathml, script, style, [hidden], .sr-only")) continue;
      const math = parent.closest(".katex");
      if (math) {
        // Mathematics counts as more than one character when it stands on the last line.
        const r = math.getBoundingClientRect();
        if (!last) { count = 9; break; }
        if (r.top < last.bottom && r.bottom > last.top) { count = 9; break; }
        wrapped = true;
        break;
      }
      const s = node.data;
      for (let j = s.length - 1; j >= 0; j--) {
        const ch = s[j];
        if (/\s/.test(ch)) continue;
        range.setStart(node, j);
        range.setEnd(node, j + 1);
        const rects = range.getClientRects();
        const rect = rects[rects.length - 1];
        if (!rect || rect.width === 0) continue;
        if (!last) { last = rect; lastNode = node; }
        if (Math.abs(rect.top - last.top) > last.height * 0.6) { wrapped = true; break outer; }
        tail = ch + tail;
        if (WORD.test(ch)) count++;
        if (count > 1) break outer;
      }
    }
    if (!wrapped || count > 1 || !lastNode || seen.has(lastNode)) continue;
    seen.add(lastNode);
    const text = (el.textContent ?? "").replace(/\s+/g, " ").trim();
    const name = el.tagName.toLowerCase() + (el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\s+/)[0] : "");
    const region = el.closest(".sidebar, .toc, .book-toc, .brief, .callout, figure, table, header, footer");
    const regionName = region ? (region.className && typeof region.className === "string" ? region.className.trim().split(/\s+/)[0] : region.tagName.toLowerCase()) : "text";
    found.push({ where: `${regionName} ${name}`, tail: `…${text.slice(-14)} [${tail}]` });
  }
  return found;
}

// The headless Chromium that Playwright has cached; CHROME=/path names another.
function chromePath(): string {
  if (process.env.CHROME) return process.env.CHROME;
  for (const base of [join(homedir(), "Library/Caches/ms-playwright"), join(homedir(), ".cache/ms-playwright")]) {
    if (!existsSync(base)) continue;
    for (const d of readdirSync(base).filter((d) => d.startsWith("chromium_headless_shell-")).sort().reverse()) {
      for (const sub of ["chrome-headless-shell-mac-arm64", "chrome-headless-shell-mac-x64", "chrome-headless-shell-linux64", "chrome-linux"]) {
        for (const bin of ["chrome-headless-shell", "headless_shell"]) {
          const p = join(base, d, sub, bin);
          if (existsSync(p)) return p;
        }
      }
    }
  }
  throw new Error("set CHROME to the chrome-headless-shell binary");
}

const browser = await chromium.launch({ executablePath: chromePath() });
let total = 0;
let shown = 0;
const byRegion = new Map<string, number>();
// One page at every width. A page that the browser fails to load or measure is tried
// again in a new context; the third failure ends the run with the browser's message.
async function measurePage(page: string): Promise<[number, Found][]> {
  const ctx = await browser.newContext({ viewport: { width: widths[0], height: 900 } });
  try {
    const tab = await ctx.newPage();
    await tab.goto(`file://${join(site, page)}`, { waitUntil: "load" });
    await tab.evaluate(() => document.fonts.ready.then(() => true));
    const out: [number, Found][] = [];
    for (const w of widths) {
      await tab.setViewportSize({ width: w, height: 900 });
      await tab.waitForTimeout(60);
      for (const f of (await tab.evaluate(measure)) as Found[]) out.push([w, f]);
    }
    return out;
  } finally {
    await ctx.close();
  }
}

for (const page of list) {
  let results: [number, Found][] | null = null;
  for (let attempt = 1; results === null; attempt++) {
    try {
      results = await measurePage(page);
    } catch (e) {
      const message = String((e as Error)?.message ?? e).split("\n")[0];
      if (attempt >= 3) { console.error(`${page}: ${message}`); await browser.close(); process.exit(2); }
      console.error(`${page}: ${message} (trying again)`);
    }
  }
  for (const [w, f] of results) {
    total++;
    const region = f.where.split(" ")[0];
    byRegion.set(region, (byRegion.get(region) ?? 0) + 1);
    if (shown < max) { console.log(`${page} @${w}  ${f.where}  ${f.tail}`); shown++; }
  }
}
await browser.close();
if (total) {
  if (total > shown) console.log(`… and ${total - shown} more`);
  console.log([...byRegion].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k}: ${v}`).join(", "));
  console.log(`${total} last line(s) of a single character on ${list.length} page(s) at ${widths.join(", ")}px`);
  process.exit(1);
}
console.log(`no last line of a single character on ${list.length} page(s) at ${widths.join(", ")}px`);
