#!/usr/bin/env python3
"""What the translator of one page needs: its terms, its headings, its figures' words.

  python3 tools/brief.py statistics/14-intervals.md
  python3 tools/brief.py --check        docs/en/TERMS.en.tsv covers every form in tools/app-g-terms.ts

Prints, for one page of zh/, the rows of docs/en/TERMS.en.tsv whose Chinese occurs in it, the
rows of docs/en/HEADINGS.en.tsv for it, the English and Chinese labels of each figure it shows
(the page uses the figure's words), and the commands whose printed output it quotes.
"""
import os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TERMS = os.path.join(ROOT, 'docs', 'en', 'TERMS.en.tsv')


def read(path):
    with open(os.path.join(ROOT, path), encoding='utf8') as f:
        return f.read()


def terms():
    rows = [l.split('\t') for l in read(TERMS).splitlines()[1:]]
    return [(r[1], r[2], r[3]) for r in rows if len(r) == 4]


def forms(zh):
    """A pair such as 微观、宏观 is found by either half, a bracketed abbreviation left out."""
    return [f.strip() for f in re.sub(r'（[^）]*）', '', zh).split('、') if f.strip()]


def check():
    src = read('tools/app-g-terms.ts')
    want = {z for z in re.findall(r'\bzh: "([^"]+)"', src)}
    for aka in re.findall(r'\baka: \[([^\]]*)\]', src):
        want |= set(re.findall(r'"([^"]+)"', aka))
    have = [z for z, _, _ in terms()]
    bad = [f'no English for {z}' for z in sorted(want - set(have))]
    bad += [f'listed twice: {z}' for z in sorted({z for z in have if have.count(z) > 1})]
    bad += [f'empty English: {z}' for z, en, _ in terms() if not en]
    print('\n'.join(bad) if bad else f'{len(have)} terms, every form of the glossary among them')
    return 1 if bad else 0


def main():
    if len(sys.argv) != 2:
        print(__doc__)
        return 2
    if sys.argv[1] == '--check':
        return check()
    page = re.sub(r'^(zh|en)/', '', sys.argv[1])
    page = page if page.endswith('.md') else page + '.md'
    zh = read(os.path.join('zh', page))
    print(f'== terms of {page}')
    for z, en, note in sorted(terms(), key=lambda t: -len(t[0])):
        if any(f in zh for f in forms(z)):
            print(f'{z}\t{en}' + (f'\t({note})' if note else ''))
    attrs = {m[1]: m[0] for m in re.finditer(r'\{#([\w-]+)[^}]*\}', zh)}
    print('\n== headings, word for word')
    for line in read('docs/en/HEADINGS.en.tsv').splitlines()[1:]:
        p, level, hid, z, en = line.split('\t')
        if p == page:
            print(f'{level} {en}' + (f'  {attrs[hid]}' if hid in attrs else '') + f'\t{z}')
    if page in ('preface.md', 'index.md') or re.search(r'第[一二三四五六七八]部分', zh):
        print('\n== the parts')
        for n, t in zip('I II III IV V VI VII VIII'.split(), re.findall(r'^ +title: "?(.*?)"?$', read('en/book.yml'), re.M)):
            print(f'Part {n}\t{t}')
    figs = re.findall(r'^//\| figure: *([\w-]+)', zh, re.M)
    if figs:
        print('\n== the words in the figures (key, Chinese, English)')
        sys.stdout.flush()
        subprocess.run(['node', 'tools/figure-text.ts', *figs], cwd=ROOT, check=True)
    else:
        print('\n== no figures')
    cmds = sorted(set(re.findall(r'(?:uv run |python3? )?code/[\w/-]+\.py [^`\n]*', zh)))
    if cmds:
        print('\n== commands on the page (with --lang en on the English page)')
        print('\n'.join(cmds))
    else:
        print('\n== no commands')
    return 0


if __name__ == '__main__':
    sys.exit(main())
