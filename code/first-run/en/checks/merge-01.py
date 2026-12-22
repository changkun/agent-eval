import sys
sys.path.insert(0, ".")

# The defect is fixed (fail-to-pass)
from intervals import merge
assert merge([(1, 3), (3, 5)]) == [(1, 5)]

# The existing behavior is not broken (pass-to-pass)
assert merge([(1, 2), (4, 5)]) == [(1, 2), (4, 5)]
