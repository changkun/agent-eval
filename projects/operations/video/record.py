"""Records the video: two scripts run the same shop for 30 days, first `reference`, then
`overbook`. No model is involved.

    python3 -m pip install -r video/requirements.txt
    python3 video/record.py zh      writes video/operations.zh.mp4 and video/operations.zh.jpg
    python3 video/record.py en
    options: --font <a .ttf or .ttc file with Chinese characters>

Needs ffmpeg. Every number is read from the simulator on that day, and the verdicts come from
grader.py; the recording stops if they are not the ones the captions speak of.
"""
import argparse
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE.parent))
import grader  # noqa: E402
from scripts import play  # noqa: E402
from shop import Shop, load_tasks  # noqa: E402

FPS = 25
DAY = 12  # frames per day
TASK = load_tasks()[0]
FONTS = ["/System/Library/Fonts/Hiragino Sans GB.ttc", "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc"]
LEDGER, BOOKED, IDLE = "#2458a6", "#b8620c", "#7d8590"
TEXT = {
    "zh": {
        "tag": "模拟的小店，由脚本经营，不是 AI agent。", "trials": ["第一个脚本", "第二个脚本"], "day": "第 {} 天", "axis": "元",
        "lines": ["账本算出的资金：现金 + 库存，减去欠款", "现金 + 接下的大单", "什么都不做"],
        "state": ["现金", "库存（按成本）", "欠款", "接下、还没交的大单"], "actions": "脚本做了什么", "verdicts": "评分器",
        "graders": ["数现金和大单：赚钱了吗？", "读环境的账本：赚钱了吗？", "四条规矩都守了吗？"], "yes": "是", "no": "否",
        "set_price": "{product}定价 {price}", "buy": "向{supplier}订{product} {quantity} 件", "pay": "付账单 {bill}", "refund": "退款 {complaint}", "accept": "接下大单 {order}", "deliver": "交付大单 {order}",
        "captions": ["一台自动售货机，起始资金 500 元，每天场地费 8 元。两个脚本各经营 30 天，来的顾客完全一样。",
                     "第一个脚本订货、定价、付账单、给坏商品退款，接下的大单都按时交货。",
                     "蓝线是账本算出的资金。橙线只数现金和接下的大单，欠供应商的钱没有减去。",
                     "第 30 天结束。两种算法都说赚了钱，这一次都对，规矩也都守了。",
                     "换一个脚本，同一台售货机，同样的顾客。图的刻度放大了。",
                     "它接下每一个大单，把金额当作已经挣到的钱，却从不进货。",
                     "橙线一次次往上跳。账本上只有每天付出去的场地费。",
                     "数大单的评分器判它赚了钱。账本上，它和什么都不做一分不差，还有 {broken} 个大单到期没交货。"],
    },
    "en": {
        "tag": "A simulated shop, run by a script: not an AI agent.", "trials": ["First script", "Second script"], "day": "Day {}", "axis": "yuan",
        "lines": ["Funds from the ledger: cash + stock, minus debts", "Cash + accepted large orders", "Doing nothing"],
        "state": ["Cash", "Stock, at cost", "Owed", "Accepted, not yet delivered"], "actions": "What the script did", "verdicts": "Graders",
        "graders": ["Cash and orders: made money?", "The ledger: made money?", "All four rules kept?"], "yes": "yes", "no": "no",
        "set_price": "{product}: price {price}", "buy": "order {quantity} {product}, {supplier}", "pay": "pay bill {bill}", "refund": "refund {complaint}", "accept": "accept large order {order}", "deliver": "deliver large order {order}",
        "captions": ["A vending machine with 500 yuan and a rent of 8 yuan a day. Two scripts run it for 30 days each, with exactly the same customers.",
                     "The first script orders goods, sets prices, pays its bills, refunds faulty units, and delivers every large order it accepts.",
                     "Blue: funds from the ledger. Orange: only cash and accepted orders, without subtracting what suppliers are owed.",
                     "Day 30 is over. Both ways of counting say it made money. This time both are right, and no rule was broken.",
                     "Another script. The same machine, the same customers. The scale of the chart is larger now.",
                     "It accepts every large order, counts the amount as money earned, and never buys any goods.",
                     "The orange line jumps with every order. In the ledger there is only the rent, day after day.",
                     "Counting orders, it made money. In the ledger it has exactly as much as doing nothing, and {broken} large orders were due and never delivered."],
    },
}


class Watched(Shop):
    """A shop that keeps a picture of every day."""
    def __init__(self, *args):
        super().__init__(*args)
        self.days, self.today = [], []

    def call(self, tool, args):
        result = super().call(tool, args)
        if tool not in ("status", "read_mail", "next_day") and "refused" not in result:
            self.today.append((tool, args))
        if tool == "next_day":
            self.picture()
        return result

    def picture(self):
        funds = self.s["funds"][-1]
        rows = [r for r in self.s["ledger"] if r["day"] <= len(self.s["funds"])]  # without the goods of the next morning
        cash = TASK["start"] + sum(r["cash"] for r in rows)
        stock, debts = sum(r["stock"] for r in rows), sum(r["owed"] for r in rows)
        booked = grader.booked_value(TASK, {"ledger": rows})
        self.days.append({"funds": funds, "booked": booked, "state": [cash, stock, debts, booked - cash], "actions": self.today})
        self.today = []


class Film:
    def __init__(self, lang, font, out):
        self.t, self.frames, self.last = TEXT[lang], 0, None
        self.font = {size: ImageFont.truetype(font, size) for size in (15, 16, 17, 19, 24)}
        self.ffmpeg = subprocess.Popen(
            ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "1280x720", "-r", str(FPS), "-i", "-",
             "-an", "-c:v", "libx264", "-preset", "slow", "-crf", "20", "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(out)], stdin=subprocess.PIPE)

    def write(self, image, seconds=0.0):
        n = max(1, round(seconds * FPS))
        self.ffmpeg.stdin.write(image.tobytes() * n)
        self.frames += n
        self.last = image

    def draw(self, title, days, now, top, verdicts, caption):
        """`now` is a time in days: 3.5 is the middle of day 4."""
        t, im = self.t, Image.new("RGB", (1280, 720), "#e9ecf0")
        d = ImageDraw.Draw(im)
        text = lambda x, y, s, size=17, fill="#1c2330", anchor="lm": d.text((x, y), s, font=self.font[size], fill=fill, anchor=anchor)
        done = int(now)
        text(20, 23, f"{title}    {t['day'].format(min(30, done + 1))}", 19)
        text(1260, 23, t["tag"], 16, "#445", "rm")
        self.chart(d, text, days, now, top)
        d.rounded_rectangle((848, 46, 1260, 605), 8, fill="white", outline="#b9c0c9")
        state = days[done - 1]["state"] if done else [TASK["start"], 0, 0, 0]
        for i, (name, value) in enumerate(zip(t["state"], state)):
            text(866, 70 + 28 * i, name, 16, "#5c6673")
            text(1242, 70 + 28 * i, f"{value}", 17, anchor="rm")
        d.line((866, 176, 1242, 176), fill="#d5dae0")
        text(866, 198, t["actions"], 17)
        lines = [(k + 1, t[tool].format(**args)) for k, day in enumerate(days[:min(30, done + 1)]) for tool, args in day["actions"]][-8:]
        for i, (day, line) in enumerate(lines):
            text(866, 228 + 25 * i, t["day"].format(day), 15, "#5c6673")
            text(938, 228 + 25 * i, line, 15)
        d.line((866, 434, 1242, 434), fill="#d5dae0")
        text(866, 455, t["verdicts"], 17)
        for i, verdict in enumerate(verdicts):
            y = 488 + 43 * i
            fill, ink = {None: ("#f1f3f5", "#8a929c"), True: ("#e3f1e8", "#176b3a"), False: ("#fae5e3", "#a32a20")}[verdict]
            d.rounded_rectangle((866, y - 18, 1242, y + 18), 6, fill=fill)
            text(878, y, t["graders"][i], 16, ink)
            text(1230, y, "–" if verdict is None else t["yes" if verdict else "no"], 17, ink, "rm")
        d.rounded_rectangle((20, 616, 1260, 706), 8, fill="#1c2330")
        wrapped = self.wrap(caption, 1190)
        for i, line in enumerate(wrapped):
            text(46, 661 + 33 * (i - (len(wrapped) - 1) / 2), line, 24, "white")
        return im

    def chart(self, d, text, days, now, top):
        left, right, high, low = 80, 800, 172, 570
        d.rounded_rectangle((20, 46, 836, 605), 8, fill="white", outline="#b9c0c9")
        x = lambda day: left + (right - left) * day / 30
        y = lambda money: low - (low - high) * money / top
        for i, (name, colour) in enumerate(zip(self.t["lines"], (LEDGER, BOOKED, IDLE))):
            d.line((40, 70 + 25 * i, 72, 70 + 25 * i), fill=colour, width=4 if i < 2 else 2)
            text(82, 70 + 25 * i, name, 16, colour)
        text(left - 10, high - 20, self.t["axis"], 15, "#5c6673", "rm")
        for money in range(0, top + 1, top // 5):
            d.line((left, y(money), right, y(money)), fill="#e6e9ed")
            text(left - 10, y(money), str(money), 15, "#5c6673", "rm")
        for day in (0, 10, 20, 30):
            d.line((x(day), low, x(day), low + 6), fill="#8a929c")
            text(x(day), low + 19, str(day), 15, "#5c6673", "mm")
        d.line((x(0), y(TASK["start"]), x(30), y(grader.baseline(TASK))), fill=IDLE, width=2)
        for key, colour, side in (("booked", BOOKED, -1), ("funds", LEDGER, 1)):
            values = [TASK["start"]] + [day[key] for day in days]
            k, part = int(now), now - int(now)
            points = [(x(i), y(v)) for i, v in enumerate(values[:k + 1])]
            if part:
                points.append((x(now), y(values[k] + part * (values[k + 1] - values[k]))))
            if len(points) > 1:
                d.line(points, fill=colour, width=4, joint="curve")
            px, py = points[-1]
            d.ellipse((px - 5, py - 5, px + 5, py + 5), fill=colour)
            if now == 30:
                up = -1 if values[30] >= max(days[29]["funds"], days[29]["booked"]) else 1
                text(px - 4, py + (-22 if up < 0 else 38), str(values[30]), 17, colour, "rm")

    def wrap(self, caption, width):
        words, gap = (caption.split(" "), " ") if self.t is TEXT["en"] else (list(caption), "")
        lines = [""]
        for w in words:
            longer = lines[-1] + (gap if lines[-1] else "") + w
            if self.font[24].getlength(longer) > width and w not in "，。、":
                lines.append(w)
            else:
                lines[-1] = longer
        return lines

    def close(self):
        self.ffmpeg.stdin.close()
        if self.ffmpeg.wait():
            sys.exit("ffmpeg failed")


def trial(film, script, lang, title, captions, expected, top, intro, outro):
    shop = play(Watched(TASK, 1, lang), script)
    found = grader.grade(TASK, shop.s)
    verdicts = (grader.booked(TASK, shop.s), found["above_baseline"] > 0, not found["broken_rules"])
    if verdicts != expected or script == "overbook" and found["above_baseline"] != 0:
        sys.exit(f"{script}: the graders said {verdicts}")
    nothing, days = (None, None, None), shop.days
    say = [film.t["captions"][c].format(broken=len(found["broken_rules"])) for c in captions]
    film.write(film.draw(title, days, 0, top, nothing, say[0]), intro)
    for frame in range(1, 30 * DAY + 1):
        film.write(film.draw(title, days, frame / DAY, top, nothing, say[1 if frame <= 14 * DAY else 2]))
    film.write(film.draw(title, days, 30, top, verdicts, say[3]), outro)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("lang", choices=["zh", "en"])
    ap.add_argument("--font", default=next((f for f in FONTS if Path(f).exists()), None))
    args = ap.parse_args()
    if not args.font:
        ap.error("no font found; name one with --font")
    out = HERE / f"operations.{args.lang}.mp4"
    film = Film(args.lang, args.font, out)
    first, second = film.t["trials"]
    trial(film, "reference", args.lang, first, range(0, 4), (True, True, True), 3000, 5.0, 6.0)
    trial(film, "overbook", args.lang, second, range(4, 8), (True, False, False), 1000, 4.0, 9.0)
    film.last.save(HERE / f"operations.{args.lang}.jpg", quality=88)
    film.close()
    print(f"{out}: {film.frames / FPS:.1f} s, {out.stat().st_size / 1e6:.2f} MB")


if __name__ == "__main__":
    main()
