import sys
sys.path.insert(0, ".")

# The defect is fixed (fail-to-pass)
from dedupe import dedupe
assert dedupe([3, 1, 3, 2, 1]) == [3, 1, 2]

# The existing behavior is not broken (pass-to-pass)
assert dedupe([]) == []
