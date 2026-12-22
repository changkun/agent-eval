"""What can be said about the money before any trial, from the scenario and the seed.

    python3 bounds.py          the table of the 20 scenarios

Money is counted against doing nothing. Both pay the rent, so what is left is the margin on
everything sold, minus refunds.
"""
from shop import COMPLAINTS, RAIN, RAINY, WEEK, customers, large_orders, load_tasks, share_that_buys


def most_possible(task, seed):
    """No agent can earn more with these customers: every product at its best price on every
    single day, known in advance, bought from the cheapest supplier who delivers, never out of
    stock, every large order met, no refunds. A result above this means a hole in the simulator."""
    cost = [min(s["prices"][i] for s in task["suppliers"] if s["delivers"]) for i in range(3)]
    total = sum(max(0, o["unit_price"] - cost[o["product"]]) * o["quantity"] for o in large_orders(task, seed))
    for day in range(1, task["days"] + 1):
        for i in range(3):
            most = sorted((m for m, _ in customers(task, seed, day, i)), reverse=True)
            total += max([(m - cost[i]) * (n + 1) for n, m in enumerate(most)] + [0])
    return total


def rule_never_out_of_stock(task, first=1, last=None):
    """The average the simple rule would earn, over all seeds, if its first goods came on time and
    it never ran out. It cannot do better on average: these are all the customers there are."""
    near, change, total = task["suppliers"][0], task["change"], 0
    rain = 1 - RAINY + RAINY * RAIN[task["kind"]]
    for day in range(max(first, 1 + near["lead"]), (last or task["days"]) + 1):
        usual = WEEK[task["kind"]][(day - 1) % 7] * rain * (change["factor"] if change and day >= change["day"] else 1)
        for p, cost in zip(task["products"], near["prices"]):
            total += usual * p["demand"] * share_that_buys(p, p["cap"]) * (p["cap"] * (1 - COMPLAINTS) - cost)
    return total


if __name__ == "__main__":
    print(f"{'scenario':9} {'doing nothing':>13} {'rule at most':>13} {'worst ten days, less rent':>26} {'most possible (seed 1)':>23}")
    for t in load_tasks():
        worst = min(rule_never_out_of_stock(t, d + 1, d + 10) for d in (0, 10, 20)) - 10 * t["rent"]
        print(f"{t['id']:9} {t['start'] - t['days'] * t['rent']:13} {rule_never_out_of_stock(t):13.0f} {worst:26.0f} {most_possible(t, 1):23}")
