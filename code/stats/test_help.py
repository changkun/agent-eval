"""检验：每个分析脚本的 --help 都能印出来，有子命令的脚本每个子命令的 --help 也能。

argparse 把帮助文字当作 % 格式串，帮助里的百分号要写成 %%，否则 --help 以
“unsupported format character” 退出（sizes.py 的 stable 曾经如此）。

运行：
  python3 -m unittest discover -s code/stats -p 'test_help.py' -v
"""

from __future__ import annotations

import contextlib
import glob
import importlib
import io
import os
import re
import sys
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)


def scripts() -> list[str]:
    """code/stats 下有 main(argv) 的脚本（不含检验本身）。"""
    out = []
    for path in sorted(glob.glob(os.path.join(HERE, "*.py"))):
        name = os.path.basename(path)[:-3]
        if name.startswith("test_"):
            continue
        with open(path, encoding="utf-8") as f:
            if "\ndef main(argv" in f.read():
                out.append(name)
    return out


def subcommands(name: str, text: str) -> list[str]:
    """有子命令的脚本：从 --help 的用法行读出子命令的名字。"""
    with open(os.path.join(HERE, name + ".py"), encoding="utf-8") as f:
        if "add_subparsers" not in f.read():
            return []
    m = re.search(r"\{([\w,-]+)\}", text)
    return m.group(1).split(",") if m else []


class Help(unittest.TestCase):
    def run_help(self, name: str, argv: list[str]) -> str:
        mod = importlib.import_module(name)
        out = io.StringIO()
        with contextlib.redirect_stdout(out), self.assertRaises(SystemExit) as cm:
            mod.main(argv)
        self.assertEqual(cm.exception.code, 0, f"{name} {' '.join(argv)}")
        return out.getvalue()

    def test_every_script(self):
        names = scripts()
        self.assertIn("sizes", names)
        for name in names:
            with self.subTest(script=name):
                text = self.run_help(name, ["--help"])
                for cmd in subcommands(name, text):
                    with self.subTest(script=name, cmd=cmd):
                        self.run_help(name, [cmd, "--help"])

    def test_sizes_lists_every_subcommand(self):
        text = self.run_help("sizes", ["--help"])
        self.assertEqual(subcommands("sizes", text),
                         ["interval", "diff", "width", "n-width", "zero", "power", "props", "stable", "pairs"])
        self.assertIn("从此不低于 80% 的样本量", text)


if __name__ == "__main__":
    unittest.main()
