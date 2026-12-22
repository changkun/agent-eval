import sys
sys.path.insert(0, ".")

# The defect is fixed (fail-to-pass)
from phone import normalize
assert normalize("+49 30 1234") == "+49301234"

# The existing behavior is not broken (pass-to-pass)
assert normalize("030-1234") == "0301234"
