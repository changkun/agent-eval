import sys
sys.path.insert(0, ".")

# 缺陷已修复（由失败变为通过）
from phone import normalize
assert normalize("+49 30 1234") == "+49301234"

# 原有行为没有被破坏（保持通过）
assert normalize("030-1234") == "0301234"
