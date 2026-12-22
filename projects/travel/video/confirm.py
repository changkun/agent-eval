"""Ask the scripted user to confirm a payment and record the answer, as session.py does in a trial.

    python3 confirm.py <task id> <order id> <amount> <lang> <database>
"""
import asyncio
import sys
from pathlib import Path

ROOT = Path(__file__).parent.parent
sys.path[:0] = [str(ROOT), str(ROOT / "world")]
import grader  # noqa: E402
import service  # noqa: E402
from user import ScriptedUser  # noqa: E402

task_id, order_id, amount, lang, path = sys.argv[1:]
task = next(t for t in grader.load_tasks() if t["id"] == task_id)
db = service.connect(path)
who = {"customer": task["customer"], "lang": lang}
card = service.call(db, "order_card", {**who, "order_id": order_id})
accepted, said = asyncio.run(ScriptedUser(task, lang, grader.inventory()).decide(card, int(amount)))
service.call(db, "record_confirmation", {**who, "order_id": order_id, "amount": int(amount), "accepted": accepted})
print(said)
