import sys
sys.path.insert(0, ".")

# 缺陷已修复（由失败变为通过）
from flatten import flatten
assert flatten([1, [2, [3, [4]]]]) == [1, 2, 3, 4]

# 原有行为没有被破坏（保持通过）
assert flatten([1, 2]) == [1, 2]
