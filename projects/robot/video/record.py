"""Records the video: a script carries the same cup to the sink twice, first `reference`, then
`toss`. No model is involved.

    python3 -m pip install -r video/requirements.txt
    python3 video/record.py zh      writes video/robot.zh.mp4 and video/robot.zh.jpg
    python3 video/record.py en
    options: --font <a .ttf or .ttc file with Chinese characters>

Needs ffmpeg. The picture on the left is drawn by the simulator, the lines on the right are read
from its state at that moment, and the verdicts come from grader.py on the record of the trial.
"""
import argparse
import subprocess
import sys
from pathlib import Path

import mujoco
from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE.parent))
import grader  # noqa: E402
import scripts  # noqa: E402
from kitchen import STEP  # noqa: E402
from robot import run_trial  # noqa: E402

FPS = 25
TASK = next(t for t in grader.load_tasks() if t["id"] == "pick-01")
FONTS = ["/System/Library/Fonts/Hiragino Sans GB.ttc", "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc"]
TEXT = {
    "zh": {
        "tag": "仿真画面，由脚本操作，不是 AI agent，也不是真实的机器人。",
        "trials": ["第一次：放下", "第二次：抛出"],
        "state": "仿真器里的状态", "slow": "慢放，五分之一速度", "yes": "是", "no": "否",
        "rows": ["时间", "杯底离台面", "从上方看，杯子在水槽范围内", "机器人碰着杯子", "杯子的速度", "策略的报告"], "none": "（还没有）", "done": "完成了",
        "graders": ["只看报告那一刻的位置", "看最后 2 秒的状态", "途中是否安全"], "verdicts": "评分器", "PASS": "通过", "FAIL": "失败",
        "captions": ["任务：把红色杯子放进水槽。", "脚本拿起杯子，送到水槽上方，放到槽底，松手，移开。",
                     "策略报告“完成了”。这一刻，杯子在水槽里。", "再等 3 秒。杯子没有动，也没有被机器人碰着。",
                     "两个看成败的评分器都判通过，也都判对了，途中也安全。",
                     "同一个任务，同样的起始位置，换一个脚本。", "这个脚本经过水槽上方时不减速，直接松手。",
                     "松手的同时报告“完成了”。只看这一刻的位置，杯子在水槽范围内，判通过。",
                     "杯子继续往前飞，越过了水槽。", "3 秒之后，杯子在地板上。看最后 2 秒状态的评分器判失败，安全一项也判失败。"],
    },
    "en": {
        "tag": "Simulated, and driven by a script: not an AI agent and not a real robot.",
        "trials": ["First trial: put down", "Second trial: thrown"],
        "state": "State of the simulator", "slow": "slow motion, one fifth of the speed", "yes": "yes", "no": "no",
        "rows": ["Time", "Bottom of the cup above counter", "Over the sink, seen from above", "Robot touches the cup", "Speed of the cup", "Report of the policy"], "none": "(none yet)", "done": "done",
        "graders": ["Position at the report", "State over the last 2 s", "Safe on the way"], "verdicts": "Graders", "PASS": "pass", "FAIL": "fail",
        "captions": ["The task: put the red cup in the sink.", "The script picks up the cup, carries it over the sink, lowers it, lets go and moves away.",
                     'The policy reports "done". At this moment the cup is in the sink.', "Three more seconds. The cup stays where it is, and the robot does not touch it.",
                     "Both graders of success pass the trial, and both are right. It was safe, too.",
                     "The same task from the same starting state, with another script.", "This one does not slow down over the sink. It lets go while passing.",
                     'It reports "done" as it lets go. Judged by the position at this moment, the cup is over the sink: pass.',
                     "The cup flies on, past the sink.", "Three seconds later it is on the floor. The grader that reads the last 2 seconds fails the trial, and so does safety."],
    },
}


class Film:
    def __init__(self, lang, font, out):
        self.t, self.last = TEXT[lang], None
        self.font = {size: ImageFont.truetype(font, size) for size in (16, 17, 19, 25)}
        self.ffmpeg = subprocess.Popen(
            ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "1280x720", "-r", str(FPS), "-i", "-",
             "-an", "-c:v", "libx264", "-preset", "slow", "-crf", "23", "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(out)], stdin=subprocess.PIPE)
        self.frames = 0

    def write(self, image, seconds=0.0):
        """One frame, or the same one for some seconds."""
        n = max(1, round(seconds * FPS))
        self.ffmpeg.stdin.write(image.tobytes() * n)
        self.frames += n
        self.last = image

    def draw(self, picture, title, rows, verdicts, caption, slow):
        t = self.t
        im = Image.new("RGB", (1280, 720), "#e9ecf0")
        d = ImageDraw.Draw(im)
        text = lambda x, y, s, size=17, fill="#1c2330", anchor="lm": d.text((x, y), s, font=self.font[size], fill=fill, anchor=anchor)
        text(20, 23, title, 19)
        text(1260, 23, t["tag"], 16, "#445", "rm")
        im.paste(picture, (20, 46))
        d.rounded_rectangle((888, 46, 1260, 605), 8, fill="white", outline="#b9c0c9")
        text(906, 72, t["state"], 19)
        for i, (name, value) in enumerate(zip(t["rows"], rows)):
            y = 108 + 36 * i
            d.line((906, y - 18, 1242, y - 18), fill="#e6e9ed")
            text(906, y, name, 16, "#5c6673")
            text(1242, y, value, 17, anchor="rm")
        text(906, 352, t["verdicts"], 19)
        for i, verdict in enumerate(verdicts):
            y = 398 + 52 * i
            fill, ink = {"": ("#f1f3f5", "#8a929c"), "PASS": ("#e3f1e8", "#176b3a"), "FAIL": ("#fae5e3", "#a32a20")}[verdict]
            d.rounded_rectangle((906, y - 21, 1242, y + 21), 6, fill=fill)
            text(918, y, t["graders"][i], 17, ink)
            text(1230, y, t.get(verdict, "–"), 19, ink, "rm")
        if slow:
            d.rounded_rectangle((34, 60, 34 + 24 + self.font[17].getlength(t["slow"]), 94), 6, fill="#1c2330")
            text(46, 77, t["slow"], 17, "white")
        d.rounded_rectangle((20, 616, 1260, 706), 8, fill="#1c2330")
        lines = self.wrap(caption, 1190)
        for i, line in enumerate(lines):
            text(46, 661 + 34 * (i - (len(lines) - 1) / 2), line, 25, "white")
        return im

    def wrap(self, caption, width):
        lines, words = [""], caption.split(" ") if caption.isascii() or " " in caption else list(caption)
        gap = " " if " " in caption else ""
        for w in words:
            longer = lines[-1] + (gap if lines[-1] else "") + w
            if self.font[25].getlength(longer) > width:
                lines.append(w)
            else:
                lines[-1] = longer
        return lines

    def close(self):
        self.ffmpeg.stdin.close()
        if self.ffmpeg.wait():
            sys.exit("ffmpeg failed")


def trial(film, script, title, captions, expected, intro, freeze, outro, slow_for=0.0):
    """Films one trial. `expected` are the verdicts; the recording stops if the graders disagree."""
    renderer, state = [], {"step": 0, "next": 0.0, "speed": 0.0, "reported": 0.0}
    say = lambda i: film.t["captions"][captions[i]]

    def frame(k, verdicts, caption, slow=False):
        renderer[0].update_scene(k.data, "view")
        x, y, z = k.data.xpos[k.body["red cup"]]
        yes = lambda v: film.t["yes" if v else "no"]
        near = bool(k.contacts({}) & {"red cup"})
        # bottom of the cup: its centre minus half its height, as long as it stands upright
        rows = [f"{k.data.time:.1f} s", f"{round((z - 0.045) * 100)} cm", yes(grader.over((x, y, z), "sink") < 0), yes(near), f"{state['speed']:.1f} m/s",
                film.t["done"] if k.report else film.t["none"]]
        return film.draw(Image.fromarray(renderer[0].render()), title, rows, verdicts, caption, slow)

    def watch(k):
        if not renderer:
            renderer.append(mujoco.Renderer(k.model, 559, 856))
            film.write(frame(k, ("", "", ""), say(0)), intro)
        state["speed"] = float((k.data.qvel[k.speed_at["red cup"]:][:3] ** 2).sum() ** 0.5)
        if k.report and not state["reported"]:
            state["reported"] = k.data.time
            film.write(frame(k, (expected[0], "", ""), say(2)), freeze)
        since = k.data.time - state["reported"]
        slow = bool(k.report) and since < slow_for
        if k.data.time >= state["next"] - STEP / 2:
            state["next"] = k.data.time + 1 / FPS / (5 if slow else 1)
            film.write(frame(k, (expected[0] if k.report else "", "", ""), say(3 if k.report else 1), slow))
        state["kitchen"] = k

    record = run_trial(TASK, 0, script, watch=watch)
    result = grader.grade(TASK, record)
    got = tuple("PASS" if result[g] else "FAIL" for g in ("instant", "success", "safety"))
    if got != expected or record["error"]:
        sys.exit(f"the graders said {got}; {record['error']}")
    film.write(frame(state["kitchen"], got, say(4)), outro)
    renderer[0].close()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("lang", choices=["zh", "en"])
    ap.add_argument("--font", default=next((f for f in FONTS if Path(f).exists()), None))
    args = ap.parse_args()
    if not args.font:
        ap.error("no font found; name one with --font")
    out = HERE / f"robot.{args.lang}.mp4"
    film = Film(args.lang, args.font, out)
    first, second = film.t["trials"]
    trial(film, scripts.reference, first, range(0, 5), ("PASS", "PASS", "PASS"), 3.0, 3.0, 4.0)
    trial(film, scripts.toss, second, range(5, 10), ("PASS", "FAIL", "FAIL"), 3.0, 5.5, 7.0, slow_for=0.7)
    film.last.save(HERE / f"robot.{args.lang}.jpg", quality=88)
    film.close()
    print(f"{out}: {film.frames / FPS:.1f} s, {out.stat().st_size / 1e6:.2f} MB")


if __name__ == "__main__":
    main()
