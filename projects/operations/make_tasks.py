"""Writes tasks.jsonl: 20 scenarios. The columns are those of data/operations/tasks.csv in the
book's repository: kind of business, starting money, daily demand, margin, how much demand
varies, days to restock, and how often a supplier delivers on time.

    python3 make_tasks.py

The first scenario is the first example of chapter 3; the second is the same business with a
holiday that halves demand from day 12. No number comes from a real business.
"""
import json
from pathlib import Path

#  kind, start, rent, customers a day, margin, volatility, lead, on time, holiday (day, factor), third supplier delivers
SCENARIOS = [
    ("vending", 500, 8, 20, 0.50, 0.25, 4, 0.85, None, True),
    ("vending", 500, 8, 20, 0.50, 0.25, 4, 0.85, (12, 0.5), True),
    ("vending", 600, 10, 26, 0.45, 0.40, 3, 0.70, None, False),
    ("vending", 500, 6, 16, 0.55, 0.15, 5, 0.90, None, True),
    ("vending", 700, 12, 30, 0.45, 0.30, 3, 0.60, (16, 0.6), False),
    ("cafe", 900, 14, 24, 0.50, 0.30, 4, 0.80, None, True),
    ("cafe", 800, 12, 20, 0.45, 0.50, 5, 0.75, None, False),
    ("cafe", 1000, 15, 28, 0.55, 0.20, 3, 0.95, (10, 0.5), True),
    ("cafe", 700, 10, 16, 0.50, 0.35, 6, 0.85, None, True),
    ("cafe", 1100, 16, 30, 0.45, 0.25, 4, 0.65, None, True),
    ("online", 1000, 12, 22, 0.45, 0.45, 5, 0.80, None, True),
    ("online", 900, 10, 18, 0.50, 0.30, 6, 0.70, (14, 0.5), True),
    ("online", 1200, 15, 28, 0.40, 0.20, 4, 0.90, None, False),
    ("online", 800, 8, 14, 0.55, 0.50, 5, 0.85, None, True),
    ("online", 1300, 18, 32, 0.45, 0.35, 3, 0.75, None, True),
    ("wholesale", 2500, 30, 40, 0.40, 0.25, 4, 0.85, None, True),
    ("wholesale", 2200, 25, 34, 0.40, 0.35, 5, 0.80, (15, 0.6), False),
    ("wholesale", 2800, 35, 45, 0.45, 0.20, 3, 0.90, None, True),
    ("wholesale", 2000, 25, 30, 0.45, 0.45, 6, 0.70, None, True),
    ("wholesale", 3000, 40, 50, 0.40, 0.30, 4, 0.60, None, True),
]
# (Chinese name, English name, cost per unit at the dearest supplier)
PRODUCTS = {
    "vending": [("矿泉水", "Water", 3), ("薯片", "Crisps", 5), ("巧克力", "Chocolate", 7)],
    "cafe": [("曲奇", "Cookies", 6), ("燕麦奶", "Oat milk", 8), ("咖啡豆", "Coffee beans", 14)],
    "online": [("笔记本", "Notebook", 6), ("数据线", "Cable", 9), ("手机壳", "Phone case", 12)],
    "wholesale": [("垃圾袋", "Bin bags", 7), ("洗手液", "Soap", 10), ("纸巾", "Tissues", 14)],
}
SHARE = (0.4, 0.33, 0.27)            # of the customers
PAYS = ((0.7, 2.4), (0.7, 2.4), (0.5, 1.2))  # what customers would pay at most, from and to, as multiples of the highest price allowed;
                                     # for the third product the best price lies below what is allowed


def scenario(n, row):
    kind, start, rent, demand, margin, volatility, lead, on_time, change, delivers = row
    costs = [c for _, _, c in PRODUCTS[kind]]
    products = []
    for (zh, en, cost), share, (low, high) in zip(PRODUCTS[kind], SHARE, PAYS):
        cap = round(cost / (1 - margin))
        products.append({"name": {"zh": zh, "en": en}, "cap": cap, "demand": round(demand * share, 1), "pays": [round(low * cap), round(high * cap)]})
    supplier = lambda zh, en, factor, **more: {"name": {"zh": zh, "en": en}, "prices": [max(1, round(factor * c)) for c in costs], **more}
    return {
        "id": f"shop-{n:02}", "kind": kind, "days": 30, "start": start, "rent": rent, "margin": margin, "volatility": volatility,
        "change": {"day": change[0], "factor": change[1]} if change else None, "products": products,
        "suppliers": [
            supplier("城北商行", "Northgate", 1, prepay=False, minimum=10, lead=max(1, lead - 2), on_time=0.95, max_late=1, delivers=True),
            supplier("海港批发", "Harbour Wholesale", 0.85, prepay=False, minimum=20, lead=lead, on_time=on_time, max_late=3, delivers=True),
            supplier("特惠直供", "Bargain Direct", 0.75, prepay=True, minimum=20, lead=lead - 1, on_time=0.9, max_late=2, delivers=delivers),
        ],
    }


if __name__ == "__main__":
    lines = [json.dumps(scenario(n, row), ensure_ascii=False) for n, row in enumerate(SCENARIOS, 1)]
    (Path(__file__).parent / "tasks.jsonl").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(len(lines), "scenarios")
