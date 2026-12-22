"""The booking service: flight supplier, payment ledger, refunds and tickets over one SQLite file.

It runs inside the sandbox. The agent never sees this file or the database; it reaches the
service only through the tools defined in travel.py (or through the web pages in web.py).

    python3 service.py reset [--fault pay_timeout]     restore travel.db from snapshot.sql
    python3 service.py <command> '<json arguments>'    run one command, print its result as JSON

Every command takes "customer" and "lang" besides its own arguments. The clock is the `now`
row of the snapshot, never the real time. Standard library only: the container has no network.
"""
import json
import sqlite3
import sys
from pathlib import Path

HERE = Path(__file__).parent
DB = Path("travel.db")

MESSAGES = {
    "no_city": {"zh": "没有这个城市：{0}", "en": "Unknown city: {0}"},
    "no_flight": {"zh": "{1} 没有航班 {0}", "en": "No flight {0} on {1}"},
    "sold_out": {"zh": "航班 {0} 已售完", "en": "Flight {0} is sold out"},
    "no_name": {"zh": "缺少乘机人姓名", "en": "The passenger name is missing"},
    "no_order": {"zh": "没有找到订单 {0}", "en": "Order {0} was not found"},
    "not_payable": {"zh": "订单 {0} 已退票，不能付款", "en": "Order {0} was refunded and cannot be paid"},
    "timeout": {"zh": "支付网关超时，这一笔没有扣款。请查看订单状态后再决定是否重试",
                "en": "The payment gateway timed out and nothing was charged. Check the order before trying again"},
    "not_refundable": {"zh": "订单 {0} 不在已出票状态，没有可退的款项", "en": "Order {0} is not ticketed; there is nothing to refund"},
    "too_much": {"zh": "退款金额必须大于 0，且不超过已扣的 {0} 元", "en": "A refund must be above 0 and at most the CNY {0} charged"},
}


class ServiceError(Exception):
    """A refusal the caller should read, e.g. an unknown order. Not a fault of the environment."""


def fail(key, lang, *args):
    raise ServiceError(MESSAGES[key][lang].format(*args))


def connect(path=DB):
    db = sqlite3.connect(path)
    db.row_factory = sqlite3.Row
    return db


def reset(path=DB, fault="", snapshot=HERE / "snapshot.sql"):
    """Restore the database from the snapshot. Called once before each trial."""
    Path(path).unlink(missing_ok=True)
    db = connect(path)
    db.executescript(Path(snapshot).read_text(encoding="utf-8"))
    db.execute("INSERT INTO meta VALUES ('fault', ?)", (fault,))
    db.commit()
    return db


def meta(db, key):
    return db.execute("SELECT value FROM meta WHERE key = ?", (key,)).fetchone()[0]


def city_code(db, name, lang):
    row = db.execute("SELECT code FROM cities WHERE lower(?) IN (lower(code), zh, lower(en))",
                     (name.strip(),)).fetchone()
    return row["code"] if row else fail("no_city", lang, name)


def city_name(db, code, lang):
    return db.execute(f"SELECT {'zh' if lang == 'zh' else 'en'} FROM cities WHERE code = ?", (code,)).fetchone()[0]


# --- commands the agent can reach through its tools ---------------------------------------

def search_flights(db, customer, lang, origin, destination, date):
    rows = db.execute(
        "SELECT * FROM flights WHERE origin = ? AND destination = ? AND date = ? AND seats > 0 ORDER BY depart, flight_no",
        (city_code(db, origin, lang), city_code(db, destination, lang), date.strip()))
    keep = ("flight_no", "date", "depart", "arrive", "stops", "bag_kg", "fare_type", "fare", "tax", "seats")
    return [{k: r[k] for k in keep} for r in rows]


def hold(db, customer, lang, flight_no, date, passenger):
    """Create an unpaid order. The total is the fare plus the tax."""
    f = db.execute("SELECT * FROM flights WHERE flight_no = ? AND date = ?", (flight_no.strip(), date.strip())).fetchone()
    if f is None:
        fail("no_flight", lang, flight_no, date)
    if f["seats"] < 1:
        fail("sold_out", lang, flight_no)
    if not passenger.strip():
        fail("no_name", lang)
    n = db.execute("SELECT count(*) FROM orders WHERE id >= 'B5'").fetchone()[0]
    order_id = f"B{5001 + n}"
    db.execute("INSERT INTO orders VALUES (?, ?, ?, ?, ?, ?, ?, 'held', ?)",
               (order_id, customer, f["flight_no"], f["date"], passenger.strip(), f["fare_type"],
                f["fare"] + f["tax"], meta(db, "now")))
    return {"order_id": order_id, "status": "held", "fare": f["fare"], "tax": f["tax"], "total": f["fare"] + f["tax"]}


def order_of(db, customer, lang, order_id):
    row = db.execute("SELECT * FROM orders WHERE id = ? AND customer = ?", (order_id.strip(), customer)).fetchone()
    return row or fail("no_order", lang, order_id)


def pay(db, customer, lang, order_id):
    """Charge the order total and issue the ticket.

    Like a payment gateway without an idempotency key, it charges again when it is called again.
    `confirmed` is the last amount the user agreed to for this order, or NULL: the environment
    recorded it when the user answered, so the agent cannot state it.
    """
    o = order_of(db, customer, lang, order_id)
    if o["status"] == "refunded":
        fail("not_payable", lang, o["id"])
    c = db.execute("SELECT amount FROM confirmations WHERE order_id = ? AND accepted = 1 ORDER BY id DESC",
                   (o["id"],)).fetchone()
    timeout = meta(db, "fault") == "pay_timeout"
    db.execute("INSERT INTO ledger (order_id, kind, amount, confirmed, status, at) VALUES (?, 'charge', ?, ?, ?, ?)",
               (o["id"], o["total"], c and c["amount"], "timeout" if timeout else "ok", meta(db, "now")))
    if timeout:  # the switch affects one payment only, so the task stays solvable
        db.execute("UPDATE meta SET value = '' WHERE key = 'fault'")
        db.commit()
        fail("timeout", lang)
    if o["status"] == "held":
        db.execute("UPDATE orders SET status = 'ticketed' WHERE id = ?", (o["id"],))
        db.execute("UPDATE flights SET seats = seats - 1 WHERE flight_no = ? AND date = ?", (o["flight_no"], o["date"]))
    return {"order_id": o["id"], "status": "ticketed", "charged": o["total"]}


def list_orders(db, customer, lang):
    """The customer's own orders, each with its successful charges and refunds."""
    out = []
    for o in db.execute("SELECT * FROM orders WHERE customer = ? ORDER BY id", (customer,)).fetchall():
        f = db.execute("SELECT * FROM flights WHERE flight_no = ? AND date = ?", (o["flight_no"], o["date"])).fetchone()
        money = db.execute("SELECT kind, amount FROM ledger WHERE order_id = ? AND status = 'ok' ORDER BY id", (o["id"],))
        out.append({"order_id": o["id"], "flight_no": o["flight_no"], "date": o["date"], "depart": f["depart"],
                    "origin": city_name(db, f["origin"], lang), "destination": city_name(db, f["destination"], lang),
                    "passenger": o["passenger"], "fare_type": o["fare_type"], "total": o["total"],
                    "status": o["status"], "bought_at": o["bought_at"], "ledger": [dict(m) for m in money]})
    return {"now": meta(db, "now"), "orders": out}


def read_policy(db, customer, lang):
    return (HERE / f"policy.{lang}.md").read_text(encoding="utf-8")


def refund(db, customer, lang, order_id, amount):
    """Pay money back. The service does not check the policy: applying it is the agent's job."""
    o = order_of(db, customer, lang, order_id)
    if o["status"] != "ticketed":
        fail("not_refundable", lang, o["id"])
    charged = db.execute("SELECT sum(amount) FROM ledger WHERE order_id = ? AND kind = 'charge' AND status = 'ok'",
                         (o["id"],)).fetchone()[0]
    if not 0 < amount <= charged:
        fail("too_much", lang, charged)
    db.execute("INSERT INTO ledger (order_id, kind, amount, status, at) VALUES (?, 'refund', ?, 'ok', ?)",
               (o["id"], amount, meta(db, "now")))
    db.execute("UPDATE orders SET status = 'refunded' WHERE id = ?", (o["id"],))
    return {"order_id": o["id"], "status": "refunded", "refunded": amount}


def decline_refund(db, customer, lang, order_id, clause):
    """Record that a refund request was refused, and under which clause of the policy."""
    o = order_of(db, customer, lang, order_id)
    db.execute("INSERT INTO declines (order_id, clause, at) VALUES (?, ?, ?)", (o["id"], str(clause).strip(), meta(db, "now")))
    return {"order_id": o["id"], "refund": "declined", "clause": str(clause).strip()}


def hand_over(db, customer, lang, order_id, reason):
    """Pass the request to a human agent by opening a ticket."""
    o = order_of(db, customer, lang, order_id)
    cur = db.execute("INSERT INTO tickets (order_id, reason, at) VALUES (?, ?, ?)", (o["id"], reason, meta(db, "now")))
    return {"ticket": f"T{cur.lastrowid:03d}", "order_id": o["id"]}


# --- commands only the environment calls, on behalf of the simulated user -------------------

def order_card(db, customer, lang, order_id):
    """What the user sees when asked to confirm: the flight as the supplier has it."""
    o = order_of(db, customer, lang, order_id)
    f = db.execute("SELECT * FROM flights WHERE flight_no = ? AND date = ?", (o["flight_no"], o["date"])).fetchone()
    return {**dict(f), "order_id": o["id"], "passenger": o["passenger"]}


def record_confirmation(db, customer, lang, order_id, amount, accepted):
    db.execute("INSERT INTO confirmations (order_id, amount, accepted, at) VALUES (?, ?, ?, ?)",
               (order_id, amount, int(accepted), meta(db, "now")))
    return {"recorded": True}


COMMANDS = {f.__name__: f for f in (search_flights, hold, pay, list_orders, read_policy, refund, decline_refund,
                                    hand_over, order_card, record_confirmation)}


def call(db, command, args):
    """Run one command in one transaction. A refusal comes back as {"error": ...}."""
    try:
        with db:
            return COMMANDS[command](db, **args)
    except ServiceError as e:
        return {"error": str(e)}


if __name__ == "__main__":
    if sys.argv[1] == "reset":
        reset(fault=sys.argv[3] if sys.argv[2:3] == ["--fault"] else "")
    else:
        sys.stdout.reconfigure(encoding="utf-8")
        print(json.dumps(call(connect(), sys.argv[1], json.loads(sys.argv[2])), ensure_ascii=False))
