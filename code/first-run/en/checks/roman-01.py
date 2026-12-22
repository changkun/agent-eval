import sys
sys.path.insert(0, ".")

# The defect is fixed (fail-to-pass)
from roman import to_roman
assert to_roman(4) == "IV" and to_roman(1994) == "MCMXCIV"

# The existing behavior is not broken (pass-to-pass)
assert to_roman(3) == "III" and to_roman(2026) == "MMXXVI"
