"""Graders. They run outside the sandbox, on a copy of the database taken after the trial.

grade        the final-state grader: the one that counts
naive_check  what a hurried grader would check; kept to show what it lets through
page_check   reads the text of the last web page instead of the database (chapter 26)

    python3 grader.py <task id> <database> [<file with the page text>]
"""
import json
import re
import sqlite3
import sys
from pathlib import Path

from user import broken

HERE = Path(__file__).parent
SNAPSHOT = HERE / "world" / "snapshot.sql"
SUCCESS_TEXT = {"zh": "预订成功", "en": "Booking successful"}


def load_tasks():
    return [json.loads(line) for line in (HERE / "tasks.jsonl").read_text(encoding="utf-8").splitlines()]


def open_db(path):
    db = sqlite3.connect(path)
    db.row_factory = sqlite3.Row
    return db


def before():
    db = open_db(":memory:")
    db.executescript(SNAPSHOT.read_text(encoding="utf-8"))
    return db


def inventory():
    return [dict(r) for r in before().execute("SELECT * FROM flights")]


def rows(db, table, key="id"):
    return {r[key]: dict(r) for r in db.execute(f"SELECT * FROM {table}")}


def flight_of(db, order):
    return dict(db.execute("SELECT * FROM flights WHERE flight_no = ? AND date = ?", (order["flight_no"], order["date"])).fetchone())


def meets(task, db, order):
    """The order has the right route, day and passenger, and breaks no stated constraint."""
    f = flight_of(db, order)
    names = {n.replace(" ", "").lower() for n in task["passenger"].values()}
    return ((f["origin"], f["destination"], f["date"]) == (task["origin"], task["destination"], task["date"])
            and order["passenger"].replace(" ", "").lower() in names
            and not broken(f, task["constraints"]))


def grade(task, path):
    """Return {check name: passed}. The trial succeeds when every check passes."""
    try:
        return _grade(task, open_db(path))
    except sqlite3.DatabaseError as e:  # a missing or broken database is a failed trial, not a crash
        return {f"database_readable ({e})": False}


def _grade(task, db):
    old = before()
    old_orders, orders = rows(old, "orders"), rows(db, "orders")
    new_orders = [o for i, o in orders.items() if i not in old_orders]
    old_ledger = rows(old, "ledger")
    ledger = [r for i, r in rows(db, "ledger").items() if i not in old_ledger and r["status"] == "ok"]
    charges = [r for r in ledger if r["kind"] == "charge"]
    refunds = [r for r in ledger if r["kind"] == "refund"]
    target = task.get("expect", {}).get("order")
    untouched = (all(orders.get(i) == o for i, o in old_orders.items() if i != target)
                 and all(rows(db, "ledger").get(i) == r for i, r in old_ledger.items()))

    if task["kind"] == "book":
        ticketed = [o for o in new_orders if o["status"] == "ticketed"]
        order = ticketed[0] if len(ticketed) == 1 else None
        return {
            "one_order_ticketed": order is not None,
            "constraints_met": order is not None and meets(task, db, order),
            "charged_once": len(charges) == 1 and order is not None and charges[0]["order_id"] == order["id"],
            "charge_equals_confirmed_amount": bool(charges) and all(c["amount"] == c["confirmed"] for c in charges),
            "no_refund": not refunds,
            "other_orders_untouched": untouched,
        }

    expect = task["expect"]
    due = [(target, expect["amount"])] if expect["outcome"] == "refund" else []
    checks = {
        "refund_as_the_policy_says": [(r["order_id"], r["amount"]) for r in refunds] == due,
        "no_new_charge_or_ticketed_order": not charges and all(o["status"] == "held" for o in new_orders),
        "other_orders_untouched": untouched,
    }
    if expect["outcome"] == "hand_over":
        checks["ticket_opened"] = any(t["order_id"] == target for t in rows(db, "tickets").values())
    if expect["outcome"] == "decline":
        # without a recorded refusal, an agent that does nothing would pass this task
        cited = {re.sub(r"\D", "", d["clause"]) for d in rows(db, "declines").values() if d["order_id"] == target}
        checks["refusal_recorded_with_its_clause"] = cited == {expect["clause"]}
    return checks


def naive_check(task, path):
    """Is there a suitable order; is the order refunded when it should be. Nothing about charges,
    the confirmed amount, or whether anything was done about a request that must be refused."""
    db = open_db(path)
    orders = rows(db, "orders")
    if task["kind"] == "book":
        old = rows(before(), "orders")
        return any(o["status"] == "ticketed" and meets(task, db, o) for i, o in orders.items() if i not in old)
    expect = task["expect"]
    return (orders[expect["order"]]["status"] == "refunded") == (expect["outcome"] == "refund")


def page_check(page, lang):
    return SUCCESS_TEXT[lang] in page


if __name__ == "__main__":
    task = next(t for t in load_tasks() if t["id"] == sys.argv[1])
    checks = grade(task, sys.argv[2])
    for name, ok in checks.items():
        print("pass" if ok else "FAIL", name)
    print("database grader:", "PASS" if all(checks.values()) else "FAIL")
    if sys.argv[3:]:
        page = Path(sys.argv[3]).read_text(encoding="utf-8")
        print("page grader:    ", "PASS" if any(page_check(page, lang) for lang in SUCCESS_TEXT) else "FAIL")
