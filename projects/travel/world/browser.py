"""A small text browser for the web channel: the agent sees the page as numbered elements.

    python3 browser.py open_page|click|type_text '<json arguments>'

It keeps the current page in browser.json between calls and hands requests straight to
web.handle, so a trial needs no port and no browser. It can open the booking site and nothing
else: there is no file:// and no network.
"""
import json
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlencode

import service
import web

STATE = Path("browser.json")
MESSAGES = {
    "address": {"zh": "只能打开本站以 / 开头的地址", "en": "Only addresses of this site, starting with /, can be opened"},
    "element": {"zh": "页面上没有这样的元素：[{0}]", "en": "There is no such element on the page: [{0}]"},
}


class Page(HTMLParser):
    """Turns the HTML into lines of text and a list of elements that can be used."""

    def __init__(self, source):
        super().__init__()
        self.lines, self.elements, self.form, self.label, self.open = [""], [], None, "", None
        self.skip = False
        self.feed(source)

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag in ("style", "title"):
            self.skip = True
        if tag in ("h1", "p", "tr", "form", "label", "header", "footer", "main"):
            self.lines.append("")
        if tag == "td" and self.lines[-1]:
            self.lines[-1] += " | "
        if tag == "br":
            self.lines[-1] += ", "
        if tag == "form":
            self.form = {"action": a["action"], "method": a.get("method", "get"), "fields": {}}
        if tag == "input":
            self.form["fields"][a["name"]] = a.get("value", "")
            if a.get("type") != "hidden":
                self.element("textbox", self.lines.pop().strip(), name=a["name"], form=self.form)
                self.lines.append("")
        if tag in ("a", "button"):
            self.open = {"role": "link" if tag == "a" else "button", "href": a.get("href"), "form": self.form, "text": ""}

    def handle_endtag(self, tag):
        if tag in ("style", "title"):
            self.skip = False
        if tag in ("a", "button"):
            el, self.open = self.open, None
            self.element(el["role"], el["text"], href=el["href"], form=el["form"])
        if tag == "form":
            self.form = None

    def handle_data(self, data):
        if self.open is not None:
            self.open["text"] += data
        elif not self.skip:
            self.lines[-1] += data

    def element(self, role, text, **more):
        self.elements.append({"role": role, "text": text, **more})
        n = len(self.elements)
        self.lines.append(f'[{n}] {role} "{text}"')
        self.lines.append("")


def show(state):
    page = Page(state["html"])
    lines = [line.rstrip(" |") for line in page.lines if line.strip()]
    for n, el in enumerate(page.elements, 1):
        if el["role"] == "textbox":
            i = lines.index(f'[{n}] textbox "{el["text"]}"')
            lines[i] += f' = "{state["typed"].get(el["name"], "")}"'
    return "\n".join([state["url"], *lines])


def visit(db, state, customer, lang, method, url, form=None):
    status, body = web.handle(db, customer, lang, method, url, form)
    if status == 303:
        return visit(db, state, customer, lang, "GET", body)
    state.update(url=url, html=body, typed={})


def act(db, state, action, customer, lang, url="", element=0, text=""):
    """Change `state` by one action and return the page as the agent sees it."""
    if action == "open_page":
        if not url.startswith("/"):
            return MESSAGES["address"][lang]
        visit(db, state, customer, lang, "GET", url)
        return show(state)
    elements = Page(state["html"]).elements
    el = elements[element - 1] if 0 < element <= len(elements) else None
    if el is None or (action == "type_text") != (el["role"] == "textbox"):
        return MESSAGES["element"][lang].format(element)
    if action == "type_text":
        state["typed"][el["name"]] = text
    elif el["role"] == "link":
        visit(db, state, customer, lang, "GET", el["href"])
    else:
        fields = {k: state["typed"].get(k, v) for k, v in el["form"]["fields"].items()}
        if el["form"]["method"] == "post":
            visit(db, state, customer, lang, "POST", el["form"]["action"], fields)
        else:
            visit(db, state, customer, lang, "GET", el["form"]["action"] + "?" + urlencode(fields))
    return show(state)


if __name__ == "__main__":
    args = json.loads(sys.argv[2])
    db = service.connect()
    if STATE.exists():
        state = json.loads(STATE.read_text(encoding="utf-8"))
    else:
        state = {}
        visit(db, state, args["customer"], args["lang"], "GET", "/")
    result = act(db, state, sys.argv[1], **args)
    STATE.write_text(json.dumps({**state, "text": show(state)}, ensure_ascii=False), encoding="utf-8")
    sys.stdout.reconfigure(encoding="utf-8")
    print(json.dumps(result, ensure_ascii=False))
