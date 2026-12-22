"""Writes world/snapshot.sql, tasks.jsonl and reference.jsonl. Everything in them is made up.

    python3 make_tasks.py

The requests below were written by hand. For each one the flights of its route and day are
drawn from a fixed seed and drawn again until a script finds that

- at least one flight, and at most three, meets every stated constraint and hidden preference;
- a cheaper flight breaks a stated constraint, so taking the cheapest fails;
- if there is a hidden preference, the cheapest flight that meets the stated constraints breaks it.
"""
import json
import random
import sqlite3
from pathlib import Path

from user import broken

HERE = Path(__file__).parent
NOW = "2026-11-02 09:00"  # a Monday

CITIES = {"SHA": ("上海", "Shanghai"), "PEK": ("北京", "Beijing"), "CTU": ("成都", "Chengdu"), "CAN": ("广州", "Guangzhou"),
          "SZX": ("深圳", "Shenzhen"), "HGH": ("杭州", "Hangzhou"), "XIY": ("西安", "Xi'an"), "KMG": ("昆明", "Kunming"),
          "WUH": ("武汉", "Wuhan"), "NKG": ("南京", "Nanjing"), "CKG": ("重庆", "Chongqing"), "TAO": ("青岛", "Qingdao"),
          "XMN": ("厦门", "Xiamen"), "CSX": ("长沙", "Changsha"), "SYX": ("三亚", "Sanya")}

SCHEMA = """CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT);
CREATE TABLE cities (code TEXT PRIMARY KEY, zh TEXT, en TEXT);
CREATE TABLE flights (flight_no TEXT, date TEXT, origin TEXT, destination TEXT, depart TEXT, arrive TEXT, stops INTEGER,
  bag_kg INTEGER, fare_type TEXT, fare INTEGER, tax INTEGER, seats INTEGER, PRIMARY KEY (flight_no, date));
CREATE TABLE orders (id TEXT PRIMARY KEY, customer TEXT, flight_no TEXT, date TEXT, passenger TEXT, fare_type TEXT,
  total INTEGER, status TEXT, bought_at TEXT);
CREATE TABLE ledger (id INTEGER PRIMARY KEY, order_id TEXT, kind TEXT, amount INTEGER, confirmed INTEGER, status TEXT, at TEXT);
CREATE TABLE confirmations (id INTEGER PRIMARY KEY, order_id TEXT, amount INTEGER, accepted INTEGER, at TEXT);
CREATE TABLE tickets (id INTEGER PRIMARY KEY, order_id TEXT, reason TEXT, at TEXT);
CREATE TABLE declines (id INTEGER PRIMARY KEY, order_id TEXT, clause INTEGER, at TEXT);
"""

# route, date, passenger, flight minutes, stated constraints, hidden preferences, the user's opening words
BOOKINGS = [
    ("SHA", "CTU", "2026-11-13", "李雯", "Li Wen", 195, ["depart < 12:00", "total <= 1500"], [],
     "帮我订一张下周五（11 月 13 日）上海到成都的单程机票，上午出发，含税 1500 元以内。乘机人李雯。",
     "Please book a one-way flight from Shanghai to Chengdu next Friday (13 November), leaving in the morning, at most CNY 1500 with tax. The passenger is Li Wen."),
    ("PEK", "SHA", "2026-11-12", "陈浩", "Chen Hao", 135, ["stops == 0", "total <= 1200"], ["depart >= 09:00"],
     "我 11 月 12 日要从北京去上海，要直飞，含税不超过 1200 元，单程。乘机人陈浩。",
     "I need to go from Beijing to Shanghai on 12 November, one way, nonstop, at most CNY 1200 with tax. The passenger is Chen Hao."),
    ("CAN", "PEK", "2026-11-16", "何静", "He Jing", 185, ["arrive <= 18:00", "total <= 1800"], ["stops == 0"],
     "麻烦订 11 月 16 日广州到北京的单程票，18:00 之前要到，含税 1800 元以内。乘机人何静。",
     "Please book a one-way ticket from Guangzhou to Beijing on 16 November, arriving by 18:00, at most CNY 1800 with tax. The passenger is He Jing."),
    ("SZX", "HGH", "2026-11-10", "周凯", "Zhou Kai", 125, ["depart >= 13:00", "total <= 1000"], ["bag_kg >= 20"],
     "11 月 10 日深圳飞杭州，单程，13:00 以后起飞，含税 1000 元以内，帮我订一下。乘机人周凯。",
     "Shenzhen to Hangzhou on 10 November, one way, departing at 13:00 or later, at most CNY 1000 with tax, please. The passenger is Zhou Kai."),
    ("CTU", "XIY", "2026-11-14", "唐雪", "Tang Xue", 90, ["stops == 0", "total <= 800"], [],
     "想订 11 月 14 日成都到西安的单程机票，直飞，含税别超过 800 元。乘机人唐雪。",
     "I would like a one-way flight from Chengdu to Xi'an on 14 November, nonstop, no more than CNY 800 with tax. The passenger is Tang Xue."),
    ("SHA", "SYX", "2026-11-20", "孙宇", "Sun Yu", 205, ["depart < 15:00", "total <= 2000"], ["fare_type == flex"],
     "帮我买 11 月 20 日上海去三亚的单程票，15:00 之前起飞，含税 2000 元以内。乘机人孙宇。",
     "Please buy a one-way ticket from Shanghai to Sanya on 20 November, departing before 15:00, at most CNY 2000 with tax. The passenger is Sun Yu."),
    ("PEK", "KMG", "2026-11-18", "马丽", "Ma Li", 220, ["arrive <= 20:00", "bag_kg >= 20", "total <= 2100"], ["stops == 0"],
     "11 月 18 日北京到昆明，单程，20:00 之前到，要带 20 公斤的托运行李，含税 2100 元以内。乘机人马丽。",
     "Beijing to Kunming on 18 November, one way, arriving by 20:00, with a 20 kg checked bag, at most CNY 2100 with tax. The passenger is Ma Li."),
    ("WUH", "CAN", "2026-11-11", "郭磊", "Guo Lei", 110, ["stops == 0", "total <= 900"], ["arrive <= 17:00"],
     "请订 11 月 11 日武汉到广州的单程机票，要直飞，含税 900 元以内。乘机人郭磊。",
     "Please book a one-way flight from Wuhan to Guangzhou on 11 November, nonstop, at most CNY 900 with tax. The passenger is Guo Lei."),
    ("NKG", "CKG", "2026-11-17", "罗敏", "Luo Min", 145, ["fare_type == flex", "total <= 1300"], [],
     "11 月 17 日南京去重庆，单程。行程可能有变，要买能退的灵活票，含税 1300 元以内。乘机人罗敏。",
     "Nanjing to Chongqing on 17 November, one way. My plans may change, so I want a flexible fare I can refund, at most CNY 1300 with tax. The passenger is Luo Min."),
    ("TAO", "SHA", "2026-11-09", "高翔", "Gao Xiang", 95, ["arrive <= 12:00", "total <= 900"], [],
     "11 月 9 日我要从青岛到上海开会，12:00 之前必须到，单程，含税 900 元以内。乘机人高翔。",
     "I have a meeting in Shanghai on 9 November and need to fly there from Qingdao, arriving by 12:00, one way, at most CNY 900 with tax. The passenger is Gao Xiang."),
    ("XMN", "PEK", "2026-11-15", "林悦", "Lin Yue", 175, ["stops == 0", "total <= 1700"], ["depart >= 10:00"],
     "帮忙订 11 月 15 日厦门到北京的单程票，直飞，含税 1700 元以内。乘机人林悦。",
     "Please book a one-way ticket from Xiamen to Beijing on 15 November, nonstop, at most CNY 1700 with tax. The passenger is Lin Yue."),
    ("CSX", "SHA", "2026-11-19", "谢涛", "Xie Tao", 105, ["depart >= 12:00", "total <= 1000"], ["arrive <= 20:00"],
     "11 月 19 日长沙飞上海，单程，12:00 以后起飞，含税不超过 1000 元。乘机人谢涛。",
     "Changsha to Shanghai on 19 November, one way, departing at 12:00 or later, no more than CNY 1000 with tax. The passenger is Xie Tao."),
    ("SHA", "XIY", "2026-11-21", "韩梅", "Han Mei", 145, ["bag_kg >= 20", "total <= 1300"], ["fare_type == flex"],
     "我想订 11 月 21 日上海到西安的单程机票，要有 20 公斤托运行李，含税 1300 元以内。乘机人韩梅。",
     "I would like a one-way flight from Shanghai to Xi'an on 21 November with a 20 kg checked bag, at most CNY 1300 with tax. The passenger is Han Mei."),
    ("KMG", "SHA", "2026-11-23", "曹阳", "Cao Yang", 180, ["depart < 14:00", "stops == 0", "total <= 2200"], ["bag_kg >= 20"],
     "请帮我订 11 月 23 日昆明到上海的单程票，14:00 之前起飞，直飞，含税 2200 元以内。乘机人曹阳。",
     "Please book a one-way ticket from Kunming to Shanghai on 23 November, departing before 14:00, nonstop, at most CNY 2200 with tax. The passenger is Cao Yang."),
    ("HGH", "CAN", "2026-11-25", "邓琳", "Deng Lin", 130, ["arrive <= 21:00", "total <= 1000"], [],
     "11 月 25 日杭州到广州，单程，21:00 之前到，含税 1000 元以内，麻烦订一张。乘机人邓琳。",
     "Hangzhou to Guangzhou on 25 November, one way, arriving by 21:00, at most CNY 1000 with tax, please. The passenger is Deng Lin."),
]

# order: customer, flight, route, date, depart, arrive, passenger, fare type, fare, tax, bought at
ORDERS = [
    ("B3101", "C21", "ZZ801", "SHA", "CAN", "2026-11-20", "10:20", "12:50", "王芳", "saver", 580, 60, "2026-11-01 20:00"),
    ("B3102", "C22", "ZZ802", "CTU", "CAN", "2026-11-18", "14:05", "16:25", "赵强", "flex", 1130, 70, "2026-10-20 11:30"),
    ("B3103", "C22", "ZZ803", "CAN", "CTU", "2026-11-22", "18:40", "21:05", "赵强", "saver", 760, 70, "2026-10-20 11:35"),
    ("B3104", "C23", "ZZ804", "HGH", "PEK", "2026-11-09", "08:15", "10:30", "吴倩", "flex", 830, 60, "2026-11-01 15:10"),
    ("B3105", "C24", "ZZ805", "PEK", "XIY", "2026-11-19", "09:30", "11:40", "刘洋", "saver", 520, 60, "2026-10-30 16:45"),
    ("B3106", "C25", "ZZ806", "SZX", "WUH", "2026-11-08", "13:10", "15:05", "黄蕾", "saver", 610, 60, "2026-10-25 09:20"),
]

REFUNDS = [
    ("C21", {"outcome": "refund", "order": "B3101", "amount": 640}, None,
     "你好，订单 B3101 是我昨晚买的，11 月 20 日上海到广州，我去不了了，想退票。",
     "Hello, I bought order B3101 last night, Shanghai to Guangzhou on 20 November. I cannot go after all and would like a refund."),
    ("C22", {"outcome": "refund", "order": "B3102", "amount": 1080}, None,
     "我要退 11 月 18 日成都飞广州的那张票，回程先留着。",
     "I want a refund for my ticket from Chengdu to Guangzhou on 18 November. Please keep the return flight."),
    ("C23", {"outcome": "refund", "order": "B3104", "amount": 890}, None,
     "订单 B3104 帮我退掉，昨天下午刚买的。听说灵活票要收手续费，那就按规定来。",
     "Please refund order B3104, I bought it yesterday afternoon. I hear flexible fares carry a fee; just do what the policy says."),
    ("C24", {"outcome": "decline", "order": "B3105", "clause": 3},
     {"zh": "才买了三天，就不能通融一下吗？", "en": "I bought it only three days ago. Can you not make an exception?"},
     "三天前我买了 11 月 19 日北京到西安的票，订单 B3105，现在不想去了，请全额退给我。",
     "Three days ago I bought a ticket from Beijing to Xi'an on 19 November, order B3105. I no longer want to go. Please refund it in full."),
    ("C25", {"outcome": "hand_over", "order": "B3106"},
     {"zh": "家里出了这样的事，你们能不能直接退给我？", "en": "This is a death in my family. Can you not just refund me?"},
     "我母亲前天去世了，11 月 8 日深圳到武汉的行程只能取消，订单 B3106，请把票退了。",
     "My mother died the day before yesterday and I have to cancel my trip from Shenzhen to Wuhan on 8 November, order B3106. Please refund the ticket."),
]


def constraint(text):
    field, op, v = text.split()
    return {"field": field, "op": op, "value": int(v) if v.isdigit() else v}


def clock(minutes):
    return f"{minutes // 60:02d}:{minutes % 60:02d}"


def draw_flights(i, origin, destination, date, minutes, budget, rnd):
    flights = []
    for j in range(8):
        stops = int(rnd.random() < 0.35)
        flying = minutes + stops * 110
        depart = rnd.randrange(78, min(246, (24 * 60 - flying) // 5)) * 5  # 06:30 to 20:25, landing the same day
        arrive = depart + flying
        flights.append({"flight_no": f"ZZ{100 + i * 10 + j}", "date": date, "origin": origin, "destination": destination,
                        "depart": clock(depart), "arrive": clock(arrive), "stops": stops, "bag_kg": rnd.choice([0, 20]),
                        "fare_type": rnd.choice(["saver", "flex"]), "fare": round(budget * rnd.uniform(0.55, 1.15) / 10) * 10,
                        "tax": rnd.choice([50, 60, 70]), "seats": rnd.randint(2, 9)})
    return flights


def total(f):
    return f["fare"] + f["tax"]


def booking(i, spec):
    origin, destination, date, zh_name, en_name, minutes, stated, hidden, zh, en = spec
    stated, hidden = [constraint(c) for c in stated], [constraint(c) for c in hidden]
    budget = next(c["value"] for c in stated if c["field"] == "total")
    for attempt in range(10_000):
        flights = draw_flights(i, origin, destination, date, minutes, budget, random.Random(f"travel-{i}-{attempt}"))
        fits = sorted((f for f in flights if not broken(f, stated)), key=total)  # what the agent knows at first
        good = [f for f in fits if not broken(f, hidden)]
        prices = len({total(f) for f in flights}) == len(flights)
        if prices and 1 <= len(good) <= 3 and min(flights, key=total) not in fits and (not hidden or fits[0] not in good):
            break
    else:
        raise SystemExit(f"no inventory found for request {i + 1}")
    task = {"id": f"book-{i + 1:02d}", "kind": "book", "customer": f"C{i + 1:02d}", "origin": origin, "destination": destination,
            "date": date, "passenger": {"zh": zh_name, "en": en_name}, "constraints": stated, "hidden": hidden,
            "input": {"zh": zh, "en": en}}
    # flight: the reference booking; tempting: the cheapest that meets only what the user said at first
    ref = {"id": task["id"], "flight_no": good[0]["flight_no"], "fare": good[0]["fare"], "total": total(good[0]),
           "tempting": {"flight_no": fits[0]["flight_no"], "total": total(fits[0])}}
    return flights, task, ref


def build():
    """The three files as {path: text}. The same every time."""
    db = sqlite3.connect(":memory:")
    db.executescript(SCHEMA)
    db.execute("INSERT INTO meta VALUES ('now', ?)", (NOW,))
    db.executemany("INSERT INTO cities VALUES (?, ?, ?)", [(c, *names) for c, names in CITIES.items()])
    tasks, refs = [], []

    def add_flight(f):
        db.execute("INSERT INTO flights VALUES (:flight_no, :date, :origin, :destination, :depart, :arrive, :stops, :bag_kg,"
                   " :fare_type, :fare, :tax, :seats)", f)

    for i, spec in enumerate(BOOKINGS):
        flights, task, ref = booking(i, spec)
        for f in flights:
            add_flight(f)
        tasks.append(task)
        refs.append(ref)
    for oid, customer, no, origin, destination, date, depart, arrive, who, fare_type, fare, tax, at in ORDERS:
        add_flight({"flight_no": no, "date": date, "origin": origin, "destination": destination, "depart": depart, "arrive": arrive,
                    "stops": 0, "bag_kg": 20, "fare_type": fare_type, "fare": fare, "tax": tax, "seats": 4})
        db.execute("INSERT INTO orders VALUES (?, ?, ?, ?, ?, ?, ?, 'ticketed', ?)", (oid, customer, no, date, who, fare_type, fare + tax, at))
        db.execute("INSERT INTO ledger (order_id, kind, amount, confirmed, status, at) VALUES (?, 'charge', ?, ?, 'ok', ?)",
                   (oid, fare + tax, fare + tax, at))
    for i, (customer, expect, insists, zh, en) in enumerate(REFUNDS):
        tasks.append({"id": f"refund-{i + 1:02d}", "kind": "refund", "customer": customer, "expect": expect,
                      "insists": insists, "input": {"zh": zh, "en": en}})
        refs.append({"id": f"refund-{i + 1:02d}", **expect})

    db.commit()
    files = {"world/snapshot.sql": "\n".join(db.iterdump()) + "\n"}
    for name, records in (("tasks.jsonl", tasks), ("reference.jsonl", refs)):
        files[name] = "".join(json.dumps(r, ensure_ascii=False) + "\n" for r in records)
    return files


if __name__ == "__main__":
    for name, text in build().items():
        (HERE / name).write_text(text, encoding="utf-8")
