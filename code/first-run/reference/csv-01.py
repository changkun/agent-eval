def column_sum(text, col):
    rows = [r.split(",") for r in text.strip().splitlines()]
    i = rows[0].index(col)
    return sum(int(r[i]) for r in rows[1:])
