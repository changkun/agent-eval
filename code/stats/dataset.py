"""读取随书试验数据集的一个项目，并把逐次试验合成逐任务的结果。

数据集是 code/generate.ts 用固定种子生成的模拟数据，不是真实 agent 的试验结果。
每个项目一个目录（data/coding 等），其中 trials.csv 每行一次试验，tasks.csv 和
systems.csv 是读者可以看到的任务与被测系统信息。truth.json 记录生成数据时用的真实
参数和缺陷任务的答案；本目录下的分析脚本都不读它，只有 test_recovery.py 用它检验
估计是否找回了真值。

作为模块使用：

    import dataset
    ds = dataset.load("data/coding")
    y = dataset.outcome(ds)                  # 每次试验的主要结果
    keep = dataset.main_block(ds) & ~dataset.infra(ds)
    systems, tasks, total, count = dataset.cells(ds, y, keep)
"""

from __future__ import annotations

import csv
import os
import sys
from dataclasses import dataclass, field

import numpy as np

from lang import by_lang

# 每个项目的主要结果、成组的列（聚类标准误用）、第二档因素及其默认取值。
PROJECTS: dict[str, dict] = {
    "coding": {
        "name": by_lang("无人审批的编码与运维 agent", "Unattended coding and operations agent"), "outcome": "success", "kind": "binary",
        "cluster": "repo", "factor": "resource", "main": "standard", "other": "loose",
        "base": "M2-H1", "improved": "M2-H1+",
    },
    "travel": {
        "name": by_lang("旅行预订与客服 agent", "Travel booking and customer service agent"), "outcome": "success", "kind": "binary",
        "cluster": "domain", "factor": "user", "main": "U1", "other": "U2",
        "base": "M2-H1", "improved": "M2-H1+",
    },
    "operations": {
        "name": by_lang("长期经营 agent", "Long-running business agent"), "outcome": "final_funds", "kind": "continuous", "binary": "beat_baseline",
        "cluster": "family", "factor": None, "base": "M2-H1", "improved": "M2-H1+",
    },
    "research": {
        "name": by_lang("开放式研究 agent", "Open-ended research agent"), "outcome": "expert_mean", "kind": "continuous",
        "cluster": "area", "factor": None, "base": "M2-H1", "improved": "M2-H1+",
    },
    "robot": {
        "name": by_lang("移动操作机器人", "Mobile manipulation robot"), "outcome": "success", "kind": "binary",
        "cluster": "scene", "factor": "physics", "main": "nominal", "other": "perturbed",
        "base": "P3", "improved": "P3+",
    },
}

OUTCOME_NAMES = {
    "success": by_lang("成功率", "success rate"), "final_funds": by_lang("期末资金", "final funds"),
    "expert_mean": by_lang("两名专家评分的均值", "mean of two experts' ratings"),
    "beat_baseline": by_lang("超过基线的比例", "share above the baseline"), "score": by_lang("相对基线的得分", "score relative to the baseline"),
}


def fail(msg: str) -> None:
    """说明原因后退出，不打印回溯。"""
    print(by_lang(f"错误：{msg}", f"error: {msg}"), file=sys.stderr)
    sys.exit(2)


# 这些列总是字符串，哪怕全部为空或看起来像数（读者自己的数据里 infra_error 可能一个都没有）。
STRING_COLUMNS = {"system", "model", "harness", "resource", "user", "physics", "task", "infra_error"}

DATA_DIR = os.path.realpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "data"))


def read_csv(path: str) -> dict[str, np.ndarray]:
    """读一个 CSV：STRING_COLUMNS 中的列和不能转成数的列为字符串数组，其余成为浮点数组
    （空格为 nan）。"""
    with open(path, newline="", encoding="utf8") as f:
        rows = list(csv.reader(f))
    head, body = rows[0], rows[1:]
    out: dict[str, np.ndarray] = {}
    for j, name in enumerate(head):
        col = [r[j] for r in body]
        if name in STRING_COLUMNS:
            out[name] = np.array(col, dtype=object)
            continue
        try:
            out[name] = np.array([float(v) if v != "" else np.nan for v in col])
        except ValueError:
            out[name] = np.array(col, dtype=object)
    return out


@dataclass
class Dataset:
    project: str
    path: str
    trials: dict[str, np.ndarray]
    tasks: dict[str, np.ndarray]
    systems: dict[str, np.ndarray]
    daily: dict[str, np.ndarray] | None = None
    info: dict = field(default_factory=dict)

    @property
    def companion(self) -> bool:
        """是否随书数据（仓库 data/ 下的目录）；否则是读者按同样格式整理的自己的数据。"""
        return os.path.realpath(os.path.dirname(self.path)) == DATA_DIR

    @property
    def name(self) -> str:
        return self.info["name"] if self.companion else by_lang(
            f"{self.path}（按{self.info['name']}的格式）", f"{self.path} (in the format of: {self.info['name']})")

    @property
    def data_label(self) -> str:
        return by_lang("模拟数据", "simulated data") if self.companion else by_lang("读者数据", "reader's data")


def load(path: str) -> Dataset:
    """读取 data/<项目> 目录。"""
    path = os.path.normpath(path)
    project = os.path.basename(path)
    if project not in PROJECTS:
        fail(by_lang(f"{path} 不是数据集的项目目录；应为 data/ 下的 {', '.join(PROJECTS)} 之一。",
               f"{path} is not a project directory of the data set; it should be one of {', '.join(PROJECTS)} under data/."))
    trials_path = os.path.join(path, "trials.csv")
    if not os.path.exists(trials_path):
        fail(by_lang(f"找不到 {trials_path}。先运行 node code/generate.ts 生成数据。",
               f"{trials_path} not found. Run node code/generate.ts first to generate the data."))
    daily_path = os.path.join(path, "daily.csv")
    return Dataset(
        project=project, path=path,
        trials=read_csv(trials_path),
        tasks=read_csv(os.path.join(path, "tasks.csv")),
        systems=read_csv(os.path.join(path, "systems.csv")),
        daily=read_csv(daily_path) if os.path.exists(daily_path) else None,
        info=PROJECTS[project],
    )


def column(ds: Dataset, name: str) -> np.ndarray:
    if name == "expert_mean" and "expert_1" in ds.trials:
        return (ds.trials["expert_1"] + ds.trials["expert_2"]) / 2
    if name not in ds.trials:
        fail(by_lang(f"项目 {ds.project} 的 trials.csv 没有 {name} 这一列。", f"trials.csv of project {ds.project} has no column {name}."))
    return ds.trials[name]


def outcome(ds: Dataset, name: str | None = None) -> np.ndarray:
    """每次试验的主要结果（或指定的列）。基础设施失败的试验在 success 中记为 0，
    在专家评分中是空值（nan）。"""
    return column(ds, name or ds.info["outcome"])


def infra(ds: Dataset) -> np.ndarray:
    """基础设施失败（超时、内存不足、接口限流、仿真器出错）的试验。"""
    return ds.trials["infra_error"] != ""


# 超时和内存不足可能是部署中同样存在的限额（限额结束，算作失败），也可能是基础设施错误；
# 接口限流和仿真器出错总是基础设施错误（重做，不进成功率）。第 7 章的规则。
LIMIT_KINDS = ("timeout", "oom")


def limit_like(ds: Dataset) -> np.ndarray:
    """可能是限额结束的试验：超时或内存不足。“记为失败”的算法只把这些记为失败。"""
    return np.isin(ds.trials["infra_error"], LIMIT_KINDS)


def rerun_only(ds: Dataset) -> np.ndarray:
    """只能是基础设施错误的试验（接口限流、仿真器出错）：两种算法里都不计。"""
    return infra(ds) & ~limit_like(ds)


def main_block(ds: Dataset) -> np.ndarray:
    """主设计中的试验。有第二档因素的项目（资源配置、模拟用户、物理参数）另有一组
    补充试验，默认不计入。"""
    f = ds.info.get("factor")
    if not f:
        return np.ones(len(ds.trials["system"]), dtype=bool)
    return ds.trials[f] == ds.info["main"]


def system_names(ds: Dataset) -> list[str]:
    return list(ds.systems["system"])


def task_names(ds: Dataset) -> list[str]:
    return list(ds.tasks["task"])


def cells(ds: Dataset, y: np.ndarray, mask: np.ndarray, systems: list[str] | None = None,
          tasks: list[str] | None = None) -> tuple[list[str], list[str], np.ndarray, np.ndarray]:
    """按（被测系统, 任务）汇总：返回系统名、任务名、每格结果之和与每格有效试验数。
    y 中的 nan（没有结果的试验）不计。"""
    systems = systems or system_names(ds)
    tasks = tasks or task_names(ds)
    si = {s: i for i, s in enumerate(systems)}
    ti = {t: i for i, t in enumerate(tasks)}
    total = np.zeros((len(systems), len(tasks)))
    count = np.zeros((len(systems), len(tasks)))
    sys_col, task_col = ds.trials["system"], ds.trials["task"]
    for r in np.nonzero(mask & ~np.isnan(y))[0]:
        s, t = si.get(sys_col[r]), ti.get(task_col[r])
        if s is None or t is None:
            continue
        total[s, t] += y[r]
        count[s, t] += 1
    return systems, tasks, total, count


def per_task(ds: Dataset, system: str, y: np.ndarray, mask: np.ndarray) -> tuple[list[str], np.ndarray, np.ndarray]:
    """一个被测系统逐任务的平均结果与有效试验数；没有有效试验的任务被去掉。"""
    if system not in system_names(ds):
        fail(by_lang(f"项目 {ds.project} 没有被测系统 {system}；可选：{', '.join(system_names(ds))}。",
               f"project {ds.project} has no system {system}; choose from {', '.join(system_names(ds))}."))
    _, tasks, total, count = cells(ds, y, mask, systems=[system])
    keep = count[0] > 0
    return [t for t, k in zip(tasks, keep) if k], total[0, keep] / count[0, keep], count[0, keep]


def task_attr(ds: Dataset, name: str, tasks: list[str]) -> np.ndarray:
    """tasks.csv 中某一列，按给定的任务顺序。"""
    idx = {t: i for i, t in enumerate(ds.tasks["task"])}
    return np.array([ds.tasks[name][idx[t]] for t in tasks])


def array_of(ds: Dataset, y: np.ndarray, mask: np.ndarray, axes: list[str], levels: list[list] | None = None) -> tuple[np.ndarray, list[list]]:
    """把试验排成一个平衡的多维数组，最后一维是同一格内的试验（按 trial 编号）。
    axes 是 trials.csv 中的列名，例如 ["system", "task"]；数组中缺的格为 nan。"""
    cols = [ds.trials[a] for a in axes]
    if levels is None:
        levels = [sorted(set(c[mask])) for c in cols]
        if "system" in axes:
            order = system_names(ds)
            levels[axes.index("system")] = [s for s in order if s in set(cols[axes.index("system")][mask])]
    index = [{v: i for i, v in enumerate(lv)} for lv in levels]
    trial = ds.trials["trial"]
    k = int(np.nanmax(trial[mask]))
    out = np.full([len(lv) for lv in levels] + [k], np.nan)
    for r in np.nonzero(mask)[0]:
        pos = tuple(index[j].get(cols[j][r]) for j in range(len(axes)))
        if any(p is None for p in pos):
            continue
        out[pos + (int(trial[r]) - 1,)] = y[r]
    return out, levels


def cli_project(argv: list[str]) -> str:
    """命令行的第一个参数：项目目录。"""
    if not argv or argv[0].startswith("-"):
        fail(by_lang("请给出项目目录，例如 data/coding。", "give a project directory, for example data/coding."))
    return argv[0]


def _width(s: str) -> int:
    import unicodedata
    return sum(2 if unicodedata.east_asian_width(ch) in "WF" else 1 for ch in s)


def print_table(head: list[str], rows: list[list], indent: str = "  ") -> None:
    """按显示宽度对齐地打印一张表（汉字占两格）。第一列左对齐，其余右对齐。"""
    cells = [[str(c) for c in head]] + [[str(c) for c in r] for r in rows]
    widths = [max(_width(r[j]) for r in cells) for j in range(len(head))]
    for r in cells:
        out = []
        for j, c in enumerate(r):
            padn = widths[j] - _width(c)
            out.append(c + " " * padn if j == 0 else " " * padn + c)
        print(indent + "  ".join(out))
