#!/usr/bin/env python3
"""The English of every heading, in docs/en/HEADINGS.en.tsv.

  python3 tools/headings.py            check the table against zh/; exit 1 on a difference
  python3 tools/headings.py --sync     rewrite the table in the order of the book, keeping the
                                       English of every heading whose Chinese has not changed

One row per heading and per titled exercise of the Chinese edition: page, level (#, ##, ###,
####, or "exercise"), id, the Chinese, the English. A page takes its headings from here word
for word (tools/parity.py compares them), so a reference made by hand and the page it names
agree. The generated headings of appendix H (one per chapter and exercise) are left out: its
generator writes them.
"""
import os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TABLE = os.path.join(ROOT, 'docs', 'en', 'HEADINGS.en.tsv')
GENERATED = re.compile(r'^sec-app-exercises-c\d\d(-\d)?$')


def pages():
    """Every page of the book in the order of zh/book.yml."""
    src = open(os.path.join(ROOT, 'zh', 'book.yml'), encoding='utf8').read()
    return re.findall(r'^\s*(?:-\s*|intro:\s*)([\w/.-]+\.md)\s*$', src, re.M)


def headings(page, lang='zh'):
    """[(level, id, text)] of a page, code blocks left out."""
    out, fence = [], False
    for line in open(os.path.join(ROOT, lang, page), encoding='utf8'):
        line = line.rstrip('\n')
        if re.match(r'^(```|~~~)', line):
            fence = not fence
        if fence:
            continue
        m = re.match(r'^(#{1,4}) (.*?)(?:\s*\{([^}]*)\})?\s*$', line)
        if m:
            hid = re.search(r'#([\w-]+)', m.group(3) or '')
            hid = hid.group(1) if hid else ''
            if not GENERATED.match(hid):
                out.append((m.group(1), hid, m.group(2)))
            continue
        m = re.match(r'^:{3,}\s*\{\.exercise #([\w-]+)[^}]*?title="([^"]*)"', line)
        if m:
            out.append(('exercise', m.group(1), m.group(2)))
    return out


def table():
    rows = []
    if os.path.exists(TABLE):
        for line in open(TABLE, encoding='utf8'):
            cells = line.rstrip('\n').split('\t')
            if len(cells) == 5 and cells[0] != 'page':
                rows.append(tuple(cells))
    return rows


def main():
    have = {(p, i or z, z): e for p, _, i, z, e in table()}
    rows = [(p, l, i, z, have.get((p, i or z, z), '')) for p in pages() for l, i, z in headings(p)]
    if '--sync' in sys.argv:
        with open(TABLE, 'w', encoding='utf8') as f:
            f.write('page\tlevel\tid\tzh\ten\n')
            f.writelines('\t'.join(r) + '\n' for r in rows)
    elif rows != table():
        print('docs/en/HEADINGS.en.tsv differs from the headings of zh/; run python3 tools/headings.py --sync')
        sys.exit(1)
    empty = [r for r in rows if not r[4]]
    print(f'{len(rows)} headings, {len(empty)} without English')
    for r in empty[:20]:
        print(f'  {r[0]} {r[1]} {r[3]}')
    sys.exit(1 if empty else 0)


if __name__ == '__main__':
    main()
