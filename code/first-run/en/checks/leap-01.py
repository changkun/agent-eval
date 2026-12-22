import sys
sys.path.insert(0, ".")

# The defect is fixed (fail-to-pass)
from cal import is_leap
assert not is_leap(1900)

# The existing behavior is not broken (pass-to-pass)
assert is_leap(2000) and is_leap(2024) and not is_leap(2023)
