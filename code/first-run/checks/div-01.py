import sys
sys.path.insert(0, ".")

# 缺陷已修复（由失败变为通过）
from safe import safe_divide
assert safe_divide(1, 0) is None

# 原有行为没有被破坏（保持通过）
assert safe_divide(6, 3) == 2
