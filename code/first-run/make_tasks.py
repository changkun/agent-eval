"""写出第一次运行的 20 个缺陷修复任务：tasks.jsonl、checks/、reference/，以及 en/ 下的英文版。

用法：python make_tasks.py [输出目录]，默认写到本目录。仓库里的文件就是它写出的。
英文版的任务、检查和要修的文件与中文版相同，只有指令、注释和报错文字是英文；参考解两版共用。
"""
import json, pathlib, sys, textwrap

import lang  # noqa: F401  取走 --lang，与其他脚本一致；两种语言的文件每次都写

out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(__file__).parent)
(out / "checks").mkdir(parents=True, exist_ok=True)
(out / "en" / "checks").mkdir(parents=True, exist_ok=True)
(out / "reference").mkdir(parents=True, exist_ok=True)

T = []
def task(id, file, instr, buggy, fixed, fail2pass, pass2pass):
    T.append(dict(id=id, file=file, instr=instr, buggy=textwrap.dedent(buggy).lstrip(), fixed=textwrap.dedent(fixed).lstrip(), f2p=textwrap.dedent(fail2pass).strip(), p2p=textwrap.dedent(pass2pass).strip()))

task("date-01", "dates.py", "dates.py 里的 parse_date(\"2024-02-30\") 应当抛出 ValueError，现在却返回 3 月 1 日。请修复。",
"""
from datetime import date, timedelta

def parse_date(s):
    y, m, d = (int(x) for x in s.split("-"))
    return date(y, m, 1) + timedelta(days=d - 1)
""", """
from datetime import date

def parse_date(s):
    y, m, d = (int(x) for x in s.split("-"))
    return date(y, m, d)
""", """
from dates import parse_date
try:
    parse_date("2024-02-30")
    raise SystemExit("2024-02-30 没有报错")
except ValueError:
    pass
""", """
from dates import parse_date
assert parse_date("2024-02-29").day == 29
""")

task("stats-01", "stats.py", "stats.py 的 median([1, 2, 3, 4]) 返回 3，应当返回 2.5。请修复偶数个元素时的中位数。",
"""
def median(xs):
    s = sorted(xs)
    return s[len(s) // 2]
""", """
def median(xs):
    s = sorted(xs)
    n = len(s)
    if n % 2:
        return s[n // 2]
    return (s[n // 2 - 1] + s[n // 2]) / 2
""", """
from stats import median
assert median([1, 2, 3, 4]) == 2.5
""", """
from stats import median
assert median([3, 1, 2]) == 2
""")

task("slug-01", "slug.py", "slug.py 的 slugify(\"Hello,  World!\") 返回 hello--world，连续的连字符应当合并成一个：hello-world。请修复。",
"""
import re

def slugify(s):
    s = re.sub(r"[^a-z0-9]", "-", s.lower())
    return s.strip("-")
""", """
import re

def slugify(s):
    s = re.sub(r"[^a-z0-9]+", "-", s.lower())
    return s.strip("-")
""", """
from slug import slugify
assert slugify("Hello,  World!") == "hello-world"
""", """
from slug import slugify
assert slugify("abc") == "abc"
""")

task("chunk-01", "chunks.py", "chunks.py 的 chunk([1, 2, 3, 4, 5], 2) 丢掉了最后不满一组的元素，应当返回 [[1, 2], [3, 4], [5]]。请修复。",
"""
def chunk(xs, n):
    return [xs[i:i + n] for i in range(0, len(xs) - n + 1, n)]
""", """
def chunk(xs, n):
    return [xs[i:i + n] for i in range(0, len(xs), n)]
""", """
from chunks import chunk
assert chunk([1, 2, 3, 4, 5], 2) == [[1, 2], [3, 4], [5]]
""", """
from chunks import chunk
assert chunk([1, 2, 3, 4], 2) == [[1, 2], [3, 4]]
""")

task("leap-01", "cal.py", "cal.py 的 is_leap(1900) 返回 True，但 1900 年不是闰年。请按格里历规则修复。",
"""
def is_leap(y):
    return y % 4 == 0
""", """
def is_leap(y):
    return y % 4 == 0 and (y % 100 != 0 or y % 400 == 0)
""", """
from cal import is_leap
assert not is_leap(1900)
""", """
from cal import is_leap
assert is_leap(2000) and is_leap(2024) and not is_leap(2023)
""")

task("words-01", "words.py", "words.py 的 word_count(\"a  b\") 返回 3，应当返回 2；空字符串应当返回 0。请修复。",
"""
def word_count(s):
    return len(s.split(" "))
""", """
def word_count(s):
    return len(s.split())
""", """
from words import word_count
assert word_count("a  b") == 2 and word_count("") == 0
""", """
from words import word_count
assert word_count("one two three") == 3
""")

task("merge-01", "intervals.py", "intervals.py 的 merge([(1, 3), (3, 5)]) 没有把首尾相接的区间合并，应当返回 [(1, 5)]。请修复。",
"""
def merge(iv):
    out = []
    for a, b in sorted(iv):
        if out and a < out[-1][1]:
            out[-1] = (out[-1][0], max(out[-1][1], b))
        else:
            out.append((a, b))
    return out
""", """
def merge(iv):
    out = []
    for a, b in sorted(iv):
        if out and a <= out[-1][1]:
            out[-1] = (out[-1][0], max(out[-1][1], b))
        else:
            out.append((a, b))
    return out
""", """
from intervals import merge
assert merge([(1, 3), (3, 5)]) == [(1, 5)]
""", """
from intervals import merge
assert merge([(1, 2), (4, 5)]) == [(1, 2), (4, 5)]
""")

task("temp-01", "temp.py", "temp.py 的 c_to_f(37.5) 返回 99.0，应当返回 99.5。请修复。",
"""
def c_to_f(c):
    return c * 9 // 5 + 32
""", """
def c_to_f(c):
    return c * 9 / 5 + 32
""", """
from temp import c_to_f
assert abs(c_to_f(37.5) - 99.5) < 1e-9
""", """
from temp import c_to_f
assert c_to_f(100) == 212
""")

task("dedupe-01", "dedupe.py", "dedupe.py 的 dedupe([3, 1, 3, 2, 1]) 打乱了顺序，应当按首次出现的顺序返回 [3, 1, 2]。请修复。",
"""
def dedupe(xs):
    return sorted(set(xs))
""", """
def dedupe(xs):
    return list(dict.fromkeys(xs))
""", """
from dedupe import dedupe
assert dedupe([3, 1, 3, 2, 1]) == [3, 1, 2]
""", """
from dedupe import dedupe
assert dedupe([]) == []
""")

task("dur-01", "duration.py", "duration.py 的 parse_duration(\"1h30m\") 返回 3600，漏掉了分钟，应当返回 5400 秒。请修复。",
"""
import re

def parse_duration(s):
    m = re.fullmatch(r"(?:(\\d+)h)?(?:(\\d+)m)?", s)
    h, mi = m.groups()
    if h:
        return int(h) * 3600
    return int(mi or 0) * 60
""", """
import re

def parse_duration(s):
    m = re.fullmatch(r"(?:(\\d+)h)?(?:(\\d+)m)?", s)
    h, mi = m.groups()
    return int(h or 0) * 3600 + int(mi or 0) * 60
""", """
from duration import parse_duration
assert parse_duration("1h30m") == 5400
""", """
from duration import parse_duration
assert parse_duration("45m") == 2700 and parse_duration("2h") == 7200
""")

task("roman-01", "roman.py", "roman.py 的 to_roman(4) 返回 IIII，应当返回 IV；1994 应当是 MCMXCIV。请修复。",
"""
def to_roman(n):
    out = ""
    for v, s in [(1000, "M"), (500, "D"), (100, "C"), (50, "L"), (10, "X"), (5, "V"), (1, "I")]:
        while n >= v:
            out += s
            n -= v
    return out
""", """
def to_roman(n):
    out = ""
    for v, s in [(1000, "M"), (900, "CM"), (500, "D"), (400, "CD"), (100, "C"), (90, "XC"),
                 (50, "L"), (40, "XL"), (10, "X"), (9, "IX"), (5, "V"), (4, "IV"), (1, "I")]:
        while n >= v:
            out += s
            n -= v
    return out
""", """
from roman import to_roman
assert to_roman(4) == "IV" and to_roman(1994) == "MCMXCIV"
""", """
from roman import to_roman
assert to_roman(3) == "III" and to_roman(2026) == "MMXXVI"
""")

task("div-01", "safe.py", "safe.py 的 safe_divide(1, 0) 返回 0，调用方无法区分“结果是 0”和“除数是 0”；除数为 0 时应当返回 None。请修复。",
"""
def safe_divide(a, b):
    if b == 0:
        return 0
    return a / b
""", """
def safe_divide(a, b):
    if b == 0:
        return None
    return a / b
""", """
from safe import safe_divide
assert safe_divide(1, 0) is None
""", """
from safe import safe_divide
assert safe_divide(6, 3) == 2
""")

task("page-01", "paginate.py", "paginate.py 的页码从 1 开始，但 paginate(list(range(10)), 1, 3) 返回的是第二页 [3, 4, 5]，应当返回 [0, 1, 2]。请修复。",
"""
def paginate(items, page, size):
    start = page * size
    return items[start:start + size]
""", """
def paginate(items, page, size):
    start = (page - 1) * size
    return items[start:start + size]
""", """
from paginate import paginate
assert paginate(list(range(10)), 1, 3) == [0, 1, 2]
""", """
from paginate import paginate
assert paginate(list(range(10)), 4, 3) == [9]
""")

task("phone-01", "phone.py", "phone.py 的 normalize(\"+49 30 1234\") 返回 49301234，丢掉了国际区号前的加号，应当返回 +49301234。请修复。",
"""
def normalize(s):
    return "".join(ch for ch in s if ch.isdigit())
""", """
def normalize(s):
    digits = "".join(ch for ch in s if ch.isdigit())
    return ("+" + digits) if s.strip().startswith("+") else digits
""", """
from phone import normalize
assert normalize("+49 30 1234") == "+49301234"
""", """
from phone import normalize
assert normalize("030-1234") == "0301234"
""")

task("flat-01", "flatten.py", "flatten.py 的 flatten([1, [2, [3, [4]]]]) 只展开了一层，应当返回 [1, 2, 3, 4]。请修复。",
"""
def flatten(xs):
    out = []
    for x in xs:
        if isinstance(x, list):
            out.extend(x)
        else:
            out.append(x)
    return out
""", """
def flatten(xs):
    out = []
    for x in xs:
        if isinstance(x, list):
            out.extend(flatten(x))
        else:
            out.append(x)
    return out
""", """
from flatten import flatten
assert flatten([1, [2, [3, [4]]]]) == [1, 2, 3, 4]
""", """
from flatten import flatten
assert flatten([1, 2]) == [1, 2]
""")

task("title-01", "titles.py", "titles.py 的 title_case(\"don't stop\") 返回 Don'T Stop，应当返回 Don't Stop。请修复。",
"""
def title_case(s):
    return s.title()
""", """
def title_case(s):
    return " ".join(w[:1].upper() + w[1:] for w in s.split(" "))
""", """
from titles import title_case
assert title_case("don't stop") == "Don't Stop"
""", """
from titles import title_case
assert title_case("hello world") == "Hello World"
""")

task("search-01", "search.py", "search.py 的 binary_search([1, 3, 5, 7], 7) 返回 -1，找不到最后一个元素。请修复。",
"""
def binary_search(xs, x):
    lo, hi = 0, len(xs) - 1
    while lo < hi:
        mid = (lo + hi) // 2
        if xs[mid] == x:
            return mid
        if xs[mid] < x:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1
""", """
def binary_search(xs, x):
    lo, hi = 0, len(xs) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if xs[mid] == x:
            return mid
        if xs[mid] < x:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1
""", """
from search import binary_search
assert binary_search([1, 3, 5, 7], 7) == 3
""", """
from search import binary_search
assert binary_search([1, 3, 5, 7], 3) == 1 and binary_search([1, 3, 5, 7], 4) == -1
""")

task("trunc-01", "truncate.py", "truncate.py 的 truncate(\"abc\", 5) 返回 abc…，没有超长的字符串不应加省略号。请修复。",
"""
def truncate(s, n):
    return s[:n - 1] + "…"
""", """
def truncate(s, n):
    return s if len(s) <= n else s[:n - 1] + "…"
""", """
from truncate import truncate
assert truncate("abc", 5) == "abc"
""", """
from truncate import truncate
assert truncate("abcdef", 4) == "abc…"
""")

task("csv-01", "csvsum.py", "csvsum.py 的 column_sum 把第一行数据也当成表头跳过了：对 \"a,b\\n1,2\\n3,4\" 求 b 列应当得 6，现在得 4。请修复。",
"""
def column_sum(text, col):
    rows = [r.split(",") for r in text.strip().splitlines()]
    i = rows[0].index(col)
    return sum(int(r[i]) for r in rows[2:])
""", """
def column_sum(text, col):
    rows = [r.split(",") for r in text.strip().splitlines()]
    i = rows[0].index(col)
    return sum(int(r[i]) for r in rows[1:])
""", """
from csvsum import column_sum
assert column_sum("a,b\\n1,2\\n3,4", "b") == 6
""", """
from csvsum import column_sum
assert column_sum("x\\n5", "x") == 5
""")

task("retry-01", "retry.py", "retry.py 的 retry(fn, times=3) 只调用了 fn 两次。它应当最多调用 times 次，成功即返回。请修复。",
"""
def retry(fn, times=3):
    for i in range(times - 1):
        try:
            return fn()
        except Exception:
            if i == times - 2:
                raise
""", """
def retry(fn, times=3):
    for i in range(times):
        try:
            return fn()
        except Exception:
            if i == times - 1:
                raise
""", """
from retry import retry
calls = []
def flaky():
    calls.append(1)
    if len(calls) < 3:
        raise RuntimeError("not yet")
    return "ok"
assert retry(flaky, times=3) == "ok"
""", """
from retry import retry
assert retry(lambda: 1, times=1) == 1
""")

ENGLISH = {
    "date-01": "parse_date(\"2024-02-30\") in dates.py should raise ValueError, but it returns March 1. Please fix it.",
    "stats-01": "median([1, 2, 3, 4]) in stats.py returns 3 and should return 2.5. Please fix the median for an even number of elements.",
    "slug-01": "slugify(\"Hello,  World!\") in slug.py returns hello--world. Consecutive hyphens should be merged into one: hello-world. Please fix it.",
    "chunk-01": "chunk([1, 2, 3, 4, 5], 2) in chunks.py drops the elements of the last, incomplete group and should return [[1, 2], [3, 4], [5]]. Please fix it.",
    "leap-01": "is_leap(1900) in cal.py returns True, but 1900 is not a leap year. Please fix it by the rules of the Gregorian calendar.",
    "words-01": "word_count(\"a  b\") in words.py returns 3 and should return 2; an empty string should return 0. Please fix it.",
    "merge-01": "merge([(1, 3), (3, 5)]) in intervals.py does not merge intervals that touch at their ends and should return [(1, 5)]. Please fix it.",
    "temp-01": "c_to_f(37.5) in temp.py returns 99.0 and should return 99.5. Please fix it.",
    "dedupe-01": "dedupe([3, 1, 3, 2, 1]) in dedupe.py changes the order. It should return [3, 1, 2], in the order of first appearance. Please fix it.",
    "dur-01": "parse_duration(\"1h30m\") in duration.py returns 3600: it leaves out the minutes. It should return 5400 seconds. Please fix it.",
    "roman-01": "to_roman(4) in roman.py returns IIII and should return IV; 1994 should give MCMXCIV. Please fix it.",
    "div-01": "safe_divide(1, 0) in safe.py returns 0, so the caller cannot tell \"the result is 0\" from \"the divisor is 0\". It should return None when the divisor is 0. Please fix it.",
    "page-01": "Page numbers in paginate.py start at 1, but paginate(list(range(10)), 1, 3) returns the second page, [3, 4, 5], and should return [0, 1, 2]. Please fix it.",
    "phone-01": "normalize(\"+49 30 1234\") in phone.py returns 49301234: it loses the plus sign before the country code. It should return +49301234. Please fix it.",
    "flat-01": "flatten([1, [2, [3, [4]]]]) in flatten.py flattens only one level and should return [1, 2, 3, 4]. Please fix it.",
    "title-01": "title_case(\"don't stop\") in titles.py returns Don'T Stop and should return Don't Stop. Please fix it.",
    "search-01": "binary_search([1, 3, 5, 7], 7) in search.py returns -1: it does not find the last element. Please fix it.",
    "trunc-01": "truncate(\"abc\", 5) in truncate.py returns abc…, but a string that is not too long should get no ellipsis. Please fix it.",
    "csv-01": "column_sum in csvsum.py also skips the first row of data as if it were the header: for \"a,b\\n1,2\\n3,4\" the sum of column b should be 6, and it is now 4. Please fix it.",
    "retry-01": "retry(fn, times=3) in retry.py calls fn only twice. It should make at most `times` calls and return as soon as one succeeds. Please fix it.",
}
MESSAGES = {"2024-02-30 没有报错": "2024-02-30 raised no error"}

assert len(T) == 20, len(T)
assert list(ENGLISH) == [t["id"] for t in T]


def write(out, instructions, broken, kept, messages):
    with open(out / "tasks.jsonl", "w") as f:
        for t in T:
            f.write(json.dumps({"id": t["id"], "input": instructions[t["id"]], "files": {t["file"]: t["buggy"]}}, ensure_ascii=False) + "\n")
    for t in T:
        # 保持通过的部分若重复了由失败变为通过部分的 import，去掉重复的那一行
        f2p_lines = set(t["f2p"].splitlines())
        p2p = "\n".join(l for l in t["p2p"].splitlines() if not (l.startswith(("from ", "import ")) and l in f2p_lines))
        f2p = t["f2p"]
        for zh, en in messages.items():
            f2p = f2p.replace(zh, en)
        (out / "checks" / f"{t['id']}.py").write_text(
            f"import sys\nsys.path.insert(0, \".\")\n\n# {broken}\n" + f2p + f"\n\n# {kept}\n" + p2p + "\n")


write(out, {t["id"]: t["instr"] for t in T}, "缺陷已修复（由失败变为通过）", "原有行为没有被破坏（保持通过）", {})
write(out / "en", ENGLISH, "The defect is fixed (fail-to-pass)", "The existing behavior is not broken (pass-to-pass)", MESSAGES)
for t in T:
    (out / "reference" / f"{t['id']}.py").write_text(t["fixed"])
print("ok", len(T))
