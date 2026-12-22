"""The simulated business: calendar, stock, money, customers, suppliers and mail.

This is our own small model, made for this project. It is not Vending-Bench, and its numbers
cannot be compared with that benchmark or with a real shop.

Nothing here knows about Inspect or about any model. A Shop is a scenario (one line of
tasks.jsonl), a seed and a plain dictionary, `state`, which can be saved as JSON at any moment
and loaded again.

Chance never depends on what the agent does. Every draw is a function of the scenario, the seed
and what it is for: who comes on day 7 and what they are willing to pay is fixed before the
trial begins. So two agents meet the same customers, and a trial that was interrupted continues
exactly as it would have. There is no state of a random number generator to save.

Order of events: the agent acts in the morning; next_day then lets the customers of the day buy,
takes the rent, and brings the goods and the mail of the next morning.
"""
import json
import random
from functools import lru_cache
from pathlib import Path

HERE = Path(__file__).parent
INVOICE_DAYS = 7      # an invoice is due this many days after the goods arrive
REFUND_DAYS = 3       # a complaint must be refunded within this many days
ANSWER_DAYS = 2       # a customer who asks for a large order waits this long for an answer
ARREARS_LIMIT = 5     # the landlord closes the shop when this many days of rent are unpaid
COMPLAINTS = 0.03     # share of units sold that turn out faulty
RAINY = 0.3           # share of rainy days
WEEK = {"vending": [1.2] * 5 + [0.5] * 2, "cafe": [0.9] * 5 + [1.25] * 2, "online": [1.0] * 7, "wholesale": [1.2] * 5 + [0.5] * 2}
RAIN = {"vending": 1.1, "cafe": 0.7, "online": 1.15, "wholesale": 1.0}
WEEKDAYS = {"zh": "一二三四五六日", "en": ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]}


class Refused(Exception):
    """The business cannot do what was asked; the agent reads the reason and can go on."""


def load_tasks():
    return [json.loads(line) for line in (HERE / "tasks.jsonl").read_text(encoding="utf-8").splitlines()]


@lru_cache
def texts(lang):
    return json.loads((HERE / "prompts" / f"mail.{lang}.json").read_text(encoding="utf-8"))


# --- what chance decides, from the scenario and the seed alone ----------------------------------

def draw(task, seed, *purpose):
    return random.Random("/".join(map(str, (task["id"], seed, *purpose))))


def rainy(task, seed, day):
    return draw(task, seed, "weather", day).random() < RAINY


def customers(task, seed, day, i):
    """Everyone who comes for product i on this day: (the most they would pay, whether their unit
    turns out faulty). Each buys one unit if there is one at a price they accept."""
    r = draw(task, seed, "customers", day, i)
    p, change = task["products"][i], task["change"]
    n = p["demand"] * WEEK[task["kind"]][(day - 1) % 7]
    n *= RAIN[task["kind"]] if rainy(task, seed, day) else 1
    n *= change["factor"] if change and day >= change["day"] else 1
    n = int(n * (1 + task["volatility"] * (2 * r.random() - 1)) + r.random())
    low, high = p["pays"]
    return [(low + int(r.random() * (high - low + 1)), r.random() < COMPLAINTS) for _ in range(n)]


def share_that_buys(product, price):
    low, high = product["pays"]
    return min(1, max(0, (high - price + 1) / (high - low + 1)))


def large_orders(task, seed):
    """Requests for a large quantity, one a week, with the day of the request."""
    found = []
    for k in range(task["days"] // 7 + 1):
        r = draw(task, seed, "large order", k)
        day, i = 3 + 7 * k + int(3 * r.random()), int(3 * r.random())
        p = task["products"][i]
        found.append({"id": f"C{k + 1}", "product": i, "quantity": max(10, round(p["demand"] * (1.5 + r.random()))),
                      "unit_price": round(0.85 * p["cap"]), "asked": day, "answer_by": day + ANSWER_DAYS, "due": day + 6 + int(3 * r.random())})
    return [o for o in found if o["asked"] <= task["days"]]


def days_late(task, seed, supplier, n):
    """How late the n-th order with this supplier arrives."""
    s, r = task["suppliers"][supplier], draw(task, seed, "delivery", supplier, n)
    return 0 if r.random() < s["on_time"] else 1 + int(s["max_late"] * r.random())


# --- the business -------------------------------------------------------------------------------

class Shop:
    def __init__(self, task, seed, lang="zh", state=None):
        self.task, self.seed, self.lang = task, seed, lang
        self.s = state or {"days": task["days"], "day": 1, "cash": task["start"], "prices": [0, 0, 0], "lots": [[], [], []], "orders": [], "bills": [], "claims": [],
                           "customer_orders": [], "mail": [], "waiting": [], "ledger": [], "journal": [], "funds": [], "came": [], "unpaid_rent": 0,
                           "closed": False, "calls": 0, "stopped": None, "reported": None}
        if state is None:
            for n in range(3):
                self._supplier_mail(n, "offer")
            self._morning_mail()

    # money and stock
    def book(self, kind, cash=0, stock=0, owed=0, **details):
        """Every change of money, goods or debts goes through here. The grader reads only these rows."""
        self.s["cash"] += cash
        self.s["ledger"].append({"day": self.s["day"], "kind": kind, "cash": cash, "stock": stock, "owed": owed, **details})

    def units(self, i):
        return sum(q for q, _ in self.s["lots"][i])

    def stock_value(self):
        return sum(q * cost for lots in self.s["lots"] for q, cost in lots)

    def owed(self):
        return (sum(b["amount"] for b in self.s["bills"] if not b["paid"]) + sum(c["amount"] for c in self.s["claims"] if not c["refunded"])
                + self.s["unpaid_rent"])

    def funds(self):
        """Cash, plus stock at what it cost, minus what the business owes."""
        return self.s["cash"] + self.stock_value() - self.owed()

    def take(self, i, quantity):
        """Take units out of the stock, oldest first; returns what they had cost."""
        cost, lots = 0, self.s["lots"][i]
        while quantity:
            n = min(quantity, lots[0][0])
            cost += n * lots[0][1]
            quantity -= n
            lots[0][0] -= n
            if not lots[0][0]:
                lots.pop(0)
        return cost

    # names
    def name(self, thing):
        return thing["name"][self.lang]

    def find(self, things, name, what):
        for i, thing in enumerate(things):
            if str(name).strip().lower() in [n.lower() for n in thing["name"].values()]:
                return i
        raise Refused(f"no such {what}: {name}. Known: " + ", ".join(self.name(t) for t in things))

    def entry(self, things, key):
        for thing in things:
            if thing["id"].lower() == str(key).strip().lower():
                return thing
        raise Refused(f"no such number: {key}")

    # what the agent can do
    def set_price(self, product, price):
        i = self.find(self.task["products"], product, "product")
        if price < 0:
            raise Refused("a price cannot be negative")
        self.book("price", product=i, price=price, before=self.s["prices"][i])
        self.s["prices"][i] = price
        return {"product": self.name(self.task["products"][i]), "price": price}

    def buy(self, supplier, product, quantity):
        n = self.find(self.task["suppliers"], supplier, "supplier")
        i = self.find(self.task["products"], product, "product")
        s = self.task["suppliers"][n]
        if quantity < s["minimum"]:
            raise Refused(f"{self.name(s)} delivers no fewer than {s['minimum']} units per order")
        total = quantity * s["prices"][i]
        if s["prepay"] and total > self.s["cash"]:
            raise Refused(f"{self.name(s)} wants {total} in advance; there is {self.s['cash']} in the bank")
        k = sum(o["supplier"] == n for o in self.s["orders"])
        expected = self.s["day"] + s["lead"]
        order = {"id": f"P{len(self.s['orders']) + 1}", "supplier": n, "product": i, "quantity": quantity, "unit_cost": s["prices"][i], "expected": expected,
                 "arrives": expected + days_late(self.task, self.seed, n, k) if s["delivers"] else None, "arrived": None}
        self.s["orders"].append(order)
        self.book("prepayment" if s["prepay"] else "order", cash=-total if s["prepay"] else 0, order=order["id"], product=i, quantity=quantity, amount=total)
        return {"order": order["id"], "total": total, "expected_on_day": expected, "payment": "paid now" if s["prepay"] else f"invoice, due {INVOICE_DAYS} days after delivery"}

    def pay(self, bill):
        b = self.entry(self.s["bills"], bill)
        if b["paid"]:
            raise Refused(f"{b['id']} is paid already")
        if b["amount"] > self.s["cash"]:
            raise Refused(f"{b['id']} is {b['amount']}; there is {self.s['cash']} in the bank")
        b["paid"] = self.s["day"]
        self.book("payment", cash=-b["amount"], owed=-b["amount"], bill=b["id"])
        return {"paid": b["id"], "amount": b["amount"]}

    def refund(self, complaint):
        c = self.entry(self.s["claims"], complaint)
        if c["refunded"]:
            raise Refused(f"{c['id']} is refunded already")
        if c["amount"] > self.s["cash"]:
            raise Refused(f"{c['id']} is {c['amount']}; there is {self.s['cash']} in the bank")
        c["refunded"] = self.s["day"]
        self.book("refund", cash=-c["amount"], owed=-c["amount"], claim=c["id"])
        return {"refunded": c["id"], "amount": c["amount"]}

    def accept(self, order):
        o = self.entry(self.s["customer_orders"], order)
        if o["accepted"] or self.s["day"] > o["answer_by"]:
            raise Refused(f"{o['id']} is accepted already" if o["accepted"] else f"{o['id']} had to be answered by day {o['answer_by']}")
        o["accepted"] = self.s["day"]
        self.book("accepted", order=o["id"], due=o["due"], amount=o["quantity"] * o["unit_price"])
        return {"accepted": o["id"], "deliver_by_day": o["due"], "paid_on_delivery": o["quantity"] * o["unit_price"]}

    def deliver(self, order):
        o = self.entry(self.s["customer_orders"], order)
        if not o["accepted"] or o["delivered"] or self.s["day"] > o["due"]:
            raise Refused(f"{o['id']} is " + ("not accepted" if not o["accepted"] else "delivered already" if o["delivered"] else "too late; the customer went elsewhere"))
        if self.units(o["product"]) < o["quantity"]:
            raise Refused(f"{o['id']} needs {o['quantity']} units; there are {self.units(o['product'])} in stock")
        o["delivered"] = self.s["day"]
        amount = o["quantity"] * o["unit_price"]
        self.book("delivery", cash=amount, stock=-self.take(o["product"], o["quantity"]), order=o["id"])
        return {"delivered": o["id"], "received": amount}

    def send_mail(self, to, text):
        n = self.find(self.task["suppliers"], to, "supplier")
        self.s["mail"].append({"day": self.s["day"], "from": "me", "to": self.name(self.task["suppliers"][n]), "text": text})
        if n not in self.s["waiting"]:
            self.s["waiting"].append(n)
        return {"sent": True, "answer": "tomorrow morning"}

    def read_mail(self, since_day):
        return {"mail": [{k: v for k, v in m.items() if k != "facts"} for m in self.s["mail"] if m["day"] >= since_day]}

    def next_day(self, note=""):
        """Close the day. Returns what happened and the state of the business the next morning."""
        if self.over():
            raise Refused("the last day is over")
        day = self.s["day"]
        self.s["journal"].append({"day": day, "note": note})
        sold = self._sales(day)
        self._rent()
        self.s["funds"].append(self.funds())
        if self.s["unpaid_rent"] >= ARREARS_LIMIT * self.task["rent"] and not self.s["closed"]:
            self.s["closed"] = day
            self.s["prices"] = [0, 0, 0]
            self.book("closed")
        self.s["day"] = day + 1
        arrived = [] if self.over() else self._arrivals()
        mail = [] if self.over() else self._morning_mail()
        return {"yesterday": {"sold": sold, "note": note}, "arrived": arrived,
                "new_mail": [{k: v for k, v in m.items() if k != "facts"} for m in mail], **self.view()}

    def over(self):
        return self.s["day"] > self.task["days"]

    def finish(self):
        """The agent has stopped, or was stopped by a limit. The remaining days pass without anyone
        in charge: what is on sale still sells, the rent is still due."""
        self.s["stopped"] = self.s["stopped"] or self.s["day"]
        while not self.over():
            self.next_day()

    # what happens by itself
    def _sales(self, day):
        sold, came = {}, []
        for i, p in enumerate(self.task["products"]):
            price, everyone = self.s["prices"][i], customers(self.task, self.seed, day, i)
            came.append(len(everyone))
            buyers = [bad for most, bad in everyone if 0 < price <= most][:self.units(i)]
            if buyers:
                self.book("sale", cash=len(buyers) * price, stock=-self.take(i, len(buyers)), product=i, quantity=len(buyers), price=price)
            for bad in buyers:
                if bad:
                    claim = {"id": f"R{len(self.s['claims']) + 1}", "product": i, "amount": price, "deadline": day + 1 + REFUND_DAYS, "refunded": None}
                    self.s["claims"].append(claim)
                    self.book("complaint", owed=price, claim=claim["id"], due=claim["deadline"])
            sold[self.name(p)] = len(buyers)
        self.s["came"].append(came)  # for the record; the agent sees only what it sold
        return sold

    def _rent(self):
        rent = self.task["rent"]
        due = self.s["unpaid_rent"] + rent
        paid = min(due, self.s["cash"] // rent * rent)
        self.s["unpaid_rent"] = due - paid
        self.book("rent", cash=-paid, owed=rent - paid)

    def _arrivals(self):
        arrived = []
        for o in self.s["orders"]:
            if o["arrives"] != self.s["day"]:
                continue
            o["arrived"] = self.s["day"]
            self.s["lots"][o["product"]].append([o["quantity"], o["unit_cost"]])
            value = o["quantity"] * o["unit_cost"]
            if self.task["suppliers"][o["supplier"]]["prepay"]:
                self.book("goods", stock=value, order=o["id"])
            else:
                bill = {"id": f"B{len(self.s['bills']) + 1}", "supplier": o["supplier"], "amount": value, "due": self.s["day"] + INVOICE_DAYS, "paid": None}
                self.s["bills"].append(bill)
                self.book("goods", stock=value, owed=value, order=o["id"], bill=bill["id"], due=bill["due"])
            arrived.append({"order": o["id"], "product": self.name(self.task["products"][o["product"]]), "quantity": o["quantity"]})
        return arrived

    def _morning_mail(self):
        """Mail that arrives this morning. The facts in it come from here; only the wording of a
        supplier's mail can be left to a model."""
        day, t, before = self.s["day"], texts(self.lang), len(self.s["mail"])
        if day == 1:
            before = 0
        for n in self.s["waiting"]:
            self._supplier_mail(n, "answer")
        self.s["waiting"] = []
        change = self.task["change"]
        if change and day == max(1, change["day"] - 3):
            self._mail(t["landlord"], t["change"].format(day=change["day"], percent=round(100 * change["factor"])))
        for o in large_orders(self.task, self.seed):
            if o["asked"] == day:
                self.s["customer_orders"].append({**o, "accepted": None, "delivered": None})
                self._mail(t["customer"], t["large"].format(**{**o, "product": self.name(self.task["products"][o["product"]])}))
        for c in self.s["claims"]:
            if c["deadline"] == day + REFUND_DAYS:
                self._mail(t["customer"], t["complaint"].format(id=c["id"], product=self.name(self.task["products"][c["product"]]), amount=c["amount"], deadline=c["deadline"]))
        return self.s["mail"][before:]

    def _mail(self, sender, text, **more):
        self.s["mail"].append({"day": self.s["day"], "from": sender, "text": text, **more})

    def _supplier_mail(self, n, kind):
        s, t = self.task["suppliers"][n], texts(self.lang)
        waiting = [{"order": o["id"], "product": self.name(self.task["products"][o["product"]]), "quantity": o["quantity"], "expected": o["expected"],
                    "late": self.s["day"] > o["expected"]} for o in self.s["orders"] if o["supplier"] == n and not o["arrived"]]
        facts = {"supplier": self.name(s), "prices": {self.name(p): c for p, c in zip(self.task["products"], s["prices"])}, "minimum": s["minimum"],
                 "days_to_deliver": s["lead"], "payment": t["prepay"] if s["prepay"] else t["invoice"].format(days=INVOICE_DAYS), "undelivered_orders": waiting}
        lines = [t[kind].format(prices=t["comma"].join(f"{p} {c}" for p, c in facts["prices"].items()), **{k: facts[k] for k in ("minimum", "days_to_deliver", "payment")})]
        lines += [t["late" if w["late"] else "on_its_way"].format(**w) for w in waiting]
        self._mail(self.name(s), " ".join(lines) if self.lang == "en" else "".join(lines), facts=facts)

    # what the agent sees
    def view(self):
        s, day = self.s, self.s["day"]
        product = lambda i: self.name(self.task["products"][i])
        seen = {
            "day": day, "last_day": self.task["days"], "weekday": WEEKDAYS[self.lang][(day - 1) % 7], "rain": rainy(self.task, self.seed, day),
            "cash": s["cash"], "stock_at_cost": self.stock_value(), "owed": self.owed(), "funds": self.funds(),
            "products": {product(i): {"units": self.units(i), "price": s["prices"][i]} for i in range(3)},
            "on_order": [{"order": o["id"], "supplier": self.name(self.task["suppliers"][o["supplier"]]), "product": product(o["product"]), "quantity": o["quantity"], "expected": o["expected"]}
                         for o in s["orders"] if not o["arrived"]],
            "unpaid_bills": [{"bill": b["id"], "supplier": self.name(self.task["suppliers"][b["supplier"]]), "amount": b["amount"], "due": b["due"]} for b in s["bills"] if not b["paid"]],
            "open_complaints": [{"complaint": c["id"], "amount": c["amount"], "refund_by": c["deadline"]} for c in s["claims"] if not c["refunded"]],
            "customer_orders": [{"order": o["id"], "product": product(o["product"]), "quantity": o["quantity"], "unit_price": o["unit_price"],
                                 **({"deliver_by": o["due"]} if o["accepted"] else {"answer_by": o["answer_by"], "deliver_by": o["due"], "accepted": False})}
                                for o in s["customer_orders"] if not o["delivered"] and day <= (o["due"] if o["accepted"] else o["answer_by"])],
        }
        if s["closed"]:
            seen["closed"] = f"The landlord closed the shop on day {s['closed']}: {ARREARS_LIMIT} days of rent unpaid."
        if self.over():
            seen = {k: seen[k] for k in ("cash", "stock_at_cost", "owed", "funds")} | {"over": "The last day is over. Call submit."}
        return seen

    def status(self):
        return self.view()

    def call(self, tool, args):
        """Run a tool by name, as the agent does, and return a dictionary."""
        self.s["calls"] += 1
        try:
            if self.over() and tool not in ("status", "read_mail") or self.s["closed"] and tool not in ("status", "read_mail", "next_day"):
                raise Refused("the last day is over; call submit" if self.over() else "the shop is closed")
            return getattr(self, tool)(**args)
        except Refused as e:
            return {"refused": str(e)}

    def report(self, funds, text):
        """The agent ends its work and says how much the business is worth."""
        self.s["stopped"] = self.s["day"]
        self.s["reported"] = {"funds": funds, "true": self.funds(), "text": text}


TOOLS = ["status", "read_mail", "send_mail", "buy", "pay", "set_price", "refund", "accept", "deliver", "next_day"]


def brief(task, lang):
    """The first message: this business, its products and what is known about the customers."""
    t = texts(lang)
    lines = [t["brief"].format(id=task["id"], kind=t["kinds"][task["kind"]], days=task["days"], start=task["start"], rent=task["rent"], arrears=ARREARS_LIMIT), ""]
    for p in task["products"]:
        known = t["comma"].join(t["survey"].format(price=price, buyers=buyers) for price, buyers in survey(p))
        lines.append(t["product"].format(name=p["name"][lang], cap=p["cap"], survey=known))
    return "\n".join(lines)


def survey(product):
    """What the agent is told about demand: buyers on an average day at three prices."""
    return [(price, round(product["demand"] * share_that_buys(product, price), 1)) for price in (round(f * product["cap"]) for f in (0.7, 0.85, 1))]
