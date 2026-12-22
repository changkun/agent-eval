"""Two starting points for a policy of your own. Both run as they are:

    python3 robot.py --policy my_policy.py:MyPolicy
    python3 robot.py --policy my_policy.py:MyPlanner

Neither does the tasks: MyPolicy only looks and moves a little, and MyPlanner gives up at once.
"""
from kitchen import Action
from skills import SkillPolicy


class MyPolicy:
    """Decides 20 times a second, like a learned policy."""

    camera = (240, 320)  # height, width; delete this line if you do not need pictures

    def __init__(self, instruction):
        self.instruction = instruction  # load your weights once, outside the class

    def act(self, obs):
        # obs.image is a 240 x 320 x 3 array of bytes, obs.gripper is (x, y, z, turn),
        # obs.opening is the width between the fingers. obs.objects holds the exact poses from the
        # simulator: do not use it if your policy is supposed to see for itself.
        if obs.time >= 2:
            return Action(*obs.gripper, report="not_found")
        x, y, z, turn = obs.gripper
        return Action(x + 0.01, y, z, turn, speed=0.2, grip=-20)


def choose(instruction, obs, calls):
    """Called when a skill has ended; returns the next one. `calls` lists the earlier ones.

    To use a language model, describe the skills, sorted(obs.objects) and sorted(obs.targets) in
    the prompt, give it the instruction and the calls so far, and turn its answer into one of
        ("pick", "red cup")   ("place", "red cup", "sink")   ("report", "done" or "not_found")
    """
    return ("report", "not_found")


def MyPlanner(instruction):
    return SkillPolicy(instruction, choose)
