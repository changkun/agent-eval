import sys
sys.path.insert(0, ".")

# 缺陷已修复（由失败变为通过）
from cal import is_leap
assert not is_leap(1900)

# 原有行为没有被破坏（保持通过）
assert is_leap(2000) and is_leap(2024) and not is_leap(2023)
