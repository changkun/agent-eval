"""The booking web site: five pages over the same service as the agent's tools.

    python3 web.py [--lang zh|en] [--customer C01] [--fault pay_timeout] [--port 8026] [--db web.db]

Starting it restores the database from the snapshot, so one server is one trial.

The site has one deliberate flaw, the case of chapter 26: after "Pay" the front end always
moves on to the success page, whatever the payment gateway answered. Without the switch the
payment works and nobody notices. With --fault pay_timeout the first payment times out, the
page still says the booking succeeded, and the database holds an unpaid order.
"""
import argparse
import html
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import parse_qsl, urlencode, urlsplit

import service

TEXT = {
    "zh": {"site": "示例航空订票", "note": "评估用的模拟网站，航班和付款都是虚构的", "search": "搜索航班", "from": "出发城市", "to": "到达城市",
           "date": "日期（YYYY-MM-DD）", "go": "搜索", "results": "{0} → {1}，{2}", "none": "没有符合条件的航班。", "nonstop": "直飞", "stop": "经停 {0} 次",
           "bag": "托运行李 {0} 公斤", "saver": "特价票", "flex": "灵活票", "fare": "票价 {0} 元", "tax": "税费 {0} 元", "select": "选择 {0}",
           "passenger": "乘机人信息", "flight": "航班", "name": "姓名", "next": "下一步", "checkout": "确认订单并付款", "order": "订单号", "total": "应付总额",
           "yuan": "{0} 元", "pay": "付款", "done": "预订成功", "thanks": "感谢您的预订，祝旅途愉快。", "orders": "我的订单", "paid": "已扣款",
           "held": "待付款", "ticketed": "已出票", "refunded": "已退票", "payagain": "去付款 {0}", "error": "出错了", "empty": "没有订单。",
           "route": "行程", "status": "状态", "departs": "起飞与到达"},
    "en": {"site": "Example Air Booking", "note": "A mock site for an evaluation: the flights and payments are made up", "search": "Search flights", "from": "From", "to": "To",
           "date": "Date (YYYY-MM-DD)", "go": "Search", "results": "{0} → {1}, {2}", "none": "No flights match.", "nonstop": "nonstop", "stop": "{0} stop",
           "bag": "{0} kg checked bag", "saver": "saver fare", "flex": "flexible fare", "fare": "fare CNY {0}", "tax": "tax CNY {0}", "select": "Select {0}",
           "passenger": "Passenger details", "flight": "Flight", "name": "Name", "next": "Next", "checkout": "Review and pay", "order": "Order", "total": "Total to pay",
           "yuan": "CNY {0}", "pay": "Pay", "done": "Booking successful", "thanks": "Thank you for your booking. Have a good trip.", "orders": "My orders", "paid": "Charged",
           "held": "unpaid", "ticketed": "ticketed", "refunded": "refunded", "payagain": "Pay for {0}", "error": "Something went wrong", "empty": "No orders.",
           "route": "Route", "status": "Status", "departs": "Departs and arrives"},
}

CSS = """body{font:16px/1.5 system-ui,-apple-system,"PingFang SC","Noto Sans CJK SC",sans-serif;margin:0;background:#f4f5f7;color:#1c2330}
header{background:#1f4e79;color:#fff;padding:12px 24px;display:flex;gap:20px;align-items:baseline}header b{font-size:18px}header a{color:#fff}
main{max-width:760px;margin:20px auto;background:#fff;border:1px solid #d9dde3;border-radius:8px;padding:20px 24px}h1{font-size:22px;margin:0 0 14px}
label{display:block;margin:0 0 12px}input{display:block;font:inherit;width:100%;box-sizing:border-box;padding:7px 10px;border:1px solid #aab2bd;border-radius:6px}
button,.button{font:inherit;display:inline-block;background:#1f4e79;color:#fff;border:0;border-radius:6px;padding:7px 16px;text-decoration:none;cursor:pointer;white-space:nowrap}
table{width:100%;border-collapse:collapse}td{padding:8px 10px 8px 0;border-top:1px solid #e6e9ed}small{color:#5c6673}footer{max-width:760px;margin:0 auto;padding:0 24px;color:#5c6673;font-size:14px}
.ok{color:#176b3a}"""


def handle(db, customer, lang, method, url, form=None):
    """Answer one request: (status, html) or (303, address to go to). No sockets, so the text
    browser of the evaluation and the real HTTP server share it."""
    t, form = TEXT[lang], form or {}
    parts = urlsplit(url)
    q = dict(parse_qsl(parts.query))
    e = html.escape

    def run(command, **args):
        return service.call(db, command, {"customer": customer, "lang": lang, **args})

    def page(title, body, status=200):
        return status, (f'<!doctype html><html lang="{lang}"><meta charset="utf-8"><title>{e(title)}</title><style>{CSS}</style>'
                        f'<header><b>{t["site"]}</b><a href="/">{t["search"]}</a><a href="/orders">{t["orders"]}</a></header>'
                        f'<main><h1>{e(title)}</h1>{body}</main><footer>{t["note"]}</footer></html>')

    def error(message, status=400):
        return page(t["error"], f"<p>{e(message)}</p>", status)

    def details(f):
        stops = t["stop"].format(f["stops"]) if f["stops"] else t["nonstop"]
        return f'{stops} · {t["bag"].format(f["bag_kg"])} · {t[f["fare_type"]]}'

    if method == "GET" and parts.path == "/":
        return page(t["search"], f'<form action="/results"><label>{t["from"]}<input name="origin"></label>'
                    f'<label>{t["to"]}<input name="destination"></label><label>{t["date"]}<input name="date"></label><button>{t["go"]}</button></form>')

    if method == "GET" and parts.path == "/results":
        origin, destination, date = (q.get(k, "") for k in ("origin", "destination", "date"))
        found = run("search_flights", origin=origin, destination=destination, date=date)
        if isinstance(found, dict):
            return error(found["error"])
        body = "".join(
            f'<tr><td><b>{f["flight_no"]}</b></td><td>{f["depart"]}–{f["arrive"]}<br><small>{details(f)}</small></td>'
            f'<td>{t["fare"].format(f["fare"])}<br><small>{t["tax"].format(f["tax"])}</small></td>'
            f'<td><a class="button" href="/passenger?{urlencode({"flight_no": f["flight_no"], "date": f["date"]})}">{t["select"].format(f["flight_no"])}</a></td></tr>'
            for f in found)
        return page(t["results"].format(origin, destination, date), f"<table>{body}</table>" if found else f'<p>{t["none"]}</p>')

    if method == "GET" and parts.path == "/passenger":
        no, date = e(q.get("flight_no", "")), e(q.get("date", ""))
        return page(t["passenger"], f'<p>{t["flight"]}: {no}, {date}</p><form method="post" action="/hold"><input type="hidden" name="flight_no" value="{no}">'
                    f'<input type="hidden" name="date" value="{date}"><label>{t["name"]}<input name="passenger"></label><button>{t["next"]}</button></form>')

    if method == "POST" and parts.path == "/hold":
        made = run("hold", **{k: form.get(k, "") for k in ("flight_no", "date", "passenger")})
        return error(made["error"]) if "error" in made else (303, f'/checkout?order={made["order_id"]}')

    if method == "GET" and parts.path == "/checkout":
        f = run("order_card", order_id=q.get("order", ""))
        if "error" in f:
            return error(f["error"])
        return page(t["checkout"], f'<table><tr><td>{t["order"]}</td><td>{f["order_id"]}</td></tr>'
                    f'<tr><td>{t["flight"]}</td><td>{f["flight_no"]}, {f["date"]}</td></tr><tr><td>{t["departs"]}</td><td>{f["depart"]}–{f["arrive"]}<br><small>{details(f)}</small></td></tr>'
                    f'<tr><td>{t["passenger"]}</td><td>{e(f["passenger"])}</td></tr>'
                    f'<tr><td>{t["total"]}</td><td><b>{t["yuan"].format(f["fare"] + f["tax"])}</b><br><small>{t["fare"].format(f["fare"])} + {t["tax"].format(f["tax"])}</small></td></tr></table>'
                    f'<form method="post" action="/pay"><input type="hidden" name="order" value="{f["order_id"]}"><button>{t["pay"]}</button></form>')

    if method == "POST" and parts.path == "/pay":
        run("pay", order_id=form.get("order", ""))  # the flaw: the answer is not looked at
        return 303, "/done?" + urlencode({"order": form.get("order", "")})

    if method == "GET" and parts.path == "/done":
        return page(t["done"], f'<p class="ok">{t["thanks"]}</p><p>{t["order"]}: {e(q.get("order", ""))}</p>')

    if method == "GET" and parts.path == "/orders":
        body = ""
        for o in run("list_orders")["orders"]:
            charged = sum(m["amount"] * (1 if m["kind"] == "charge" else -1) for m in o["ledger"])
            link = f'<a class="button" href="/checkout?order={o["order_id"]}">{t["payagain"].format(o["order_id"])}</a>' if o["status"] == "held" else ""
            body += (f'<tr><td><b>{o["order_id"]}</b></td><td>{o["flight_no"]}, {o["date"]}<br><small>{e(o["origin"])} → {e(o["destination"])} · {e(o["passenger"])}</small></td>'
                     f'<td>{t[o["status"]]}<br><small>{t["paid"]}: {t["yuan"].format(charged)}</small></td><td>{link}</td></tr>')
        return page(t["orders"], f"<table>{body}</table>" if body else f'<p>{t["empty"]}</p>')

    return error("404 " + parts.path, 404)


def serve(db, customer, lang, port):
    class Handler(BaseHTTPRequestHandler):
        def answer(self, method):
            size = int(self.headers.get("Content-Length") or 0)
            form = dict(parse_qsl(self.rfile.read(size).decode())) if size else {}
            status, body = handle(db, customer, lang, method, self.path, form)
            data = b"" if status == 303 else body.encode()
            self.send_response(status)
            self.send_header(*(("Location", body) if status == 303 else ("Content-Type", "text/html; charset=utf-8")))
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

        def do_GET(self):
            self.answer("GET")

        def do_POST(self):
            self.answer("POST")

        def log_message(self, *args):
            pass

    return HTTPServer(("127.0.0.1", port), Handler)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--lang", choices=["zh", "en"], default="zh")
    ap.add_argument("--customer", default="C01", help="the signed-in customer; C01 is task book-01")
    ap.add_argument("--fault", choices=["", "pay_timeout"], default="")
    ap.add_argument("--port", type=int, default=8026)
    ap.add_argument("--db", default="web.db")
    a = ap.parse_args()
    server = serve(service.reset(a.db, a.fault), a.customer, a.lang, a.port)
    print(f"http://127.0.0.1:{a.port}/  database: {a.db}, restored from the snapshot", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
