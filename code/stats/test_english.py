"""检验：code/ 下每个脚本都接受 --lang en，这时不输出一个中文字。

两种检验。读源码：除文档字符串外，每个带中文的字符串都是 by_lang 的第一个参数，所以
很少走到的分支（报错、提示）也有英文。运行：每个脚本和每个子命令的 --help，以及每个脚本
至少一条命令。语言在 lang.py 导入时定下，所以每次都另起一个进程。

运行：
  python3 -m unittest discover -s code/stats -p 'test_english.py' -v
"""

from __future__ import annotations

import ast
import glob
import importlib.util
import os
import re
import subprocess
import sys
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
HAN = re.compile(r"[\u3000-\u303f\u3400-\u9fff\uff00-\uffef]")
INSPECT = importlib.util.find_spec("inspect_ai") is not None

# 每个脚本至少一条命令，都选跑得快的。第一项是运行的目录（相对仓库根目录）。
COMMANDS = [
    (".", "code/stats/agreement.py data/research --reps 50"),
    (".", "code/stats/allocation.py data/robot --boot 50"),
    (".", "code/stats/budget.py data/robot --unit steps --systems P1,P2 --boot 20"),
    (".", "code/stats/compare.py data/robot --a P1 --b P3"),
    (".", "code/stats/compare.py data/coding --margin 0.10 --gate"),
    (".", "code/stats/coverage.py data/robot --reps 20"),
    (".", "code/stats/dist.py"),
    (".", "code/stats/intervals.py data/robot"),
    (".", "code/stats/items.py --simulate 20,6,2"),
    (".", "code/stats/items.py data/robot"),
    (".", "code/stats/judges.py data/travel --calibration 50"),
    (".", "code/stats/judges.py data/research --cut 3"),
    (".", "code/stats/judges.py data/coding"),
    (".", "code/stats/metrics.py data/robot partial --a P1 --b P3 --boot 20"),
    (".", "code/stats/metrics.py data/operations cumulative"),
    (".", "code/stats/milestones.py data/operations"),
    (".", "code/stats/online.py srm data/online"),
    (".", "code/stats/pairwise.py --simulate 600"),
    (".", "code/stats/reruns.py data/coding"),
    (".", "code/stats/sizes.py interval 9 52"),
    (".", "code/stats/sizes.py stable"),
    (".", "code/stats/transcripts.py show --id travel-2 --key"),
    (".", "code/stats/transcripts.py tally data/transcripts/en/codes-example.csv"),
    (".", "code/stats/variance.py data/robot"),
    (".", "code/stats/winners_curse.py --reps 100"),
    (".", "code/swebench/verified.py saturation no-such-directory"),
    (".", "code/taubench/voice.py gap no-such-directory"),
    ("code/first-run", "selftest.py"),
    ("code/first-run", "make_tasks.py {tmp}"),
    ("code/grader-tests", "adversarial.py --random-trials 1"),
]
# 没有命令行的模块，和只在 Inspect 里运行的文件。
MODULES = {"dataset.py", "lang.py", "glmm.py", "runner.py", "first_run.py", "first_run_en.py"}
NEEDS_INSPECT = {"fake_agents.py", "inspect_check.py"}
# 源码里留着的中文，都不输出：第 2 章的中文任务集和它的评估定义；fake_agents.py 照书里引用的样子
# 保留的提交文字，英文的任务集里换掉；写进被测文件的代码里的注释；judges.py 里由英文名字找回中文名字
# 的表，自助法的种子由中文名字算出，两种语言的区间才相同。以 * 结尾的只比较开头。
SOURCE_ONLY = {"make_tasks.py", "first_run.py"}
ALLOWED = {
    "fake_agents.py": ("已修复*",), "adversarial.py": ("import atexit*",),
    "judges.py": ("专家 1", "专家 2", "评审模型", "评审模型第二次", "较弱的评审模型", "较弱的第二次"),
}


def scripts() -> list[str]:
    out = []
    for path in sorted(glob.glob(os.path.join(ROOT, "code", "*", "*.py"))):
        if not os.path.basename(path).startswith("test_"):
            out.append(os.path.relpath(path, ROOT))
    return out


def stray(tree: ast.AST) -> list[tuple[int, str]]:
    """带中文、又不在 by_lang 第一个参数里的字符串；文档字符串不算。"""
    skip: set[int] = set()
    for n in ast.walk(tree):
        if isinstance(n, ast.Expr) and isinstance(n.value, ast.Constant):
            skip.add(id(n.value))
        if isinstance(n, ast.Call) and getattr(n.func, "id", "") == "by_lang" and n.args:
            # 第一个参数里再套的 by_lang 由它自己那一次检查
            skip.update(id(m) for m in ast.walk(n.args[0]))
    return [(n.lineno, n.value) for n in ast.walk(tree)
            if isinstance(n, ast.Constant) and isinstance(n.value, str) and HAN.search(n.value) and id(n) not in skip]


def allowed(name: str, text: str) -> bool:
    text = text.strip()
    return any(text.startswith(a[:-1]) if a.endswith("*") else text == a for a in ALLOWED.get(name, ()))


def run(cwd: str, command: str) -> tuple[int, str]:
    r = subprocess.run([sys.executable, *command.split(), "--lang", "en"], cwd=os.path.join(ROOT, cwd),
                       capture_output=True, text=True, timeout=110)
    return r.returncode, r.stdout + r.stderr


class English(unittest.TestCase):
    def check(self, jobs: list[tuple[str, str]]) -> list[str]:
        with ThreadPoolExecutor(4) as pool:
            results = list(pool.map(lambda j: run(*j), jobs))
        for (_, command), (_, out) in zip(jobs, results):
            with self.subTest(command=command):
                self.assertTrue(out.strip(), command)
                self.assertNotIn("Traceback", out)
                if "--help" not in command:  # 选项写错时 argparse 只印用法，什么也没检验到
                    self.assertNotIn("usage:", out)
                han = [line for line in out.splitlines() if HAN.search(line)]
                self.assertEqual(han, [], command)
        return [out for _, out in results]

    def test_every_script_has_a_command(self):
        known = {os.path.basename(c.split()[0]) for _, c in COMMANDS}
        for path in scripts():
            name = os.path.basename(path)
            self.assertTrue(name in known | MODULES | NEEDS_INSPECT, f"{path}: add a command to COMMANDS")

    def test_source(self):
        for path in scripts():
            name = os.path.basename(path)
            if name in SOURCE_ONLY:
                continue
            with self.subTest(script=path), open(os.path.join(ROOT, path), encoding="utf-8") as f:
                left = [(line, text) for line, text in stray(ast.parse(f.read())) if not allowed(name, text)]
                self.assertEqual(left, [])

    def test_help(self):
        jobs = []
        for path in scripts():
            name = os.path.basename(path)
            if name in MODULES | {"dist.py", "make_tasks.py", "selftest.py"} or (name in NEEDS_INSPECT and not INSPECT):
                continue
            jobs.append((os.path.dirname(path), f"{name} --help"))
        out = self.check(jobs)
        subs = []
        for (cwd, command), text in zip(jobs, out):
            name = command.split()[0]
            with open(os.path.join(ROOT, cwd, name), encoding="utf-8") as f:
                m = re.search(r"\{([\w,-]+)\}", text) if "add_subparsers" in f.read() else None
            subs += [(cwd, f"{name} {sub} --help") for sub in (m.group(1).split(",") if m else [])]
        self.assertTrue(subs)
        self.check(subs)

    def test_commands(self):
        with tempfile.TemporaryDirectory() as tmp:
            self.check([(cwd, command.format(tmp=tmp)) for cwd, command in COMMANDS])


class FirstRun(unittest.TestCase):
    """第 2 章的两套任务：同样的编号、文件与断言，同样的评估定义，只有文字不同。"""

    HERE = os.path.join(ROOT, "code", "first-run")

    def tree(self, *path: str) -> ast.AST:
        """解析后的代码，不含注释。"""
        with open(os.path.join(self.HERE, *path), encoding="utf-8") as f:
            return ast.parse(f.read())

    def test_checks(self):
        import json
        with open(os.path.join(self.HERE, "tasks.jsonl"), encoding="utf-8") as f:
            zh = [json.loads(line) for line in f]
        with open(os.path.join(self.HERE, "en", "tasks.jsonl"), encoding="utf-8") as f:
            en = [json.loads(line) for line in f]
        self.assertEqual([(t["id"], t["files"]) for t in zh], [(t["id"], t["files"]) for t in en])
        self.assertEqual(len({t["input"] for t in en}), 20)
        for t in en:
            self.assertNotRegex(t["input"], HAN)
            a, b = (ast.dump(self.tree(*d, "checks", t["id"] + ".py")) for d in ((), ("en",)))
            self.assertEqual(a.replace("2024-02-30 没有报错", "2024-02-30 raised no error"), b)

    def test_definition(self):
        a, b = (ast.dump(self.tree(f)) for f in ("first_run.py", "first_run_en.py"))
        a = a.replace("检查没有正常结束：", "the check did not finish normally: ").replace("'tasks.jsonl'", "'en/tasks.jsonl'")
        b = b.replace("right=Constant(value='en')), op=Div(), right=Constant(value='checks')", "right=Constant(value='checks')")
        b = b.replace("left=BinOp(left=Attribute(value=Call(func=Name(id='Path'", "left=Attribute(value=Call(func=Name(id='Path'")
        self.assertEqual(a, b)

    def test_lang_copy(self):
        with open(os.path.join(self.HERE, "lang.py"), encoding="utf-8") as f, \
                open(os.path.join(ROOT, "code", "stats", "lang.py"), encoding="utf-8") as g:
            self.assertEqual(f.read(), g.read())


if __name__ == "__main__":
    unittest.main()
