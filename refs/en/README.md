# English words for the bibliography

`tools/refs-en.ts` writes `refs/en.bib`, the English form of every entry in `refs/*.bib` that
contains Chinese. It converts dates, versions, page numbers and access notes by rule and takes
the rest from `words.tsv`:

- `author`: an institution's name, wherever it occurs in an author list;
- `clause`: one clause of a `howpublished` or `note` field, between two of ， ； （ ）, with `<D>` for each date;
- `title`, `howpublished`: the whole field of the entry with that key.

After adding or changing an entry that contains Chinese, run `node tools/refs-en.ts`. It names
the words still missing. Chinese documents carry the English title in use, or a translation, and "(in Chinese)".
