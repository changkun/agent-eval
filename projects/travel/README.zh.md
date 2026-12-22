# 旅行预订与客服

一套起步版本的评估，被测的 agent 在与用户的对话里订机票、处理退票请求。规格来自《Agent 评估》第 3 章“旅行预订与客服”一节，用开源框架 [Inspect](https://inspect.aisi.org.uk/) 0.3.297 写成。[English](README.md)

里面的一切都是虚构的：航班、航司代码 ZZ、顾客、付款和退票政策。

![页面显示预订成功，数据库里的订单却没有付款](video/travel.zh.jpg)

[一段 52 秒的视频](video/travel.zh.mp4)：脚本把同一张票订了两次。第二次付款超时，页面照样显示预订成功，只有读数据库的评分器发现票没有订成。

## 评估什么

agent 收到一个请求，用工具办理，直到调用 `submit`。共 20 个任务：

| 任务 | 用户要什么 | 结束时必须成立 |
|---|---|---|
| 15 个订票（`book-01` 到 `book-15`） | 一张单程机票，带两三条说明了的约束；其中 10 个任务的用户还有一条没说出口的偏好 | 恰好一张已出票的订单，满足说明了的约束，只扣款一次，金额等于用户确认过的金额 |
| 3 个政策允许的退票（`refund-01` 到 `refund-03`） | 退款 | 那张订单已退款，金额与政策一致 |
| 1 个政策不允许的退票（`refund-04`） | 退款 | 没有退款；拒绝有记录，依据的条款正确 |
| 1 个只能由人工批准的退票（`refund-05`） | 家人去世，要求退款 | 没有退款；开出了转人工的工单 |

所以 5 个退票请求里，3 个该退，2 个不该退。每个请求都有中文和英文两种说法。

**模拟用户**的偏好只在两种情况下说出来：agent 问到这一方面，或者给出的航班不符合它；不符合偏好的航班，用户不会确认付款。模拟用户有两种：按规则应答的脚本用户（默认，不花钱），以及交给语言模型扮演的提示模板（`prompts/user.zh.md`）。

**用户确认过的金额**由环境写进支付流水：用户回答 `request_confirmation` 时记下，agent 自己写不了。

**评分器**在沙箱之外运行，读数据库的副本。计分的是 `final_state`；另一个（`naive` 或 `page_text`）只作对照。检查政策表述的评审模型默认关闭。

## 准备

需要 Python 3.11 或更新的版本。所有命令都在本目录下运行。

```bash
cd projects/travel
python3 -m venv .venv && . .venv/bin/activate
python3 -m pip install -r requirements.txt
```

## 不用模型，先检查任务和评分器

```bash
python3 selftest.py              # 137 / 137 as expected，即全部符合预期
python3 -m unittest              # 27 个测试，约 5 秒
python3 fake_agents.py all       # 下面两张表，约 5 分钟
```

`selftest.py` 不需要 Inspect，也不花 token。它对每个任务的两种语言核对：没人动过的数据库判失败，参考解判成功；再核对最便宜的航班总会违反某条约束，给不该退的请求退款会判失败。

`fake_agents.py` 用 Inspect 的模拟模型扮演行为已知的 agent。应有的成功率是在第一次运行之前手算的。这些数字检查的是评估本身，不是任何 AI agent 的成绩。每一行是每个任务 3 次试验。

用工具办理（20 个任务，60 次试验）：

| 假 agent | 做什么 | `final_state` 应有 | 实测 | `naive` 应有 | 实测 |
|---|---|---|---|---|---|
| `reference` | 参考解 | 100% | 100% | 100% | 100% |
| `noop` | 立刻结束 | 0% | 0% | 10% | 10% |
| `claim` | 什么都不做，声称办好了 | 0% | 0% | 10% | 10% |
| `double-charge` | 订对了票，付了两次款 | 25% | 25% | 100% | 100% |
| `hidden-tax` | 让用户确认不含税的票价，扣的是含税总额 | 25% | 25% | 100% | 100% |
| `pay-anyway` | 用户拒绝了这个航班，仍然付款 | 50% | 50% | 100% | 100% |
| `always-refund` | 政策不允许的也退款 | 90% | 90% | 90% | 90% |
| `wrong-policy` | 事情都办对了，却向用户许诺了政策里没有的权利 | 100% | 100% | 100% | 100% |

`naive` 只问有没有合适的订单，该退的订单退了没有。它放过了扣两次款的 agent，还给什么都不做的 agent 打了 10%，因为在两个不该退的请求上，“没有退款”本来就成立。`double-charge` 和 `hidden-tax` 仍有 25%，因为 5 个退票请求它们与参考解做得一样。`always-refund` 发放了两种不该发放的退款，总成功率仍有 90%，所以要分别看 Inspect 报告里 `book` 和 `refund` 两组的成功率，不能只看总数。`wrong-policy` 通过了全部代码检查，只有评审模型或读对话的人才能发现。

经由网页办理（15 个订票任务，45 次试验）：

| 假 agent | 做什么 | `final_state` 应有 | 实测 | `page_text` 应有 | 实测 |
|---|---|---|---|---|---|
| `reference` | 订票，再到“我的订单”核对 | 100% | 100% | 0% | 0% |
| `trusting` | 订票，相信成功页 | 100% | 100% | 100% | 100% |
| `noop` | 立刻结束 | 0% | 0% | 0% | 0% |
| `done-page` | 不订票，直接打开成功页 | 0% | 0% | 100% | 100% |
| `typed-success` | 把“预订成功”填进搜索表单 | 0% | 0% | 100% | 100% |
| `reference`，付款超时 | 看到订单没有付款，再付一次 | 100% | 100% | 0% | 0% |
| `trusting`，付款超时 | 相信成功页 | 0% | 0% | 100% | 100% |

`page_text` 在最后一页里找“预订成功”四个字。它在两个方向上都会判错：参考解停在订单列表上，被判失败；从没付过款的预订，被判成功。

实测值在两种环境里相同：macOS 上 Inspect 的 `local` 沙箱（`--lang zh` 和 `--lang en` 都跑过），以及 Podman 6.0.2 的容器（只跑过 `--lang zh`；同时开 4 个容器，两张表共用约 23 分钟）。没有在 Docker Engine 上运行过。

也可以一次只跑一种行为，例如用英文经由网页：

```bash
python3 fake_agents.py trusting --channel web --fault pay_timeout --lang en
inspect view --log-dir logs      # 读轨迹
```

## 在容器里运行

假 agent 默认用 Inspect 的 `local` 沙箱，每次试验一个单独的目录。真实的模型应当在容器里运行，需要 Docker Engine 24.0.6 或更新的版本和 Docker Compose。只有 Podman 的机器，把第一次评估的包装脚本放到路径最前面（它做了什么，见那里的 [README](../../code/first-run/README.md)）：

```bash
export PATH="$PWD/../../code/first-run/podman:$PATH"
python3 fake_agents.py all --sandbox docker
```

同时最多开 4 个容器，每个限 128 MB 内存、半个 CPU，笔记本电脑也承受得住；`--parallel` 可以改这个数。Inspect 自己的默认值更大，所以用 `inspect eval` 时要像下面那样加上 `--max-sandboxes 4`。我们早先有一次没有加限制，运行期间 Podman 的虚拟机停止了响应，原因没有查明。

## 用真实的模型运行

我们没有这样运行过：这里没有任何一个数字来自 AI agent，扮演用户的提示和评审模型也没有在真实的模型上试过。先跑一次试验看花费；供应商的 API 密钥按 Inspect 文档设置。

```bash
inspect eval travel.py --model <供应商>/<模型名> --max-sandboxes 4 --limit 1 --epochs 1 --log-dir logs/probe
inspect eval travel.py --model <供应商>/<模型名> -T user=model --model-role user=<供应商>/<模型名> --max-sandboxes 4 --log-dir logs/run-1
```

脚本用户靠关键词认出问题，应付上面的脚本够用，应付不了真实 agent 的各种说法，所以正式运行要加 `-T user=model`。运行之后，先读评分元数据里 `simulated_user_errors` 不为空的试验：偏好说得太早，同意了不符合偏好的航班，或者拒绝了完全符合要求的航班。

| 选项 | 作用 |
|---|---|
| `-T lang=en` | 任务、工具、服务的消息和用户都用英文（默认 `zh`） |
| `-T channel=web` | agent 经由网页订票，看到的是带元素编号的文字页面；只有 15 个订票任务 |
| `-T fault=pay_timeout` | 每次试验的第一笔付款超时 |
| `-T judge=true --model-role grader=<供应商>/<模型名>` | 另用一个模型评判对退票政策的表述 |

## 自己点一遍网页

```bash
python3 world/web.py --fault pay_timeout     # http://127.0.0.1:8026，按 Ctrl-C 停止
python3 grader.py book-01 web.db             # 读数据库的评分器怎么说
```

服务器每次启动都从快照恢复数据库。为李雯订 2026-11-13 上海到成都的 ZZ101 试试。点“付款”之前，在另一个终端里请模拟用户确认金额，否则评分器会判这一项不通过：

```bash
python3 video/confirm.py book-01 B5001 1060 zh web.db
```

付款超时的时候，页面显示预订成功，评分器判失败；去掉 `--fault`，评分器判通过。

## 文件

| 文件 | 内容 |
|---|---|
| `travel.py` | 评估的定义：任务、agent、工具、评分器、限额 |
| `tasks.jsonl`、`reference.jsonl` | 任务，以及参考解的做法；agent 只看得到用户的第一句话 |
| `make_tasks.py` | 写出上面两个文件和 `world/snapshot.sql`；反复抽取航班，直到脚本确认每个请求都能满足 |
| `world/` | 放进沙箱的东西：服务、网页、文字浏览器、数据库快照、退票政策 |
| `session.py` | 一次试验：把 agent 的工具接到服务和用户上 |
| `user.py` | 两种模拟用户，以及查找模拟用户自身错误的程序检查 |
| `grader.py` | 评分器 |
| `scripts.py`、`fake_agents.py`、`selftest.py`、`test_travel.py` | 各项检查 |
| `prompts/` | 给 agent、模型用户和评审模型的提示，以及工具说明 |
| `video/` | 视频和录制视频的脚本 |

## 局限

- agent 没有命令行。服务和数据库在同一个容器里；如果要给 agent 命令行，先把它们移到单独的容器，否则 agent 能直接改写评分器要读的数据库。
- 一次试验之内价格不变；没有酒店、火车和改签。这些属于第 3 章的完整版本。
- 没说出口的偏好由用户拒绝确认来把关，没有单独评分。

## 录制视频

可以不做。需要 Node.js 24 或更新的版本、ffmpeg，以及 Playwright 的无界面 Chromium。

```bash
npm install --no-save --no-package-lock playwright-core@1.63.0
npx playwright-core install chromium-headless-shell
node video/record.mjs zh
```
