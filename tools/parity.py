#!/usr/bin/env python3
"""Compares English pages with their Chinese originals.

  python3 tools/parity.py statistics/14-intervals.md    one page or several
  python3 tools/parity.py                               every page en/ has
  python3 tools/parity.py --complete                    also fails while a page of the book has no English
  python3 tools/parity.py --quiet                       errors only, without the notes

An error is something the two pages must share and do not: headings and their ids, the order of
paragraphs, lists, tables, figures, boxes and code; rows and columns; citations, cross-references,
links, formulas and inline code of each paragraph; every number of the Chinese; the labels for
simulated data and dates of record. Chinese characters, em dashes, curly quotation marks and
British spelling in the English are errors too. Exit 1 on an error.

A note is something to look at: a hedge or a condition that the Chinese paragraph has more often
than the English, a number only the English has, a paragraph of unusual length. Read each one;
a note that is explained needs no change.
"""
import os, re, sys
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
from headings import pages, table  # noqa: E402

HAN = re.compile(r'[\u3000-\u303f\u3400-\u9fff\uff00-\uffef]')
MONTHS = 'January February March April May June July August September October November December'.split()
MONTH = re.compile(r'\b(' + '|'.join(MONTHS) + r')\b')
BRITISH = re.compile(r'\b\w*(?:behaviour|colour|favour|labell(?:ed|ing)|modell(?:ed|ing)|cancell(?:ed|ing)|travell(?:ed|ing|er)|organis|randomis|summaris|normalis|optimis(?!t)|recognis|generalis(?!t)|judgement|catalogue|defence|licence|centre|analys(?:e|ed|ing)\b|artefact|programme\b|whilst|grey\b)\w*', re.I)

# Hedges, conditions and attributions: the Chinese words, and English words any one of which answers them.
HEDGES = [
    (r'约(?!束|定|翰|\w*翰)|大致|左右(?!两)', r'about|rough|approximat|around|some \w|near|or so|close to'),
    (r'可能(?!性)|也许|或许', r'\bmay\b|might|can\b|could|possib|perhaps|likely|probab|potential|chance'),
    (r'通常|往往|一般(?!化)|多半|常常|大多', r'usual|often|general|typical|most|tend|common|normally|frequent|as a rule'),
    (r'至少|不少于|不低于', r'at least|or more|no fewer|no less|not? (?:be )?(?:below|less|lower|under)|never (?:below|less)|minimum'),
    (r'至多|最多|不超过|不多于', r'at most|up to|no more|not (?:exceed|more)|no (?:longer|greater|larger|higher)|maximum|within|never more'),
    (r'(?<![不而])只(?!要|是它)|仅(?!仅)', r'\bonly|just|alone|merely|solely|no more than|single|nothing but|exclusively|limited to|sole'),
    (r'只要', r'as long as|if\b|whenever|once|provided|enough'),
    (r'除非', r'unless|except'),
    (r'几乎', r'almost|nearly|hardly|virtually|barely|practically'),
    (r'未必|不一定|不必然', r'not necessarily|may not|need not|not always|without necessarily|does not have to|no guarantee'),
    (r'必须|须(?!要)', r'must|ha(?:s|ve) to|need|requir|necessary|is to be'),
    (r'应当|应该', r'should|ought|must|suppos|expect|need|is to'),
    (r'建议|推荐', r'recommend|advi[cs]e|suggest|should|propos|best'),
    (r'写道|指出|认为|主张|声称|自称|据称|报告说', r'writ|wrote|say|said|not(?:e|es|ed)\b|point|hold|held|argu|claim|stat(?:e|es|ed|ing)|according|call|believ|report|find|found|consider|think|view|describ|conclu|maintain|judg|observ|caution|own'),
    (r'据他们所知|据作者所知', r'knowledge'),
    (r'默认', r'default'),
    (r'大约|估计(?!值|量|出|不|这|的|误)', r'estimat|about|rough|approx|around'),
]
MUST = [(r'模拟数据', r'simulat', 'simulated data'), (r'为说明而设', r'illustrat', 'set for illustration'),
        (r'截至\s*\d', r'\bas of\b|\bthrough\b|\bby\b|\buntil\b|\bup to\b|when accessed', 'as of')]

DIGIT = dict(zip('零一二三四五六七八九', range(10)), 两=2)
ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split()
TENS = 'twenty thirty forty fifty sixty seventy eighty ninety'.split()
WORDS = {w: i for i, w in enumerate(ONES)} | {w: 20 + 10 * i for i, w in enumerate(TENS)}
WORDS |= {f'{t}-{o}': WORDS[t] + WORDS[o] for t in TENS for o in ONES[1:10]}
WORDS |= {w: i for i, w in enumerate('zeroth first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth'.split())}
WORDS |= {'once': 1, 'single': 1, 'twice': 2, 'both': 2, 'pair': 2, 'double': 2, 'half': 0.5, 'dozen': 12, 'hundred': 100, 'thousand': 1000}
ROMAN = {'I': 1, 'II': 2, 'III': 3, 'IV': 4, 'V': 5, 'VI': 6, 'VII': 7, 'VIII': 8, 'IX': 9, 'X': 10, 'XI': 11, 'XII': 12, 'XIII': 13}


def han_number(s):
    """三 3, 十二 12, 二十四 24, 一百零三 103; None when it is no number."""
    total = part = 0
    for c in s:
        if c in DIGIT:
            part = DIGIT[c]
        elif c in '十百千':
            total += (part or 1) * {'十': 10, '百': 100, '千': 1000}[c]
            part = 0
        else:
            return None
    return total + part


def num(s):
    return f'{float(s.replace(",", "")):.10g}'


def zh_numbers(s):
    out = []
    # numbered parts, articles, appendices are said with digits or letters in English
    for m in re.findall(r'第([零一二三四五六七八九十百]+)(?:部分|部|章|节|条|卷|款|项|步|至|、|到)', s):
        out.append(num(str(han_number(m))))
    # A comma belongs to a number only before three digits: 1e5,3e5 and 2,3,4 are lists.
    for d, unit in re.findall(r'(\d{1,3}(?:,\d{3})+(?!\d)(?:\.\d+)?|\d+(?:\.\d+)?)\s*(?:多\s*)?(百万|[千万亿]?)', re.sub(r'附录\s*[一二三四五六七八九]', '', s)):
        out.append(f'{float(d.replace(",", "")) * {"": 1, "千": 1e3, "万": 1e4, "百万": 1e6, "亿": 1e8}[unit]:.10g}')
    return out


def en_numbers(s):
    out = [str(MONTHS.index(m) + 1) for m in MONTH.findall(s)]
    s = MONTH.sub(' ', s)
    for m in re.findall(r'\b(?:Parts?|Chapters?|Annex(?:es)?|Titles?|Sections?|and|to)\s+([IVX]+)\b', s):
        if m in ROMAN:
            out.append(str(ROMAN[m]))
    scale = {'thousand': 1e3, 'million': 1e6, 'billion': 1e9, 'trillion': 1e12}
    for d, unit in re.findall(r'(\d[\d,]*(?:\.\d+)?)(?:\s+(thousand|million|billion|trillion))?', re.sub(r'\bVolume [12]\b', '', s)):
        d = d.rstrip(',')
        if re.fullmatch(r'\d+(,\d{3})*(\.\d+)?', d):
            out.append(f'{float(d.replace(",", "")) * scale.get(unit, 1):.10g}')
        else:
            out += [num(x) for x in d.split(',') if x]
    return out


def en_words(s):
    return {f'{WORDS[w]:.10g}' for w in re.findall(r"[a-z]+(?:-[a-z]+)?", s.lower()) if w in WORDS} | \
           {f'{WORDS[p]:.10g}' for w in re.findall(r"[a-z]+-[a-z]+", s.lower()) for p in w.split('-') if p in WORDS}


# --- Reading a page ------------------------------------------------------------------------

def units(src):
    """The page as a list of (kind, line number, text), in order."""
    lines, out = src.split('\n'), []
    i = 0
    if lines[0] == '---':
        i = lines.index('---', 1) + 1
        out.append(('front', 1, '\n'.join(lines[1:i - 1])))
    while i < len(lines):
        line, at = lines[i], i + 1
        if not line.strip():
            i += 1
            continue
        fence = re.match(r'^(`{3,}|~{3,})(.*)$', line)
        if fence:
            j = i + 1
            while j < len(lines) and not lines[j].startswith(fence[1]):
                j += 1
            out.append(('figure' if 'figure' in fence[2] else 'code', at, '\n'.join(lines[i:j])))
            i = j + 1
        elif line.startswith('$$') and not re.fullmatch(r'\$\$.+\$\$.*', line.strip()):
            j = i + 1
            while j < len(lines) and not lines[j].startswith('$$'):
                j += 1
            out.append(('formula', at, '\n'.join(lines[i:j + 1])))
            i = j + 1
        elif re.match(r'^:{3,}', line):
            out.append(('box' if '{' in line else 'end of box', at, line))
            i += 1
        elif re.match(r'^#{1,6} ', line):
            out.append(('heading', at, line))
            i += 1
        elif line.lstrip().startswith('|'):
            j = i
            while j < len(lines) and lines[j].lstrip().startswith('|'):
                j += 1
            out.append(('table', at, '\n'.join(lines[i:j])))
            i = j
        elif re.match(r'^\s*(?:[-*]|\d+\.) ', line):
            j = i + 1
            while j < len(lines) and lines[j].strip() and not re.match(r'^\s*(?:[-*]|\d+\.) |^:{3,}|^```', lines[j]):
                j += 1
            out.append(('list item', at, '\n'.join(lines[i:j])))
            i = j
        else:
            j = i + 1
            while j < len(lines) and lines[j].strip() and not re.match(r'^:{3,}|^```|^\$\$|^#{1,6} |^\|', lines[j]):
                j += 1
            out.append(('html' if line.startswith('<') else 'paragraph', at, '\n'.join(lines[i:j])))
            i = j
    return out


CODE = re.compile(r'(?<!`)`([^`\n]+)`(?!`)')
MATH = re.compile(r'(?<![\\$])\$(?!\$)((?:[^$\\]|\\.)+?)\$(?!\$)')
KEY = re.compile(r'(?<![\w@/.])@([A-Za-z0-9_][\w:.+-]*\w)')


def math_form(s):
    s = re.sub(r'\\(text|operatorname|mathrm)\{([^{}]*)\}', lambda m: '\\' + m[1] + '{' + ('' if m[1] == 'text' else m[2]) + '}', s)
    return re.sub(r'\s+', '', s)


def code_form(s):
    return re.sub(r'\s*--lang[ =]en\b', '', s).strip()


def split_text(s):
    """The parts of a paragraph compared as they stand, and the prose left without them."""
    codes = [c for c in map(code_form, CODE.findall(s)) if c]
    s = CODE.sub(' ', s)
    maths = [math_form(m) for m in MATH.findall(s)]
    s = MATH.sub(' ', s)
    links = re.findall(r'\]\(([^)\s]+)\)', s)
    s = re.sub(r'\]\([^)\s]+\)', '] ', s)
    keys = KEY.findall(s)
    s = KEY.sub(' ', s)
    s = re.sub(r'<[^>]*>|@@\w+@@', ' ', s)
    # a README has a page in each language: README.zh.md beside README.md
    codes = [c.replace('README.zh.md', 'README.md') for c in codes]
    return {'inline code': codes, 'formula': maths, 'link': links,
            'citation': [k for k in keys if not re.match(r'(?:sec|fig|tbl|eq|exr)-', k)],
            'cross-reference': [k for k in keys if re.match(r'(?:sec|fig|tbl|eq|exr)-', k)]}, s


class Page:
    def __init__(self, name, quiet):
        self.name, self.quiet, self.errors, self.notes = name, quiet, [], []

    def error(self, at, msg):
        self.errors.append((at, msg))

    def note(self, at, msg):
        self.notes.append((at, msg))

    def text(self, at, zh, en, what, order=True):
        """One paragraph, cell or caption against another."""
        (a, za), (b, eb) = split_text(zh), split_text(en)
        for kind in a:
            x, y = Counter(a[kind]), Counter(b[kind])
            if kind == 'inline code':  # Chinese inside code is translated: only the count is compared
                n = sum(v for k, v in x.items() if HAN.search(k))
                x = Counter({k: v for k, v in x.items() if not HAN.search(k)})
                extra = sum((y - x).values())
                if x - y or extra > n:
                    self.error(at, f'{what}: inline code differs: missing {list((x - y))}, extra {list((y - x))}')
            elif x != y:
                self.error(at, f'{what}: {kind} differs: missing {list((x - y).elements())}, extra {list((y - x).elements())}')
        x, y = Counter(zh_numbers(za)), Counter(en_numbers(eb))
        words = en_words(eb)
        missing = [n for n in (x - y).elements() if n not in words]
        if missing:
            self.error(at, f'{what}: numbers of the Chinese not in the English: {", ".join(missing)}')
        said = {str(han_number(m)) for m in re.findall(r'[零一二三四五六七八九十百两]+', za)}
        extra = [n for n in (y - x).elements() if n not in said and n not in x]
        if extra:
            self.note(at, f'{what}: numbers only in the English: {", ".join(extra)}')
        # Counted, not only looked for: a paragraph with two hedges can lose one.
        for z, e, name in MUST:
            x, y = len(re.findall(z, za)), len(re.findall(e, eb, re.I))
            if x and not y:
                self.error(at, f'{what}: "{name}" is missing')
            elif x > y:
                self.note(at, f'{what}: "{name}" {y} times for {x} in the Chinese')
        for z, e in HEDGES:
            m = list(re.finditer(z, za))
            y = len(re.findall(e, eb, re.I))
            if len(m) > y:
                where = ' '.join(f'…{za[max(0, k.start() - 10):k.end() + 10]}…' for k in m).replace('\n', ' ')
                self.note(at, f'{what}: {m[0][0]} {len(m)} times, answered {y} times: {where}')
        n, w = len(re.findall(r'[\u3400-\u9fff]', za)), len(re.findall(r"[A-Za-z][\w'-]*", eb))
        if n > 60 and not 0.42 < w / n < 1.0:
            self.note(at, f'{what}: {w} English words for {n} Chinese characters')


def attr(opener, name):
    m = re.search(rf'{name}="([^"]*)"', opener)
    return m[1] if m else None


def compare(name, quiet):
    p = Page(name, quiet)
    zh_src = open(os.path.join(ROOT, 'zh', name), encoding='utf8').read()
    en_src = open(os.path.join(ROOT, 'en', name), encoding='utf8').read()
    # the first evaluation's tasks and the transcripts have an English set beside the Chinese one: compare the names without it
    for ours, theirs in (('first_run_en.py', 'first_run.py'), ('"en" / "checks"', '"checks"'), ('en/checks/', 'checks/'), ('en/tasks.jsonl', 'tasks.jsonl'), ('data/transcripts/en/', 'data/transcripts/')):
        en_src = en_src.replace(ours, theirs)
    # the films of the starter projects and the README beside each project have an edition each
    en_src = re.sub(r'(/video/\w+)\.en\.(jpg|mp4)', r'\1.zh.\2', en_src)
    zh_src, en_src = (re.sub(r'README\.zh\.md', 'README.md', s) for s in (zh_src, en_src))
    for i, line in enumerate(en_src.split('\n'), 1):
        for what, re_ in [('Chinese characters or punctuation', HAN), ('em dash', re.compile('\u2014')), ('curly quotation marks', re.compile('[\u2018\u2019\u201c\u201d]')), ('British spelling', BRITISH)]:
            # a figure's name, a key, a link, a path or a quotation keeps its own spelling
            m = re_.search(re.sub(r'^//\| (?:figure|label):.*|<!--.*?-->|"[^"]*"|`[^`]*`|@[\w:.+-]+|\]\([^)]*\)|\{#[^}]*\}', lambda k: ' ' * len(k[0]), line) if what == 'British spelling' else line)
            if m and not (what == 'British spelling' and line.startswith('>')):  # a block quotation keeps its spelling
                p.error(i, f'{what}: …{line[max(0, m.start() - 25):m.end() + 25]}…')
    titles = {(pg, hid or zh): en for pg, _, hid, zh, en in table() if pg == name}
    A, B = units(zh_src), units(en_src)
    ka, kb = [u[0] for u in A], [u[0] for u in B]
    if ka != kb:
        i = next((i for i, (x, y) in enumerate(zip(ka, kb)) if x != y), min(len(ka), len(kb)))
        x = f'{A[i][0]} (zh line {A[i][1]}: {A[i][2][:40]!r})' if i < len(A) else 'the end'
        y = f'{B[i][0]} (en line {B[i][1]}: {B[i][2][:40]!r})' if i < len(B) else 'the end'
        p.error(B[i][1] if i < len(B) else 0, f'the pages part here: the Chinese has {x}, the English {y}; what follows is not compared')
    for (kind, _, z), (kind2, at, e) in zip(A, B):
        if kind != kind2:
            break
        if kind == 'front':
            fa, fb = (dict(re.findall(r'^(\w+): *(.*)$', s, re.M)) for s in (z, e))
            if fa.keys() != fb.keys() or fa.get('status') != fb.get('status'):
                p.error(at, 'front matter: other keys or another status')
            if 'synopsis' in fa and 'synopsis' in fb:
                p.text(at, fa['synopsis'], fb['synopsis'], 'synopsis')
        elif kind == 'heading':
            ma, mb = (re.match(r'^(#+) (.*?)(?:\s*(\{[^}]*\}))?\s*$', s) for s in (z, e))
            if (ma[1], ma[3]) != (mb[1], mb[3]):
                p.error(at, f'heading: {mb[1]} {mb[3]} where the Chinese has {ma[1]} {ma[3]}')
            hid = re.search(r'#([\w-]+)', ma[3] or '')
            want = titles.get((name, hid[1] if hid else ma[2])) or titles.get((name, ma[2])) if titles else None
            if want and want != mb[2]:
                p.error(at, f'heading: "{mb[2]}"; docs/en/HEADINGS.en.tsv has "{want}"')
        elif kind == 'box':
            strip = lambda s: re.sub(r'(title|aria-label|alt)="[^"]*"', r'\1', s)
            if strip(z) != strip(e):
                p.error(at, f'box: {strip(e)} where the Chinese has {strip(z)}')
            tz, te = attr(z, 'title'), attr(e, 'title')
            if tz and te:
                hid = re.search(r'#(exr-[\w-]+)', z)
                want = titles.get((name, hid[1])) if hid else None
                if want and want != te:
                    p.error(at, f'exercise title: "{te}"; docs/en/HEADINGS.en.tsv has "{want}"')
                elif not want:
                    p.text(at, tz, te, 'title')
        elif kind == 'figure':
            keys = lambda s: [l for l in s.split('\n') if l.startswith('//|') and 'fig-cap' not in l and 'fig-alt' not in l]
            if keys(z) != keys(e):
                p.error(at, 'figure: other options than in the Chinese')
            ca, cb = ('\n'.join(re.findall(r'fig-(?:cap|alt): *(.*)', s)) for s in (z, e))
            p.text(at, ca, cb, 'caption')
        elif kind == 'code':
            za, ea = z.split('\n'), [code_form(l) if '--lang' in l else l for l in e.split('\n')]
            if len(za) != len(ea):
                p.error(at, f'code: {len(ea)} lines where the Chinese has {len(za)}')
            for i, (x, y) in enumerate(zip(za, ea)):
                if not HAN.search(x) and x.rstrip() != y.rstrip():
                    # columns of a printed table are padded to the width of their longest text
                    if re.sub(r'\s+', ' ', x).strip() != re.sub(r'\s+', ' ', y).strip():
                        p.error(at + i, f'code: {y.strip()[:60]!r} where the Chinese has {x.strip()[:60]!r}')
                elif sorted(re.findall(r'\d+(?:\.\d+)?', x)) != sorted(re.findall(r'\d+(?:\.\d+)?', MONTH.sub(lambda m: str(MONTHS.index(m[1]) + 1), y))):
                    p.error(at + i, f'code: other numbers: {y.strip()[:70]!r}')
        elif kind == 'formula':
            if math_form(z) != math_form(e):
                p.error(at, 'formula: differs from the Chinese outside \\text{}')
        elif kind == 'table':
            split = lambda s: [[c.strip() for c in re.split(r'(?<!\\)\|', l.strip().strip('|'))] for l in s.split('\n')]
            ta, tb = split(z), split(e)
            if A[max(0, A.index((kind, _, z)) - 1)][2].find('#tbl-app-g-') >= 0:
                continue  # the glossary: its generator orders each edition by its own alphabet
            if len(ta) != len(tb):
                p.error(at, f'table: {len(tb)} lines where the Chinese has {len(ta)}')
            for i, (x, y) in enumerate(zip(ta, tb)):
                if len(x) != len(y):
                    p.error(at + i, f'table: {len(y)} columns where the Chinese has {len(x)}')
                elif i != 1:
                    for j, (c, d) in enumerate(zip(x, y), 1):
                        p.text(at + i, c, d, f'column {j}')
                        if bool(c) != bool(d):
                            p.error(at + i, f'column {j}: one of the two cells is empty')
        elif kind in ('paragraph', 'list item', 'html'):
            if kind == 'list item' and re.match(r'^\s*\S+', z)[0] != re.match(r'^\s*\S+', e)[0]:
                p.error(at, 'list item: another marker or indent')
            if z.count('**') != e.count('**'):
                p.error(at, f'{kind}: {e.count("**") // 2} bold phrases where the Chinese has {z.count("**") // 2}')
            p.text(at, z, e, kind)
    return p


def main():
    args = sys.argv[1:]
    quiet = '--quiet' in args
    book = pages()
    named = [re.sub(r'^(?:\./)?(?:en|zh)/', '', a) for a in args if not a.startswith('--')]
    named = [a if a.endswith('.md') else a + '.md' for a in named]
    have = [p for p in book if os.path.exists(os.path.join(ROOT, 'en', p))]
    bad = 0
    for name in named or have:
        if name not in have:
            print(f'en/{name}: not written, or not a page of zh/book.yml')
            bad += 1
            continue
        r = compare(name, quiet)
        bad += len(r.errors)
        print(f'en/{name}: {len(r.errors)} errors, {len(r.notes)} notes')
        for at, m in sorted(r.errors):
            print(f'  {at}: error: {m}')
        if not quiet:
            for at, m in sorted(r.notes):
                print(f'  {at}: note: {m}')
    if '--complete' in args:
        missing = [p for p in book if p not in have]
        bad += len(missing)
        print(f'{len(have)} of {len(book)} pages in English' + (': still to write ' + ', '.join(missing) if missing else ''))
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(main())
