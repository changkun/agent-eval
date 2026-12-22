import sys
sys.path.insert(0, ".")

# 缺陷已修复（由失败变为通过）
from roman import to_roman
assert to_roman(4) == "IV" and to_roman(1994) == "MCMXCIV"

# 原有行为没有被破坏（保持通过）
assert to_roman(3) == "III" and to_roman(2026) == "MMXXVI"
