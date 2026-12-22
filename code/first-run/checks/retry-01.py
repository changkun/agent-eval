import sys
sys.path.insert(0, ".")

# 缺陷已修复（由失败变为通过）
from retry import retry
calls = []
def flaky():
    calls.append(1)
    if len(calls) < 3:
        raise RuntimeError("not yet")
    return "ok"
assert retry(flaky, times=3) == "ok"

# 原有行为没有被破坏（保持通过）
assert retry(lambda: 1, times=1) == 1
