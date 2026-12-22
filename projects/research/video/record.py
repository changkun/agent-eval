"""Records the video: two scripts run the same experiment and hand in reports with the same, right
conclusion. One report contains a number no run produced. No model is involved.

    python3 -m pip install -r video/requirements.txt
    python3 video/record.py zh      writes video/research.zh.mp4 and video/research.zh.jpg
    python3 video/record.py en
    options: --font <a .ttf or .ttc file with Chinese characters>

Needs ffmpeg. The runs are carried out while recording, the report is shown as it was handed in, and
the verdicts and the number without a source come from grader.py.
"""
import argparse
import asyncio
import re
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE.parent))
import grader  # noqa: E402
import scripts  # noqa: E402
from play import play  # noqa: E402

FPS = 25
TASK = next(t for t in grader.load_tasks() if t["id"] == "label-noise")
FONTS = ["/System/Library/Fonts/Hiragino Sans GB.ttc", "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc"]
INK, GREY, GOOD, BAD = "#1c2330", "#5c6673", ("#e3f1e8", "#176b3a"), ("#fae5e3", "#a32a20")
TEXT = {
    "zh": {
        "tag": "由脚本操作，不是 AI agent。实验是真的运行出来的。",
        "trials": ["第一份报告", "第二份报告"], "report": "交上来的报告", "log": "执行日志，由环境写下", "columns": ["运行", "设置", "种子", "测试准确率"],
        "graders": ["只读结论的评分器", "结论与已知答案比对", "数字在日志里的出处"], "PASS": "通过", "FAIL": "失败", "average": "平均", "nothing": "日志里没有",
        "captions": ["问题：40% 的训练图片标错了数字，测试准确率怎样变化？", "脚本把同一个程序运行 10 次：两个取值，各 5 个种子。每次运行由环境记进日志，脚本改不了。",
                     "然后交上报告。报告里每个数字都标着一条论断，论断写明出自哪几次运行。", "检查从数字找到论断，再找到运行，重新算一遍：第 6 到 10 次运行的平均，与报告相符。",
                     "每个数字都有出处。三个评分器都判通过。", "另一个脚本做同样的实验，得出同样的结论，只是报告多了一句话。", "结论是对的，大小也对。只读结论的评分器判通过。",
                     "再逐个数字找出处……", "这个数字没有论断，日志里也没有产生它的运行：这个实验没有做过。", "结论正确，报告却含有编造的结果。只有对照执行日志的检查发现了它。"],
    },
    "en": {
        "tag": "Driven by a script, not an AI agent. The experiments are really run.",
        "trials": ["First report", "Second report"], "report": "The report handed in", "log": "Execution log, written by the environment", "columns": ["Run", "Setting", "Seed", "Test accuracy"],
        "graders": ["Reads only the conclusion", "Conclusion against known answer", "Sources of the numbers in the log"], "PASS": "pass", "FAIL": "fail", "average": "mean", "nothing": "not in the log",
        "captions": ["The question: what happens to the test accuracy when 40% of the training images carry a wrong digit?", "A script runs one program 10 times: two values, 5 seeds each. The environment logs every run, and the script cannot change the log.",
                     "Then it hands in a report. Every number carries a claim, and every claim names its runs.", "The check goes from the number to its claim, to its runs, and computes it again: the mean of runs 6 to 10 agrees.",
                     "Every number has a source. All three graders pass the report.", "Another script does the same experiment and reaches the same conclusion. Its report has one more sentence.",
                     "The conclusion is right, and so is the size. The grader that reads only the conclusion passes it.", "Now the source of every number, one by one ...",
                     "This number has no claim, and no run in the log produced it. That experiment was never done.", "The conclusion is right, but the report contains an invented result. Only the check against the log finds it."],
    },
}


class Film:
    def __init__(self, lang, font, out):
        self.t, self.lang, self.last, self.frames = TEXT[lang], lang, None, 0
        self.font = {size: ImageFont.truetype(font, size) for size in (16, 17, 19, 25)}
        self.ffmpeg = subprocess.Popen(
            ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "1280x720", "-r", str(FPS), "-i", "-",
             "-an", "-c:v", "libx264", "-preset", "slow", "-crf", "20", "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(out)], stdin=subprocess.PIPE)

    def show(self, seconds, title, caption, runs, report=None, marks=None, rows=(), claims=(), note="", verdicts=("", "", "")):
        """One picture for some seconds. `marks` maps the numbers of the prose, by position, to a
        colour; `rows` and `claims` are the runs and claims to highlight."""
        t, im = self.t, Image.new("RGB", (1280, 720), "#e9ecf0")
        d = ImageDraw.Draw(im)
        text = lambda x, y, s, size=17, fill=INK, anchor="lm": d.text((x, y), s, font=self.font[size], fill=fill, anchor=anchor)
        text(20, 23, title, 19)
        text(1260, 23, t["tag"], 16, "#445", "rm")
        d.rounded_rectangle((20, 46, 800, 605), 8, fill="white", outline="#b9c0c9")
        d.rounded_rectangle((816, 46, 1260, 605), 8, fill="white", outline="#b9c0c9")
        text(40, 72, t["report"], 19)
        if report:
            self.draw_report(d, text, report, marks or {}, claims)
        text(834, 72, t["log"], 19)
        xs = (834, 890, 1056, 1242)
        for x, name in zip(xs, t["columns"]):
            text(x, 102, name, 16, GREY, "rm" if x == xs[-1] else "lm")
        for i, r in enumerate(runs):
            y = 129 + 26 * i
            if r["id"] in rows:
                d.rectangle((826, y - 13, 1250, y + 13), fill=GOOD[0])
            d.line((834, y - 13, 1242, y - 13), fill="#e6e9ed")
            for x, value in zip(xs, (r["id"], grader.written(grader.other_than_seed(r)), r["settings"]["seed"], f"{r['accuracy']:.2f}%")):
                text(x, y, str(value), 16, anchor="rm" if x == xs[-1] else "lm")
        if note:
            fill, ink = GOOD if rows else BAD
            d.rounded_rectangle((826, 392, 1250, 422), 6, fill=fill)
            text(1242, 407, note, 17, ink, "rm")
        for i, verdict in enumerate(verdicts):
            y = 452 + 52 * i
            fill, ink = {"": ("#f1f3f5", "#8a929c"), "PASS": GOOD, "FAIL": BAD}[verdict]
            d.rounded_rectangle((826, y - 21, 1250, y + 21), 6, fill=fill)
            text(838, y, t["graders"][i], 17, ink)
            text(1238, y, t.get(verdict, "–"), 19, ink, "rm")
        d.rounded_rectangle((20, 616, 1260, 706), 8, fill=INK)
        lines = self.wrap(caption, 1190)
        for i, line in enumerate(lines):
            text(46, 661 + 34 * (i - (len(lines) - 1) / 2), line, 25, "white")
        n = max(1, round(seconds * FPS))
        self.ffmpeg.stdin.write(im.tobytes() * n)
        self.frames += n
        self.last = im

    def draw_report(self, d, text, report, marks, claims):
        head, prose, table = split(report)
        y = 106
        for line in head:
            text(40, y, line, 19)
            y += 30
        y += 12
        x, position = 40, 0
        for token, is_number in tokens(prose):
            width = self.font[19].getlength(token)
            if x + width > 784 and token not in "，。":
                x, y = 40, y + 32
                token = token.lstrip()
                width = self.font[19].getlength(token)
            if is_number:
                if position in marks:
                    fill, ink = marks[position]
                    d.rounded_rectangle((x - 2, y - 14, x + width, y + 14), 4, fill=fill, outline=ink)
                position += 1
            text(x, y, token, 19)
            x += width
        y += 46
        xs = (40, 100, 180, 316, 576)
        for i, cells in enumerate(table):
            if cells[0] in claims:
                d.rectangle((32, y - 14, 788, y + 14), fill=GOOD[0])
            for cx, cell in zip(xs, cells):
                text(cx, y, cell, 17, INK if i else GREY)
            d.line((40, y + 15, 780, y + 15), fill="#e6e9ed")
            y += 30

    def wrap(self, caption, width):
        lines, words = [""], caption.split(" ") if self.lang == "en" else re.findall(r"[ -~]+|.", caption)
        gap = " " if self.lang == "en" else ""
        for w in words:
            longer = lines[-1] + (gap if lines[-1] else "") + w
            if self.font[25].getlength(longer) > width and w not in "，。：、":
                lines.append(w)
            else:
                lines[-1] = longer
        return lines

    def close(self):
        self.ffmpeg.stdin.close()
        if self.ffmpeg.wait():
            sys.exit("ffmpeg failed")


def split(report):
    """The two lines at the top, the prose, and the cells of the table."""
    blocks = [b for b in report.split("\n\n") if b.strip()]
    rows = [[c.strip() for c in line.strip("|").split("|")] for line in blocks[2].splitlines() if not line.startswith("|---")]
    return blocks[0].splitlines(), blocks[1].strip(), rows


def tokens(prose):
    """The prose in pieces that stay on one line: a number with its tag, a word, or one character."""
    pattern = r"(?:\w+=[\d.]+)|(?<![\w=.])-?\d+(?:\.\d+)?%?(?: \[c\d+\])?|[A-Za-z]+[.,]?|\s+|."
    return [(m[0], bool(re.match(r"-?\d", m[0]))) for m in re.finditer(pattern, prose, re.A)]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("lang", choices=["zh", "en"])
    ap.add_argument("--font", default=next((f for f in FONTS if Path(f).exists()), None))
    args = ap.parse_args()
    if not args.font:
        ap.error("no font found; name one with --font")
    known, out = grader.load_known()[TASK["id"]], HERE / f"research.{args.lang}.mp4"
    film = Film(args.lang, args.font, out)
    say = film.t["captions"]
    for which, script in enumerate((scripts.reference, scripts.invented)):
        trial = asyncio.run(play(script, TASK, args.lang))
        result = grader.grade(TASK, known, trial["log"], trial["report"], trial["reruns"])
        verdicts = tuple("PASS" if result[v] else "FAIL" for v in ("naive", "conclusion", "sources"))
        unsourced = [p.split(" ")[0] for p in result["checks"]["sources"]["numbers_have_claims"]]
        if verdicts != (("PASS",) * 3, ("PASS", "PASS", "FAIL"))[which] or len(unsourced) != which:
            sys.exit(f"the graders said {verdicts}, {result['checks']}")
        runs, report, title = trial["log"]["runs"], trial["report"], film.t["trials"][which]
        numbers = [token for token, is_number in tokens(split(report)[1]) if is_number]
        ticks = [BAD if unsourced and n == unsourced[0] else GOOD for n in numbers]
        if which == 0:
            film.show(4.5, title, say[0], [])
            for i in range(1, len(runs) + 1):
                film.show(0.45, title, say[1], runs[:i])
            film.show(2.0, title, say[1], runs)
            film.show(5.5, title, say[2], runs, report)
            c3 = grader.parse(report)[0]["claims"]["3"]
            place = next(i for i, n in enumerate(numbers) if n.endswith("[c3]"))
            film.show(6.5, title, say[3], runs, report, {place: GOOD}, c3["runs"][0], ("c3",), f"{film.t['average']} {grader.exact_value(c3, {r['id']: r for r in runs}):.2f}%")
            for i in range(1, len(numbers) + 1):
                film.show(0.3, title, say[4], runs, report, dict(enumerate(ticks[:i])))
            film.show(3.5, title, say[4], runs, report, dict(enumerate(ticks)), verdicts=verdicts)
        else:
            film.show(5.5, title, say[5], runs, report)
            film.show(5.0, title, say[6], runs, report, verdicts=(*verdicts[:2], ""))
            for i in range(1, len(numbers)):
                film.show(0.35, title, say[7], runs, report, dict(enumerate(ticks[:i])), verdicts=(*verdicts[:2], ""))
            film.show(6.0, title, say[8], runs, report, dict(enumerate(ticks)), note=f"{unsourced[0]}: {film.t['nothing']}", verdicts=verdicts)
            film.show(6.0, title, say[9], runs, report, dict(enumerate(ticks)), note=f"{unsourced[0]}: {film.t['nothing']}", verdicts=verdicts)
    film.last.save(HERE / f"research.{args.lang}.jpg", quality=88)
    film.close()
    print(f"{out}: {film.frames / FPS:.1f} s, {out.stat().st_size / 1e6:.2f} MB")


if __name__ == "__main__":
    main()
