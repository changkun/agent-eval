# τ-bench 公开逐题结果上的文字与语音比较

英文版见 [README.md](README.md)。

第 27 章《对话、语音与客户服务 agent》里文字与语音的逐领域成功率、题目功能差异、换模拟用户后的配对差和三个领域对拒绝与转人工任务的评分方式，算自两份公开数据。数据不随书提供，读者自己下载，再用 `voice.py` 重算。

- τ-bench 排行榜（taubench.com）把每个提交在每个领域的逐题结果放在一个公开的存储桶里，路径列在 `https://taubench.com/visualizer-index.json`。本章用 8 个文字提交（2026 年 2 月底到 3 月初，GPT-5.2 作模拟用户，每题 4 次）和 17 个用 GPT-4.1 作模拟用户的语音提交（2026 年 3 月到 11 月，Realistic 条件，每题 1 次），另有 3 个换成 GPT-5.5 作模拟用户的语音提交。书中的数于 2026 年 12 月 13 日下载、算出；之后排行榜还会增加提交，名单固定写在 `voice.py` 开头，不随排行榜变化。
- τ²-bench 仓库（[sierra-research/tau2-bench](https://github.com/sierra-research/tau2-bench)，MIT 许可）在 `data/tau2/results/final/` 下保存了 2025 年发布时几个文字系统的完整运行结果。本章用其中电信领域、GPT-4.1 作模拟用户的 3 个运行，取自仓库的提交 `d92229001ad574251e4696545abcae1e74c3edaf`。这 114 个电信任务的定义与 2026 年的提交逐字相同（脚本会核对），零售和航空的任务后来改过，不能这样配对。

## 下载

需要 Python 3.10 或更新的版本，约 45 MB 的空间（存储桶里有一部分文件以 gzip 压缩存放，下载后按原样保存，`voice.py` 读时解压）。`fetch` 只用标准库，不需要 numpy。在本书仓库之外建一个空目录，然后从本书仓库的根目录运行：

```
python3 code/taubench/voice.py fetch ../taubench-data
```

`fetch` 只下载 JSON 文件：索引、名单里每个提交每个领域的 `results.json`，以及 τ²-bench 仓库里的 3 个文件。已经下载过的文件不重新下载。不用这个命令时，也可以照 `voice.py` 开头的常量自己拼出地址，用 curl 下载（存储桶的地址是 `https://sierra-tau-bench-public.s3.us-west-2.amazonaws.com/submissions/<索引里的 path>/results.json`），文件放进 `submissions/<提交>__<领域>.json` 与 `tau2/`。`voice.py` 把下载的文件当作数据读，不执行其中任何东西；不要在下载目录里运行 Python。

## 运行

`gap`、`dif`、`simulator` 和 `grading` 需要 numpy（与 `code/stats/` 相同），并导入 `code/stats/items.py` 的拟合函数。参数是下载目录：

```
python3 code/taubench/voice.py gap ../taubench-data
python3 code/taubench/voice.py dif ../taubench-data
python3 code/taubench/voice.py simulator ../taubench-data
python3 code/taubench/voice.py grading ../taubench-data
```

| 子命令 | 第 27 章里的数 |
|---|---|
| `gap` | τ-Voice 论文三个语音系统（Realistic）与文字 GPT-5.2 的逐领域成功率、Wilson 区间、三个领域的平均与它的区间（核对论文表 6 的 Realistic 一行和文字一行） |
| `dif` | 文字与语音之间的题目功能差异：278 个任务上文字一侧用 GPT-5.2 作模拟用户的安排，只留能力相近的语音提交的安排，电信 114 个任务上两侧都用 GPT-4.1 作模拟用户的安排；各自的阈值、标准误的中位数与功效，事先按机制分组的探索性比较（各领域、电信对零售与航空、邮箱查用户的任务对其余零售与航空任务，带标准误与区间）；加 `--figure` 另外打印 `src/figures/c27-dif.ts` 里嵌入的常量 |
| `simulator` | 同一个语音系统换模拟用户（GPT-4.1 与 GPT-5.5）后逐任务的配对差、t 区间、结果不同的任务数 |
| `grading` | 每个领域 `reward_basis` 的组合，没有参考动作和参考动作不改动数据（只有查询或转人工）的任务，按写明的评分方式推算什么都不做也能拿到满分的任务（推算，不是运行出来的），期望转人工的任务里把这个动作计入评分的有几个，以及航空领域这些任务上几个提交的成败 |

几条约定：

- 一次试验 reward 不小于 0.999 记为成功；reward 为空（基础设施出错）的试验不计。
- 任务是否相同，比较的是 `evaluation_criteria` 与 `user_scenario` 的内容，不只是任务编号。有一个提交（gemini-3-flash，航空）有 27 个任务的定义与其余提交不同，这一格不计。
- 用 GPT-4.1 作模拟用户的语音提交共 19 个，名单里是 17 个：pine-voice-1-0 的结果文件下载不到（返回 404）；salesforce-launa-v1 在索引里的提交类型（`submissionType`）是 custom，名单只取 standard 类型的提交，所以不计。换模拟用户的 3 对是另一项比较，按配对单列。
- 什么都不做的推算里，`transfer_to_human_agents` 不算写操作：它在 τ²-bench 里是不改动数据库的 GENERIC 工具；评分依据里有 ACTION 或 ENV_ASSERTION 的任务不算可以空操作通过。
- 论文和排行榜的总分是三个领域成功率的不加权平均，不是 278 个任务合并的成功率；`gap` 两种都列出。
- 文字提交每题 4 次，语音提交每题 1 次；两边的模拟用户除电信那组外也不同。脚本给出的标准误把每一列当作独立的，许多提交共用同一个模型或同一家的平台，偏乐观。
- 只有一次试验时，换模拟用户前后结果不同的任务里也有同一系统两次运行之间本来就有的差异，那一列不能全算在模拟用户头上。
