#!/usr/bin/env python3
"""Checks the English output of the companion scripts (--lang en) against the Chinese.

  python3 tools/program_output.py                         every command with an English mode
  python3 tools/program_output.py code/stats/items.py     the commands of one script
  python3 tools/program_output.py --base <checkout>       also: the Chinese output and --help are
                                                          byte for byte those of another checkout
  python3 tools/program_output.py --quiet …               only the commands that differ
  python3 tools/program_output.py --run "python3 code/stats/intervals.py data/coding"
                                                          one command, both outputs, no check
  python3 tools/program_output.py --outputs < commands    the outputs of the commands read from
                                                          stdin, one a line, as one JSON object
                                                          (tools/app-h.ts --refs reads them so)

The commands are the ones the Chinese pages and appendix H quote. For each, the English must have
as many lines as the Chinese, the same numbers on each line, and no Chinese. A script has an
English mode when its source imports by_lang (code/stats/lang.py) or it imports a module of its
own that does and no text of its own is Chinese outside by_lang; the scripts still without one
are listed. APP_H_PYTHON sets the interpreter, as in tools/app-h.ts.
"""
import ast, functools, glob, hashlib, json, os, re, shlex, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PY = os.environ.get('APP_H_PYTHON', 'uv run -q --no-project --python 3.13 --with numpy python')
HAN = re.compile(r'[\u3000-\u303f\u3400-\u9fff\uff00-\uffef]')
NUM = re.compile(r'\d+(?:[.,]\d+)*')


MONTHS = {m: i for i, m in enumerate(('January February March April May June July August September '
                                      'October November December').split(), 1)}

UNITS = {'万': 10**4, '亿': 10**8, 'k': 10**3, 'M': 10**6}


def numbers(line):
    """The written numbers of a line, in order of size. A month's name counts as its number
    (11 月 13 日, November 13), and 64.3 万 and 643k as the number they stand for."""
    line = re.sub(r'(\d+(?:\.\d+)?)(?: (万|亿)|([kM])\b)', lambda m: str(round(float(m[1]) * UNITS[m[2] or m[3]])), line)
    line = re.sub(r'\b(' + '|'.join(MONTHS) + r')(?= \d)', lambda m: str(MONTHS[m[1]]), line)
    return sorted(NUM.findall(line))


def commands():
    """The complete commands in the pages and the exercise rows (appendix H's data included)."""
    out = set()
    for f in glob.glob(os.path.join(ROOT, 'zh', '**', '*.md'), recursive=True) + glob.glob(os.path.join(ROOT, 'src', 'figures', 'lib', 'app-h-*.ts')):
        with open(f, encoding='utf8') as h:
            text = h.read()
        for c in re.findall(r'[`"]python3? (code/\S+\.py[^`"\n]*)[`"]', text) + re.findall(r'^\s*python3? (code/\S+\.py.*)$', text, re.M):
            c = re.sub(r'\s+#.*$', '', c).strip()
            if '<' not in c and '…' not in c and not HAN.search(c):
                out.add(c)
        # `code/stats/intervals.py data/coding --infra fail`, the interpreter left out
        for c in re.findall(r'`(code/stats/\w+\.py (?:data/|--)[^`\n]*)`', text):
            if '<' not in c and '…' not in c and not HAN.search(c):
                out.add(c)
    return sorted(out)


def chinese_left(path):
    """Lines of a script's own Chinese strings that by_lang does not wrap (docstrings aside)."""
    with open(path, encoding='utf8') as f:
        tree = ast.parse(f.read())
    skip, left = set(), []
    for node in ast.walk(tree):
        if isinstance(node, (ast.Module, ast.FunctionDef, ast.ClassDef, ast.AsyncFunctionDef)) and node.body and isinstance(node.body[0], ast.Expr):
            skip.add(id(node.body[0].value))
        if isinstance(node, ast.Call) and getattr(node.func, 'id', getattr(node.func, 'attr', '')) == 'by_lang':
            for a in ast.walk(node):
                skip.add(id(a))
    for node in ast.walk(tree):
        if isinstance(node, ast.Constant) and isinstance(node.value, str) and id(node) not in skip and HAN.search(node.value):
            left.append(node.lineno)
    return sorted(set(left))


@functools.cache
def inputs(cwd):
    """A digest of the interpreter and of everything the scripts read: code/ and data/."""
    h = hashlib.sha256(subprocess.run([*shlex.split(PY), '-c', 'import sys, numpy; print(sys.version, numpy.__version__)'],
                                      capture_output=True, text=True).stdout.encode())
    for top in ('code', 'data'):
        for d, dirs, files in os.walk(os.path.join(cwd, top)):
            dirs[:] = sorted(x for x in dirs if x != '__pycache__')
            for f in sorted(files):
                p = os.path.join(d, f)
                if not os.path.islink(p):
                    with open(p, 'rb') as g:
                        h.update(os.path.relpath(p, cwd).encode() + b'\0' + hashlib.sha256(g.read()).digest())
    return h.hexdigest()


def run(args, cwd=ROOT):
    """The output of a command. The scripts use fixed seeds, so the output for the same code and
    data is kept in the temporary directory, for all checkouts, and read from there."""
    kept = os.path.join(tempfile.gettempdir(), 'agent-eval-output', hashlib.sha256(f'{inputs(cwd)} {args}'.encode()).hexdigest())
    if os.path.exists(kept):
        with open(kept, encoding='utf8') as f:
            return f.read()
    one = dict.fromkeys(('OMP_NUM_THREADS', 'OPENBLAS_NUM_THREADS', 'VECLIB_MAXIMUM_THREADS'), '1')
    p = subprocess.run([*shlex.split(PY), *shlex.split(args)], cwd=cwd, capture_output=True, text=True, env={**os.environ, **one})
    if p.returncode == 0:
        os.makedirs(os.path.dirname(kept), exist_ok=True)
        with tempfile.NamedTemporaryFile('w', dir=os.path.dirname(kept), delete=False, encoding='utf8') as f:
            f.write(p.stdout + p.stderr)
        os.replace(f.name, kept)
    return p.stdout + p.stderr


def compare(cmd, base):
    zh, en = run(cmd), run(cmd + ' --lang en')
    bad = []
    if base:
        for c in (cmd, cmd.split()[0] + ' --help'):
            if run(c, base) != (zh if c == cmd else run(c)):
                bad.append(f'the Chinese output of {c} differs from {base}')
    a, b = zh.splitlines(), en.splitlines()
    if len(a) != len(b):
        bad.append(f'{len(a)} lines in Chinese, {len(b)} in English')
    for i, (x, y) in enumerate(zip(a, b), 1):
        # 一 and the like are words, not digits: only written digits are compared
        if numbers(x) != numbers(y):
            bad.append(f'line {i}: other numbers\n      {x}\n      {y}')
        if HAN.search(y):
            bad.append(f'line {i}: Chinese in the English\n      {y}')
    return cmd, bad


def main():
    args = sys.argv[1:]
    if '--run' in args:
        cmd = re.sub(r'^python3? ', '', args[args.index('--run') + 1])
        print(run(cmd) + '\n' + run(cmd + ' --lang en'))
        return 0
    if '--outputs' in args:
        cmds = [c for c in sys.stdin.read().splitlines() if c]
        inputs(ROOT)
        with ThreadPoolExecutor(3) as pool:
            print(json.dumps(dict(zip(cmds, pool.map(lambda c: run(re.sub(r'^python3 ', '', c)), cmds)))))
        return 0
    base = args[args.index('--base') + 1] if '--base' in args else None
    named = [a for a in args if a.endswith('.py')]
    done, todo = [], {}
    for s in sorted({c.split()[0] for c in commands()}):
        path = os.path.join(ROOT, s)
        if os.path.exists(path):
            left = chinese_left(path)
            if left:
                todo[s] = len(left)
            else:
                done.append(s)
    for s in named:
        if s in todo:
            print(f'{s}: no English yet, {todo[s]} lines with Chinese strings (docs/en/STYLE.md, Scripts)')
    cmds = [c for c in commands() if c.split()[0] in done and (not named or c.split()[0] in named)]
    fail = 0
    inputs(ROOT)
    with ThreadPoolExecutor(6) as pool:
        for cmd, bad in pool.map(lambda c: compare(c, base), cmds):
            fail += bool(bad)
            if bad or '--quiet' not in args:
                print(('ok    ' if not bad else 'FAIL  ') + cmd)
            for b in bad:
                print('    ' + b)
    print(f'{len(cmds)} commands, {fail} with a difference')
    if todo and not named:
        print('without English yet (lines with Chinese strings): ' + ', '.join(f'{s} {n}' for s, n in todo.items()))
    return 1 if fail else 0


if __name__ == '__main__':
    sys.exit(main())
