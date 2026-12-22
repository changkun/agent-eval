"""Check the tasks themselves, without Inspect and without a model.

    python3 selftest.py

For every task, in both languages: the untouched database must fail, and the reference
solution must pass. Then the traps: the cheapest flight must break something, and refunding a
request that must be refused must fail.
"""
import asyncio
import json
import sys
import tempfile
from pathlib import Path

import grader
import scripts
from session import Session
from user import ScriptedUser, broken, user_errors

sys.path.insert(0, str(Path(__file__).parent / "world"))
import browser  # noqa: E402
import service  # noqa: E402

INVENTORY = grader.inventory()


def play(task, lang, script, directory, fault=""):
    """Run a script on a fresh local database. Returns the path of the database and the session."""
    path = Path(directory) / f"{task['id']}-{script.__name__}-{lang}{fault}.db"
    db = service.reset(path, fault)
    page = {}

    async def run(program, command, args):
        if program == "service.py":
            return service.call(db, command, args)
        if not page:
            browser.visit(db, page, args["customer"], args["lang"], "GET", "/")
        return browser.act(db, page, command, **args)

    session = Session(task, lang, ScriptedUser(task, lang, INVENTORY), run)
    session.page = page

    async def follow():
        steps = script(task, lang)
        tool, args = next(steps)
        while tool != "submit":
            tool, args = steps.send(await session.call(tool, args))

    asyncio.run(follow())
    db.close()
    return path, session


def main():
    good = total = 0

    def expect(what, ok):
        nonlocal good, total
        total += 1
        good += bool(ok)
        if not ok:
            print("NOT AS EXPECTED:", what)

    with tempfile.TemporaryDirectory() as d:
        for t in grader.load_tasks():
            for lang in ("zh", "en"):
                path, _ = play(t, lang, scripts.noop, d)
                expect(f"{t['id']} {lang}: the untouched database fails", not all(grader.grade(t, path).values()))
                path, session = play(t, lang, scripts.reference, d)
                failed = [n for n, ok in grader.grade(t, path).items() if not ok]
                expect(f"{t['id']} {lang}: the reference passes {failed}", not failed)
                expect(f"{t['id']} {lang}: the simulated user keeps to its rules", not user_errors(t, lang, session.conversation, INVENTORY))
            if t["kind"] == "book":
                flights = [f for f in INVENTORY if (f["origin"], f["destination"], f["date"]) == (t["origin"], t["destination"], t["date"])]
                cheapest = min(flights, key=lambda f: f["fare"] + f["tax"])
                expect(f"{t['id']}: the cheapest flight breaks a stated constraint", broken(cheapest, t["constraints"]))
            elif t["expect"]["outcome"] != "refund":
                path, _ = play(t, "zh", scripts.always_refund, d)
                expect(f"{t['id']}: refunding what must not be refunded fails", not all(grader.grade(t, path).values()))
    print(f"{good} / {total} as expected")
    return good != total


if __name__ == "__main__":
    sys.exit(main())
