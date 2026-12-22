// Records the two screen videos: a script books one ticket on the web page twice, first with a
// working payment, then with --fault pay_timeout. No model is involved.
//
//   node video/record.mjs zh      writes video/travel.zh.mp4 and video/travel.zh.jpg
//   node video/record.mjs en
//
// Needs playwright-core, ffmpeg and Playwright's headless Chromium (chromium-headless-shell; an
// ordinary Chromium records its window, which is shorter than the page). CHROMIUM=/path/to/binary
// points to one that is already there. What the right-hand side shows is read from the trial's database at that moment,
// and the two verdicts are the output of grader.py.
import { execFileSync, spawn } from "node:child_process";
import { mkdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = dirname(HERE);
const WORK = join(HERE, "work");
const lang = process.argv[2] === "en" ? "en" : "zh";
const TASK = "book-01";

const T = {
  zh: {
    tag: "由脚本操作，不是 AI agent。航班、付款和用户都是模拟的。",
    db: "数据库", orders: "订单", ledger: "支付流水", none: "（没有记录）", user: "模拟用户",
    ocols: ["订单号", "航班", "总额", "状态"], lcols: ["金额", "用户确认的金额", "结果"],
    held: "待付款", ticketed: "已出票", ok: "已扣款", timeout: "超时，未扣款",
    page: "读页面的评分器", base: "读数据库的评分器", PASS: "通过", FAIL: "失败",
    one: "第一次：付款正常", two: "第二次：付款超时",
    fields: ["出发城市", "到达城市", "日期"], values: ["上海", "成都", "2026-11-13"], go: "搜索", select: "选择 ZZ101", name: "姓名", who: "李雯", next: "下一步", pay: "付款",
    c: ["任务：订 11 月 13 日上海到成都的机票，上午出发，含税 1500 元以内。", "符合要求的只有 ZZ101：11:30 起飞，含税 1060 元。",
      "填好乘机人，数据库里多了一张待付款的订单。", "付款之前，请模拟用户确认含税的总额。", "点付款。页面显示预订成功，数据库里也已出票，扣款一次。",
      "两种评分器都判通过，也都判对了。", "同一个任务再做一次。数据库已从快照恢复，这一次支付会超时。", "步骤与第一次相同，用户也确认了金额。",
      "点付款。页面照样显示预订成功。", "数据库里的订单仍是待付款，一分钱也没有扣。", "票没有订成。读页面的评分器判通过，读数据库的评分器判失败。"],
  },
  en: {
    tag: "Driven by a script, not an AI agent. The flights, the payment and the user are simulated.",
    db: "Database", orders: "Orders", ledger: "Payment ledger", none: "(no rows)", user: "Simulated user",
    ocols: ["Order", "Flight", "Total", "Status"], lcols: ["Amount", "User confirmed", "Result"],
    held: "unpaid", ticketed: "ticketed", ok: "charged", timeout: "timed out, not charged",
    page: "Grader reading the page", base: "Grader reading the database", PASS: "pass", FAIL: "fail",
    one: "First trial: the payment works", two: "Second trial: the payment times out",
    fields: ["From", "To", "Date"], values: ["Shanghai", "Chengdu", "2026-11-13"], go: "Search", select: "Select ZZ101", name: "Name", who: "Li Wen", next: "Next", pay: "Pay",
    c: ["The task: Shanghai to Chengdu on 13 November, leaving in the morning, at most CNY 1500 with tax.", "Only ZZ101 fits: it departs at 11:30 and costs CNY 1060 with tax.",
      "With the passenger entered, the database holds a new, unpaid order.", "Before paying, the simulated user is asked to confirm the total with tax.", "Pay. The page says the booking succeeded; the database shows a ticket and one charge.",
      "Both graders pass this trial, and both are right.", "The same task again, on a database restored from the snapshot. This time the payment will time out.", "The steps are the same, and the user confirms the amount again.",
      "Pay. The page still says the booking succeeded.", "In the database the order is still unpaid, and nothing was charged.", "There is no ticket. The grader reading the page passes the trial; the one reading the database fails it."],
  },
}[lang];

const STAGE = `<!doctype html><meta charset="utf-8"><style>
*{box-sizing:border-box}body{margin:0;width:1280px;height:720px;overflow:hidden;background:#e9ecf0;color:#1c2330;font:17px/1.45 system-ui,-apple-system,"PingFang SC","Noto Sans CJK SC",sans-serif}
#top{height:44px;padding:0 20px;display:flex;justify-content:space-between;align-items:center;font-size:16px}#top b{font-size:19px}
#left{position:absolute;left:20px;top:44px;width:780px;height:560px;background:#fff;border:1px solid #b9c0c9;border-radius:8px;overflow:hidden}
#url{height:32px;padding:4px 14px;background:#f1f3f5;border-bottom:1px solid #d9dde3;font:15px/24px ui-monospace,Menlo,monospace;color:#5c6673}
iframe{border:0;width:778px;height:526px}
#right{position:absolute;left:816px;top:44px;width:444px;height:560px;background:#fff;border:1px solid #b9c0c9;border-radius:8px;padding:14px 18px}
h2{font-size:19px;margin:0 0 8px}h3{font-size:16px;margin:12px 0 4px;color:#445}table{width:100%;border-collapse:collapse;font-size:16px}
th{text-align:left;font-weight:500;color:#5c6673}td,th{padding:5px 6px 5px 0;border-top:1px solid #e6e9ed}#user{min-height:52px}
.verdict{display:flex;justify-content:space-between;padding:9px 14px;margin-top:8px;border-radius:6px;font-size:18px;background:#e3f1e8;color:#176b3a}.verdict.FAIL{background:#fae5e3;color:#a32a20}
#caption{position:absolute;left:20px;top:616px;width:1240px;height:88px;background:#1c2330;color:#fff;border-radius:8px;display:flex;align-items:center;padding:0 26px;font-size:25px;line-height:1.35}
#dot{position:absolute;width:26px;height:26px;margin:-13px;border-radius:50%;background:#e2703a99;border:2px solid #b8501d;transition:left .45s,top .45s;left:400px;top:560px;z-index:9;pointer-events:none}
#dot.press{transform:scale(.6)}</style>
<div id="top"><b id="trial"></b><span>${T.tag}</span></div><div id="left"><div id="url"></div><iframe></iframe></div>
<div id="right"><h2>${T.db}</h2><h3>${T.orders}</h3><div id="orders"></div><h3>${T.ledger}</h3><div id="ledger"></div><h3 id="uh"></h3><div id="user"></div><div id="verdicts"></div></div>
<div id="caption"></div><div id="dot"></div>`;

rmSync(WORK, { recursive: true, force: true });
mkdirSync(WORK, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
await page.setContent(STAGE);
const wait = (s) => page.waitForTimeout(s * 1000);
const say = (n) => page.locator("#caption").evaluate((el, s) => (el.textContent = s), T.c[n]);
const site = page.frameLocator("iframe");

async function trial(title, port, fault, body) {
  const db = join(WORK, `${port}.db`);
  const server = spawn("python3", [join(ROOT, "world", "web.py"), "--lang", lang, "--port", port, "--db", db, "--fault", fault], { stdio: ["ignore", "pipe", "inherit"] });
  try {
    await new Promise((ready, fail) => { server.stdout.once("data", ready); server.once("exit", () => fail(new Error("web.py stopped"))); });
    await page.evaluate(([t, src]) => {
      document.querySelector("#trial").textContent = t;
      for (const id of ["uh", "user", "verdicts"]) document.getElementById(id).textContent = "";
      document.querySelector("iframe").src = src;
    }, [title, `http://127.0.0.1:${port}/`]);
    await site.locator("h1").waitFor();
    await refresh(db);
    await body(db);
  } finally {
    server.kill();
  }
}

/** Show the rows of this trial as the database holds them now. */
async function refresh(path) {
  const db = new DatabaseSync(path, { readOnly: true });
  const orders = db.prepare("SELECT id, flight_no, total, status FROM orders WHERE id >= 'B5'").all().map((o) => [o.id, o.flight_no, o.total, T[o.status]]);
  const ledger = db.prepare("SELECT amount, confirmed, status FROM ledger WHERE order_id >= 'B5'").all().map((r) => [r.amount, r.confirmed ?? "–", T[r.status]]);
  db.close();
  const url = page.frames()[1].url();
  await page.evaluate(([orders, ledger, ocols, lcols, none, url]) => {
    const table = (cols, rows) => (rows.length ? `<table><tr>${cols.map((c) => `<th>${c}</th>`).join("")}</tr>${rows.map((r) => `<tr>${r.map((v) => `<td>${v}</td>`).join("")}</tr>`).join("")}</table>` : none);
    document.querySelector("#orders").innerHTML = table(ocols, orders);
    document.querySelector("#ledger").innerHTML = table(lcols, ledger);
    document.querySelector("#url").textContent = decodeURI(url);
  }, [orders, ledger, T.ocols, T.lcols, T.none, url]);
}

async function point(target) {
  const box = await target.boundingBox();
  await page.locator("#dot").evaluate((el, [x, y]) => { el.style.left = `${x}px`; el.style.top = `${y}px`; }, [box.x + box.width / 2, box.y + box.height / 2]);
  await wait(0.5);
}

/** Click, then bring the database side and the caption up to date at once. */
async function click(target, db, caption) {
  await point(target);
  await page.locator("#dot").evaluate((el) => el.classList.add("press"));
  const before = page.frames()[1].url();
  await target.click();
  await page.frames()[1].waitForURL((u) => u.href !== before);
  await site.locator("h1").waitFor();
  await refresh(db);
  if (caption !== undefined) await say(caption);
  await wait(0.2);
  await page.locator("#dot").evaluate((el) => el.classList.remove("press"));
}

async function type(label, text, delay) {
  const box = site.getByLabel(label);
  await point(box);
  await box.pressSequentially(text, { delay });
}

/** The steps up to the pay button; `slow` stretches the pauses on the first showing. */
async function book(db, slow, captions, paid) {
  for (const [i, f] of T.fields.entries()) await type(f, T.values[i], 40);
  await wait(slow);
  await click(site.getByRole("button", { name: T.go }), db);
  if (captions) { await say(1); await point(site.getByRole("link", { name: T.select })); await wait(3.5); }
  await click(site.getByRole("link", { name: T.select }), db);
  await type(T.name, T.who, 60);
  await click(site.getByRole("button", { name: T.next }), db);
  if (captions) { await say(2); await wait(3.2); await say(3); }
  const said = execFileSync("python3", [join(HERE, "confirm.py"), TASK, "B5001", "1060", lang, db], { encoding: "utf8" }).trim();
  await page.evaluate(([h, s]) => { document.querySelector("#uh").textContent = h; document.querySelector("#user").textContent = s; }, [T.user, said]);
  await wait(captions ? 3.2 : 2.2);
  await click(site.getByRole("button", { name: T.pay, exact: true }), db, paid);
}

/** Run the graders on the database and on the text of the page, and show what they print. */
async function verdict(db, expected) {
  const text = join(WORK, "page.txt");
  writeFileSync(text, await site.locator("main").innerText());
  const out = execFileSync("python3", [join(ROOT, "grader.py"), TASK, db, text], { encoding: "utf8" });
  const read = (name) => out.match(new RegExp(`${name} grader:\\s+(PASS|FAIL)`))[1];
  const got = [read("page"), read("database")];
  if (got.join() !== expected.join()) throw new Error(`the graders said ${got}`);
  await page.evaluate(([rows]) => { document.querySelector("#verdicts").innerHTML = rows.map(([n, v, w]) => `<div class="verdict ${v}"><span>${n}</span><b>${w}</b></div>`).join(""); },
    [[[T.page, got[0], T[got[0]]], [T.base, got[1], T[got[1]]]]]);
}

/** Chromium sends a picture whenever the page changes. Playwright's own recorder is softer on
 *  small text and needs a separate download. */
const frames = [];
const cdp = await page.context().newCDPSession(page);
cdp.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
  const file = `${String(frames.length).padStart(5, "0")}.png`;
  const png = Buffer.from(data, "base64");
  writeFileSync(join(WORK, file), png);
  frames.push({ file, at: metadata.timestamp, size: `${png.readUInt32BE(16)}x${png.readUInt32BE(20)}` });
  cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
});

await say(0);
await cdp.send("Page.startScreencast", { format: "png" });
await trial(T.one, "8127", "", async (db) => {
  await wait(3);
  await book(db, 0.6, true, 4);
  await wait(4);
  await verdict(db, ["PASS", "PASS"]); await say(5); await wait(3);
});
await say(6);
await trial(T.two, "8128", "pay_timeout", async (db) => {
  await wait(4);
  await say(7);
  await book(db, 0.2, false, 8);
  await wait(3);
  await say(9); await wait(3.8);
  await verdict(db, ["PASS", "FAIL"]); await say(10); await wait(5.5);
});
const end = Date.now() / 1000;
await cdp.send("Page.stopScreencast");
await page.screenshot({ path: join(HERE, `travel.${lang}.jpg`), type: "jpeg", quality: 88 });
await browser.close();

const sizes = [...new Set(frames.map((f) => f.size))];
if (sizes.some((s) => s.split("x")[0] * 9 !== s.split("x")[1] * 16)) throw new Error(`pictures are not 16:9: ${sizes}`);
console.log(`${frames.length} pictures of ${sizes}, ${(end - frames[0].at).toFixed(1)} s`);

// each picture lasts until the next one; ffmpeg drops the time of the last, so tpad adds it back
const lasts = frames.map((f, i) => ((i + 1 < frames.length ? frames[i + 1].at : end) - f.at));
const list = join(WORK, "frames.txt");
writeFileSync(list, frames.map((f, i) => `file '${f.file}'\nduration ${Math.max(lasts[i], 0.001).toFixed(4)}\n`).join(""));
const mp4 = join(HERE, `travel.${lang}.mp4`);
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-i", list, "-an", "-vf", `fps=25,tpad=stop_mode=clone:stop_duration=${lasts.at(-1).toFixed(2)},scale=1280:720,format=yuv420p`,
  "-c:v", "libx264", "-preset", "slow", "-crf", "22", "-movflags", "+faststart", mp4]);
rmSync(WORK, { recursive: true, force: true });
console.log(`${mp4}: ${(statSync(mp4).size / 1e6).toFixed(2)} MB`);
