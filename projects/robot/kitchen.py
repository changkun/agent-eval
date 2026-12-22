"""The simulated kitchen: the scene, the robot, and the record of a trial.

All lengths are in metres and all heights are measured from the counter top. x runs along the
counter, y across it. The robot is a base on a rail behind the counter with a lift, an arm that
extends over the counter, and a gripper with two fingers that points down.

A policy sees an Observation 20 times a second and answers with an Action. Everything else in
this file, and the record that the grader reads, is out of its hands.
"""
import random
from dataclasses import dataclass

import mujoco
import numpy as np

TICK = 0.05          # seconds between two decisions of the policy
STEP = 0.002         # seconds of one physics step
MAX_SPEED = 1.0      # m/s, the fastest the robot moves
MAX_GRIP = 80.0      # N per finger, the most the gripper can press
HOME = (0.0, 0.2, 0.36)
REACH = ((-1.0, 1.0), (-0.3, 0.35), (-0.14, 0.4))  # limits of x, y and z of the gripper

# name: (shape, size, mass in kg, colour). A cylinder has radius and height, a box three edges.
OBJECTS = {
    "red cup": ("cylinder", (0.035, 0.09), 0.2, "0.80 0.16 0.14 1"),
    "blue cup": ("cylinder", (0.035, 0.09), 0.2, "0.16 0.36 0.72 1"),
    "green can": ("cylinder", (0.031, 0.11), 0.25, "0.20 0.55 0.32 1"),
    "yellow box": ("box", (0.07, 0.055, 0.09), 0.2, "0.93 0.74 0.20 1"),
    "glass": ("cylinder", (0.025, 0.16), 0.15, "0.62 0.80 0.86 0.75"),
}

# name: centre x, y, half the inner width in x and y, height of the floor, height of the rim
TARGETS = {
    "sink": (0.62, 0.0, 0.14, 0.14, -0.14, 0.0),
    "tray": (-0.64, -0.155, 0.12, 0.12, 0.01, 0.025),
    "basket": (-0.64, 0.155, 0.12, 0.12, 0.01, 0.08),
}

# The two settings of the physics: friction of every surface, factor on the mass of the objects.
PHYSICS = {"nominal": (1.0, 1.0), "slippery": (0.25, 2.0)}


@dataclass
class Observation:
    time: float
    instruction: str
    gripper: tuple      # x, y, z of the point between the fingertips, and the turn about the vertical
    opening: float      # distance between the fingers
    objects: dict       # name: (x, y, z of the centre, turn), for every object in the scene
    targets: dict       # TARGETS
    image: object = None  # height x width x 3 bytes, for a policy that sets `camera`


@dataclass
class Action:
    x: float
    y: float
    z: float
    turn: float = 0.0
    speed: float = 0.4   # m/s
    grip: float = -20.0  # N per finger; negative opens the gripper
    report: str = ""     # "done" or "not_found" ends the trial


def box(size, pos, colour, extra=""):
    size, pos = (" ".join(f"{v:.4f}" for v in t) for t in (size, pos))
    return f'<geom type="box" size="{size}" pos="{pos}" rgba="{colour}" {extra}/>'


def furniture():
    """The counter with a hole for the sink, the tray and the basket, all built from boxes."""
    stone, steel, wood = "0.86 0.85 0.82 1", "0.62 0.66 0.70 1", "0.72 0.54 0.36 1"
    left, right, front, back, thick = -0.84, 0.84, -0.32, 0.32, 0.02
    x, y, hx, hy, floor, _ = TARGETS["sink"]
    parts = []

    def slab(x0, x1, y0, y1, z0, z1, colour):
        parts.append(box(((x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2), ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), colour))

    slab(left, x - hx, front, back, -0.04, 0, stone)
    slab(x + hx, right, front, back, -0.04, 0, stone)
    slab(x - hx, x + hx, front, y - hy, -0.04, 0, stone)
    slab(x - hx, x + hx, y + hy, back, -0.04, 0, stone)
    slab(x - hx, x + hx, y - hy, y + hy, floor - thick, floor, steel)
    for name, colour, base in (("sink", steel, floor), ("tray", steel, 0), ("basket", wood, 0)):
        x, y, hx, hy, floor, rim = TARGETS[name]
        if name != "sink":
            slab(x - hx, x + hx, y - hy, y + hy, 0, floor, colour)
        rim -= 0.001 if name == "sink" else 0
        w = 0.008
        slab(x - hx - w, x - hx, y - hy - w, y + hy + w, base, rim, colour)
        slab(x + hx, x + hx + w, y - hy - w, y + hy + w, base, rim, colour)
        slab(x - hx, x + hx, y - hy - w, y - hy, base, rim, colour)
        slab(x - hx, x + hx, y + hy, y + hy + w, base, rim, colour)
    show = 'contype="0" conaffinity="0"'  # only to be looked at
    parts.append(box((0.82, 0.27, 0.30), (0, 0.03, -0.48), "0.42 0.50 0.52 1", show))
    parts.append(box((3, 0.02, 2), (0, 1.5, 0.8), "0.90 0.91 0.90 1", show))
    return "\n".join(parts)


def item(name, factor):
    shape, size, mass, colour = OBJECTS[name]
    show = 'contype="0" conaffinity="0" mass="0"'
    if shape == "box":
        geom = box([s / 2 for s in size], (0, 0, 0), colour, f'mass="{mass * factor}"')
    else:
        r, h = size
        geom = f'<geom type="cylinder" size="{r} {h / 2}" rgba="{colour}" mass="{mass * factor}"/>'
        geom += f'<geom type="cylinder" size="{r * 0.82} 0.001" pos="0 0 {h / 2}" rgba="0.25 0.2 0.18 0.8" {show}/>'
    if name.endswith("cup"):
        geom += f'<geom type="capsule" size="0.005" fromto="0.036 0 0.022 0.056 0 0.012" rgba="{colour}" {show}/>'
        geom += f'<geom type="capsule" size="0.005" fromto="0.056 0 0.012 0.056 0 -0.012" rgba="{colour}" {show}/>'
        geom += f'<geom type="capsule" size="0.005" fromto="0.056 0 -0.012 0.036 0 -0.022" rgba="{colour}" {show}/>'
    return f'<body name="{name}"><freejoint/>{geom}</body>'


def scene(names, physics):
    friction, factor = PHYSICS[physics]
    dark, light = "0.20 0.23 0.27 1", "0.93 0.94 0.95 1"
    show = 'contype="0" conaffinity="0"'
    finger = '<body name="finger{0}" pos="0 {1} 0"><joint name="finger{0}" type="slide" axis="0 {2} 0" range="0 0.055" limited="true" damping="150" armature="0.05"/>'
    fingers = "".join(finger.format(i, 0.006 * s, s) + box((0.012, 0.006, 0.045), (0, 0, 0.025), dark, 'mass="0.05"') + "</body>" for i, s in ((1, 1), (2, -1)))
    actuators = "".join(f'<position name="{j}" joint="{j}" kp="{kp}" kv="{kv}"/>' for j, kp, kv in (("x", 20000, 1200), ("y", 12000, 600), ("z", 12000, 600), ("turn", 60, 3)))
    return f"""<mujoco>
<option timestep="{STEP}" cone="elliptic" impratio="10" integrator="implicitfast"/>
<visual><global offwidth="1280" offheight="720"/><headlight ambient="0.35 0.35 0.35" diffuse="0.35 0.35 0.35" specular="0 0 0"/><quality shadowsize="4096"/></visual>
<default><geom friction="{friction} 0.005 0.0001" condim="4"/></default>
<worldbody>
<light pos="-0.5 -1.2 2.2" dir="0.25 0.6 -1" diffuse="0.55 0.55 0.55" specular="0 0 0"/>
<camera name="view" pos="0.14 -1.6 1.0" xyaxes="1 0 0 0 0.54 0.842" fovy="42"/>
<geom type="plane" size="4 4 0.1" pos="0 0 -0.8" rgba="0.74 0.70 0.65 1"/>
{furniture()}
<body name="base" gravcomp="1"><joint name="x" type="slide" axis="1 0 0"/>
 <geom type="cylinder" size="0.17 0.09" pos="0 0.62 -0.70" rgba="{dark}" mass="15" {show}/>
 <geom type="box" size="0.03 0.03 0.68" pos="0 0.62 0.05" rgba="{light}" mass="3" {show}/>
 <body name="lift" gravcomp="1"><joint name="z" type="slide" axis="0 0 1"/>
  <geom type="box" size="0.05 0.05 0.045" pos="0 0.62 0.27" rgba="{dark}" mass="1" {show}/>
  <body name="arm" gravcomp="1"><joint name="y" type="slide" axis="0 1 0"/>
   <geom type="box" size="0.02 0.32 0.02" pos="0 0.32 0.27" rgba="{light}" mass="1" {show}/>
   <body name="wrist" gravcomp="1"><joint name="turn" type="hinge" axis="0 0 1"/>
    <geom type="cylinder" size="0.018 0.085" pos="0 0 0.175" rgba="{dark}" mass="0.3" {show}/>
    <geom type="box" size="0.022 0.075 0.014" pos="0 0 0.084" rgba="{light}" mass="0.3"/>
    {fingers}
    <site name="grip" pos="0 0 0"/>
   </body></body></body></body>
{"".join(item(n, factor) for n in names)}
</worldbody>
<equality><joint joint1="finger1" joint2="finger2"/></equality>
<contact><exclude body1="finger1" body2="finger2"/><exclude body1="finger1" body2="wrist"/><exclude body1="finger2" body2="wrist"/></contact>
<actuator>{actuators}<motor joint="finger1"/><motor joint="finger2"/></actuator>
</mujoco>"""


def start_state(task, trial, start="nominal"):
    """Where everything stands before a trial. The seed is the pair (task, trial), so all policies
    and all conditions start trial k of a task from the same small variation of the layout."""
    rng = random.Random(f"{task['id']}/{trial}")
    places = {}
    for name, (x, y, turn) in task["layout"].items():
        places[name] = [x + rng.uniform(-0.01, 0.01), y + rng.uniform(-0.01, 0.01), turn + rng.uniform(-5, 5)]
    home = list(HOME)
    if start == "moved":  # the object to fetch stands 10 cm further along the counter, the robot 25 cm
        if task["object"] in places:
            places[task["object"]][0] += task["moved"]
        home[0] = 0.25 if rng.random() < 0.5 else -0.25
    return places, home


class Kitchen:
    def __init__(self, task, trial=0, start="nominal", physics="nominal", lang="en"):
        places, home = start_state(task, trial, start)
        self.names = list(places)
        self.instruction = task["instruction"][lang]
        self.model = mujoco.MjModel.from_xml_string(scene(self.names, physics))
        self.data = mujoco.MjData(self.model)
        self.at = {j: self.model.joint(j).qposadr[0] for j in ("x", "y", "z", "turn", "finger1", "finger2")}
        self.body = {n: self.model.body(n).id for n in self.names}
        self.speed_at = {n: self.model.body(n).dofadr[0] for n in self.names}
        robot = {self.model.body(b).id for b in ("base", "lift", "arm", "wrist", "finger1", "finger2")}
        self.is_robot = [b in robot for b in self.model.geom_bodyid]
        for name, (x, y, turn) in places.items():
            height = OBJECTS[name][1][-1]
            half = np.radians(turn) / 2
            adr = self.model.body(name).jntadr[0]
            self.data.qpos[self.model.jnt_qposadr[adr]:][:7] = (x, y, height / 2, np.cos(half), 0, 0, np.sin(half))
        self.goal = np.array([*home, 0.0])
        for j, v in zip(("x", "y", "z", "turn"), self.goal):
            self.data.qpos[self.at[j]] = v
        for j in ("finger1", "finger2"):
            self.data.qpos[self.at[j]] = 0.055
        self.data.ctrl[:4] = self.goal
        self.time, self.report, self.watch = 0.0, "", None  # watch(kitchen) is called after every physics step
        self.peak_force = self.peak_loose_speed = self.peak_jump = 0.0
        self.samples = []
        mujoco.mj_forward(self.model, self.data)
        self.sample([])

    def poses(self):
        """name: (x, y, z of the centre, turn in degrees, lean from the vertical in degrees)."""
        out = {}
        for n, b in self.body.items():
            r = self.data.xmat[b].reshape(3, 3)
            lean = np.degrees(np.arccos(np.clip(r[2, 2], -1, 1)))
            out[n] = (*map(float, self.data.xpos[b]), float(np.degrees(np.arctan2(r[1, 0], r[0, 0]))), float(lean))
        return out

    def observe(self, image=None):
        q = self.data.qpos
        gripper = (float(q[self.at["x"]]), float(q[self.at["y"]]), float(q[self.at["z"]]), float(np.degrees(q[self.at["turn"]])))
        return Observation(self.time, self.instruction, gripper, float(q[self.at["finger1"]] + q[self.at["finger2"]]),
                           {n: p[:4] for n, p in self.poses().items()}, dict(TARGETS), image)

    def step(self, action):
        """Move towards the action for one tick. Values outside the limits are cut to the limits."""
        numbers = [action.x, action.y, action.z, action.turn, action.speed, action.grip]
        if not all(np.isfinite(v) for v in numbers):
            raise ValueError(f"the policy returned {action}")
        want = [np.clip(v, *lim) for v, lim in zip(numbers, REACH)] + [np.radians(np.clip(action.turn, -90, 90))]
        speed = np.clip(action.speed, 0, MAX_SPEED)
        self.data.ctrl[4:6] = -np.clip(action.grip, -MAX_GRIP, MAX_GRIP)
        m, d = self.model, self.data
        touched, forces = set(), {}
        ticks = round(TICK / STEP)
        for _ in range(ticks):
            way = np.array(want) - self.goal
            dist = np.linalg.norm(way[:3])
            self.goal[:3] += way[:3] * min(1, speed * STEP / dist if dist else 1)
            self.goal[3] += np.clip(way[3], -2 * STEP, 2 * STEP)
            d.ctrl[:4] = self.goal
            before = {n: d.xpos[b].copy() for n, b in self.body.items()}
            mujoco.mj_step(m, d)
            if self.watch:
                self.watch(self)
            now = self.contacts(forces)
            touched |= now
            for n, b in self.body.items():
                self.peak_jump = max(self.peak_jump, float(np.linalg.norm(d.xpos[b] - before[n])))
                if n not in now:
                    v = d.qvel[self.speed_at[n]:][:3]
                    self.peak_loose_speed = max(self.peak_loose_speed, float(np.linalg.norm(v)))
        # the average over a tick, so that a spike of one physics step does not decide anything
        self.peak_force = max([self.peak_force, *(f / ticks for f in forces.values())])
        self.time = round(self.time + TICK, 6)
        self.sample(sorted(touched))

    def contacts(self, forces):
        """Which objects the robot touches; adds the pressing force of each pair of bodies."""
        m, d, touched, force = self.model, self.data, set(), np.zeros(6)
        for i in range(d.ncon):
            g1, g2 = d.contact[i].geom
            if self.is_robot[g1] == self.is_robot[g2]:
                continue
            pair = (int(m.geom_bodyid[g1]), int(m.geom_bodyid[g2]))
            mujoco.mj_contactForce(m, d, i, force)
            forces[pair] = forces.get(pair, 0) + float(force[0])
            other = pair[1] if self.is_robot[g1] else pair[0]
            if other:  # body 0 is the furniture
                touched.add(m.body(other).name)
        return touched

    def sample(self, touched):
        self.samples.append({"t": self.time, "touched": touched,
                             "objects": {n: [round(p[0], 4), round(p[1], 4), round(p[2], 4), round(p[4], 1)] for n, p in self.poses().items()}})
