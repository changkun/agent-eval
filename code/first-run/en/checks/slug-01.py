import sys
sys.path.insert(0, ".")

# The defect is fixed (fail-to-pass)
from slug import slugify
assert slugify("Hello,  World!") == "hello-world"

# The existing behavior is not broken (pass-to-pass)
assert slugify("abc") == "abc"
