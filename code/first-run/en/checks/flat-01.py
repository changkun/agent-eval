import sys
sys.path.insert(0, ".")

# The defect is fixed (fail-to-pass)
from flatten import flatten
assert flatten([1, [2, [3, [4]]]]) == [1, 2, 3, 4]

# The existing behavior is not broken (pass-to-pass)
assert flatten([1, 2]) == [1, 2]
