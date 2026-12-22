import sys
sys.path.insert(0, ".")

# 缺陷已修复（由失败变为通过）
from slug import slugify
assert slugify("Hello,  World!") == "hello-world"

# 原有行为没有被破坏（保持通过）
assert slugify("abc") == "abc"
