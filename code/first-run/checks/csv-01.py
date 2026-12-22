import sys
sys.path.insert(0, ".")

# 缺陷已修复（由失败变为通过）
from csvsum import column_sum
assert column_sum("a,b\n1,2\n3,4", "b") == 6

# 原有行为没有被破坏（保持通过）
assert column_sum("x\n5", "x") == 5
