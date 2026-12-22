import sys
sys.path.insert(0, ".")

# 缺陷已修复（由失败变为通过）
from words import word_count
assert word_count("a  b") == 2 and word_count("") == 0

# 原有行为没有被破坏（保持通过）
assert word_count("one two three") == 3
