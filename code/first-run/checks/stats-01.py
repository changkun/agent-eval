import sys
sys.path.insert(0, ".")

# 缺陷已修复（由失败变为通过）
from stats import median
assert median([1, 2, 3, 4]) == 2.5

# 原有行为没有被破坏（保持通过）
assert median([3, 1, 2]) == 2
