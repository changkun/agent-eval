import sys
sys.path.insert(0, ".")

# The defect is fixed (fail-to-pass)
from stats import median
assert median([1, 2, 3, 4]) == 2.5

# The existing behavior is not broken (pass-to-pass)
assert median([3, 1, 2]) == 2
