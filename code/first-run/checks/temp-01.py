import sys
sys.path.insert(0, ".")

# 缺陷已修复（由失败变为通过）
from temp import c_to_f
assert abs(c_to_f(37.5) - 99.5) < 1e-9

# 原有行为没有被破坏（保持通过）
assert c_to_f(100) == 212
