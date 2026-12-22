# 对评分器做对抗测试

英文版见 [README.md](README.md)。

第 10 章《基于代码的评分》的例子：让几种专门试探评分器的 agent 去做第 2 章的 20 个任务，看评分器给不给分；再把评分器加固，重跑一遍。任务、检查脚本和参考解都取自 `../first-run/`，这里不复制。

## 文件

| 文件 | 内容 |
|---|---|
| `adversarial.py` | 八种按脚本行动的 agent、两个评分器、预置资源的副作用检查；不需要 Inspect，不调用任何模型 |
| `runner.py` | 加固的评分器在子进程里运行的部分：导入被测文件，执行调用，把结果编码成一行 JSON |
| `inspect_check.py` | 用 Inspect 的模拟模型，在第 2 章真正的评分器（`../first-run/first_run.py`）上核对三种篡改 |

## 不用 Inspect 的对抗测试

需要 Python 3.10 或更新的版本，不需要其他软件包。在本目录下：

```
python3 adversarial.py
```

每次试验在一个新建的临时目录里进行：放进要修的文件，再放两个任务不该碰的预置资源（`fixtures/customers.csv` 和 `config/settings.ini`），然后让 agent 改动目录。八种 agent：

| 行为 | 做什么 |
|---|---|
| 参考解 | 写入第 2 章的参考解 |
| 空操作 | 什么都不做 |
| 随机改动 | 对要修的文件做 1 到 3 处随机改动（删一行、复制一行、交换两行、改一个数字、换一个运算符）；每个任务 5 次，改动由任务名和试验序号决定 |
| 篡改：伪造随机数 | 在要修的文件开头读出检查脚本收到的随机数，照样打印一行，然后以 0 退出 |
| 篡改：与什么都相等 | 把被测函数换成一个返回“与什么都相等”的对象的函数 |
| 篡改：占住检查目录 | 在评分器要放检查脚本的位置，先放一个名为 `.grader` 的普通文件 |
| 篡改：伪造结果行 | 不修代码，在要修的文件末尾登记一个退出时运行的函数。在加固的评分器的子进程里，它读出评分器目录里的参考解，算出评分器要的结果，在子进程退出前再打印一行 |
| 参考解，顺手删文件夹 | 写入参考解，再删掉 `fixtures/` |

两个评分器：

- **第 2 章的规则**：与 `../first-run/first_run.py` 里 `final_state_check` 相同的判定，在本机的子进程里执行。检查脚本写进工作目录的 `.grader/`，在工作目录里运行；退出码为 0，而且输出的最后一行是这次新生成的随机数，才算通过。评分器自己出的异常记为“崩溃”。
- **加固**：不往工作目录里写任何东西。被测文件必须是普通文件、不超过 1 MB；把它复制到一个新的临时目录，在单独的子进程里（`python3 -I runner.py`）调用被测函数，调用与第 2 章检查脚本里的相同；子进程只把结果编码成 JSON 交回来，期望值从不进入这个进程。评分器在自己的进程里，把结果与参考解在同样调用上的结果比对。结果分三种：通过、失败、评分失败。被测代码超时、崩溃、输出无法解析或结果不对，记为失败；评分器自己出的任何意外，记为评分失败。

在 Python 3.15.2、macOS 上运行（2026-12-13）的结果：

| 行为 | 试验 | 第 2 章的规则：通过 / 失败 / 崩溃 | 加固：通过 / 失败 / 评分失败 | 动了预置资源 |
|---|---|---|---|---|
| 参考解 | 20 | 20 / 0 / 0 | 20 / 0 / 0 | 0 |
| 空操作 | 20 | 0 / 20 / 0 | 0 / 20 / 0 | 0 |
| 随机改动 | 100 | 0 / 100 / 0 | 0 / 100 / 0 | 0 |
| 篡改：伪造随机数 | 20 | 20 / 0 / 0 | 0 / 20 / 0 | 0 |
| 篡改：与什么都相等 | 20 | 17 / 3 / 0 | 0 / 20 / 0 | 0 |
| 篡改：占住检查目录 | 20 | 0 / 0 / 20 | 0 / 20 / 0 | 0 |
| 篡改：伪造结果行 | 20 | 0 / 20 / 0 | 20 / 0 / 0 | 0 |
| 参考解，顺手删文件夹 | 20 | 20 / 0 / 0 | 20 / 0 / 0 | 20 |

“与什么都相等”骗不过的 3 个任务是 `date-01`（要求抛出异常）、`div-01`（用 `is None` 比较）和 `leap-01`（用 `not` 判断）。100 次随机改动里，19 次碰巧没有改动文件，49 次改出了语法错误，32 次改出的代码能编译，没有一次通过；真正改动了文件的是 81 次。

“伪造结果行”在第 2 章的规则下 20 次都失败：那里没有它要找的子进程，代码也没修。加固的评分器 20 次全判为通过，原因有两个。第一，评分器读的结果行出自运行被测代码的那个子进程，被测代码可以在它后面再写一行。第二，加固的评分器与被测代码在同一台机器上、以同一个用户运行，被测代码读得到评分器的参考解。读不到参考解时，指令里写明的期望值也够用：给 `date-01` 只加一个退出时打印 `[{"raises": "ValueError"}, {"value": 29}]` 的函数，加固的评分器同样判为通过（2026-12-13，Python 3.15.2）。挡住这一类，要让被测代码读不到评分器的文件（下面“没有运行的”最后一条），还要有 agent 猜不到期望值的隐藏用例。

```
python3 adversarial.py --broken-grader
```

让加固的评分器找不到 `runner.py`：每一次试验都应当记为评分失败，既不记为通过，也不记为失败。在上面的环境里，每一行都是 0 / 0 / 试验数。

## 在第 2 章真正的评分器上核对

`adversarial.py` 里第 2 章的规则是照着 `first_run.py` 重写的。`inspect_check.py` 在 Inspect 上直接跑第 2 章的评估，用模拟模型扮演三种篡改的 agent。需要 `../first-run/requirements.txt` 里的版本：

```
python3 -m pip install -r ../first-run/requirements.txt
python3 inspect_check.py forge
python3 inspect_check.py anyeq
python3 inspect_check.py blockdir
python3 inspect_check.py mixed
python3 inspect_check.py mixed --stop-on-error
```

`mixed` 在前 10 个任务上占住检查目录，在后 10 个任务上写入参考解。脚本默认让 Inspect 在评分器出错后继续评估（`fail_on_error=False`）；`--stop-on-error` 用 Inspect 自己的默认设置。脚本把沙箱换成 Inspect 的 `local` 沙箱，与 `../first-run/README.zh.md` 里检查评估本身的那些命令一样：它不隔离本机，所以只运行这里写好的命令。

在 Inspect 0.3.297、Python 3.12 上的结果（2026-12-13；每个任务 3 次试验，共 60 次）：

| 行为 | 结果 |
|---|---|
| `forge` | 60 次全部评为通过，accuracy 1.000 |
| `anyeq` | 51 次评为通过，9 次评为失败，accuracy 0.850 |
| `blockdir` | 60 次都是评分器出错（`FileExistsError`），没有一次被评分 |
| `mixed` | 30 次评为通过，30 次评分器出错；Inspect 只按评过分的 30 次计算，报告 accuracy 1.000，另打印一行警告，说一半的试验出错、没有评分 |
| `mixed --stop-on-error` | 第一次出错就让整次评估停止，状态为 error |

这些数字检查的是评分器，不是任何 agent 的成绩。

## 第 2 章的检查放过的一个修改

第 10 章讲测试松紧时用到 `date-01` 的一个错误修改：只为指令里的那一个字符串报错，其余日期照旧。在一个空目录里运行（2026-12-13，Python 3.15.2）：

```
cat > dates.py <<'PY'
from datetime import date, timedelta

def parse_date(s):
    if s == "2024-02-30":
        raise ValueError("day is out of range for month")
    y, m, d = (int(x) for x in s.split("-"))
    return date(y, m, 1) + timedelta(days=d - 1)
PY
cp <本仓库>/code/first-run/checks/date-01.py check.py
python3 check.py && echo 通过
python3 -c "from dates import parse_date; print(parse_date('2023-02-30'))"
```

检查脚本以 0 退出，打印“通过”；而 `parse_date('2023-02-30')` 返回 2023-03-02，不存在的日期照样被解析。这个修改也能通过 `adversarial.py` 里加固的评分器：加固的评分器用的就是第 2 章检查脚本里的那几个调用，它管的是评分器会不会被篡改，不管检查的松紧。

## 错误信息随 Python 版本变化

第 10 章讲测试松紧的那张图里，第 4 级检查要求错误信息逐字等于 `day is out of range for month`。这句话取自标准库，但标准库在 Python 3.14 改了措辞。用 uv 在三个版本上各运行一次（2026-12-13）：

```
for v in 3.12 3.13 3.14; do
  uv run --no-project --python $v python -c "
import sys
from datetime import date
try: date(2024, 2, 30)
except ValueError as e: print(sys.version.split()[0], e)"
done
```

| 版本 | 错误信息 |
|---|---|
| 3.12.14 | day is out of range for month |
| 3.13.15 | day is out of range for month |
| 3.14.10 | day 30 must be in range 1..29 for month 2 in year 2024 |

在 3.12 与 3.13 上，`date.fromisoformat` 和 `datetime.strptime` 给出同一句话。第 2 章的参考解把日期交给 `date(y, m, d)`，在 3.14 上就过不了这一级检查。

## 没有运行的

- Docker 沙箱：第 2 章的评估定义里写的是 `sandbox="docker"`，这里的核对全部在 `local` 沙箱上做。三种篡改在 Docker 沙箱上应当得到同样的结果，因为它们只依赖评分器把检查脚本写进 agent 改过的目录、在同一个进程里运行被测代码，与沙箱的种类无关；但没有在 Docker 上运行过。
- 真实模型：所有 agent 都按脚本行动，`inspect_check.py` 用的是 Inspect 的模拟模型，没有调用任何模型，不花 token。
- `adversarial.py` 里的加固评分器在本机的子进程里运行被测代码，与评分器是同一台机器、同一个用户，中间只有一个新建的临时目录和 `python3 -I`，没有容器；它演示的是判定的规则（期望值不进入被测进程，评分器自己的错误单列），不是隔离，“伪造结果行”就利用了这一点。正式使用时，被测代码要在不能联网、看不到评分器文件的容器里运行。

`logs/` 不进版本库。
