import sys
sys.path.insert(0, ".")

# 缺陷已修复（由失败变为通过）
from search import binary_search
assert binary_search([1, 3, 5, 7], 7) == 3

# 原有行为没有被破坏（保持通过）
assert binary_search([1, 3, 5, 7], 3) == 1 and binary_search([1, 3, 5, 7], 4) == -1
