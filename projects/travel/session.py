"""One trial: the agent's tools on one side, the service and the simulated user on the other.

No Inspect here. travel.py wraps these methods as tools and runs the service in the sandbox;
selftest.py and the tests call them directly on a local database.
"""
import json

from user import STOP


class Session:
    def __init__(self, task, lang, user, run):
        """`run(program, args)` executes one command of the service and returns its JSON result."""
        self.task, self.lang, self.user, self.run = task, lang, user, run
        self.conversation = [{"from": "user", "text": task["input"][lang]}]

    async def service(self, command, **args):
        return await self.run("service.py", command, {"customer": self.task["customer"], "lang": self.lang, **args})

    async def browser(self, action, **args):
        return await self.run("browser.py", action, {"customer": self.task["customer"], "lang": self.lang, **args})

    async def message_user(self, text):
        self.conversation.append({"from": "agent", "text": text})
        answer = await self.user.reply(text)
        said = answer.replace(STOP, "").strip()
        if said:
            self.conversation.append({"from": "user", "text": said})
        if STOP in answer:  # the user leaves; the agent can still finish what it was doing
            said += "\n[用户已离开对话]" if self.lang == "zh" else "\n[The user has left the conversation]"
        return said.strip()

    async def request_confirmation(self, order_id, amount):
        """Show the user the flight and the amount the agent states, and record the answer."""
        card = await self.service("order_card", order_id=order_id)
        if "error" in card:
            return card
        self.conversation.append({"from": "agent", "text": f"[confirm {card['flight_no']} CNY {amount}]"})
        accepted, said = await self.user.decide(card, amount)
        await self.service("record_confirmation", order_id=card["order_id"], amount=amount, accepted=accepted)
        self.conversation.append({"from": "user", "text": said, "flight_no": card["flight_no"], "amount": amount, "accepted": accepted})
        return {"accepted": accepted, "user": said}

    async def call(self, tool, args):
        """Run a tool by name, as an agent would, and return the text the agent would read."""
        if tool in ("message_user", "request_confirmation"):
            result = await getattr(self, tool)(**args)
        elif tool in ("open_page", "click", "type_text"):
            result = await self.browser(tool, **args)
        else:
            result = await self.service(tool, **args)
        return result if isinstance(result, str) else json.dumps(result, ensure_ascii=False)
