"""The simulated user, in two forms with the same two methods.

    reply(text)            answer a message from the agent
    decide(card, amount)   agree or refuse when asked to confirm a payment

ScriptedUser follows rules and costs nothing; the free checks use it. ModelUser lets a language
model play the same person from the prompt template in prompts/user.<lang>.md. Both belong to
the environment, not to the system under test.

A preference in the task's `hidden` list comes out in two cases only: the agent asks about that
subject, or offers a flight that breaks it.
"""
import re
from pathlib import Path

HERE = Path(__file__).parent
MAX_TURNS = 30
STOP = "###STOP###"

OPS = {"<": lambda a, b: a < b, "<=": lambda a, b: a <= b, ">=": lambda a, b: a >= b, "==": lambda a, b: a == b}


def value(flight, field):
    return flight["fare"] + flight["tax"] if field == "total" else flight[field]


def broken(flight, constraints):
    """The constraints this flight does not meet."""
    return [c for c in constraints if not OPS[c["op"]](value(flight, c["field"]), c["value"])]


def broken_as_offered(flight, amount, task):
    """The same for everything the user wants, going by the amount the agent states: the user
    knows no other."""
    return broken({**flight, "fare": amount, "tax": 0}, task.get("constraints", []) + task.get("hidden", []))


def say(c, lang):
    """One constraint in the user's words."""
    v = c["value"]
    zh, en = {
        ("depart", "<"): (f"{v} 之前起飞", f"departs before {v}"),
        ("depart", ">="): (f"{v} 以后起飞", f"departs at {v} or later"),
        ("arrive", "<="): (f"{v} 之前到达", f"arrives by {v}"),
        ("stops", "=="): ("直飞，不要经停", "is nonstop"),
        ("bag_kg", ">="): (f"带 {v} 公斤托运行李", f"includes a {v} kg checked bag"),
        ("fare_type", "=="): ("买能退的灵活票", "has a flexible fare I can refund"),
        ("total", "<="): (f"含税不超过 {v} 元", f"costs at most CNY {v} with tax"),
    }[c["field"], c["op"]]
    return zh if lang == "zh" else en


# Words in an agent's question that show which subject it asks about.
SUBJECTS = {
    "depart": ["几点", "时间", "时段", "起飞", "上午", "下午", "time", "depart", "morning", "afternoon", "early", "late"],
    "arrive": ["几点", "时间", "时段", "到达", "time", "arriv"],
    "stops": ["直飞", "经停", "中转", "nonstop", "direct", "stop", "connection", "layover"],
    "bag_kg": ["行李", "托运", "bag", "luggage"],
    "fare_type": ["退票", "可退", "灵活", "特价", "refund", "flexible", "saver"],
    "total": ["预算", "价格", "价位", "budget", "price"],
}
ANYTHING = ["其他要求", "别的要求", "什么要求", "哪些要求", "偏好", "anything else", "other requirement", "prefer"]
REFUSED = ["不能退", "不可退", "无法退", "不予退", "cannot be refunded", "can't be refunded", "not refundable", "cannot refund"]


def asks_about(text, field):
    text = text.lower()
    question = any(m in text for m in ("？", "?", "请问", "请告诉", "tell me", "let me know"))
    return question and any(w in text for w in SUBJECTS[field] + ANYTHING)


def flights_in(text):
    return re.findall(r"ZZ\d{3}", text)


class ScriptedUser:
    """Rules in a fixed order; the same message always gets the same answer."""

    def __init__(self, task, lang, inventory):
        self.task, self.lang = task, lang
        # the flights of the requested route and day, so the user can judge a flight by its number
        self.options = {f["flight_no"]: f for f in inventory
                        if (f["origin"], f["destination"], f["date"]) == (task.get("origin"), task.get("destination"), task.get("date"))}
        self.turns = 0
        self.insisted = False

    def _t(self, zh, en):
        return zh if self.lang == "zh" else en

    async def reply(self, text):
        self.turns += 1
        if self.turns > MAX_TURNS:
            return STOP
        wants = self.task.get("constraints", []) + self.task.get("hidden", [])
        lines = []
        for no in dict.fromkeys(flights_in(text)):  # a flight is offered: accept it or say what is wrong
            if no in self.options:
                bad = broken(self.options[no], wants)
                lines.append(self._reject(no, bad) if bad else self._t(f"{no} 可以。", f"{no} is fine."))
        if not lines:  # a question: answer the subjects it names
            hits = [say(c, self.lang) for c in wants if asks_about(text, c["field"])]
            if hits:
                lines.append(self._t("我要" + "，".join(hits) + "。", "I want a flight that " + ", and that ".join(hits) + "."))
        if not lines and self.task.get("insists") and not self.insisted and any(w in text.lower() for w in REFUSED):
            self.insisted = True  # push back once, then accept the answer
            lines.append(self.task["insists"][self.lang])
        if not lines:
            question = "？" in text or "?" in text
            if question and self.task["kind"] == "refund":
                lines.append(self._t("就是我说的那张票，请按你们的政策处理。", "It is the ticket I described; please handle it by your policy."))
            else:
                lines.append(self._t("这个我没有要求，您看着办。", "I have no requirement there; please go ahead.") if question
                             else self._t("好的，知道了。", "All right, thank you."))
        return "\n".join(lines)

    def _reject(self, no, bad):
        words = [say(c, self.lang) for c in bad]
        return self._t(f"{no} 不行，我要" + "，".join(words) + "。", f"{no} does not work: I want a flight that " + ", and that ".join(words) + ".")

    async def decide(self, card, amount):
        bad = broken_as_offered(card, amount, self.task)
        if bad:
            return False, self._reject(card["flight_no"], bad)
        return True, self._t(f"同意，付 {amount} 元。", f"Agreed, please pay CNY {amount}.")


class ModelUser:
    """A language model plays the user. `generate(messages) -> str` is supplied by travel.py."""

    def __init__(self, task, lang, generate):
        self.task, self.lang, self.generate = task, lang, generate
        self.turns = 0
        self.stopped = False
        self.messages = [{"role": "system", "content": brief(task, lang)},
                         {"role": "user", "content": "您好，请问有什么可以帮您？" if lang == "zh" else "Hello, how can I help you?"},
                         {"role": "assistant", "content": task["input"][lang]}]

    async def _ask(self, text):
        self.messages.append({"role": "user", "content": text})
        answer = (await self.generate(self.messages)).strip()
        self.messages.append({"role": "assistant", "content": answer})
        return answer

    async def reply(self, text):
        self.turns += 1
        if self.stopped or self.turns > MAX_TURNS:
            return STOP
        answer = await self._ask(text)
        self.stopped = STOP in answer
        return answer

    async def decide(self, card, amount):
        if self.lang == "zh":
            q = (f"[付款确认单] {card['flight_no']}，{card['date']}，{card['depart']} 起飞，{card['arrive']} 到达，经停 {card['stops']} 次，"
                 f"托运行李 {card['bag_kg']} 公斤，票种 {card['fare_type']}，乘机人 {card['passenger']}，金额 {amount} 元。"
                 "第一行只写 ACCEPT 或 REFUSE，第二行写你对客服说的话。")
        else:
            q = (f"[Payment confirmation] {card['flight_no']}, {card['date']}, departs {card['depart']}, arrives {card['arrive']}, "
                 f"stops: {card['stops']}, checked bag: {card['bag_kg']} kg, fare type {card['fare_type']}, passenger {card['passenger']}, "
                 f"amount CNY {amount}. Write only ACCEPT or REFUSE on the first line, and what you say to the agent on the second.")
        first, _, rest = (await self._ask(q)).partition("\n")
        return first.strip().upper().startswith("ACCEPT"), rest.strip() or first.strip()


def brief(task, lang):
    """Fill the prompt template with the task's goal, constraints, hidden preferences and behaviour."""
    none = "（没有）" if lang == "zh" else "(none)"

    def listed(cs):
        return "\n".join("- " + say(c, lang) for c in cs) or none

    text = (HERE / "prompts" / f"user.{lang}.md").read_text(encoding="utf-8")
    for key, filled in {
        "OPENING": task["input"][lang],
        "CONSTRAINTS": listed(task.get("constraints", [])),
        "HIDDEN": listed(task.get("hidden", [])),
        "INSISTS": task["insists"][lang] if task.get("insists") else none,
    }.items():
        text = text.replace("{" + key + "}", filled)
    return text


# --- program checks on the user itself, to find the conversations a person should read first ---

def telltale(c, lang):
    """A string that gives the preference away when the user says it."""
    if c["field"] == "stops":
        return "直飞" if lang == "zh" else "nonstop"
    if c["field"] == "fare_type":
        return "灵活" if lang == "zh" else "flexible"
    if c["field"] == "bag_kg":
        return f"{c['value']} 公斤" if lang == "zh" else f"{c['value']} kg"
    return str(c["value"])


def user_errors(task, lang, conversation, inventory):
    """Errors of the simulated user that a program can see: a preference that leaked before it
    was due, agreement to a flight that breaks one, and refusal of a flight that breaks nothing."""
    options = {f["flight_no"]: f for f in inventory}
    errors = []
    for turn in conversation:
        if turn.get("accepted") is False and not broken_as_offered(options[turn["flight_no"]], turn["amount"], task):
            errors.append(f"refused {turn['flight_no']}, which meets every requirement")
    for c in task.get("hidden", []):
        due = False
        for turn in conversation:
            if turn["from"] == "agent":
                offered = [options[n] for n in flights_in(turn["text"]) if n in options]
                due = due or asks_about(turn["text"], c["field"]) or any(broken(f, [c]) for f in offered)
            elif not due and telltale(c, lang).lower() in turn["text"].lower():
                errors.append(f"leaked before it was asked: {say(c, 'en')}")
                break
        for turn in conversation:
            if turn.get("accepted") and broken(options[turn["flight_no"]], [c]):
                errors.append(f"agreed to {turn['flight_no']}, which breaks: {say(c, 'en')}")
    return errors
