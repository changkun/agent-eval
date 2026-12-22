import sys
sys.path.insert(0, ".")

# 缺陷已修复（由失败变为通过）
from dedupe import dedupe
assert dedupe([3, 1, 3, 2, 1]) == [3, 1, 2]

# 原有行为没有被破坏（保持通过）
assert dedupe([]) == []
