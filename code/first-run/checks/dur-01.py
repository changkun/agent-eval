import sys
sys.path.insert(0, ".")

# 缺陷已修复（由失败变为通过）
from duration import parse_duration
assert parse_duration("1h30m") == 5400

# 原有行为没有被破坏（保持通过）
assert parse_duration("45m") == 2700 and parse_duration("2h") == 7200
