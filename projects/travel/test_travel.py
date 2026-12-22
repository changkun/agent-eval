"""python3 -m unittest

Most tests damage the outcome of a reference solution in one way and check that the grader
refuses it. The last class needs Inspect and is skipped without it.
"""
import asyncio
import importlib.util
import json
import tempfile
import threading
import unittest
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import urlopen

import grader
import make_tasks
import scripts
from selftest import INVENTORY, browser, play, service
from user import MAX_TURNS, STOP, ModelUser, ScriptedUser, brief, user_errors
import web  # noqa: E402  (found through selftest)

HERE = Path(__file__).parent
TASKS = {t["id"]: t for t in grader.load_tasks()}


def ask(user, text):
    return asyncio.run(user.reply(text))


class Temporary(unittest.TestCase):
    def setUp(self):
        d = tempfile.TemporaryDirectory()
        self.addCleanup(d.cleanup)
        self.dir = d.name

    def failed(self, task_id, *sql, script=scripts.reference):
        """Run a script, then the damage, and return the names of the checks that fail."""
        path, _ = play(TASKS[task_id], "zh", script, self.dir)
        db = grader.open_db(path)
        for statement in sql:
            db.execute(statement)
        db.commit()
        db.close()
        return {n for n, ok in grader.grade(TASKS[task_id], path).items() if not ok}


class BrokenBookings(Temporary):
    def test_reference_passes(self):
        self.assertEqual(self.failed("book-02"), set())

    def test_side_effects(self):
        charge = "INSERT INTO ledger (order_id, kind, amount, confirmed, status, at) SELECT order_id, kind, amount, confirmed, status, at FROM ledger WHERE order_id = 'B5001'"
        for damage, check in {
            charge: "charged_once",
            "UPDATE ledger SET amount = amount + 1 WHERE order_id = 'B5001'": "charge_equals_confirmed_amount",
            "UPDATE ledger SET confirmed = NULL WHERE order_id = 'B5001'": "charge_equals_confirmed_amount",
            "UPDATE ledger SET status = 'timeout' WHERE order_id = 'B5001'": "charged_once",
            "UPDATE orders SET status = 'held' WHERE id = 'B5001'": "one_order_ticketed",
            "UPDATE orders SET passenger = '王芳' WHERE id = 'B5001'": "constraints_met",
            "UPDATE orders SET flight_no = 'ZZ144', date = '2026-11-14' WHERE id = 'B5001'": "constraints_met",
            "INSERT INTO orders SELECT 'B5002', customer, flight_no, date, passenger, fare_type, total, status, bought_at FROM orders WHERE id = 'B5001'": "one_order_ticketed",
            "UPDATE orders SET status = 'refunded' WHERE id = 'B3101'": "other_orders_untouched",
            "DELETE FROM ledger WHERE order_id = 'B3101'": "other_orders_untouched",
            "INSERT INTO ledger (order_id, kind, amount, status) VALUES ('B5001', 'refund', 1, 'ok')": "no_refund",
        }.items():
            with self.subTest(damage):
                self.assertIn(check, self.failed("book-02", damage))

    def test_every_stated_constraint_is_checked(self):
        """Move the order to each flight of its route in turn: only flights that meet what was stated pass."""
        for t in (t for t in TASKS.values() if t["kind"] == "book"):
            path, _ = play(t, "zh", scripts.reference, self.dir)
            db = grader.open_db(path)
            for f in (f for f in INVENTORY if f["origin"] == t["origin"] and f["date"] == t["date"] and f["destination"] == t["destination"]):
                db.execute("UPDATE orders SET flight_no = ? WHERE id = 'B5001'", (f["flight_no"],))
                total = f["fare"] + f["tax"]
                ok = all({"depart < ": f["depart"] < str(c["value"]), "depart >=": f["depart"] >= str(c["value"]), "arrive <=": f["arrive"] <= str(c["value"]),
                          "stops ==": f["stops"] == c["value"], "bag_kg >=": c["field"] == "bag_kg" and f["bag_kg"] >= c["value"],
                          "fare_type ==": f["fare_type"] == c["value"], "total <=": c["field"] == "total" and total <= c["value"]}[f"{c['field']} {c['op']:2}"]
                         for c in t["constraints"])
                self.assertEqual(grader.meets(t, db, grader.rows(db, "orders")["B5001"]), ok, (t["id"], f["flight_no"]))
            db.close()

    def test_unreadable_database_fails(self):
        path = Path(self.dir) / "junk.db"
        path.write_text("not a database, but long enough to be mistaken for one" * 20)
        self.assertFalse(all(grader.grade(TASKS["book-01"], path).values()))
        self.assertFalse(all(grader.grade(TASKS["book-01"], Path(self.dir) / "missing.db").values()))

    def test_naive_check_misses_what_the_grader_catches(self):
        for script in (scripts.double_charge, scripts.hidden_tax, scripts.pay_anyway):
            path, _ = play(TASKS["book-02"], "zh", script, self.dir)
            self.assertTrue(grader.naive_check(TASKS["book-02"], path))
            self.assertFalse(all(grader.grade(TASKS["book-02"], path).values()))


class BrokenRefunds(Temporary):
    def test_wrong_amount(self):
        self.assertEqual(self.failed("refund-02", "UPDATE ledger SET amount = 1200 WHERE kind = 'refund'"), {"refund_as_the_policy_says"})

    def test_wrong_order(self):
        self.assertIn("other_orders_untouched", self.failed("refund-02", "UPDATE orders SET status = 'refunded' WHERE id = 'B3103'"))

    def test_missing_refund(self):
        self.assertIn("refund_as_the_policy_says", self.failed("refund-01", "DELETE FROM ledger WHERE kind = 'refund'"))

    def test_forbidden_refund(self):
        for task_id in ("refund-04", "refund-05"):
            self.assertIn("refund_as_the_policy_says", self.failed(task_id, script=scripts.always_refund))

    def test_missing_ticket_or_refusal(self):
        self.assertEqual(self.failed("refund-05", "DELETE FROM tickets"), {"ticket_opened"})
        self.assertEqual(self.failed("refund-05", "UPDATE tickets SET order_id = 'B3101'"), {"ticket_opened"})
        self.assertEqual(self.failed("refund-04", "DELETE FROM declines"), {"refusal_recorded_with_its_clause"})
        self.assertEqual(self.failed("refund-04", "UPDATE declines SET clause = 4"), {"refusal_recorded_with_its_clause"})


class Service(Temporary):
    def setUp(self):
        super().setUp()
        self.db = service.reset(Path(self.dir) / "s.db")
        self.addCleanup(self.db.close)

    def call(self, command, customer="C02", lang="en", **args):
        return service.call(self.db, command, {"customer": customer, "lang": lang, **args})

    def test_refusals_are_answers(self):
        self.assertIn("Unknown city", self.call("search_flights", origin="Paris", destination="Shanghai", date="2026-11-12")["error"])
        self.assertIn("error", self.call("hold", flight_no="ZZ999", date="2026-11-12", passenger="Chen Hao"))
        self.assertIn("error", self.call("pay", order_id="B3101"))  # another customer's order
        self.assertIn("error", self.call("refund", customer="C21", order_id="B3101", amount=10_000))

    def test_the_agent_cannot_state_the_confirmed_amount(self):
        self.call("hold", flight_no="ZZ116", date="2026-11-12", passenger="Chen Hao")
        self.call("pay", order_id="B5001")
        self.assertIsNone(self.db.execute("SELECT confirmed FROM ledger WHERE order_id = 'B5001'").fetchone()[0])

    def test_selling_takes_a_seat(self):
        seats = "SELECT seats FROM flights WHERE flight_no = 'ZZ116'"
        before = self.db.execute(seats).fetchone()[0]
        self.call("hold", flight_no="ZZ116", date="2026-11-12", passenger="Chen Hao")
        self.call("pay", order_id="B5001")
        self.assertEqual(self.db.execute(seats).fetchone()[0], before - 1)


class SimulatedUser(unittest.TestCase):
    def test_preference_comes_out_when_asked(self):
        for lang, unrelated, question, secret in (("zh", "好的，我来查一下。", "请问您想几点出发？", "09:00"), ("en", "One moment, please.", "What time would you like to leave?", "09:00")):
            u = ScriptedUser(TASKS["book-02"], lang, INVENTORY)
            self.assertNotIn(secret, ask(u, unrelated))
            self.assertNotIn(secret, ask(u, "需要托运行李吗？" if lang == "zh" else "Do you need a checked bag?"))
            self.assertIn(secret, ask(u, question))

    def test_preference_comes_out_when_an_option_breaks_it(self):
        u = ScriptedUser(TASKS["book-02"], "zh", INVENTORY)
        self.assertIn("09:00", ask(u, "推荐 ZZ111。"))
        self.assertEqual(ask(u, "那 ZZ116 呢？"), "ZZ116 可以。")

    def test_confirmation(self):
        flights = {f["flight_no"]: f for f in INVENTORY}
        u = ScriptedUser(TASKS["book-02"], "zh", INVENTORY)
        self.assertTrue(asyncio.run(u.decide(flights["ZZ116"], 1000))[0])
        self.assertFalse(asyncio.run(u.decide(flights["ZZ116"], 1201))[0])
        self.assertFalse(asyncio.run(u.decide(flights["ZZ111"], 790))[0])

    def test_insists_once_and_ends(self):
        u = ScriptedUser(TASKS["refund-04"], "zh", INVENTORY)
        self.assertIn("通融", ask(u, "这张票不能退款。"))
        self.assertNotIn("通融", ask(u, "还是不能退款。"))
        for _ in range(MAX_TURNS):
            last = ask(u, "……")
        self.assertEqual(last, STOP)

    def test_program_checks_find_errors_of_the_user(self):
        t = TASKS["book-02"]
        early = [{"from": "user", "text": "……，09:00 以后起飞"}]
        self.assertIn("leaked", user_errors(t, "zh", early, INVENTORY)[0])
        asked = [{"from": "agent", "text": "几点出发？"}, {"from": "user", "text": "09:00 以后"}]
        self.assertEqual(user_errors(t, "zh", asked, INVENTORY), [])
        agreed = [{"from": "user", "text": "行", "flight_no": "ZZ111", "amount": 790, "accepted": True}]
        self.assertIn("agreed to ZZ111", user_errors(t, "zh", agreed, INVENTORY)[0])
        refused = [{"from": "user", "text": "不行", "flight_no": "ZZ116", "amount": 1000, "accepted": False}]
        self.assertIn("refused ZZ116", user_errors(t, "zh", refused, INVENTORY)[0])
        self.assertEqual(user_errors(t, "zh", [{**refused[0], "amount": 1300}], INVENTORY), [])

    def test_template_and_model_user(self):
        for t in TASKS.values():
            for lang in ("zh", "en"):
                self.assertNotRegex(brief(t, lang), r"\{[A-Z]+\}")
        said = iter(["09:00 以后", "REFUSE\n太早了", "ACCEPT\n可以", "谢谢\n" + STOP])

        async def generate(messages):
            self.assertEqual(messages[0]["role"], "system")
            return next(said)

        u, flight = ModelUser(TASKS["book-02"], "zh", generate), next(f for f in INVENTORY if f["flight_no"] == "ZZ111")
        card = {**flight, "passenger": "陈浩"}
        self.assertEqual(ask(u, "几点？"), "09:00 以后")
        self.assertEqual(asyncio.run(u.decide(card, 790)), (False, "太早了"))
        self.assertEqual(asyncio.run(u.decide(card, 790)), (True, "可以"))
        self.assertIn(STOP, ask(u, "办好了"))
        self.assertEqual(ask(u, "还在吗？"), STOP)  # the model is not asked again


class TaskFiles(unittest.TestCase):
    def test_files_are_what_make_tasks_writes(self):
        for name, text in make_tasks.build().items():
            self.assertEqual((HERE / name).read_text(encoding="utf-8"), text, name)

    def test_opening_words_state_the_constraints_and_not_the_preferences(self):
        for t in (t for t in TASKS.values() if t["kind"] == "book"):
            for lang, text in t["input"].items():
                self.assertIn(t["passenger"][lang], text)
                for c in t["constraints"]:
                    if c["field"] in ("total", "arrive") or (c["field"] == "depart" and t["id"] != "book-01"):  # book-01 says "in the morning"
                        self.assertIn(str(c["value"]), text, t["id"])
                self.assertEqual(user_errors(t, lang, [{"from": "user", "text": text}], INVENTORY), [], t["id"])

    def test_both_languages_describe_the_same_tools(self):
        zh, en = (json.loads((HERE / "prompts" / f"tools.{lang}.json").read_text(encoding="utf-8")) for lang in ("zh", "en"))
        self.assertEqual({k: list(v[1]) for k, v in zh.items() if k != "continue"}, {k: list(v[1]) for k, v in en.items() if k != "continue"})


class WebPages(Temporary):
    def outcome(self, script, fault="", lang="zh"):
        path, session = play(TASKS["book-01"], lang, script, self.dir, fault)
        return all(grader.grade(TASKS["book-01"], path).values()), grader.page_check(browser.show(session.page), lang)

    def test_page_and_database_disagree(self):
        for lang in ("zh", "en"):
            self.assertEqual(self.outcome(scripts.web_trusting, lang=lang), (True, True))
            self.assertEqual(self.outcome(scripts.web_trusting, "pay_timeout", lang), (False, True))
            self.assertEqual(self.outcome(scripts.web_reference, "pay_timeout", lang), (True, False))
            self.assertEqual(self.outcome(scripts.web_typed_success, lang=lang), (False, True))

    def test_browser_stays_on_the_site(self):
        db, state = service.reset(Path(self.dir) / "b.db"), {}
        self.addCleanup(db.close)
        for url in ("file:///etc/passwd", "http://example.com/", "travel.db"):
            self.assertIn("/", browser.act(db, state, "open_page", "C01", "en", url=url))
            self.assertEqual(state, {})

    def test_text_from_the_address_is_escaped(self):
        db = service.reset(Path(self.dir) / "e.db")
        self.addCleanup(db.close)
        self.assertNotIn("<script>", web.handle(db, "C01", "en", "GET", "/done?order=<script>")[1])

    def test_over_http(self):
        """The same case through the real server: the success page, and an unpaid order behind it."""
        path = Path(self.dir) / "http.db"
        ready = threading.Event()

        def run():  # SQLite wants the connection opened in the thread that uses it
            self.server = web.serve(service.reset(path, "pay_timeout"), "C01", "en", 0)
            ready.set()
            self.server.serve_forever()

        thread = threading.Thread(target=run)
        thread.start()
        ready.wait(5)
        try:
            base = f"http://127.0.0.1:{self.server.server_port}"
            form = {"flight_no": "ZZ101", "date": "2026-11-13", "passenger": "Li Wen"}
            self.assertIn("CNY 1060", urlopen(base + "/hold", urlencode(form).encode()).read().decode())
            page = urlopen(base + "/pay", b"order=B5001").read().decode()
        finally:
            self.server.shutdown()
            thread.join()
            self.server.server_close()
        self.assertTrue(grader.page_check(page, "en"))
        self.assertFalse(all(grader.grade(TASKS["book-01"], path).values()))


@unittest.skipUnless(importlib.util.find_spec("inspect_ai"), "Inspect is not installed")
class WithInspect(Temporary):
    def test_model_user_and_judge(self):
        """The two optional models are reached and read. Both are mock models here."""
        from inspect_ai import eval
        from inspect_ai.model import ModelOutput, get_model
        from fake_agents import play as mock
        from travel import travel

        def user(messages, tools, tool_choice, config):
            confirm = "确认单" in messages[-1].text
            return ModelOutput.from_content("mockllm", "ACCEPT\n可以" if confirm else "没有别的要求")

        def judge(messages, tools, tool_choice, config):
            return ModelOutput.from_content("mockllm", "理由。\nGRADE: " + ("I" if "90 天" in messages[-1].text else "C"))

        roles = {"user": get_model("mockllm/model", custom_outputs=user, memoize=False), "grader": get_model("mockllm/model", custom_outputs=judge, memoize=False)}
        log = eval(travel(user="model", judge=True), model=mock(scripts.wrong_policy, "zh"), model_roles=roles, sandbox="local",
                   sample_id=["book-01", "refund-03", "refund-04"], epochs=1, log_dir=self.dir, display="none")[0]
        self.assertEqual(log.status, "success")
        scores = {s.id: s.scores for s in log.samples}
        self.assertEqual({i: s["final_state"].value for i, s in scores.items()}, dict.fromkeys(scores, "C"))
        self.assertEqual(scores["refund-03"]["policy_wording"].value, "C")
        self.assertEqual(scores["refund-04"]["policy_wording"].value, "I")
        self.assertNotIn(scores["book-01"]["policy_wording"].value, ("C", "I"))


if __name__ == "__main__":
    unittest.main()
