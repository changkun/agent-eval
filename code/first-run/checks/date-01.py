import sys
sys.path.insert(0, ".")

# 缺陷已修复（由失败变为通过）
from dates import parse_date
try:
    parse_date("2024-02-30")
    raise SystemExit("2024-02-30 没有报错")
except ValueError:
    pass

# 原有行为没有被破坏（保持通过）
assert parse_date("2024-02-29").day == 29
