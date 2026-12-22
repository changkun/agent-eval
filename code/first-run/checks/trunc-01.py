import sys
sys.path.insert(0, ".")

# 缺陷已修复（由失败变为通过）
from truncate import truncate
assert truncate("abc", 5) == "abc"

# 原有行为没有被破坏（保持通过）
assert truncate("abcdef", 4) == "abc…"
