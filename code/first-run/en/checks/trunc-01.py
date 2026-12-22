import sys
sys.path.insert(0, ".")

# The defect is fixed (fail-to-pass)
from truncate import truncate
assert truncate("abc", 5) == "abc"

# The existing behavior is not broken (pass-to-pass)
assert truncate("abcdef", 4) == "abc…"
