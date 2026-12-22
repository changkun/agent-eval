from datetime import date

def parse_date(s):
    y, m, d = (int(x) for x in s.split("-"))
    return date(y, m, d)
