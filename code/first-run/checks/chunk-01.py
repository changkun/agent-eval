import sys
sys.path.insert(0, ".")

# 缺陷已修复（由失败变为通过）
from chunks import chunk
assert chunk([1, 2, 3, 4, 5], 2) == [[1, 2], [3, 4], [5]]

# 原有行为没有被破坏（保持通过）
assert chunk([1, 2, 3, 4], 2) == [[1, 2], [3, 4]]
