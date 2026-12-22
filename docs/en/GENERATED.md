# The English of the generated appendices

Appendices D, E, G, H and I hold tables that a generator in `tools/` writes from data. The rule is
the same for all five:

- the English page exists as soon as someone writes its prose; until then `--check` says so and passes;
- the generator writes the tables of `en/` and `zh/` in one run, and `--check` compares both;
- facts that are the same in both languages (ids, numbers, dates, URLs, keys, commands) are read
  from the Chinese data file only. The English file holds words, under the same ids;
- the generator stops when an entry has no English, when the English file has an id the Chinese
  does not, and when an English string contains Chinese;
- the Chinese page must not change by a byte. `git diff --stat zh` is empty after a run.

For each appendix: first write the prose of `en/appendix/<file>.md` with every `::: {.table …}`
opener or `<!-- marker -->` pair in place and nothing between, then do the steps below, then run
the generator, then `tools/check_en.sh`.

## I, `tools/app-i.ts`: done, the model for the others

The rows in `src/figures/lib/app-i-rules.ts` carry `zh` and `en` side by side, because the figure
needs both. The four tables are complete. **Left:** the prose and the hand-written tables of
`en/appendix/i-regulation.md`. Add the four openers with English titles and run `node tools/app-i.ts`.

## G, `tools/app-g.ts`: the glossary

1. Write `tools/app-g-terms.en.ts`:
   `export const EN: Record<string, { en: string; meaning: string }>`, keyed by the entry's `zh`.
   Take `en` from `docs/en/TERMS.en.tsv`, the row with the same Chinese; translate `meaning`.
   Add `GROUPS_EN` with the group headings of `docs/en/HEADINGS.en.tsv`.
2. In the generator, give the row and the table a language. The English table has the columns
   Term, Meaning, See. There is no column for the Chinese. An `aka` is printed only if its
   English differs from the term's. Sort by the English term, ignoring case; `SORT_AS` and
   `READING` are for pinyin only.
3. `ref`, the wording of a pointer (的进阶小节), becomes "the advanced section of [@sec-…]".
4. The checks that a section writes the term read the Chinese chapters; leave them as they are.

`tools/parity.py` skips the row-by-row comparison of these tables, because the order differs.

## E, `tools/app-e.ts`: tools and frameworks

1. `role`, `what`, `maintainer`, `FNS`, `GROUPS` and `REGION_EN` have English already; read it
   against the Chinese. Without English are `licence`, `status`, the usage text, `FUNCTIONS` and
   `NOT_LISTED`. Write them in `src/figures/lib/app-e-tools.en.ts`, keyed by the tool's `id` (for
   the last two, by position, with a length check).
2. `tools/lib/book-sections.ts` computes the page and label of a section from `zh/book.yml`. Give
   `bookSections` a language: the folder in the address, and "Chapter 5", "Section 21.6",
   "Appendix C". Appendices D and H need the same change, so do it once, first.
3. `src/figures/lib/app-e-sections.ts` is generated and holds Chinese labels. Write a second
   constant beside it for English, and let `src/figures/app-e-catalogue.ts` choose by language.

## D, `tools/catalogue.ts`: benchmarks

1. Write `src/figures/lib/benchmarks.en.ts`, keyed by `id`: `org`, `build`, `build1`, the text of
   `status` (`t`, `t1`), of each `defects` note in order, of `remark`, and `regionNote`; and
   `PLACES_EN` by `org`. Names, dates and keys come from the Chinese file.
2. In the generator, `PAGE` becomes one address per language, and the functions that print a cell
   take the language. The status words, domains and regions have English in `benchmarks.ts`.
3. The checks that a number in `build` occurs in the cited section read the Chinese only. Add one:
   the English of a field holds the same numbers as the Chinese.
4. The labels in `src/figures/lib/app-d-index.ts`: as for E, step 3. The view
   `src/figures/app-d-catalogue.ts` prints 中国 and 第 D.1 节 in English today; this repairs it.

## H, `tools/app-h.ts`: every exercise on every project

The largest by far, as large as five chapters. Do it after the chapters: a row repeats what its
exercise says.

1. For each `app-h-rows-NN.ts` write `app-h-rows-NN.en.ts`, keyed by the exercise's `id`: `title`
   (from `docs/en/HEADINGS.en.tsv`), `general`, and per project the list of ways, each with `how`,
   `scale`, `tokens.why`, and for each of `refs` `says` and `expect`. `expect` holds strings of the
   **English** output, so the scripts' English comes first.
2. In the generator: `costLine` and the number formats (万, 亿, 小时) take a language; headings
   become "Chapter 7: …"; the intro sentences and the basis table get English.
3. `--refs --lang en` runs each command with `--lang en` and looks for the English `expect`.
4. `src/figures/app-h-exercises.ts` has the page's address in `PAGE`; make it depend on the
   language. The titles in `src/figures/lib/app-h-index.ts` need English beside them.
