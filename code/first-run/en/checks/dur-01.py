import sys
sys.path.insert(0, ".")

# The defect is fixed (fail-to-pass)
from duration import parse_duration
assert parse_duration("1h30m") == 5400

# The existing behavior is not broken (pass-to-pass)
assert parse_duration("45m") == 2700 and parse_duration("2h") == 7200
