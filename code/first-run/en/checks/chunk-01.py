import sys
sys.path.insert(0, ".")

# The defect is fixed (fail-to-pass)
from chunks import chunk
assert chunk([1, 2, 3, 4, 5], 2) == [[1, 2], [3, 4], [5]]

# The existing behavior is not broken (pass-to-pass)
assert chunk([1, 2, 3, 4], 2) == [[1, 2], [3, 4]]
