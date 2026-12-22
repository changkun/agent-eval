import sys
sys.path.insert(0, ".")

# The defect is fixed (fail-to-pass)
from retry import retry
calls = []
def flaky():
    calls.append(1)
    if len(calls) < 3:
        raise RuntimeError("not yet")
    return "ok"
assert retry(flaky, times=3) == "ok"

# The existing behavior is not broken (pass-to-pass)
assert retry(lambda: 1, times=1) == 1
