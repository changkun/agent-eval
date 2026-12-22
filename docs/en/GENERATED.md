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

## G, `tools/app-g.ts`: the glossary: done

The terms and meanings are in `tools/app-g-terms.en.ts`, keyed by the entry's `zh`. The English
table has the columns Term, Meaning, See and is sorted by the English term. A second form
(`aka`) gets a row only where it is another word than the term in English, so an English table
can have fewer rows; `tools/parity.py` does not compare the rows of these tables.

## E, `tools/app-e.ts`: done

The English of `role`, `what` and `maintainer` stands beside the Chinese in
`src/figures/lib/app-e-tools.ts`; names, licences, statuses, usage lines, `FUNCTIONS` and
`NOT_LISTED` are in `app-e-tools.en.ts`. Two parts serve the other appendices:

- `bookSections(root, "en")` in `tools/lib/book-sections.ts` gives the pages and labels of the
  English edition ("Section 21.6", "Appendix C");
- `faults(zh, en)` in `src/figures/lib/english.ts` says what is wrong with an English string:
  missing, Chinese in it, or other numbers than the Chinese. `enDay` writes a date.

## D, `tools/catalogue.ts`: benchmarks: done

`src/figures/lib/benchmarks.en.ts` holds the English by the row's `id`, and `PLACES_EN` by `org`.
Each clause of a `build` stands for one Chinese clause. The run stops when a text is missing, left
over, or states other numbers than the Chinese. `--volume 1` prints the Chinese only.

## H, `tools/app-h.ts`: every exercise on every project

The generator, the figure, and the prose are done; the English of the rows is written file by file.
The page's prose waits in `docs/en/h-exercises.md`. While an exercise has no English, every run lists
it and writes nothing to `en/`. The first run with all of them moves the prose to
`en/appendix/h-exercises.md` and fills it; from then on the prose is edited there.

To write the English of `src/figures/lib/app-h-rows-NN.ts`, fill `app-h-rows-NN.en.ts`:

1. An entry is keyed by the exercise's `id` and holds `general` and, per project, the ways in the
   order of the Chinese: `how`, `scale`, `why` (the Chinese `tokens.why`), and `refs` with `says` and
   `expect`, each exactly where the Chinese has it. `app-h-rows-01.en.ts` is a finished example. Not
   repeated: the title (from `docs/en/HEADINGS.en.tsv`), modes, trials, hours, and commands; the
   generator adds `--lang en` to a command.
2. `how` and `general` are sentences and start with a capital letter; `scale`, `why`, and `says` stand
   inside a line and start in lower case. The generator sets the final stop of each.
3. A row repeats what its exercise says: use the words of the English chapter. "Same as the coding
   project" is 做法同编码项目; "In the companion data …" names the system first, as the Chinese does.
4. `expect` holds strings copied from the output with `--lang en`, column spacing included. Leave it
   out where the Chinese strings hold no Chinese and the English output has the same ones. See the
   outputs with `python3 tools/program_output.py --run "python3 code/…"`, or all of them in
   `.cache/app-h-refs/all.en.txt` after a run of step 6.
5. `node tools/app-h.ts` checks the shape, the numbers, the cross-references, and the inline code of
   every string against the Chinese, and updates the figure's index. `--print --lang en exr-c09-1`
   prints an exercise as the page will have it.
6. `node tools/app-h.ts --refs --lang en [exr-…]` runs the commands and looks for every `expect`. The
   outputs are kept between runs, so a second run takes seconds. Set `APP_H_PYTHON` to a Python with numpy.
7. When every row has English: `node tools/app-h.ts`, then `tools/check_en.sh appendix/h-exercises.md`,
   and a look at the figure in English.

What the number check wants: 6.3 亿到 63 亿 is "630 million to 6.3 billion", with the unit after both
numbers; 八成 may be 80%; each time the Chinese states a number the English states it too, so a "one-sided
95% upper bound" is written out twice where the Chinese writes it twice. Phrases already settled in the
finished rows: "set for illustration" (为说明而设), "reusing the runs of" (沿用……的运行), "the row of the
travel project" (见旅行项目), "claim check" (论断核查), "business log" (经营日志), "not recommended" (不建议), and an order such as 至少 1 个带…… as "should".

The ways are called Run, Data, Substitute, and Paper; the English table `tbl-c03-exercises` of chapter 3
has to use the same words.
