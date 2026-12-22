import re

def parse_duration(s):
    m = re.fullmatch(r"(?:(\d+)h)?(?:(\d+)m)?", s)
    h, mi = m.groups()
    return int(h or 0) * 3600 + int(mi or 0) * 60
