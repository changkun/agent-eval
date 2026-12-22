import sys
sys.path.insert(0, ".")

# 缺陷已修复（由失败变为通过）
from paginate import paginate
assert paginate(list(range(10)), 1, 3) == [0, 1, 2]

# 原有行为没有被破坏（保持通过）
assert paginate(list(range(10)), 4, 3) == [9]
