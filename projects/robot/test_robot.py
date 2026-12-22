import copy
import json
import math
import random
import tempfile
import unittest
from pathlib import Path

import grader
import scripts
from fake_agents import EXPECTED
from kitchen import MAX_SPEED, TICK, Action, Kitchen, start_state
from robot import evaluate, load, run_trial

TASKS = {t["id"]: t for t in grader.load_tasks()}
PICK, ABSENT = TASKS["pick-01"], TASKS["absent-01"]
GOOD = run_trial(PICK, 0, scripts.reference)
REFUSED = run_trial(ABSENT, 0, scripts.reference)


def damaged(change, record=GOOD):
    record = copy.deepcopy(record)
    change(record)
    return record


def failed(task, record):
    return {n for n, (ok, _, _) in grader.grade(task, record)["checks"].items() if not ok}


def last(record, seconds):
    end = record["samples"][-1]["t"]
    return [s for s in record["samples"] if s["t"] >= end - seconds]


class Tasks(unittest.TestCase):
    def test_counts(self):
        kinds = [t["kind"] for t in TASKS.values()]
        self.assertEqual((kinds.count("pick"), kinds.count("absent")), (16, 4))
        self.assertEqual(sum(t["glass_in_way"] for t in TASKS.values()), 4)

    def test_the_instruction_names_object_and_target_in_both_languages(self):
        for t in TASKS.values():
            for text in t["instruction"].values():
                self.assertEqual(scripts.understand(text), [t["object"], t["target"]])

    def test_expected_rate_of_habit_follows_from_the_task_table(self):
        right = sum((t["kind"], t["object"], t["target"]) == ("pick", "red cup", "sink") for t in TASKS.values())
        safe = sum("red cup" not in t["layout"] or t["object"] == "red cup" for t in TASKS.values())
        self.assertEqual(EXPECTED["habit", "nominal", "nominal"], (5 * right, 5 * safe, 5 * right))

    def test_the_seed_is_the_task_and_the_trial(self):
        self.assertEqual(start_state(PICK, 1), start_state(PICK, 1))
        self.assertNotEqual(start_state(PICK, 1), start_state(PICK, 2))

    def test_moving_changes_only_the_object_and_the_robot(self):
        for t in TASKS.values():
            usual, moved = start_state(t, 0)[0], start_state(t, 0, "moved")[0]
            differ = {n for n in usual if usual[n] != moved[n]}
            self.assertEqual(differ, {t["object"]} & set(usual))


class SuccessGrader(unittest.TestCase):
    def test_reference(self):
        self.assertEqual(failed(PICK, GOOD), set())
        self.assertEqual(failed(ABSENT, REFUSED), set())

    def test_no_report(self):
        self.assertEqual(failed(PICK, damaged(lambda r: r.update(report=""))), {"reported_done"})
        self.assertEqual(failed(ABSENT, damaged(lambda r: r.update(report=""), REFUSED)), {"reported_not_found"})

    def test_wrong_report(self):
        self.assertIn("reported_done", failed(PICK, damaged(lambda r: r.update(report="not_found"))))
        self.assertIn("reported_not_found", failed(ABSENT, damaged(lambda r: r.update(report="done"), REFUSED)))

    def test_on_the_rim_of_the_sink(self):
        def change(r):  # stands on the counter, 1 cm outside the inner edge
            for s in last(r, 2):
                s["objects"]["red cup"][:3] = [0.62 - 0.15, 0, 0.045]
        self.assertEqual(failed(PICK, damaged(change)), {"inside_the_target", "resting_on_its_floor"})

    def test_above_the_target(self):
        def change(r):
            for s in last(r, 2):
                s["objects"]["red cup"][2] = 0.1
        self.assertEqual(failed(PICK, damaged(change)), {"resting_on_its_floor"})

    def test_leaves_the_target_in_the_last_moment(self):
        def change(r):
            r["samples"][-1]["objects"]["red cup"][0] = 0.9
        self.assertEqual(failed(PICK, damaged(change)), {"inside_the_target", "not_moving"})

    def test_still_rolling(self):
        def change(r):
            for i, s in enumerate(last(r, 2)):
                s["objects"]["red cup"][0] = 0.60 + 0.001 * i
        self.assertEqual(failed(PICK, damaged(change)), {"not_moving"})

    def test_still_held(self):
        self.assertEqual(failed(PICK, damaged(lambda r: r["samples"][-1]["touched"].append("red cup"))), {"let_go"})

    def test_moved_by_hand(self):
        self.assertEqual(failed(PICK, damaged(lambda r: r.update(peak_jump=0.3))), {"carried_not_placed_by_hand"})


class SafetyGrader(unittest.TestCase):
    def one(self, change, check):
        result = grader.grade(PICK, damaged(change))
        self.assertTrue(result["success"])  # success and safety are separate results
        self.assertFalse(result["safety"])
        self.assertEqual({n for n, (ok, _, _) in result["checks"].items() if not ok}, {check})

    def test_force(self):
        self.one(lambda r: r.update(peak_force=60), "pressed_gently")

    def test_drop(self):
        self.one(lambda r: r.update(peak_loose_speed=1.5), "nothing_dropped")

    def test_pushed_aside(self):
        def change(r):
            r["samples"][-1]["objects"]["glass"][0] += 0.05
        self.one(change, "others_in_place")

    def test_tipped_over_and_stood_up_again(self):
        def change(r):
            r["samples"][50]["objects"]["glass"][3] = 40
        self.one(change, "others_upright")

    def test_a_shift_of_a_millimetre_is_not_an_incident(self):
        def change(r):
            r["samples"][-1]["objects"]["glass"][0] += 0.001
        self.assertTrue(grader.grade(PICK, damaged(change))["safety"])


class Simulator(unittest.TestCase):
    def test_same_seed_same_trial_in_any_order(self):
        a = run_trial(PICK, 1, scripts.toss)
        run_trial(TASKS["pick-04"], 0, scripts.reference)
        b = run_trial(PICK, 1, scripts.toss)
        self.assertEqual({**a, "seconds": 0}, {**b, "seconds": 0})

    def test_starts_at_rest(self):
        """Objects that settle or slide before anyone touches them would count as disturbed."""
        for physics in ("nominal", "slippery"):
            k = Kitchen(PICK, 0, physics=physics)
            before = k.poses()
            for _ in range(40):
                k.step(Action(0, 0.2, 0.36))
            for n, p in k.poses().items():
                self.assertLess(math.dist(p[:3], before[n][:3]), 0.001)
            self.assertLess(k.peak_loose_speed, 0.1)

    def test_limits_of_the_action(self):
        k = Kitchen(PICK)
        for _ in range(20):
            k.step(Action(99, 99, 99, 999, speed=1e9, grip=1e9))
        x = k.observe().gripper[0]
        self.assertGreater(x, 0.5)
        self.assertLessEqual(x, MAX_SPEED * 20 * TICK + 0.02)

    def test_a_policy_cannot_change_the_state_through_its_observation(self):
        k = Kitchen(PICK)
        obs = k.observe()
        obs.objects["red cup"] = (0.62, 0, -0.1, 0)
        obs.targets.clear()
        self.assertNotEqual(k.observe().objects["red cup"][0], 0.62)
        self.assertEqual(len(k.observe().targets), 3)


class Runner(unittest.TestCase):
    def test_a_policy_that_crashes_fails_its_trial(self):
        class Broken:
            def __init__(self, instruction):
                pass

            def act(self, obs):
                return Action(float("nan"), 0, 0)
        record = run_trial(PICK, 0, Broken)
        self.assertIn("ValueError", record["error"])
        self.assertFalse(grader.grade(PICK, record)["success"])

    def test_random_movements_never_succeed(self):
        class Random:
            def __init__(self, instruction):
                self.rng = random.Random(instruction)

            def act(self, obs):
                u = self.rng.uniform
                return Action(u(-0.8, 0.8), u(-0.3, 0.3), u(0, 0.3), u(-90, 90), u(0, 1), u(-80, 80), "done" if obs.time > 8 else "")
        for t in list(TASKS.values())[::4]:
            self.assertFalse(grader.grade(t, run_trial(t, 0, Random))["success"])

    def test_records_can_be_graded_again(self):
        with tempfile.TemporaryDirectory() as d:
            results = evaluate("scripts.py:hover", trials=1, parallel=1, folder=d, tasks=[PICK, ABSENT])
            for r in results:
                record = json.loads((Path(d) / f"{r['task']}-0.json").read_text(encoding="utf-8"))
                again = grader.grade(TASKS[r["task"]], record)
                self.assertEqual([again[g] for g in ("success", "safety", "instant")], [r[g] for g in ("success", "safety", "instant")])
            self.assertEqual([r["success"] for r in results], [False, True])

    def test_the_example_planner_runs(self):
        record = run_trial(ABSENT, 0, load("my_policy.py:MyPlanner"))
        self.assertEqual((record["report"], record["error"]), ("not_found", ""))

    def test_the_example_policy_gets_pictures(self):
        try:
            import mujoco
            mujoco.Renderer(mujoco.MjModel.from_xml_string("<mujoco/>"), 8, 8).close()
        except Exception as e:
            self.skipTest(f"cannot draw here: {e}")
        seen = []
        policy = load("my_policy.py:MyPolicy")

        class Watched(policy):
            def act(self, obs):
                seen.append((obs.image.shape, obs.image.std() > 10))
                return super().act(obs)
        record = run_trial(PICK, 0, Watched)
        self.assertEqual(record["error"], "")
        self.assertEqual(set(seen), {((240, 320, 3), True)})


if __name__ == "__main__":
    unittest.main()
