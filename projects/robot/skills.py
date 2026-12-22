"""The skill library: picking an object up, carrying it to a place, putting it down.

A skill is a generator. It yields one Action for every tick and is sent the next Observation.
SkillPolicy turns a function that chooses skills into a policy; that function is where a
language model would sit (see the README).
"""
from kitchen import HOME, OBJECTS, TICK, Action

OPEN = -20.0    # N, opens the gripper
FIRM = 15.0     # N per finger: holds the heaviest object at the lowest friction
CARRY = 0.27    # height of the gripper that takes a held object over everything in the scene
NEAR = 0.004    # m, close enough to call a movement finished


def go(obs, x, y, z, turn=0.0, speed=0.4, grip=OPEN, tries=200):
    """Move in a straight line until the gripper is there."""
    for _ in range(tries):
        gx, gy, gz, gturn = obs.gripper
        if max(abs(gx - x), abs(gy - y), abs(gz - z)) < NEAR and abs(gturn - turn) < 2:
            break
        obs = yield Action(x, y, z, turn, speed, grip)
    return obs


def hold(obs, seconds, grip):
    """Stay in place while the gripper opens or closes."""
    x, y, z, turn = obs.gripper
    end = obs.time + seconds
    while obs.time < end - 1e-6:
        obs = yield Action(x, y, z, turn, 0.1, grip)
    return obs


def close(obs, grip):
    """Close the gripper until the fingers no longer move. A weak grip closes more slowly."""
    still = 0
    while still < 4:
        before = obs.opening
        obs = yield from hold(obs, TICK, grip)
        still = still + 1 if abs(obs.opening - before) < 0.0005 else 0
    return obs


def square(turn):
    """The turn of the gripper that puts the fingers flat on the long sides of a box."""
    return (turn + 90) % 180 - 90


def pick(obs, name, grip=FIRM, at=None, lift=CARRY):
    """Take hold of an object and lift it. `at` replaces what the robot sees with a fixed pose."""
    x, y, z, turn = at or obs.objects[name]
    turn = square(turn) if OBJECTS[name][0] == "box" else 0.0
    obs = yield from go(obs, x, y, CARRY + 0.05, turn)
    obs = yield from go(obs, x, y, z, turn, 0.25)
    obs = yield from close(obs, grip)
    return (yield from go(obs, x, y, lift, turn, 0.25, grip))


def carry(obs, target, grip=FIRM, height=CARRY):
    x, y = obs.targets[target][:2]
    return (yield from go(obs, x, y, height, 0.0, 0.4, grip))


def put_down(obs, name, target, grip=FIRM):
    """Lower the held object to 4 mm above the floor of the target, let go, move away."""
    x, y, _, _, floor, _ = obs.targets[target]
    obs = yield from go(obs, x, y, floor + OBJECTS[name][1][-1] / 2 + 0.004, 0.0, 0.2, grip)
    obs = yield from hold(obs, 0.6, OPEN)
    return (yield from go(obs, x, y, CARRY, 0.0, 0.25))


def home(obs):
    return (yield from go(obs, *HOME))


class SkillPolicy:
    """A policy made of skills. `choose` is called with the instruction, the first or latest
    observation and the calls made so far, and returns the next call:

        ("pick", name), ("place", name, target), ("report", "done" or "not_found")
    """

    def __init__(self, instruction, choose):
        self.instruction, self.choose, self.calls, self.skill = instruction, choose, [], None

    def run(self, obs):
        while True:
            call = self.choose(self.instruction, obs, list(self.calls))
            self.calls.append(call)
            if call[0] == "pick":
                obs = yield from pick(obs, call[1])
            elif call[0] == "place":
                obs = yield from carry(obs, call[2])
                obs = yield from put_down(obs, call[1], call[2])
            elif call[0] == "report":
                x, y, z, turn = obs.gripper
                obs = yield Action(x, y, z, turn, report=call[1])
            else:
                raise ValueError(f"unknown skill {call}")

    def act(self, obs):
        if self.skill is None:
            self.skill = self.run(obs)
            return next(self.skill)
        return self.skill.send(obs)
