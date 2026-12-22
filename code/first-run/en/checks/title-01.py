import sys
sys.path.insert(0, ".")

# The defect is fixed (fail-to-pass)
from titles import title_case
assert title_case("don't stop") == "Don't Stop"

# The existing behavior is not broken (pass-to-pass)
assert title_case("hello world") == "Hello World"
