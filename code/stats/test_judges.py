"""检验 judges.py 对选项与项目的处理：每种用法只用自己的选项，用不上的选项不默默忽略。

书里印出的 judges.py 命令（从正文、图的源文件与 code/README.zh.md 里读出）都照常运行。research 给
--calibration、--by-system，travel 给 --cut
这样用不上的选项时，脚本以中文说明退出（退出码 2），说出这些选项用在哪里；coding、operations、
robot 没有评分列，同样以中文说明退出，不打印回溯；读者数据缺少评分列时说出缺哪几列。

运行：
  python3 -m unittest discover -s code/stats -p 'test_judges.py' -v
"""

from __future__ import annotations

import contextlib
import io
import os
import re
import shlex
import sys
import tempfile
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import dataset  # noqa: E402
import judges  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(HERE))

# 正文（zh/）、图与附录八的源文件（src/figures/）和 code/README.zh.md 印出的 judges.py 命令，从文件里读出，
# 书里改了命令，这里跟着变。
COMMAND = re.compile(r"judges\.py (data/[a-z]+[^`\"'）#\n]*)")


def book_commands() -> list[str]:
    found = set()
    for top in ("zh", "src/figures", "code/README.zh.md"):
        path = os.path.join(ROOT, top)
        files = [path] if os.path.isfile(path) else [
            os.path.join(d, f) for d, _, fs in os.walk(path) for f in fs if f.endswith((".md", ".ts"))]
        for f in files:
            with open(f, encoding="utf-8") as h:
                for m in COMMAND.finditer(h.read()):
                    found.add(m.group(1).rstrip(" ，。；"))
    return sorted(found)


def run(argv: list[str]) -> tuple[int, str, str]:
    out, err = io.StringIO(), io.StringIO()
    code = 0
    with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
        try:
            judges.main(argv)
        except SystemExit as e:
            code = int(e.code or 0)
    return code, out.getvalue(), err.getvalue()


def accepted(argv: list[str]) -> tuple[str, str]:
    """只做选项检查，不跑分析：返回这次运行的用法；不接受时抛出 SystemExit。"""
    a = judges.parser().parse_args(argv)
    ds = dataset.load(os.path.join(ROOT, a.project))
    mode = judges.mode_of(ds, a)
    with contextlib.redirect_stderr(io.StringIO()):
        judges.check_options(ds, a, mode)
    return mode


class Options(unittest.TestCase):
    def test_book_commands_are_accepted(self):
        lines = book_commands()
        self.assertGreaterEqual(len(lines), 10)
        self.assertIn("data/research", lines)
        for line in lines:
            with self.subTest(line=line):
                accepted(shlex.split(line))

    def test_modes(self):
        self.assertEqual(accepted(["data/travel", "--regrade-fix", "T60"]), ("travel", "regrade"))
        self.assertEqual(accepted(["data/travel", "--route"]), ("travel", "route"))
        self.assertEqual(accepted(["data/research", "--cut", "3"]), ("research", "cut"))
        self.assertEqual(accepted(["data/research"]), ("research", "agreement"))

    def test_unused_options_are_refused(self):
        for argv, named in ((["data/research", "--calibration", "50", "--by-system"], ["--calibration", "--by-system"]),
                            (["data/research", "--calibration", "50"], ["--calibration"]),
                            (["data/research", "--exclude", "Q20"], ["--exclude"]),
                            (["data/research", "--route", "--seed", "2"], ["--seed"]),
                            (["data/research", "--judge", "judge_b_1"], ["--judge"]),
                            (["data/travel", "--cut", "3"], ["--cut"]),
                            (["data/travel", "--route", "--by-system"], ["--by-system"]),
                            (["data/travel", "--regrade-fix", "T60", "--exclude", "T43"], ["--exclude"])):
            with self.subTest(argv=argv):
                code, out, err = run([os.path.join(ROOT, argv[0])] + argv[1:])
                self.assertEqual(code, 2)
                self.assertEqual(out, "")
                self.assertNotIn("Traceback", err)
                for flag in named:
                    self.assertIn(f"{flag} 只用于", err)

    def test_unused_zero_is_refused(self):
        # 0 is a value the reader typed, not "not given" (--seed 0 is a natural thing to type).
        for argv, flag in ((["data/research", "--calibration", "0"], "--calibration"),
                           (["data/travel", "--cut", "0"], "--cut"),
                           (["data/research", "--seed", "0"], "--seed"),
                           (["data/research", "--level", "0"], "--level")):
            with self.subTest(argv=argv):
                code, out, err = run([os.path.join(ROOT, argv[0])] + argv[1:])
                self.assertEqual(code, 2)
                self.assertEqual(out, "")
                self.assertIn(f"{flag} 只用于", err)

    def test_research_calibration_points_to_route_and_cut(self):
        _, _, err = run([os.path.join(ROOT, "data/research"), "--calibration", "50", "--by-system"])
        self.assertIn("--route", err)
        self.assertIn("--cut 3", err)

    def test_projects_without_grades(self):
        for project in ("coding", "operations", "robot"):
            with self.subTest(project=project):
                code, out, err = run([os.path.join(ROOT, "data", project)])
                self.assertEqual(code, 2)
                self.assertEqual(out, "")
                self.assertIn("data/travel", err)
                self.assertNotIn("Traceback", err)
                code, _, err = run([os.path.join(ROOT, "data", project), "--calibration", "50", "--by-system"])
                self.assertEqual(code, 2)
                self.assertNotIn("Traceback", err)

    def test_reader_data_without_judge_columns(self):
        with tempfile.TemporaryDirectory() as tmp:
            d = os.path.join(tmp, "travel")
            os.mkdir(d)
            with open(os.path.join(d, "trials.csv"), "w", encoding="utf-8") as f:
                f.write("system,task,trial,user,success,infra_error\nA,T1,1,U1,1,\nA,T2,1,U1,0,\n")
            with open(os.path.join(d, "tasks.csv"), "w", encoding="utf-8") as f:
                f.write("task\nT1\nT2\n")
            with open(os.path.join(d, "systems.csv"), "w", encoding="utf-8") as f:
                f.write("system\nA\n")
            code, out, err = run([d])
            self.assertEqual(code, 2)
            self.assertIn("judge_1、judge_2", err)
            self.assertNotIn("Traceback", err)
            code, out, err = run([d, "--regrade-fix", "T1"])  # 重评只用 success
            self.assertEqual(code, 0, err)


if __name__ == "__main__":
    unittest.main()
