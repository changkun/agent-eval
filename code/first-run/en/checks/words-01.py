import sys
sys.path.insert(0, ".")

# The defect is fixed (fail-to-pass)
from words import word_count
assert word_count("a  b") == 2 and word_count("") == 0

# The existing behavior is not broken (pass-to-pass)
assert word_count("one two three") == 3
