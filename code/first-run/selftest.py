"""不用 Inspect，直接核对任务本身：每个原始文件都过不了它的检查，每个参考解都能通过。

用法（在本目录下）：python selftest.py
"""
import json
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).parent
good = total = 0
for line in open(HERE / "tasks.jsonl"):
    t = json.loads(line)
    (name, original), = t["files"].items()
    for version, text, expect in [("原始文件", original, False),
                                  ("参考解", (HERE / "reference" / f"{t['id']}.py").read_text(), True)]:
        with tempfile.TemporaryDirectory() as d:
            (Path(d) / name).write_text(text)
            (Path(d) / "check.py").write_text((HERE / "checks" / f"{t['id']}.py").read_text())
            r = subprocess.run([sys.executable, "check.py"], cwd=d, capture_output=True, text=True, timeout=60)
        total += 1
        if (r.returncode == 0) == expect:
            good += 1
        else:
            print(f"不符：{t['id']} 的{version}", r.stderr[-300:])
print(f"{good} / {total} 符合预期")
sys.exit(good != total)
