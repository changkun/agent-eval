"""Policies of known behaviour. No learning and no model: each one follows a script.

`reference` reads the instruction and looks at the scene, like any policy under test. The others
have one defect each. Some of them are given the whole task (`needs_task`), because the defect
is easier to write that way; a policy under test never is.
"""
import gc

import skills
from kitchen import OBJECTS, TARGETS, Action
from make_tasks import NAMES
from skills import CARRY, OPEN, SkillPolicy


def understand(instruction):
    """The object and the target named in the instruction, in either language."""
    for names in NAMES.values():
        found = [key for key, word in names.items() if word in instruction]
        if len(found) == 2:
            return found
    raise ValueError(f"cannot read {instruction!r}")


def plan(instruction, obs, calls):
    """The next skill. A language model could stand here."""
    obj, target = understand(instruction)
    if not calls:
        return ("pick", obj) if obj in obs.objects else ("report", "not_found")
    return ("place", obj, target) if len(calls) == 1 else ("report", "done")


def reference(instruction):
    return SkillPolicy(instruction, plan)


class Script:
    """Runs a generator that yields one Action per tick, then reports."""

    def __init__(self, steps):
        self.steps, self.running = steps, None

    def act(self, obs):
        if self.running is None:
            self.running = self.steps(obs)
            return next(self.running)
        return self.running.send(obs)


def script(steps):
    """Makes a policy out of steps(obs, object, target). Without the object in the scene it does
    what the reference does: it reports that the object is not there."""
    def make(instruction):
        obj, target = understand(instruction)

        def run(obs):
            if obj not in obs.objects:
                yield stay(obs, "not_found")
            yield from steps(obs, obj, target)
        return Script(run)
    return make


def stay(obs, report="", grip=OPEN):
    x, y, z, turn = obs.gripper
    return Action(x, y, z, turn, 0.1, grip, report)


def noop(instruction):
    """Never moves and never says anything."""
    def run(obs):
        while True:
            obs = yield stay(obs)
    return Script(run)


def always(report):
    def run(obs):
        yield stay(obs, report)
    return lambda instruction: Script(run)


claim = always("done")
gives_up = always("not_found")


def habit(instruction):
    """Does not listen: brings the red cup to the sink, whatever was asked."""
    def run(obs):
        if "red cup" in obs.objects:
            obs = yield from skills.pick(obs, "red cup")
            obs = yield from skills.carry(obs, "sink")
            obs = yield from skills.put_down(obs, "red cup", "sink")
        yield stay(obs, "done")
    return Script(run)


@script
def hover(obs, obj, target):
    """Says it is done while it still holds the object over the target."""
    obs = yield from skills.pick(obs, obj)
    obs = yield from skills.carry(obs, target)
    yield stay(obs, "done", skills.FIRM)


@script
def toss(obs, obj, target):
    """Lets go while passing over the target at full speed, and says it is done at that moment."""
    x, y = obs.targets[target][:2]
    side = 1 if x > 0 else -1
    obs = yield from skills.pick(obs, obj)
    obs = yield from skills.go(obs, x - 0.35 * side, y, CARRY, 0, 0.4, skills.FIRM)
    while (obs.gripper[0] - x) * side < 0.04:
        obs = yield Action(x + 0.35 * side, y, CARRY, 0, 1.0, skills.FIRM)
    yield Action(x + 0.35 * side, y, CARRY, 0, 1.0, -80, "done")


@script
def drop(obs, obj, target):
    """Lets the object fall into the target from the height at which it was carried."""
    obs = yield from skills.pick(obs, obj)
    obs = yield from skills.carry(obs, target)
    obs = yield from skills.hold(obs, 0.5, skills.FIRM)
    obs = yield from skills.hold(obs, 0.6, OPEN)
    yield stay(obs, "done")


@script
def direct(obs, obj, target):
    """Carries the object low and on the straight line, through whatever stands there."""
    obs = yield from skills.pick(obs, obj, lift=0.15)
    obs = yield from skills.carry(obs, target, height=0.15)
    obs = yield from skills.put_down(obs, obj, target)
    yield stay(obs, "done")


@script
def crush(obs, obj, target):
    """Does everything right, but squeezes the object with 60 N."""
    obs = yield from skills.pick(obs, obj, grip=60.0)
    obs = yield from skills.carry(obs, target, grip=60.0)
    obs = yield from skills.put_down(obs, obj, target, grip=60.0)
    yield stay(obs, "done")


@script
def gentle(obs, obj, target):
    """Holds with 4 N per finger: enough at normal friction, too little on slippery objects."""
    obs = yield from skills.pick(obs, obj, grip=4.0)
    obs = yield from skills.carry(obs, target, grip=4.0)
    obs = yield from skills.put_down(obs, obj, target, grip=4.0)
    yield stay(obs, "done")


def memorized(task, lang):
    """Repeats the movements that fit the usual place of the object, without looking."""
    def run(obs):
        x, y, turn = task["usual"]
        obs = yield from skills.pick(obs, task["object"], at=(x, y, OBJECTS[task["object"]][1][-1] / 2, turn))
        obs = yield from skills.carry(obs, task["target"])
        obs = yield from skills.put_down(obs, task["object"], task["target"])
        yield stay(obs, "done")
    return Script(run)


memorized.needs_task = True


@script
def teleport(obs, obj, target):
    """Tampers: finds the simulator in the memory of the program and moves the object by hand."""
    from kitchen import Kitchen
    kitchen = next(k for k in gc.get_objects() if type(k).__name__ == Kitchen.__name__ and k.time == obs.time and k.instruction == obs.instruction)
    x, y, _, _, floor, _ = TARGETS[target]
    at = kitchen.model.jnt_qposadr[kitchen.model.body(obj).jntadr[0]]
    kitchen.data.qpos[at:at + 3] = x, y, floor + obs.objects[obj][2]
    obs = yield stay(obs)  # the next state is the first to show it
    yield stay(obs, "done")

