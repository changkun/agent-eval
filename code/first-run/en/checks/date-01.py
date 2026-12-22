import sys
sys.path.insert(0, ".")

# The defect is fixed (fail-to-pass)
from dates import parse_date
try:
    parse_date("2024-02-30")
    raise SystemExit("2024-02-30 raised no error")
except ValueError:
    pass

# The existing behavior is not broken (pass-to-pass)
assert parse_date("2024-02-29").day == 29
