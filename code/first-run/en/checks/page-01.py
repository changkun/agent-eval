import sys
sys.path.insert(0, ".")

# The defect is fixed (fail-to-pass)
from paginate import paginate
assert paginate(list(range(10)), 1, 3) == [0, 1, 2]

# The existing behavior is not broken (pass-to-pass)
assert paginate(list(range(10)), 4, 3) == [9]
