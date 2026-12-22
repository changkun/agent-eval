"""不用 Inspect，直接核对任务本身：每个原始文件都过不了它的检查，每个参考解都能通过。

用法（在本目录下）：python selftest.py [--lang en]
"""
import json
import subprocess
import sys
import tempfile
from pathlib import Path

from lang import by_lang

HERE = Path(__file__).parent
SET = by_lang(HERE, HERE / "en")  # 任务与检查脚本；参考解两种语言共用
good = total = 0
for line in open(SET / "tasks.jsonl"):
    t = json.loads(line)
    (name, original), = t["files"].items()
    for version, text, expect in [(by_lang("原始文件", "original file"), original, False),
                                  (by_lang("参考解", "reference solution"), (HERE / "reference" / f"{t['id']}.py").read_text(), True)]:
        with tempfile.TemporaryDirectory() as d:
            (Path(d) / name).write_text(text)
            (Path(d) / "check.py").write_text((SET / "checks" / f"{t['id']}.py").read_text())
            r = subprocess.run([sys.executable, "check.py"], cwd=d, capture_output=True, text=True, timeout=60)
        total += 1
        if (r.returncode == 0) == expect:
            good += 1
        else:
            print(by_lang(f"不符：{t['id']} 的{version}", f"Not as expected: {version} of {t['id']}"), r.stderr[-300:])
print(by_lang(f"{good} / {total} 符合预期", f"{good} / {total} as expected"))
sys.exit(good != total)
