import sys
sys.path.insert(0, ".")

# The defect is fixed (fail-to-pass)
from csvsum import column_sum
assert column_sum("a,b\n1,2\n3,4", "b") == 6

# The existing behavior is not broken (pass-to-pass)
assert column_sum("x\n5", "x") == 5
