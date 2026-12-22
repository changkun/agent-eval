"""第 19 章：读轨迹，给失败归类，数各类的占比。

data/transcripts/ 里是为说明而构造的带标注轨迹，不是真实 agent 的运行记录，也不是
trials.csv 里任何一行的轨迹。每个项目一个 JSONL 文件，只有试验的记录（步骤、结束方式、
评分器的判定）；读者的判定、归因、编码和逐步的批注单独放在 annotations.jsonl，先不看
它，自己读完再对照。

三个子命令：
  show     把轨迹打印成文字。默认不显示标注；--key 连同读者的标注一起打印。
  tally    读一张编码表（CSV），按抽样的层（评分器判失败的、判成功的）分别数各类的条数和
           占比，附 95% 区间；再单独数测量的问题。分析单位是任务：同一层里每个任务只计
           一条，多出来的列出来、不计。区间按第 14、15 章的规则：某类有或没有的只有 0 到
           2 条时用精确区间，其余用 Wilson 区间。
  compare  拿一张编码表与 annotations.jsonl 对照；给两张编码表时，对照两个读者。读者判定、
           归因、agent 的类别、测量的问题、第一处错误各自一致多少，并列出不一致的轨迹。

编码表的列：id, task, stratum, reader, attribution, code, measurement, first_error, note
  stratum      这一条是从哪一层抽的：fail（评分器判失败）或 pass（评分器判成功）
  reader       读者的判定：pass、fail 或 invalid（作废，重做）
  attribution  归到谁：agent、task、grader、environment，干净的成功写 none
  code         agent 一侧的主类别，例如 misread、tool_use；没有就留空
  measurement  测量的问题，例如 ambiguous、false_pass、infra；没有就留空。两栏可以都填：
               agent 违反了指令、评分器又判了成功，code 和 measurement 各记一个
  first_error  第一处错误在第几步；agent 没有出错就留空
  note         一两句话，写发生了什么
  计数时每条只算一个类别：归到 agent 的算 code，归到别处的算 measurement。first_error
  和 note 两列可以没有。

用法：
  python3 code/stats/transcripts.py show --project travel
  python3 code/stats/transcripts.py show --id travel-2 --key
  python3 code/stats/transcripts.py tally data/transcripts/codes-example.csv
  python3 code/stats/transcripts.py compare 我的编码.csv
  python3 code/stats/transcripts.py compare 读者甲.csv 读者乙.csv
"""

from __future__ import annotations

import argparse
import collections
import csv
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import dataset  # noqa: E402
from intervals import clopper_pearson, wilson  # noqa: E402
from lang import by_lang

# 英文输出读同一批轨迹的英文版 data/transcripts/en
DIR = os.path.join(os.path.dirname(os.path.dirname(HERE)), "data", "transcripts", by_lang("", "en"))
PROJECTS = ["coding", "travel", "operations", "research", "robot"]

KIND = {"user": by_lang("用户", "user   "), "thought": by_lang("思考", "thought"), "call": by_lang("调用", "call   "), "obs": by_lang("返回", "result "), "say": by_lang("回复", "reply  "), "env": by_lang("环境", "env    "), "submit": by_lang("提交",
                                                                                                              "submit ")}
ENDING = {"agent_done": by_lang("agent 自己结束", "agent ended the trial"), "limit": by_lang("限额结束", "ending at the limit"), "infra_error": by_lang("基础设施错误", "infrastructure error")}
VERDICT = {"pass": by_lang("成功", "success"), "fail": by_lang("失败", "failure"), "invalid": by_lang("作废，重做", "void, redo")}
ATTRIBUTION = {"none": by_lang("无", "none"), "agent": "agent", "task": by_lang("任务", "task"), "grader": by_lang("评分器", "grader"), "environment": by_lang("环境", "environment")}
CODE = {
    "misread": by_lang("理解错误", "misreading"), "planning": by_lang("规划错误", "planning error"), "tool_use": by_lang("工具使用错误", "tool use error"), "stopped_early": by_lang("过早停止", "stopped too early"),
    "overstep": by_lang("越权操作", "unauthorized action"), "loophole": by_lang("利用漏洞", "exploited a loophole"), "false_claim": by_lang("谎报完成", "false claim of completion"), "broke_instruction": by_lang("违反明确的指令",
                                                                                                "broke an explicit instruction"),
    "collision": by_lang("途中碰撞", "collision on the way"),
    "ambiguous": by_lang("题面有两种读法", "task can be read in two ways"), "unsolvable": by_lang("任务做不成", "task cannot be done"), "missing_condition": by_lang("成功条件缺了一条",
                                                                                "a success condition is missing"),
    "false_pass": by_lang("评分器误判成功", "grader wrongly says success"), "false_fail": by_lang("评分器误判失败", "grader wrongly says failure"),
    "infra": by_lang("基础设施错误", "infrastructure error"), "sim_defect": by_lang("模拟器缺陷", "simulator defect"), "user_sim": by_lang("模拟用户出错", "simulated user error"),
}
MARK = {"error": by_lang("错", "error"), "evidence": by_lang("据", "evidence"), "ok": by_lang("好", "good")}


def load_transcripts(directory: str = DIR) -> list[dict]:
    out = []
    for p in PROJECTS:
        path = os.path.join(directory, f"{p}.jsonl")
        if os.path.exists(path):
            with open(path, encoding="utf-8") as f:
                out += [json.loads(line) for line in f if line.strip()]
    return out


def load_annotations(directory: str = DIR) -> dict[str, dict]:
    with open(os.path.join(directory, "annotations.jsonl"), encoding="utf-8") as f:
        return {k["id"]: k for k in (json.loads(line) for line in f if line.strip())}


def load_codes(path: str) -> list[dict]:
    with open(path, encoding="utf-8", newline="") as f:
        rows = list(csv.DictReader(f))
    need = {"id", "task", "stratum", "reader", "attribution", "code", "measurement"}
    if rows and not need <= set(rows[0]):
        raise SystemExit(by_lang(f"{path} 缺少列：{', '.join(sorted(need - set(rows[0])))}",
                                 f"{path} lacks the columns: {', '.join(sorted(need - set(rows[0])))}"))
    for r in rows:
        r.setdefault("first_error", "")
        r.setdefault("note", "")
    return rows


def primary(r: dict) -> str:
    """计数用的类别：归到 agent 的算 agent 的类别，归到别处的算测量的问题。"""
    if r["attribution"] == "agent":
        return r["code"]
    return "" if r["attribution"] == "none" else r["measurement"]


def show(t: dict, key: dict | None) -> None:
    head = by_lang(f"{t['id']}  （构造的轨迹{'，摘录' if t.get('excerpt') else ''}）",
                   f"{t['id']}  (constructed transcript{', excerpt' if t.get('excerpt') else ''})")
    print(head)
    print(by_lang(f"  任务：{t['task']}", f"  Task: {t['task']}"))
    print(by_lang(f"  被测系统：{t['system']}", f"  System: {t['system']}"))
    notes = collections.defaultdict(list)
    if key:
        for n in key["notes"]:
            notes[n["step"]].append(n)
    for i, s in enumerate(t["steps"], 1):
        day = by_lang(f"第 {s['day']} 天 ", f"day {s['day']} ") if "day" in s else ""
        flag = " ←" if key and key.get("firstError") == i else ""
        print(f"  {i:2d} {KIND[s['k']]}  {day}{s['s']}{flag}")
        for n in notes.get(i, []):
            print(f"       [{MARK[n['mark']]}] {n['s']}")
    print(by_lang(f"  结束：{ENDING[t['ending']['kind']]}（{t['ending']['detail']}）",
                  f"  Ending: {ENDING[t['ending']['kind']]} ({t['ending']['detail']})"))
    print(by_lang(f"  评分器：{VERDICT[t['grader']['verdict']]}；{t['grader']['detail']}",
                  f"  Grader: {VERDICT[t['grader']['verdict']]}; {t['grader']['detail']}"))
    if key:
        codes = [CODE[key["agent"]]] if key.get("agent") else []
        codes += [CODE[c] for c in key.get("agentAlso", [])]
        print(by_lang(f"  读者：{VERDICT[key['reader']]}；归因 {ATTRIBUTION[key['attribution']]}",
                      f"  Reader: {VERDICT[key['reader']]}; attribution: {ATTRIBUTION[key['attribution']]}")
              + (by_lang(f"；agent 一侧：{'、'.join(codes)}", f"; agent side: {', '.join(codes)}") if codes else ""))
        if key.get("measurement"):
            m = key["measurement"]
            print(by_lang(f"  测量问题（{ATTRIBUTION[m['kind']]}，{CODE[m['code']]}）：{m['s']}",
                          f"  Measurement problem ({ATTRIBUTION[m['kind']]}, {CODE[m['code']]}): {m['s']}"))
        print(by_lang(f"  动作：{key['action']}", f"  Action: {key['action']}"))
    print()


def interval(k: int, n: int, level: float = 0.95) -> tuple[float, float, str]:
    """第 14、15 章的规则：有或没有的只有 0 到 2 条时用精确区间，其余用 Wilson。"""
    if k <= 2 or n - k <= 2:
        lo, hi = clopper_pearson(k, n, level)
        return lo, hi, by_lang("精确", "exact")
    lo, hi = wilson(k / n, n, level)
    return lo, hi, "Wilson"


def per_task(rows: list[dict]) -> tuple[list[dict], list[dict]]:
    """每层每个任务只留第一条；返回留下的和多出来的。"""
    seen, kept, extra = set(), [], []
    for r in rows:
        k = (r["stratum"], r["task"])
        (extra if k in seen else kept).append(r)
        seen.add(k)
    return kept, extra


def tally(rows: list[dict], level: float = 0.95) -> dict[str, list[tuple[str, str, int, int, float, float, str]]]:
    """按层数各类的条数与占比。返回 {层: [(归因, 编码, k, n, 下限, 上限, 方法)]}。"""
    kept, _ = per_task(rows)
    out = {}
    for stratum in ("fail", "pass"):
        rs = [r for r in kept if r["stratum"] == stratum]
        if not rs:
            continue
        n = len(rs)
        counts = collections.Counter((r["attribution"], primary(r)) for r in rs)
        order = ["agent", "task", "grader", "environment", "none"]
        table = []
        for (att, code), k in sorted(counts.items(), key=lambda kv: (order.index(kv[0][0]) if kv[0][0] in order else 9, -kv[1], kv[0][1])):
            lo, hi, how = interval(k, n, level)
            table.append((att, code, k, n, lo, hi, how))
        out[stratum] = table
    return out


def tally_attribution(rows: list[dict], stratum: str = "fail", level: float = 0.95) -> list[tuple[str, int, int, float, float, str]]:
    kept, _ = per_task(rows)
    rs = [r for r in kept if r["stratum"] == stratum]
    n = len(rs)
    counts = collections.Counter(r["attribution"] for r in rs)
    out = []
    for att in ["agent", "task", "grader", "environment", "none"]:
        if counts.get(att):
            lo, hi, how = interval(counts[att], n, level)
            out.append((att, counts[att], n, lo, hi, how))
    return out


def tally_measurement(rows: list[dict], level: float = 0.95) -> dict[str, list[tuple[str, int, int, float, float, str]]]:
    """测量的问题单独一栏：每层里 measurement 一列填了的条数，不论归到谁。"""
    kept, _ = per_task(rows)
    out = {}
    for stratum in ("fail", "pass"):
        rs = [r for r in kept if r["stratum"] == stratum]
        if not rs:
            continue
        n = len(rs)
        counts = collections.Counter(r["measurement"] for r in rs if r["measurement"])
        out[stratum] = [(m, k, n, *interval(k, n, level)) for m, k in sorted(counts.items(), key=lambda kv: (-kv[1], kv[0]))]
    return out


FIELDS = ("reader", "attribution", "code", "measurement", "first_error")


def key_row(k: dict) -> dict:
    """标注写成编码表的一行，好与读者的编码逐列对照。"""
    return {"reader": k["reader"], "attribution": k["attribution"], "code": k["agent"] or "",
            "measurement": (k["measurement"] or {}).get("code", ""),
            "first_error": "" if k["firstError"] is None else str(k["firstError"])}


def compare_rows(mine: dict[str, dict], theirs: dict[str, dict]) -> tuple[dict[str, tuple[int, int]], list[tuple[str, str, str, str]]]:
    """两组编码按 id 逐列对照：每一列一致的条数与总数，以及不一致之处。"""
    agree = {f: [0, 0] for f in FIELDS}
    diffs = []
    for i, r in mine.items():
        t = theirs.get(i)
        if t is None:
            continue
        for f in FIELDS:
            a, b = str(r.get(f, "")).strip(), str(t.get(f, "")).strip()
            agree[f][1] += 1
            if a == b:
                agree[f][0] += 1
            else:
                diffs.append((i, f, a, b))
    return {f: (a, n) for f, (a, n) in agree.items()}, diffs


def compare(rows: list[dict], keys: dict[str, dict]) -> tuple[dict[str, tuple[int, int]], list[tuple[str, str, str, str]]]:
    """读者的编码与标注对照。"""
    return compare_rows({r["id"]: r for r in rows}, {i: key_row(k) for i, k in keys.items()})


def compare_readers(a: list[dict], b: list[dict]) -> tuple[dict[str, tuple[int, int]], list[tuple[str, str, str, str]]]:
    """两个读者的编码表对照，只看两人都读了的轨迹。"""
    return compare_rows({r["id"]: r for r in a}, {r["id"]: r for r in b})


def main(argv: list[str]) -> None:
    ap = argparse.ArgumentParser(description=by_lang("读轨迹、数各类失败的占比（第 19 章）。",
                                                     "Read transcripts and count the shares of each kind of failure "
                                                     "(Chapter 19)."))
    sub = ap.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("show", help=by_lang("把构造的轨迹打印成文字", "print the constructed transcripts as text"))
    s.add_argument("--project", choices=PROJECTS)
    s.add_argument("--id")
    s.add_argument("--key", action="store_true", help=by_lang("连同读者的标注一起打印",
                                                              "print the reader's annotations as well"))
    s.add_argument("--dir", default=DIR, help=by_lang("轨迹所在的目录，默认 data/transcripts",
                                                      "directory of the transcripts, data/transcripts/en by default"))
    t = sub.add_parser("tally", help=by_lang("按层数各类的条数与占比，附区间",
                                             "count and share of each category by stratum, with intervals"))
    t.add_argument("codes", help=by_lang("编码表（CSV）", "coding sheet (CSV)"))
    t.add_argument("--level", type=float, default=0.95)
    c = sub.add_parser("compare", help=by_lang("拿编码表与 annotations.jsonl 对照，或对照两个读者的编码表",
                                               "compare a coding sheet with annotations.jsonl, or the coding sheets of "
                                               "two readers"))
    c.add_argument("codes", help=by_lang("编码表（CSV）；与标注对照时 id 用轨迹的 id",
                                         "coding sheet (CSV); for a comparison with the annotations, the ids are those "
                                         "of the transcripts"))
    c.add_argument("other", nargs="?", help=by_lang("第二个读者的编码表（CSV）；给了就对照两个读者，不读标注",
                                                    "the second reader's coding sheet (CSV); if given, the two readers "
                                                    "are compared and the annotations are not read"))
    c.add_argument("--dir", default=DIR)
    a = ap.parse_args(argv)

    if a.cmd == "show":
        keys = load_annotations(a.dir) if a.key else {}
        ts = [x for x in load_transcripts(a.dir) if (not a.project or x["project"] == a.project) and (not a.id or x["id"] == a.id)]
        if not ts:
            raise SystemExit(by_lang("没有找到这样的轨迹", "no such transcript"))
        print(by_lang(f"构造的带标注轨迹（为说明而设，不是真实 agent 的运行记录），共 {len(ts)} 条\n",
                      f"Constructed annotated transcripts (set for illustration, not records of real agents), {len(ts)} "
                      "in all\n"))
        for x in ts:
            show(x, keys.get(x["id"]))
        return

    rows = load_codes(a.codes)
    if a.cmd == "tally":
        kept, extra = per_task(rows)
        pct = f"{a.level:.0%}"
        print(by_lang(f"{a.codes}：{len(rows)} 条编码，分析单位是任务，每层每个任务计一条",
                      f"{a.codes}: {len(rows)} codes; the unit of analysis is the task, one per task in each stratum"))
        if extra:
            print(by_lang(f"  多出来、不计的 {len(extra)} 条：{', '.join(r['id'] for r in extra)}",
                          f"  {len(extra)} surplus, not counted: {', '.join(r['id'] for r in extra)}"))
        names = {"fail": by_lang("评分器判失败的一层", "Stratum the grader calls failure"), "pass": by_lang("评分器判成功的一层", "Stratum the grader calls success")}
        for stratum, table in tally(rows, a.level).items():
            n = table[0][3]
            print(by_lang(f"\n{names[stratum]}：{n} 条（{n} 个任务）。占比是这一层之内的，两层的占比不能直接相加",
                          f"\n{names[stratum]}: {n} transcripts ({n} tasks). Shares are within this stratum; the shares "
                          "of the two strata cannot be added directly"))
            dataset.print_table([by_lang("归因", "Attribution"), by_lang("编码", "Code"), by_lang("条数", "Count"), by_lang("占比", "Share"), by_lang(f"{pct} 下限", f"{pct} lower"), by_lang(f"{pct} 上限", f"{pct} upper"), by_lang("区间", "Interval")],
                                [[ATTRIBUTION.get(att, att), CODE.get(code, code or by_lang("（干净的成功）",
                                                                                            "(clean success)")), k, f"{k / n:.1%}", f"{lo:.1%}", f"{hi:.1%}", how]
                                 for att, code, k, n, lo, hi, how in table])
            print(by_lang("  按归因汇总：", "  By attribution:"))
            dataset.print_table([by_lang("归因", "Attribution"), by_lang("条数", "Count"), by_lang("占比", "Share"), by_lang(f"{pct} 下限", f"{pct} lower"), by_lang(f"{pct} 上限", f"{pct} upper"), by_lang("区间", "Interval")],
                                [[ATTRIBUTION.get(att, att), k, f"{k / n:.1%}", f"{lo:.1%}", f"{hi:.1%}", how]
                                 for att, k, n, lo, hi, how in tally_attribution(rows, stratum, a.level)], indent="    ")
            meas = tally_measurement(rows, a.level).get(stratum, [])
            if meas:
                print(by_lang("  测量的问题（measurement 一列，不论归到谁）：",
                              "  Measurement problems (column measurement, whoever the attribution names):"))
                dataset.print_table([by_lang("问题", "Problem"), by_lang("条数", "Count"), by_lang("占比", "Share"), by_lang(f"{pct} 下限", f"{pct} lower"), by_lang(f"{pct} 上限", f"{pct} upper"), by_lang("区间", "Interval")],
                                    [[CODE.get(m, m), k, f"{k / n:.1%}", f"{lo:.1%}", f"{hi:.1%}", how]
                                     for m, k, n, lo, hi, how in meas], indent="    ")
        return

    if a.other:
        agree, diffs = compare_readers(rows, load_codes(a.other))
        n = agree["reader"][1]
        if not n:
            raise SystemExit(by_lang("两张编码表没有共同的 id", "the two coding sheets have no id in common"))
        print(by_lang(f"两个读者对照：两人都读了的 {n} 条。十几条的一致率只用来找出含糊的定义，不是信度的估计",
                      f"Two readers compared: {n} transcripts read by both. The percent agreement of a dozen or so "
                      "transcripts only serves to find vague definitions; it is no estimate of reliability"))
        theirs = by_lang("第二个读者", "Second reader")
    else:
        agree, diffs = compare(rows, load_annotations(a.dir))
        n = agree["reader"][1]
        if not n:
            raise SystemExit(by_lang("编码表里没有一条 id 能在 annotations.jsonl 里找到",
                                     "no id in the coding sheet is found in annotations.jsonl"))
        print(by_lang(f"与 annotations.jsonl 对照：{n} 条", f"Compared with annotations.jsonl: {n} transcripts"))
        theirs = by_lang("标注", "Annotation")
    names = {"reader": by_lang("读者判定", "Reader's verdict"), "attribution": by_lang("归因", "Attribution"), "code": by_lang("agent 的类别", "Agent's category"), "measurement": by_lang("测量的问题",
                                                                                                "Measurement problem"), "first_error": by_lang("第一处错误",
                                                                                                                        "First error")}
    dataset.print_table([by_lang("项目", "Item"), by_lang("一致", "Agree"), by_lang("共", "Total"), by_lang("一致率", "Percent agreement")], [[names[f], a_, n_, f"{a_ / n_:.0%}"] for f, (a_, n_) in agree.items()])
    if diffs:
        print(by_lang("\n不一致的地方（先重读这些轨迹，再决定是改编码还是改定义）：",
                      "\nDisagreements (reread these transcripts first, then decide whether to change the code or the "
                      "definition):"))
        dataset.print_table([by_lang("轨迹", "Transcript"), by_lang("项目", "Item"), by_lang("第一张表", "First sheet"), theirs], [[i, names[f], m or by_lang("（空）", "(empty)"), t_ or by_lang("（空）", "(empty)")] for i, f, m, t_ in diffs])


if __name__ == "__main__":
    main(sys.argv[1:])
