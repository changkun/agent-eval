# SWE-bench Verified 公开结果矩阵上的题目分析

英文版见 [README.md](README.md)。

第 18 章《题目层面的分析》正文的饱和图（图 18.5）和进阶小节的几组数，算自 SWE-bench Verified 的公开逐题结果。数据不随书提供：SWE-bench 的维护者在公开仓库 [SWE-bench/experiments](https://github.com/SWE-bench/experiments) 里保存每个提交在 500 个题目上的结果，读者自己下载，再用 `verified.py` 重算。书中的数于 2026 年 12 月 13 日算出，用的是这个仓库的提交 `40f164d5b8f1d249bf95a6df8b74b577fd8e519d`（2026 年 9 月 3 日）；`rebuild` 的检出数于 12 月 16 日按界值 3.891 在同一个提交上重算。

## 下载

需要 git。只取 `evaluation/verified/` 下每个提交的结果文件和元数据（约 5 MB），不取日志和轨迹。在仓库根目录之外的一个空目录里：

```
git clone --filter=blob:none --no-checkout https://github.com/SWE-bench/experiments.git
cd experiments
git sparse-checkout set --no-cone '/evaluation/verified/*/metadata.yaml' '/evaluation/verified/*/per_instance_details.json' '/evaluation/verified/*/results/results.json'
git checkout 40f164d5b8f1d249bf95a6df8b74b577fd8e519d
```

换成更新的提交也可以运行，只是数会变。`verified.py` 把下载下来的文件当作数据读（JSON 和 YAML 的文本），不执行其中任何东西；命令仍从本书仓库的根目录运行，不要在下载的目录里运行 Python。

## 运行

需要 Python 3.10 或更新的版本和 numpy（与 `code/stats/` 相同），并导入 `code/stats/items.py` 的拟合函数。参数是下载下来的 `experiments` 目录：

```
python3 code/swebench/verified.py saturation ../experiments
python3 code/swebench/verified.py subsets ../experiments
python3 code/swebench/verified.py rebuild ../experiments
```

| 子命令 | 第 18 章里的数 |
|---|---|
| `saturation` | 文件夹与提交的计数，不计的两个提交，多次尝试的标注；截至各时间点前 5、10、20 名把 500 个题目分成三类的计数（图 18.5）；第 1 名与第 5、10 名的配对差与区间；把题目分成两半时前 10、20 名名次的秩相关 |
| `subsets` | 全部提交上 2PL 的 a 的中位数；以 2025 年 7 月 1 日为界，中间一段、随机子集与按信息量挑的子集给新提交排名的秩相关；新提交前 20 名的分半相关；只用 6、20、50 个提交时 a 与全部提交上的估计的相关 |
| `rebuild` | 以 2025 年 9 月 11 日环境镜像重建为界的题目功能差异：1PL 匹配、2PL 匹配、只比较成功率在 60% 到 80% 之间的提交 |

几条约定：

- 有 `per_instance_details.json` 的提交，取其中 `resolved` 为真的题目；没有的，取 `results/results.json` 的 `resolved` 列表。元数据写了成功率、又与逐题结果差 0.5 个百分点以上的提交不计（这个提交里是两个）。
- 每个提交每个题目只有一个结果。元数据里标注为多次尝试（`attempts: 2+`）的提交，报的是它自己选定的那一次。
- 提交的日期取文件夹名开头的八位数字。日期只是提交时间，不是运行时用的环境镜像的版本。
- 成功率相同的提交，日期早的排在前面。秩相关是 Spearman 相关，相等的值取平均秩。随机部分都用固定的种子，重跑结果相同。
- 许多提交共用同一个模型或同一个 harness，列与列之间并不独立；脚本给出的标准误与检验把它们当作独立的，偏乐观。
