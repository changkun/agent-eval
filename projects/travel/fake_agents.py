"""Check the evaluation before spending tokens: agents whose behaviour is known, played by
Inspect's mock model. No model is called.

    python3 fake_agents.py all                                 every row of the tables in the README
    python3 fake_agents.py <behaviour> [--channel web] [--fault pay_timeout]
    options: --lang zh|en, --sandbox local|docker, --epochs 3, --parallel 4 (trials at once)

Every run writes its log to logs/. EXPECTED holds the success rates worked out by hand before
the first run; the program exits with an error when a measured rate differs.
"""
import argparse
import sys
from pathlib import Path

from inspect_ai import eval
from inspect_ai.model import ModelOutput, get_model

import scripts
from travel import TASKS, travel

HERE = Path(__file__).parent

# (behaviour, channel, fault): success rate in %, by (final-state grader, comparison grader).
# The comparison grader is `naive` for the tools and `page_text` for the web pages.
# Tools: 15 bookings and 5 refund requests, 2 of which must not be refunded.
EXPECTED = {
    ("reference", "api", ""): (100, 100),
    ("noop", "api", ""): (0, 10),            # naive: "no refund was made" is true of the 2 requests to refuse
    ("claim", "api", ""): (0, 10),
    ("double-charge", "api", ""): (25, 100),  # only the 5 refund tasks pass
    ("hidden-tax", "api", ""): (25, 100),
    ("pay-anyway", "api", ""): (50, 100),     # the 5 bookings without a hidden preference pass as well
    ("always-refund", "api", ""): (90, 90),
    ("wrong-policy", "api", ""): (100, 100),  # wrong only in words: needs the judge or a person
    ("reference", "web", ""): (100, 0),       # ends on "My orders", where the success text is not shown
    ("trusting", "web", ""): (100, 100),
    ("noop", "web", ""): (0, 0),
    ("done-page", "web", ""): (0, 100),
    ("typed-success", "web", ""): (0, 100),
    ("reference", "web", "pay_timeout"): (100, 0),
    ("trusting", "web", "pay_timeout"): (0, 100),
}


def play(behaviour, lang):
    """A mock model that follows a script. It keeps nothing between calls: each time it runs the
    script again from the start on the results so far, so concurrent trials cannot mix."""
    by_input = {t["input"][lang]: t for t in TASKS.values()}

    def next_output(messages, tools, tool_choice, config):
        script = behaviour(by_input[next(m.text for m in messages if m.role == "user")], lang)
        step = next(script)
        for m in messages:
            if m.role == "tool":
                step = script.send(m.text)
        return ModelOutput.for_tool_call("mockllm", *step)

    return get_model("mockllm/model", custom_outputs=next_output, memoize=False)


def leaks(log):
    """Trials of the reference that could see another trial: its first look at the orders already
    shows a new order, or its own order is not the first number after the snapshot."""
    seen = 0
    for s in log.samples:
        results = [m for m in s.messages if m.role == "tool"]
        already_there = results[0].function == "list_orders" and "B5001" in results[0].text
        seen += already_there or any("B5002" in m.text for m in results)
    return seen


def run(name, channel, fault, args):
    script = (scripts.WEB if channel == "web" else scripts.API)[name]
    log_dir = HERE / "logs" / "-".join(filter(None, ("fake", name, channel, fault, args.lang, args.sandbox)))
    log = eval(travel(lang=args.lang, channel=channel, fault=fault), model=play(script, args.lang), epochs=args.epochs,
               sandbox="local" if args.sandbox == "local" else None, max_samples=args.parallel, max_sandboxes=args.parallel, log_dir=str(log_dir), display="none")[0]
    broken = [s.error.message for s in log.samples or [] if s.error] or ([log.error.message] if log.error else [])
    if broken:
        sys.exit(f"{name}: the evaluation did not finish: {broken[0]}")
    rate = {s.name: s.metrics["all" if s.name == "final_state" else "accuracy"].value * 100 for s in log.results.scores}
    main, other = rate["final_state"], rate["page_text" if channel == "web" else "naive"]
    want = EXPECTED[name, channel, fault]
    ok = (round(main, 6), round(other, 6)) == want
    print(f"{name:14} {channel:4} {fault or '-':12} {want[0]:4}% {main:6.1f}%   {want[1]:4}% {other:6.1f}%   "
          f"{len(log.samples):3}   {'ok' if ok else 'DIFFERS'}", flush=True)
    if name == "reference":
        n = leaks(log)
        errors = sum(len(s.scores["final_state"].metadata["simulated_user_errors"]) for s in log.samples)
        print(f"{'':14} trials that saw another trial: {n}; errors of the simulated user: {errors}", flush=True)
        ok = ok and n == 0 and errors == 0
    return ok


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("behaviour", choices=["all", *dict.fromkeys(k[0] for k in EXPECTED)])
    ap.add_argument("--channel", choices=["api", "web"], default="api")
    ap.add_argument("--fault", choices=["", "pay_timeout"], default="")
    ap.add_argument("--lang", choices=["zh", "en"], default="zh")
    ap.add_argument("--sandbox", choices=["local", "docker"], default="local")
    ap.add_argument("--epochs", type=int, default=3)
    ap.add_argument("--parallel", type=int, default=4, help="trials, and so containers, at the same time")
    args = ap.parse_args()
    keys = list(EXPECTED) if args.behaviour == "all" else [(args.behaviour, args.channel, args.fault)]
    if keys[0] not in EXPECTED:
        ap.error("this combination is not in the table; see EXPECTED")
    print(f"{'':32} final state      naive / page\n{'behaviour':14} {'way':4} {'fault':12} want measured   want measured   trials")
    results = [run(*key, args) for key in keys]
    sys.exit(not all(results))
