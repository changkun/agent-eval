import sys
sys.path.insert(0, ".")

# 缺陷已修复（由失败变为通过）
from intervals import merge
assert merge([(1, 3), (3, 5)]) == [(1, 5)]

# 原有行为没有被破坏（保持通过）
assert merge([(1, 2), (4, 5)]) == [(1, 2), (4, 5)]
