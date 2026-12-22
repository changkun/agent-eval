import sys
sys.path.insert(0, ".")

# 缺陷已修复（由失败变为通过）
from titles import title_case
assert title_case("don't stop") == "Don't Stop"

# 原有行为没有被破坏（保持通过）
assert title_case("hello world") == "Hello World"
