import sys
sys.path.insert(0, ".")

# The defect is fixed (fail-to-pass)
from safe import safe_divide
assert safe_divide(1, 0) is None

# The existing behavior is not broken (pass-to-pass)
assert safe_divide(6, 3) == 2
