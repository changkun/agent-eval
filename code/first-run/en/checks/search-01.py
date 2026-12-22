import sys
sys.path.insert(0, ".")

# The defect is fixed (fail-to-pass)
from search import binary_search
assert binary_search([1, 3, 5, 7], 7) == 3

# The existing behavior is not broken (pass-to-pass)
assert binary_search([1, 3, 5, 7], 3) == 1 and binary_search([1, 3, 5, 7], 4) == -1
