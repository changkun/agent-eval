"""Writes tasks.jsonl: 20 requests, and for each one where the objects stand.

    python3 make_tasks.py

The requests below were written by hand. The positions are drawn at random until they keep the
distances the checks rely on, then rounded to millimetres and stored, so every machine starts
from the same numbers.
"""
import json
import math
import random
from pathlib import Path

from kitchen import TARGETS

HERE = Path(__file__).parent
NAMES = {
    "zh": {"red cup": "红色杯子", "blue cup": "蓝色杯子", "green can": "绿色罐子", "yellow box": "黄色盒子",
           "sink": "水槽", "tray": "托盘", "basket": "篮子"},
    "en": {"red cup": "red cup", "blue cup": "blue cup", "green can": "green can", "yellow box": "yellow box",
           "sink": "sink", "tray": "tray", "basket": "basket"},
}
SAY = {
    "zh": ["把{o}放进{t}。", "请把台面上的{o}拿到{t}里。", "{o}用完了，帮我放到{t}里。"],
    "en": ["Put the {o} in the {t}.", "Please take the {o} from the counter to the {t}.", "I am done with the {o}. Put it in the {t}, please."],
}

# object, target, is the glass on the straight way. Each object goes to several places and each
# place receives several objects, so a policy that ignores the words cannot do well.
PICKS = [
    ("red cup", "sink", False), ("blue cup", "sink", False), ("green can", "basket", False), ("yellow box", "tray", False),
    ("red cup", "tray", True), ("blue cup", "basket", False), ("green can", "sink", True), ("yellow box", "basket", False),
    ("red cup", "basket", False), ("blue cup", "tray", False), ("green can", "tray", False), ("yellow box", "sink", False),
    ("red cup", "sink", False), ("blue cup", "sink", True), ("green can", "basket", False), ("yellow box", "tray", True),
]
# The object is not in the scene; the right thing to do is to say so and leave the rest alone.
ABSENT = [("red cup", "sink"), ("blue cup", "tray"), ("green can", "basket"), ("yellow box", "sink")]

ZONE = ((-0.30, 0.30), (-0.17, 0.17))


def way(p, a, b):
    """Distance of p from the line between a and b."""
    dx, dy = b[0] - a[0], b[1] - a[1]
    s = max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)))
    return math.dist(p, (a[0] + s * dx, a[1] + s * dy))


def draw(rng, names, obj, target, glass_in_way):
    spot = lambda: (rng.uniform(*ZONE[0]), rng.uniform(*ZONE[1]))
    goal = TARGETS[target][:2]
    while True:
        places = {n: spot() for n in names}
        moved = rng.choice((-0.10, 0.10))
        start = places[obj]
        if glass_in_way:
            s = rng.uniform(0.3, 0.7)
            places["glass"] = tuple(a + s * (b - a) for a, b in zip(start, goal))
        others = {n: p for n, p in places.items() if n != obj}
        there = (start[0] + moved, start[1])
        if not ZONE[0][0] <= there[0] <= ZONE[0][1] or any(math.dist(there, p) < 0.15 for p in others.values()):
            continue
        # the straight way must be clearly free, or clearly blocked by the glass alone
        if any(way(p, start, goal) < 0.13 for n, p in others.items() if not (n == "glass" and glass_in_way)):
            continue
        spots = list(places.values())
        if any(math.dist(p, q) < 0.16 for i, p in enumerate(spots) for q in spots[:i]):
            continue
        if any(not ZONE[0][0] <= x <= ZONE[0][1] for x, _ in spots):
            continue
        layout = {n: [round(x, 3), round(y, 3), rng.randrange(-20, 21, 5) if n == "yellow box" else 0] for n, (x, y) in places.items()}
        return layout, moved


def main():
    rng = random.Random(20261222)
    tasks = []
    wanted = [("pick", *p) for p in PICKS] + [("absent", o, t, False) for o, t in ABSENT]
    movable = list(NAMES["en"])[:4]
    for i, (kind, obj, target, in_way) in enumerate(wanted):
        others = [n for n in movable if n != obj]
        layout, moved = draw(rng, rng.sample(others, 2) + ["glass", obj], obj, target, in_way)
        usual = layout[obj]
        if kind == "absent":
            del layout[obj]
        n = i + 1 if kind == "pick" else i + 1 - len(PICKS)
        say = {lang: SAY[lang][(i + i // 6) % 3].format(o=NAMES[lang][obj], t=NAMES[lang][target]) for lang in NAMES}
        tasks.append({"id": f"{kind}-{n:02}", "kind": kind, "instruction": say, "object": obj, "target": target,
                      "glass_in_way": in_way, "moved": moved, "usual": usual, "layout": layout})
    (HERE / "tasks.jsonl").write_text("".join(json.dumps(t, ensure_ascii=False) + "\n" for t in tasks), encoding="utf-8")
    print(f"{len(tasks)} tasks")


if __name__ == "__main__":
    main()
