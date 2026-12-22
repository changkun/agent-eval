"""Pictures of one trial, for a second opinion by a person or by a model that reads images.

    python3 -m pip install -r video/requirements.txt
    python3 keyframes.py logs/fake-direct-nominal-nominal-zh/pick-05-0.json

Repeats the trial from its seed and writes eight pictures of it as one image next to the record:
the start, six moments up to the report, and the end. The question to ask about it is in
prompts/judge.en.md and prompts/judge.zh.md. No model is called here.
"""
import json
import sys
from pathlib import Path

import mujoco
from PIL import Image, ImageDraw

import grader
from kitchen import STEP
from robot import load, run_trial

WIDTH, HEIGHT = 640, 420


def main(path):
    path = Path(path)
    old = json.loads(path.read_text(encoding="utf-8"))
    task = next(t for t in grader.load_tasks() if t["id"] == old["task"])
    end = old["samples"][-1]["t"]
    times = [old["report_time"] * i / 6 for i in range(7)] + [end]
    times[0] = STEP
    pictures, renderer = [], []

    def watch(kitchen):
        if not renderer:
            renderer.append(mujoco.Renderer(kitchen.model, HEIGHT, WIDTH))
        while len(pictures) < len(times) and kitchen.data.time >= times[len(pictures)] - STEP / 2:
            renderer[0].update_scene(kitchen.data, "view")
            picture = Image.fromarray(renderer[0].render())
            ImageDraw.Draw(picture).text((12, 10), f"{len(pictures) + 1}   {kitchen.data.time:.1f} s", fill="black", font_size=22)
            pictures.append(picture)

    new = run_trial(task, old["trial"], load(old["policy"]), old["lang"], old["start"], old["physics"], watch)
    if new["samples"] != old["samples"]:
        sys.exit("the repeated trial differs from the record; was the policy or the machine another one?")
    sheet = Image.new("RGB", (2 * WIDTH, 4 * HEIGHT))
    for i, picture in enumerate(pictures):
        sheet.paste(picture, (i % 2 * WIDTH, i // 2 * HEIGHT))
    out = path.with_suffix(".jpg")
    sheet.save(out, quality=88)
    print(f"{out}: {len(pictures)} pictures. Instruction: {old['instruction']}")


if __name__ == "__main__":
    main(sys.argv[1])
