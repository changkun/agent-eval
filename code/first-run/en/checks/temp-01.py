import sys
sys.path.insert(0, ".")

# The defect is fixed (fail-to-pass)
from temp import c_to_f
assert abs(c_to_f(37.5) - 99.5) < 1e-9

# The existing behavior is not broken (pass-to-pass)
assert c_to_f(100) == 212
