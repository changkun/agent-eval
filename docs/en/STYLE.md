# Translating a page of the English edition

You write `en/<page>` from `zh/<page>`. This page is all you need to start; the tools print
the rest. `en/statistics/14-intervals.md` is a finished example: read a few of its paragraphs
beside the Chinese before you begin.

## The steps

1. `python3 tools/brief.py <page>` prints the page's terms, its headings, the words in its
   figures, and its commands. Use the terms and headings exactly as printed.
2. Read the whole Chinese page. Then write the whole English page, top to bottom, in one go.
3. `tools/check_en.sh <page>`. Fix every error. Read every note, and change the text where the
   note is right. (Lines about `en/appendix/i-regulation.md` are not yours unless you write it.)
4. Read your page once more against the Chinese for one thing only: **dropped qualifiers**
   (see below).
5. Look at the page's figures in English (see Figures).
6. Commit, one page or one script per commit: `en: chapter 15`, a blank line, one or two
   sentences on what changed. No trailers.
7. Hand back: the pages done, terms you were unsure of, and mistakes you found in the Chinese
   with file and line. Do not correct the Chinese yourself. If the page itself shows that a
   sentence is wrong (a pointer to the wrong section, a statistic said wrongly that another
   paragraph says rightly), write the English right and list it; otherwise translate as it stands.

Work in your own checkout, and never run `make` there. Change only: your pages in `en/`, the
`en` strings of your pages' figures, and the scripts or data files given to you. The two tables
in `docs/en/` are frozen; if a term is missing or wrong, use your best word, and report it.

## What must stay the same

- The order of everything: headings with their ids, paragraphs, lists, tables with their rows
  and columns, boxes, figures, formulas, code. One Chinese paragraph is one English paragraph.
- Front matter: the same keys; translate `synopsis`.
- Every citation (`[@key]`), in its paragraph, and every cross-reference (`@sec-…`, `@fig-…`,
  `@tbl-…`, `@eq-…`, `@exr-…`). Write the plain key; the build turns it into the English entry
  of the bibliography, and prints "Section 14.3" or "Figure 14.1" for a reference. So write
  "see [@sec-tasks]", without the word "section" before it.
- Every number, unit, date, name, condition, and attribution.
- Formulas. Translate only what stands in `\text{…}`.

## Qualifiers

The commonest fault in earlier translations was a sentence that came out stronger than the
Chinese. Each of these must have its answer in the English sentence:

| Chinese | English |
|---|---|
| 约、大致、左右 | about, roughly |
| 可能、也许 | may, might |
| 通常、往往、一般、多半、常常 | usually, often, generally, mostly |
| 至少、不低于; 至多、不超过 | at least; at most, no more than |
| 只、仅; 只要; 除非 | only; as long as; unless |
| 几乎; 未必、不一定 | almost; not necessarily |
| 应当、建议; 必须、要 | should; must, has to |
| X 写道、认为、指出; 据他们所知 | X writes, holds, points out; to their knowledge |
| 截至 2026 年 12 月 13 日 | as of December 13, 2026 |
| 模拟数据; 为说明而设; 构造的例子 | simulated data; set for illustration; constructed example |

Keep who said it, on how many tasks, in which setting, and until when. A claim the Chinese
gives to a paper stays the paper's claim. Do not add a fact, a reason, or an emphasis.

## The English

- Plain statements in short sentences, as a careful textbook writes. Follow the thought of the
  Chinese, not its word order; split a long sentence at its semicolons.
- No slogans, no rhetorical questions the Chinese does not have, no "X, not Y" for effect, no
  "crucially", "notably", "it is worth noting".
- The reader is an engineer who does not know statistics. "Readers" or "the reader", or an
  imperative in exercises; never "he". A person is "they" unless the source says otherwise.
- American spelling. Serial comma. Straight quotation marks, double outside; a comma after the closing mark. Inside a caption or
  title, which already stands in double quotes, use single ones: `Press 'Draw again'`.
- No em dash; use a comma, a colon, parentheses, or two sentences. En dashes only in ranges
  (51.4–75.0) and where the Chinese has one.
- No Chinese character or full-width mark anywhere, not in a code comment, a table, or a figure.
- Dates "December 13, 2026"; "November 2024" in a case box. 万 and 亿 become digits or million:
  十万到一百万 token is "100,000 to 1 million tokens". Numbers as in the Chinese: 64.0% stays 64.0%.
- 上册 is Volume 1, 下册 Volume 2, 第三部分 Part III, 附录三 Appendix C, 设计练习 14.1 Exercise 14.1.
- The Chinese gives the English word in parentheses after a term: 标准误（standard error）. Write
  the English term once, without the parentheses. A sentence or clause that is only about
  Chinese wording is left out; say so when you hand back.
- A quotation: the Chinese translates words that were written in English. Give the original
  words in quotation marks only if you have them from the source; otherwise report what was
  said, without quotation marks. Never translate a quotation back and present it as one.
- A work the Chinese names by its English title keeps it. A Chinese document takes the title in
  `refs/en.bib` (search the key with `-en`).
- The dated box at the start of a chapter is `.case` in the source and "sidebar" in the text.
- 代价 is "cost" or "price"; 要 as an instruction is "has to" or "must", 可以 is "can". 所选项目 is
  "the project you chose". "Smaller by a factor" is ambiguous: write "is (n − 1)/n times".
- A question in a table cell or heading gets a question mark when it is a full question.
- A title inside a case box is "Month Year · What happened", in sentence case.

## Figures

A figure draws its own English from `src/figures/<name>.ts`, in `labels.en`, `params` and
`title`. The labels were written before the terms were fixed, so check them:

- `tools/check_en.sh` names the mechanical faults, and text that runs past the edge by its
  estimated width. Read the labels in the brief beside the
  Chinese as well: a lost qualifier, or another word than the chapter's, counts as a fault.
- Where the page names a button or an option, it uses the figure's exact words.
- Some figures draw words from data and not from their labels: transcripts, categories, names.
  The check lists them as "Chinese … in the drawing". Give the data an `en` beside the `zh`.
- "May run past the edge" is an estimate: the screenshot decides.
- Look at each figure in English at 1280 and 390 px:

      node node_modules/bookkit/bin/bookkit.ts build --out /tmp/ae-<you>
      node node_modules/bookkit/bin/bookkit.ts shots --fig <name> en/<page>.html --site /tmp/ae-<you> --shots /tmp/ae-<you>-shots

  English is longer than Chinese. Look for a label cut off at an edge, two that touch or
  overlap, text outside its box, a line of a single word. Shorten the label first. If the code
  places text by counting characters, let it use `measure()` from `src/figures/lib/cards.ts`.
- `node tools/figure-zh.ts <checkout of main>` must report no difference in the Chinese drawings.
- If Chromium is not found, set `CHROME` to a cached `chrome-headless-shell`.

## Scripts

A command on an English page ends in `--lang en`, and quoted output is the English output.
`tools/check_en.sh` says when a script has no English yet. Scripts are done before the chapters, one
person to a script. If a script without English was **not** given to you, leave it: write
`--lang en` in the command, translate the quoted output yourself, and name the script when you
hand back. If it was given to you:

1. `from lang import by_lang` (scripts in `code/stats/`; from another folder of `code/`, put a
   copy of `lang.py` beside the script), and wrap each string that is printed or shown by
   `--help`: `by_lang("成功率", "success rate")`. The Chinese stays the first argument,
   unchanged. An f-string is wrapped whole: `by_lang(f"… {n} …", f"… {n} …")`. Docstrings and
   comments stay.
2. Do not wrap a string the program compares with the data or uses as a key.
3. Keep the lines and the numbers in each line the same. Column widths are computed from the
   text in most scripts (`_width()` in `dataset.py`); where one is fixed, make it fit both.
4. `python3 tools/program_output.py --base <checkout of main> <script>` must report no
   difference: the Chinese output is then byte for byte what it was.

All scripts have an English mode, and `code/stats/test_english.py` keeps it so. Two cases differ:

- `inspect eval` has no `--lang`: the English pages run `first_run_en.py` where the Chinese run
  `first_run.py`, and quote its code. The English tasks and checks are in `code/first-run/en/`.
- A README has a page in each language: `README.zh.md` on a Chinese page is `README.md` on the
  English one.

## Pages with generated tables

Appendices D, E, G, H and I are partly written by a generator. What to do for each is in
`docs/en/GENERATED.md`. Never write a generated table by hand.

## Settled while translating

- The rows of a business scenario's table: Construct; Task distribution; Environment;
  Configuration of the system under test; Grading method; Metrics; Number of trials;
  Statistical method; Audience of the report.
- Dollar amounts are "N dollars": two `$` signs on a line would be read as a formula.
- A quotation whose original wording you do not have is reported speech without quotation marks.
- 业务场景的属性 is "scenario properties" (chapter 32, appendix A). 组 as a subscript is `\text{group}`,
  and the design effect's correlation is `\rho_{\text{group}}`.
- After "**Question**:", "**Principle**:" and "**Simplest option**:" the sentence starts with a capital.
- "To wrong" is not a verb for a grader: a grader fails a correct solution wrongly, or passes a wrong one.
