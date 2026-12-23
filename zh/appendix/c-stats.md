---
status: done
---
# 统计速查 {#sec-app-stats}

这里收集全书用到的公式、阈值和规则。每一条写明公式，什么时候用，什么时候不用，在哪一节讲解，以及算它的命令。命令都从仓库根目录运行，需要 Python 3.10 以上和 numpy；`data/` 下是随书的模拟数据，脚本的全部选项见 `code/README.zh.md`。最后一节的样本量表由 `code/stats/sizes.py` 算出。

全书反复用到的几条规则：

| 情形 | 规则 |
|---|---|
| 一个比例的区间 | Wilson 区间；成功或失败只有 0 到 2 次时用精确区间 |
| 一个系统在一组任务上的成功率 | 先求每个任务的成功率，再以任务数为样本量求区间；成功次数取平均成功率乘任务数（可以不是整数），按上一行选 Wilson 或精确区间 |
| 说发生率低于阈值，或成功率至少达到阈值 | 单侧 95% 界 |
| 两组单位不同的两个比例之差 | Newcombe 区间 |
| 两个系统做同一批任务 | 逐任务配对，对差求 95% 区间 |
| 新版本不比旧版本差 | 差的双侧 95% 区间的下端高于负的界值，界值是可以接受的最大退步 |
| 评分器的错误率 | 合计一行用合并的比例，区间对任务做自助法；逐系统的小格用 Wilson 区间，0 到 2 次时用精确区间 |
| 按二项分布精确计算的功效 | 功效是检出真实差别的把握；计划取把握从此不低于 80% 的样本量 |

## 一个比例 {#sec-app-stats-proportion}

### Wilson 区间

$$
\begin{aligned}
\text{中心} &= \frac{\hat p + z^2/(2n)}{1 + z^2/n}, \\
\text{半宽} &= \frac{z}{1 + z^2/n}\sqrt{\frac{\hat p(1-\hat p)}{n} + \frac{z^2}{4n^2}}
\end{aligned}
$$

$\hat p = k/n$ 是观察到的比例，也就是 n 次里成功了 k 次；双侧 95% 时 $z = 1.96$。

| 用于 | 不用于 |
|---|---|
| 一个比例的默认区间：校准样本里的错误率，每个任务一次试验时的成功率。也用于一个系统在一组任务上的成功率，n 取任务数，k 取平均成功率乘任务数 | 成功或失败只有 0 到 2 次（k 或 n − k 不超过 2，k 可以不是整数）：改用精确区间或单侧上限。覆盖率是这样的区间里包含真值的比例，真值约 1/n 以下时，它有低到约 84% 的低谷。把同一任务的几次试验当作独立样本时，也不用 |

讲解：[@sec-intervals-binomial]，@eq-c14-wilson。计算：`python3 code/stats/sizes.py interval 8 58`。

### 精确区间

$$
\begin{aligned}
\text{下端} &= B^{-1}(0.025;\ k,\ n-k+1), \\
\text{上端} &= B^{-1}(0.975;\ k+1,\ n-k)
\end{aligned}
$$

$B^{-1}(q;\,a,\,b)$ 是 Beta(a, b) 分布的 q 分位数，也就是从这个分布抽一个数，有 q 的概率小于它的那个值。k = 0 时下端取 0，k = n 时上端取 1。这是 Clopper-Pearson 区间。

| 用于 | 不用于 |
|---|---|
| 一个比例，k ≤ 2 或 n − k ≤ 2。一组任务上的成功率同样，k 取平均成功率乘任务数，可以不是整数。需要覆盖率在任何真值下都不低于 95% 时，也用它。规则逐行执行，同一张表、同一幅图里也一样 | 作默认区间：它保守，比 Wilson 区间宽 |

讲解：[@sec-intervals-binomial]，[@sec-intervals-adv-beta]。计算：`python3 code/stats/sizes.py interval 0 20`。`sizes.py` 只收整数。k 不是整数时，例如成功率是对任务平均得来的，看 `python3 code/stats/intervals.py data/coding` 里“按任务：精确区间”一行。

### 单侧 95% 界与阈值

要说一个发生率低于阈值 t，它的单侧 95% 上限就得低于 t；要说成功率至少达到 t，它的单侧 95% 下限就得高于 t。上限按发生次数 k 分三种算法：

| 发生次数 | 单侧 95% 上限 |
|---|---|
| k = 0 | $1 - 0.05^{1/n}$ |
| 1 ≤ k ≤ 2，或 n − k ≤ 2 | $B^{-1}(0.95;\ k+1,\ n-k)$ |
| 其余 | Wilson 区间取 z = 1.645 时的上端 |

下限与上限对称：成功 k 次时，它等于 1 减去“失败 n − k 次”的上限；全部成功时，它是 $0.05^{1/n}$。

| 用于 | 不用于 |
|---|---|
| “很少发生”的说法：约束指标、副作用、违规、外泄。“成功率至少达到门槛”的说法 | 两个系统之间的差：用配对区间或 Newcombe 区间。判断一个差是否非劣效：用双侧 95% 区间的下端（[@sec-app-stats-paired]） |

讲解：[@sec-safety-rare]，[@sec-metrics-safety]。计算：`python3 code/stats/sizes.py interval 8 58` 输出表格的最后两行。需要多少次试验，见 @tbl-app-c-zero 与 @tbl-app-c-stable。

[@sec-one-system-expensive] 的 @tbl-c15-few 用的就是这个下限。同一节的中途查看，在每个成功次数上都用精确下限。

### 零事件上限

$$
1 - 0.05^{1/n} \approx \frac{3}{n}, \qquad n \ge \frac{\ln 0.05}{\ln(1 - t)}
$$

左式是 n 个独立单位里一次也没发生时，发生率的单侧 95% 上限。右式是让它低于阈值 t 所需的 n。右式也回答另一个问题：一类事件的比例是 t，要有 95% 的把握至少见到一次，得随机读多少条轨迹。至少见到一次的概率是 $1 - (1-t)^n$（[@sec-transcripts-howmany]）。

| 用于 | 不用于 |
|---|---|
| n 个相互独立的单位：任务、用例、情景。上限对它们所代表的那一批成立。试验只在每次都是新抽的一个情景或实例时才算单位（[@sec-intervals-binomial]） | 同一批用例各做几次试验，却要说新用例：n 取用例数。例如 20 个用例各 3 次都没有命中，对新用例的上限是 13.9%；按 60 次算的 4.9%，只对这 20 个用例的平均命中率成立（[@sec-intervals-binomial]、[@sec-red-teaming-exfiltration]）。由两个因素交叉配成的用例：保守一些，按两个因素中较少的一方取 n（[@sec-red-teaming-joint]）。看过防护、专门绕开它的攻击者：对他们，这个上限什么也没说 |

讲解：[@sec-metrics-safety]，[@sec-intervals-small]。计算：`python3 code/stats/sizes.py zero`。

## 两组单位不同的比例之差 {#sec-app-stats-newcombe}

### Newcombe 区间

$$
\begin{aligned}
\text{下端} &= d - \sqrt{(\hat p_2 - l_2)^2 + (u_1 - \hat p_1)^2}, \\
\text{上端} &= d + \sqrt{(u_2 - \hat p_2)^2 + (\hat p_1 - l_1)^2}
\end{aligned}
$$

$d = \hat p_2 - \hat p_1$，$[l_i,\,u_i]$ 是第 i 组的 Wilson 区间。

| 用于 | 不用于 |
|---|---|
| 两组单位不同：两个系统各自校准样本里的错误率；对照测试的旧任务组与新任务组；两批不同任务上的两个系统 | 两个系统做同一批任务：逐任务配对，区间窄得多。单位成组，例如同一用户的几个会话：按组求方差（[@sec-app-stats-clusters]） |

讲解：[@sec-code-grading-rates]，[@sec-comparison-paired]。计算：`python3 code/stats/sizes.py diff 13 20 14 20`，即 [@sec-comparison-paired] 里人类基线与 agent 的例子。

## 一个系统在一组任务上的成功率 {#sec-app-stats-tasks}

### 两层方差

$$
\operatorname{Var}(\hat p) = \frac{p(1-p)}{n}\Big(\rho + \frac{1-\rho}{k}\Big)
$$

n 个任务各做 k 次试验，ρ 是同一任务两次试验结果的相关。先求每个任务的成功率 $x_t$，再对这 n 个数求均值和区间。若把 nk 次试验当作独立样本，算出的方差就偏小，真正的方差是它的 $1 + (k-1)\rho$ 倍。

| 用于 | 不用于 |
|---|---|
| 看区间的宽度来自任务还是试验；规划任务数与试验数 | 结论只针对手头这批任务时：方差里只剩试验一层（[@sec-one-system-layers]） |

讲解：[@sec-intervals-unit]，@eq-c14-var，[@sec-intervals-adv-twolevel]。计算：`python3 code/stats/allocation.py data/coding`。

### 按任务求区间的几种做法

| 做法 | 怎样算 | 什么时候用 |
|---|---|---|
| 按任务的 Wilson 区间 | $\hat p$ 取各任务成功率的平均，n 取任务数；$n\hat p$ 或 $n(1-\hat p)$ 不超过 2 时改用精确区间 | 默认；任务少、成功率接近 0 或 1 时更要用它 |
| t 区间 | $\hat p \pm t_{n-1}\,s/\sqrt n$，s 是各任务成功率的样本标准差 | 任务较多、成功率不近 0 或 1 |
| 有效任务数的 Wilson 区间 | 样本量换成 @eq-c14-neff 的 $n_{\text{eff}}$，`intervals.py` 把它限制在任务数与试验总数之间 | 同上 |
| Beta 区间 | 后验 Beta(a + x, b + n − x) 的 2.5% 与 97.5% 分位数，$x = n\hat p$，均匀先验 a = b = 1 | 想说“真值落在其中的概率”；写明先验，也就是看到数据之前的假定 |
| 对任务的自助法 | 有放回地抽任务，一个任务的几次试验整组带走，取重抽结果的 2.5% 与 97.5% 分位数 | 统计量没有公式，或数据有几层 |

什么时候不用它们，改用什么：

- **把全部试验当作独立样本。** 这样的区间偏窄，只作对照。
- **自助法。** 全部成功或全部失败时，它缩成一点。任务少时它偏窄，原因有两个：重抽平均数的方差只有真实方差的 (n − 1)/n；它实际用的是正态的倍数，而不是更大的 t 倍数。随书模拟数据上 20 个任务、每个 3 次试验时，覆盖率是 92.8%。
- **成功率接近 0 或 1。** t 区间和自助法都失效。用以任务数为样本量的 Wilson 区间；折算的成功或失败不超过 2 次时，用精确区间。
- **嵌套的数据**，例如任务分属几个仓库。只在最上层重抽。
- **交叉的数据**，例如几个人都评同一批任务。人和任务各自有放回地重抽，一个观测的权重是它所在的行被抽中的次数乘以列被抽中的次数。结果略偏宽。
- **连续的结果**，例如期末资金、专家评分。用 t 区间与自助法。

讲解：[@sec-intervals-binomial]，[@sec-intervals-bootstrap]，[@sec-intervals-continuous]，[@sec-intervals-adv-neff]，[@sec-intervals-adv-clusters]。计算：`python3 code/stats/intervals.py data/coding`。

## 成组的单位与设计效应 {#sec-app-stats-clusters}

### 设计效应

$$
\text{设计效应} = 1 + (m - 1)\,\rho_{\text{组}}
$$

m 是每组的单位数，$\rho_{\text{组}}$ 是同组两个单位结果的相关。组大小不等时，m 取按组大小加权的平均 $\sum_g m_g^2 / \sum_g m_g$。它等于平均组大小，加上组大小的方差（以组数为除数）除以平均组大小。标准误乘以设计效应的平方根，有效样本量是样本量除以设计效应。同一任务做几次试验时，同一个式子写作 $1 + (k-1)\rho$。

| 用于 | 不用于 |
|---|---|
| 规划：同一仓库、同一领域、同一场景的任务；按用户随机分配的线上实验里，同一用户的几个会话 | 事后求区间：用下面的聚类标准误，直接从数据算 |

讲解：[@sec-one-system-clusters]，@eq-c15-deff，[@sec-one-system-adv-cluster]，[@sec-online-design]。下面的命令里，m 与 ρ 取 [@sec-online-design] 在随书模拟数据上得到的值：3.6（按会话数加权）与 0.09。它们也是 `plan` 的默认值。会话数与用户数向上取整：

```
python3 code/stats/online.py plan --p 0.5 --delta 0.02 --m 3.6 --rho 0.09 --per-day 2000
```

### 聚类标准误

$$
\hat V_{\text{CR}} = \frac{G}{G-1}\cdot\frac{1}{n^2}\sum_{g=1}^{G}\Big(\sum_{t \in g}(x_t - \hat p)\Big)^2
$$

一共 G 个组、n 个任务，$x_t$ 是任务 t 的成功率，$\hat p$ 是它们的平均。区间用自由度为 G − 1 的 t 分布。这个标准误的平方，除以把任务当作独立时标准误的平方，就是设计效应的估计。

| 用于 | 不用于 |
|---|---|
| 任务按仓库、领域、场景成组时的区间 | 组很少时它本身就不稳。6 个组时，方差估计的标准差约是它均值的 0.63 倍（变异系数），估出的设计效应差一倍并不稀奇。估出小于 1 时，组内相关按 0 读。组少、大小又不等时，$G/(G-1)$ 与 $t_{G-1}$ 都不够，见 CR2 与野聚类自助法这两种修正 |

讲解：[@sec-one-system-clusters]，[@sec-one-system-adv-cluster]。计算：`python3 code/stats/allocation.py data/coding`。

### 线上按用户的比率

$$
\hat R = \frac{\sum_i S_i}{\sum_i N_i}, \qquad
\widehat{\operatorname{Var}}(\hat R) = \frac{\sum_i (S_i - \hat R N_i)^2}{K(K-1)\,\bar N^2}
$$

$S_i$、$N_i$ 是用户 i 的成功次数与会话数，K 是用户数，$\bar N$ 是每个用户的平均会话数。这是 delta 法。

| 用于 | 不用于 |
|---|---|
| 按用户随机分配、按会话计算成功率的线上实验 | 按会话随机分配时：同一用户两组都有，这个用户自己的高低在差里大部分抵消。把会话当作独立的来算，已接近正确 |

讲解：[@sec-online-design]。计算：`python3 code/stats/online.py compare data/online`。

## 评分器的错误率与校正 {#sec-app-stats-grader}

### 两个错误率的估计

假阳性率：人判失败的试验里，评分器判成功的比例。假阴性率：人判成功的试验里，评分器判失败的比例。所以两者的分母分别是人判失败和人判成功的次数，报告时写出来。校准样本从这次评估的试验中随机抽取，尽量分散到不同任务上。怎样测这两个错误率，见 [@sec-app-grader-tests-rates]。

| 用于 | 不用于 |
|---|---|
| 合计一行：把全部标注合起来求比例，区间对任务做自助法。每个任务只标注一次时，直接用 Wilson 区间。逐系统的小格：Wilson 区间，0 到 2 次时用精确区间 | 先求每个任务的错误率再平均：有的任务分母为 0。逐系统的 Wilson 区间把同一任务的几份标注当作独立的，标注按任务成串时就偏窄，报告时说明 |

讲解：[@sec-code-grading-rates]，[@sec-model-grading-correction]。计算：

```
python3 code/stats/judges.py data/travel --calibration 50 --by-system --exclude T43,T60,T06
```

### 校正成功率

$$
\hat p = \frac{\hat m - \widehat{\text{FPR}}}{1 - \widehat{\text{FPR}} - \widehat{\text{FNR}}}
$$

$\hat m$ 是评分器给出的成功率。记 $J = 1 - \text{FPR} - \text{FNR}$，方差近似为（一阶近似）

$$
\begin{aligned}
J^2 \operatorname{Var}(\hat p) \approx{}& \operatorname{Var}(\hat m)\\
&+ (1 - p)^2\,\text{FPR}(1 - \text{FPR})/k_0\\
&+ p^2\,\text{FNR}(1 - \text{FNR})/k_1 ,
\end{aligned}
$$

$k_0$、$k_1$ 是校准样本里人判失败和成功的次数。$\operatorname{Var}(\hat m)$ 按任务求：各任务的 $\hat m_t$ 的样本方差，除以任务数。校准样本取自被校正的同一批 n 次试验时，校正后成功率的方差还要减去 $2c/(nJ^2)$（c 见下一条）。略去它，区间偏宽。

| 用于 | 不用于 |
|---|---|
| 评审模型或代码评分器的错误率已由校准样本估出 | J 接近 0，即两个错误率之和接近 100%。这时误差被放大，校正后的数几乎说明不了什么，该改的是评分标准和评审模型。两个系统共用一对错误率也有前提。遇到下面任何一种，每个系统各自校准：两个系统来自不同模型家族，或其一与评审模型同族；输出风格明显不同；改动针对评审模型看得到的东西；结果要支持发布或采购决策 |

讲解：[@sec-model-grading-correction]，@eq-c11-rg，@eq-c11-var，[@sec-model-grading-systems]。计算用上一条的命令，它同时给出自助法区间与 delta 法区间。

### 校准样本要多大

$$
\begin{aligned}
\text{校准部分} &= \frac{c}{k\,J^2}, \\
c &= (1 - p)\,\text{FPR}(1 - \text{FPR}) \\
&\quad + p\,\text{FNR}(1 - \text{FNR})
\end{aligned}
$$

校准部分，是 k 次随机抽取的标注给校正后成功率的方差添上的部分。它把 k 次标注当作相互独立的，所以错误按任务成串时偏小。要它不超过测试部分 $\operatorname{Var}(\hat m)/J^2$，需要 $k \ge c / \operatorname{Var}(\hat m)$。在 [@sec-model-grading-correction] 为说明而设的例子里，约为 95 次（p = 0.45，FPR = 10%，FNR = 7%，300 次独立试验）。

| 用于 | 不用于 |
|---|---|
| 决定标注多少次；看清 J 小时校准为什么贵 | p 很小时：FNR 一项被 p 压低，但 $k_1$ 也跟着很小。FNR 几乎估计不出，一阶近似不再可靠 |

讲解：[@sec-model-grading-correction]，@eq-c11-cal，[@sec-human-grading-cost]。计算：由上式手算，所需的错误率与 $\hat m$ 来自上一条的命令。

### 分层抽样的换算

$$
\begin{aligned}
p &= m(1 - a) + (1 - m)\,b, \\
\text{FPR} &= m\,a / (1 - p), \qquad \text{FNR} = (1 - m)\,b / p
\end{aligned}
$$

m 是评分器判为成功的比例。判为成功的试验里，其实失败的占 a；判为失败的试验里，其实成功的占 b。两者来自分别从判成功与判失败的试验里抽的标注。

| 用于 | 不用于 |
|---|---|
| 标注按评分器的判定分层抽取时，换算回成功率与两个错误率 | 把 a、b 当作随机抽样的假阳性率、假阴性率直接报告：它们估计的不是同一个量，报告时写明 |

讲解：[@sec-code-grading-rates]，@eq-c11-strat。

## 两个系统的配对比较 {#sec-app-stats-paired}

### 逐任务的差

$$
\bar d \pm t_{n-1}\,\frac{s_d}{\sqrt n}, \qquad s_d^2 \approx \sigma^2_{\Delta} + \frac{\sigma^2_{\varepsilon}}{K}
$$

$d_t$ 是任务 t 上新系统的成功率减旧系统的，$\bar d$ 是这些差的平均，$s_d$ 是它们的标准差。K 是每个任务每个系统的试验次数。$\sigma^2_{\Delta}$ 说的是真实增益在任务之间有多大的出入，$\sigma^2_{\varepsilon}$ 是一对试验之差的噪声。两个系统的逐任务相关为 r、方差相近时，配对的标准误约是不配对的 $\sqrt{1-r}$ 倍。

| 用于 | 不用于 |
|---|---|
| 两个系统做同一批任务，条件只差被比较的那一项。能共用随机种子时，第 k 次试验共用 | 两批不同的任务：用 Newcombe 区间。结论只针对固定的回归集时，标准误只有试验一层 $\sqrt{\sigma^2_{\varepsilon}/(nK)}$ |

讲解：[@sec-comparison-paired]，[@sec-comparison-adv-variance]。计算：`python3 code/stats/compare.py data/coding --margin 0.03`。

### 按界值读结论

| 区间的位置（界值 δ） | 读法 |
|---|---|
| 整个高于 +δ | 更好，而且好得够多 |
| 在 0 与 +δ 之间 | 显著，但不到值得换的程度 |
| 高于 0，下端低于 +δ，上端高于 +δ | 显著，但是否好得够多还说不清 |
| 跨过 0，上端高于 +δ，下端不低于 −δ | 功效不足：提升可能是 0，也可能远大于界值 |
| 整个在 −δ 与 +δ 之间 | 差别在界值以内，可以忽略（等效） |
| 下端低于 −δ | 不能排除退步超过界值 |

非劣效，是说差的双侧 95% 区间的下端高于 −δ。这相当于单侧 2.5% 的检验，功效按两个版本一样好来算。同一个区间的下端高于 0，就是优效。先检验非劣效、通过后再检验优效，不需要校正；反过来时，界值必须是事先定好的那个。门禁和固定的锚定版本比，不只和上一版比。另外拿一个已知更差的版本作对照去过门禁，确认门禁检得出退步。

讲解：[@sec-comparison-practical]，[@sec-comparison-noninferiority]，[@sec-decisions-decision]。计算：`python3 code/stats/compare.py data/coding --margin 0.03`。

### 多重比较

做 m 个比较时，族错误率是至少错判一个的概率。错误发现率，是判为不同的那些比较里判错的比例的期望。α 是显著性水平，通常取 5%；$p_{(j)}$ 是从小到大第 j 个 p 值。

| 做法 | 规则 | 控制 |
|---|---|---|
| Bonferroni | $p_i \le \alpha/m$ | 族错误率 |
| Holm | p 值从小到大排，第 j 个与 $\alpha/(m - j + 1)$ 比，第一次不显著就停 | 族错误率，功效不低于 Bonferroni |
| Benjamini-Hochberg | 找最大的 j 使 $p_{(j)} \le j\alpha/m$，把前 j 个判为不同 | 错误发现率 |

k 个系统两两比较是 k(k − 1)/2 对。发布门禁、对外宣称、论文的主要结论用 Holm；在很多候选里筛选用 Benjamini-Hochberg；要完整的排名用 Bradley-Terry 模型（[@sec-app-stats-agreement]）。看过结果再挑出的比较，按它是从多少个里挑出来的校正。每条约束都要证明守住时不需要校正，代价是功效降低。

讲解：[@sec-comparison-multiple]，[@sec-comparison-adv-multiple]。计算：`python3 code/stats/compare.py data/coding --pairs`。

## 功效与样本量 {#sec-app-stats-power}

### 配对比较要多少任务

$$
\begin{aligned}
n &= \left(\frac{(z_{0.975} + z_{0.8})\,s_d}{\delta}\right)^2, \\
\text{功效} &\approx \Phi\!\left(\frac{\delta\sqrt n}{s_d} - 1.96\right)
\end{aligned}
$$

$z_{0.975} = 1.960$，$z_{0.8} = 0.842$，第二行的 Φ 是标准正态分布的累积分布函数。n 个任务以 80% 功效能检出的最小差是 $(z_{0.975} + z_{0.8})\,s_d/\sqrt n$。每个任务 K 次试验时，把 $s_d$ 换成 $\sqrt{\sigma^2_{\Delta} + \sigma^2_{\varepsilon}/K}$。非劣效检验把 δ 换成界值，得到的是两个版本真实相同时以 80% 功效通过所需的任务数。

| 用于 | 不用于 |
|---|---|
| 评估之前按要检出的差定任务数。任务少时把 $z_{0.975}$ 换成 $t_{n-1}$ 逐个检查 n，几十个任务时会多出一两个 | 当作精确的数：$s_d$ 是从手头的任务估计的。60 个任务时，算出的任务数有约 18% 的出入（一个标准误），20 个任务时约 32% |

讲解：[@sec-comparison-power]，[@sec-comparison-adv-power]。计算：`python3 code/stats/sizes.py power --sd 0.269 --delta 0.05 --n 60`；表见 @tbl-app-c-power。

### 两个独立比例要多少单位

$$
\begin{aligned}
n &= \frac{(z_{0.975} + z_{0.8})^2\,V}{\delta^2}, \\
V &= p(1-p) + (p+\delta)(1-p-\delta)
\end{aligned}
$$

n 是两组中每一组的单位数。单位本身成串时，例如同一用户的几个会话，再乘设计效应。

| 用于 | 不用于 |
|---|---|
| 线上实验的流量；两组单位不同的比较 | 能配对时：配对需要的少得多 |

讲解：[@sec-online-design]，[@sec-comparison-power]。计算：`python3 code/stats/sizes.py props`；表见 @tbl-app-c-props。

### 精确功效的计划样本量

按二项分布精确计算时，功效随样本量呈锯齿状起伏，多一次试验可能反而降低把握。计划取“从此不低于 80%”的那一点。找法是：先找到第一次达到 80% 的 n，继续查到它的三倍再多 200，取最后一个低于 80% 的 n 加一。

| 用于 | 不用于 |
|---|---|
| 阈值判断、零事件一类按二项分布精确计算功效的场合 | 正态近似算出的样本量：那里没有锯齿，照常用 |

讲解：[@sec-safety-rare]。计算：`python3 code/stats/sizes.py stable`；表见 @tbl-app-c-stable。

### 秩相关要多少对

$$
n = 3 + c\left(\frac{z_{0.975} + z_{0.8}}{\operatorname{artanh} r}\right)^2
$$

Spearman 秩相关取 c = 1.06，这是 Fieller、Hartley 与 Pearson 的近似，据 Ruscio 的转述 [@ruscio2008constructing]。Pearson 相关取 c = 1。秩相关的近似 95% 区间是 $\tanh\!\big(\operatorname{artanh} r \pm 1.96\sqrt{1.06/(n-3)}\big)$。

| 用于 | 不用于 |
|---|---|
| 离线分数能否预测线上结果、两个基准的名次是否一致 | 只有几个版本时：随书模拟数据里 7 个配置的秩相关是 0.57，区间从 −0.34 到 0.93，几乎什么也排除不了。n 很小时看精确的临界值。真实的相关在 0.8 以上时，c = 1.06 的区间偏窄，覆盖率低于 95%（Bonett 与 Wright 的模拟，据 Ruscio 的转述 [@ruscio2008constructing]），按它算的对数偏乐观 |

讲解：[@sec-online-consistency]，[@sec-extrapolation-progress]，@fig-c42-pairs。表见 @tbl-app-c-pairs 与 @tbl-app-c-crit。计算：

```
python3 code/stats/sizes.py pairs
python3 code/stats/online.py consistency data/online data/travel --exclude T43,T60,T06
```

## 一个系统的预算与少量试验 {#sec-app-stats-budget}

### 每个任务做几次试验

$$
k^\ast = \sqrt{\frac{c\,\sigma^2_{\text{内}}}{\sigma^2_{\text{任务}}}} = \sqrt{\frac{c\,(1-\rho)}{\rho}}, \qquad n = \left\lfloor \frac{B}{c + k} \right\rfloor
$$

c 是增加一个任务的成本相当于几次试验，B 是以一次试验为单位的预算。$\sigma^2_{\text{任务}}$ 是任务之间的方差，$\sigma^2_{\text{内}}$ 是同一任务各次试验之间的方差。比较两个系统、每个任务各做 K 次时，$K^\ast = \sqrt{c\,\sigma^2_\varepsilon/(2\sigma^2_\Delta)}$（[@sec-comparison-adv-power]）。最优的 k 与预算无关。实际做时逐个检查整数 k，取区间最窄的。

宽度减半要四倍的预算：k 不变，任务数乘以 4。如果任务数不变，现在每个任务 k 次试验，那么只加试验能把宽度减半，当且仅当 $\rho < 1/(3k+1)$；在最优分配下，当且仅当 $\sigma^2_{\text{内}}/\sigma^2_{\text{任务}} > 9c$。

| 用于 | 不用于 |
|---|---|
| 固定预算下分配任务数与试验数。最优点附近曲线很平，粗略的方差估计就够 | 成功率接近 0 或 100% 时：任务间方差常估成 0，按它规划会得出“任务越少越好”的错误建议 |

讲解：[@sec-one-system-budget]，@eq-c15-kopt，[@sec-one-system-adv-alloc]。计算：

```
python3 code/stats/allocation.py data/coding --task-cost 10 --budget 900
```

### 少量试验能支持的说法

@tbl-c15-few 按单侧 95% 精确下限列出。要说成功率至少 80%，得 14 次全部成功。要说至少 90%，得 29 次全部成功；有 1 次失败时要 46 次。后两个数就是 @tbl-app-c-zero 阈值 10% 一行的“0 次”与“至多 1 次”，阈值读作 1 减去成功率。单个任务上的“3/5”几乎说明不了什么，能支持结论的是跨任务的汇总。

讲解：[@sec-one-system-expensive]。计算：`python3 code/stats/sizes.py interval 14 14`，输出的单侧 95% 下限是 80.7%；`interval 29 29` 是 90.2%。

## 中途查看 {#sec-app-stats-sequential}

| 做法 | 规则 | 用于 |
|---|---|---|
| 只在最后看一次 | 区间不含 0，或下限高于门槛 | 试验不贵、样本量事先定好 |
| 事先定好三次查看 | 在三分之一、三分之二和最后各看一次。把 z 统计量（结果离 0 或门槛有几个标准误）依次与三个界值比，越过就停。配对差每侧 2.5%，用 3.471、2.454、2.004；一个系统对门槛取单侧 5%，用 2.961、2.094、1.710 | 一个系统对门槛，或两个系统的配对差；配对差两侧都查时另一侧用同样的界值 |
| 置信序列 | 用下注的办法构造的区间，每来一对结果更新一次，在任何时刻停下都成立 | 想随时停下；真实差比设计时假定的大时省得最多 |
| 注定达不到就停 | 剩下的试验全部成功也达不到门槛时停下 | 不改变结论，只省试验 |

假如每做一次试验就用普通区间看一次，一够条件就停，错判的概率会随查看次数上升。以一个系统对门槛 80% 为例，最多 30 次，规则是单侧 95% 精确下限高于门槛。只在最后看一次，错判概率是 4.42%；每次都看，升到 8.55%，超过名义的单侧 5%。最多 60 次时是 12.51%。

三个界值各对应一个单侧水平。配对差的三个水平，各自单独看是 0.03%、0.71%、2.25%。相加超过 2.5%，因为三次查看相关。按每次新花掉的错误率算，依次约 0.026%、0.69%、1.78%，合起来 2.5%。一个系统的三个界值按单侧 5% 定，各自单独看是 0.15%、1.81%、4.36%。按成功次数精确计算，在 @fig-c15-sequential 可选的每一种门槛和试验上限下，错判概率都不超过 4.86%。

一步怎样定义、最多做多少，事先写下。真机上同一时段的试验不独立，按区组更新。

讲解：[@sec-one-system-expensive]，[@sec-one-system-adv-sequential]，[@sec-comparison-sequential]，[@sec-comparison-adv-groupseq]。@fig-c15-sequential 按成功次数精确计算一个系统的三次查看。置信序列的计算：

```
python3 code/stats/compare.py data/robot --sequential --reps 1000
```

## 方差分量与决策研究 {#sec-app-stats-variance}

### 期望均方与估计

效应是差异的一个来源：系统、任务，或者两者怎样配合。它的均方 M 由方差分析算出，期望均方是 M 平均会是多少。写出期望均方的办法是：找出下标包含这个效应全部下标的每一个方差分量，各乘以不在它下标里的那些侧面的样本量，再相加。侧面是变动的因素，例如任务和试验。S 个系统 s、n 个任务 t、每格 k 次试验时：

$$
\begin{aligned}
\hat\sigma^2_\varepsilon &= M_\varepsilon, \\
\hat\sigma^2_{st} &= (M_{st} - M_\varepsilon)/k, \\
\hat\sigma^2_s &= (M_s - M_{st})/(nk), \\
\hat\sigma^2_t &= (M_t - M_{st})/(Sk)
\end{aligned}
$$

负的估计记为 0。区间用广义置信区间：从各均方的卡方分布抽样，按上式组合，取 2.5% 与 97.5% 分位数。排除基础设施失败之后，各格的试验数可能不等，用未加权均值修正：格内用平均补齐，试验一层的自由度取实际值。上层的期望均方里，$\sigma^2_\varepsilon$ 的系数改为 k 乘以各格 $1/k_{st}$ 的平均。

| 用于 | 不用于 |
|---|---|
| 把成功率的方差拆到任务、试验、harness、资源配置、模拟用户、评审模型等来源 | 二元结果上 @eq-c16-se 的标准误：它建立在正态假定上，只作参考。试验分量的区间，换一组任务时偏窄 |

讲解：[@sec-variance-decompose]，[@sec-variance-ems]，@eq-c16-est，[@sec-variance-missing]，[@sec-variance-intervals]。计算：`python3 code/stats/variance.py data/coding`。

### 两个系数

$$
\begin{aligned}
\sigma^2_\delta &= \frac{\sigma^2_{st}}{n} + \frac{\sigma^2_\varepsilon}{nk}, \qquad
\sigma^2_\Delta = \sigma^2_\delta + \frac{\sigma^2_t}{n}, \\
E\rho^2 &= \frac{\sigma^2_s}{\sigma^2_s + \sigma^2_\delta}, \qquad
\Phi = \frac{\sigma^2_s}{\sigma^2_s + \sigma^2_\Delta}
\end{aligned}
$$

$\sigma^2_\delta$ 是相对误差方差，给系统排名次时起作用的就是这种误差。$\sigma^2_\Delta$ 是绝对误差方差，是分数本身的误差；它和上文配对比较里的 $\sigma^2_{\Delta}$ 不是同一个量。两个系数各是：按那一种误差计算时，方差里有多大一份来自系统本身。

一般规则如下。每个分量 $\sigma^2_\alpha$ 除以 $d_\alpha$，即 α 中除测量对象以外各侧面样本量之积；测量对象是要比较的东西，这里是系统。除过之后进入哪里，看它的下标里有什么：

- 只有测量对象：进入全域分数方差 τ，也就是各对象在所有侧面上的平均分数的方差；
- 有测量对象和至少一个随机侧面：同时进入 $\sigma^2_\delta$ 与 $\sigma^2_\Delta$；
- 没有测量对象，有至少一个随机侧面：只进入 $\sigma^2_\Delta$。

有固定侧面时改两条。含测量对象、其余下标全是固定侧面的，进入 τ。不含测量对象、下标全是固定侧面的，不进入任何一项。其余不变。

| 用于 | 不用于 |
|---|---|
| $E\rho^2$：比名次。$\Phi$：看分数本身离全域分数多近，对单个系统也有意义 | 固定还是随机看了数据再定：先写下结论针对什么 |

讲解：[@sec-variance-coefficients]，@eq-c16-coef，[@sec-variance-fixed]。计算，第二条把 harness 作固定侧面：

```
python3 code/stats/variance.py data/coding
python3 code/stats/variance.py data/coding --design model --fixed harness
```

### 决策研究

$$
n = \frac{E\rho^{2*}}{1 - E\rho^{2*}}\cdot\frac{\sigma^2_{st} + \sigma^2_\varepsilon/k}{\sigma^2_s}
$$

这是达到目标系数 $E\rho^{2*}$ 所需的任务数。只有任务数变化时，它就是 Spearman-Brown 公式。

| 用于 | 不用于 |
|---|---|
| 设想更多任务、试验或 harness 时，信度会到多少 | 换一类任务：方差分量本身会变，要重新估计。分量的区间宽时，所需任务数的区间同样宽 |

讲解：[@sec-variance-dstudy]。计算：`python3 code/stats/variance.py data/coding`。

## 题目分析 {#sec-app-stats-items}

| 量 | 定义 |
|---|---|
| 难度 | 题目的成功率：每个系统先算，再在系统之间平均（[@sec-items-difficulty]） |
| 区分度 | 题目成功率与其余题目平均成功率在系统之间的相关（[@sec-items-difficulty]） |
| 难度排序的信度 | $\sigma^2_{\text{任务}}$ 除以三项之和：$\sigma^2_{\text{任务}}$、$\sigma^2_{\text{交互}}/S$、$\sigma^2_{\text{试验}}/(Sn)$，S 个系统各做 n 次（@eq-c18-reliability） |
| 两参数模型 | $\operatorname{logit} P_{si} = a_i(\theta_s - b_i)$，能力标准化为均值 0、标准差 1（@eq-c18-2pl，[@sec-items-adv-models]） |
| 信息 | $a_i^2 P_i(1 - P_i)$，在能力 θ 处计算；选子集时取信息量大的题目（@eq-c18-info，[@sec-items-adv-information]） |

标记规则见 @tbl-c18-defects：合计成功率 ≤ 5%；成功率 ≥ 95%；相关 ≤ −0.5 且 a < 0；拟合差或评分分歧大；中断占 30% 以上。规则的输出是一张待读的清单，每一项都要读过轨迹才下结论。只有几个系统时，能读的是难度和能力的先后。区分度的大小估不准，只在符号反过来、相关和 a 指向同一边时，作为读轨迹的理由。

**题目功能差异。** 能力相同的系统，在一种条件下比在另一种条件下更容易做对某个题目，就说这个题目有功能差异。模型是 $\operatorname{logit} P_{sci} = \theta_{sc} - b_i - \gamma_i x_c$，$x_c$ 在关注条件下为 1，$\gamma_i$ 说这个题目在那里难了多少。$\operatorname{Var}(\hat\gamma_i) = 1/W_F + 1/W_R$，$W$ 是两种条件下这个题目的 $w_{sci}$ 之和，$w_{sci}$ 是试验次数乘以 P(1 − P)。Wald 统计量 $z_i = \hat\gamma_i/\text{SE}$。I 个题目同时检验时，Bonferroni 阈值是 $|z| > z_{1 - 0.025/I}$，30 个题目时是 3.14。

**链接。** 靠两版题目集共有的题目，也就是锚题，把两版放到同一把尺子上。均值-标准差法：$A = \operatorname{sd}(b^{\text{参照}})/\operatorname{sd}(b^{\text{新}})$，$B = \overline{b^{\text{参照}}} - A\,\overline{b^{\text{新}}}$，均值和标准差在锚题上计算。1PL 时 A = 1，B 取锚题难度之差的平均。锚题跨版本不变，每次都跑。它们本身没有缺陷，难度分布和整个题目集相近，数目足够。[@sec-items-adv-linking] 的模拟里，20 个锚题时链接的标准误约 0.2 个能力单位。链接之前，查每个锚题自己的题目功能差异。难度变化明显偏离其余锚题的，从锚题里去掉（[@sec-integrity-prevention]）。

讲解：[@sec-items-defects]，[@sec-items-adv-dif]，[@sec-items-adv-linking]。计算：

```
python3 code/stats/items.py data/coding
python3 code/stats/items.py data/coding --band 0.3,0.7 --link 20 --dif
```

## 评分者一致性与排名 {#sec-app-stats-agreement}

| 量 | 公式 |
|---|---|
| Cohen's kappa | $\kappa = (p_o - p_e)/(1 - p_e)$，$p_o$ 是观察到的一致率，$p_e = \sum_c p_{Ac}\,p_{Bc}$ 是碰巧一致的比例（@eq-c12-kappa，[@sec-human-grading-kappa]） |
| PABAK | $2p_o - 1$；kappa 随底率与两人的偏差变化，见 @eq-c12-byrt（[@sec-human-grading-byrt]） |
| Krippendorff's alpha | $\alpha_K = 1 - D_o/D_e$，观察到的不一致比预期的不一致，用一致矩阵计算；覆盖多名评分者与缺失的判定（@eq-c12-alpha，[@sec-human-grading-alpha]） |
| 加权 kappa | 二次加权时等于 $2\operatorname{Cov}(X,Y)$ 除以 $\operatorname{Var}X + \operatorname{Var}Y + (\mu_X - \mu_Y)^2$（@eq-c12-kw，[@sec-human-grading-weighted]） |
| Bradley-Terry | $\Pr(i \text{ 胜 } j) = \sigma(\theta_i - \theta_j)$，σ 是逻辑斯谛函数；有系统全胜时估计不存在（@eq-c12-bt，[@sec-human-grading-bt]，[@sec-human-grading-exist]） |
| 人工小时 | $n \cdot t \cdot (g + r\,a)$：样本数、每份用时、每份的评分者人数、仲裁比例、仲裁用时的倍数（@eq-c12-cost） |

一致率高不等于准确。kappa 与 alpha 说的是评分者之间，评分器相对人的误差用两个错误率（[@sec-app-stats-grader]）。评审模型做成对比较时，每一对比较两次、交换顺序。只有两次都偏向同一个输出，才算它赢（[@sec-model-grading-forms]，[@sec-model-grading-bias]）。

计算：`python3 code/stats/agreement.py data/research`，`python3 code/stats/pairwise.py --simulate 600`。

## 指标的汇总 {#sec-app-stats-metrics}

$$
\begin{aligned}
\widehat{\mathrm{pass}^k} &= \binom{c}{k} \Big/ \binom{n}{k}, \\
\widehat{\mathrm{pass@}k} &= 1 - \binom{n-c}{k} \Big/ \binom{n}{k}
\end{aligned}
$$

`pass^k` 是 k 次全部成功的概率，`pass@k` 是 k 次里至少成功一次的概率。一个任务做 n 次、成功 c 次，先逐任务算，再在任务之间平均。

| 用于 | 不用于 |
|---|---|
| 每个任务至少做 k 次 | 用总成功率算 $p^k$：任务之间有差异时，它低估 `pass^k`；每个任务少于 k 次时无从估计 |

讲解：[@sec-metrics-passk]。计算：

```
python3 code/stats/metrics.py data/coding passk --systems M1-H1,M2-H2 --a M1-H1 --b M2-H2
```

## 样本量表 {#sec-app-stats-tables}

下面各表是 `code/stats/sizes.py` 各个子命令的输出，命令写在表题里。z 取未取整的分位数，样本量向上取整。

::: {.table #tbl-app-c-nwidth title="按规则报告的 95% 区间半宽不超过给定值所需的最小 n：Wilson 区间，预期成功或失败只有 0 到 2 次时用精确区间，标 *；括号里是正态近似 z² p(1 − p) / 半宽²（python3 code/stats/sizes.py n-width）"}
| 半宽（百分点） | p = 50% | p = 10% |
|---|---|---|
| ±20 | 21（25） | 13*（9） |
| ±15 | 39（43） | 21（16） |
| ±10 | 93（97） | 37（35） |
| ±5 | 381（385） | 141（139） |
| ±3 | 1,064（1,068） | 388（385） |
| ±2 | 2,398（2,401） | 868（865） |
:::

::: {.table #tbl-app-c-width title="按规则报告的 95% 区间半宽，单位：百分点：Wilson 区间，预期成功或失败只有 0 到 2 次的格子用精确区间，标 *；p 与 1 − p 相同（python3 code/stats/sizes.py width）"}
| n | p = 50% | p = 10% |
|---|---|---|
| 10 | 26.3 | 22.1* |
| 20 | 20.1 | 15.2* |
| 30 | 16.8 | 11.1 |
| 50 | 13.4 | 8.5 |
| 100 | 9.6 | 6.0 |
| 200 | 6.9 | 4.2 |
| 500 | 4.4 | 2.6 |
| 1,000 | 3.1 | 1.9 |
:::

每个任务做几次试验时，把 n 读作任务数。以任务数为样本量的 Wilson 区间就是表中的宽度，偏宽，但不会偏窄。按 @eq-c14-var 的正态近似，实际需要的宽度约为表中的值乘以 $\sqrt{\rho + (1-\rho)/k}$。

::: {.table #tbl-app-c-zero title="单侧 95% 上限低于阈值所需的最少次数，0 到 2 次发生时用精确上限；也是全部成功、至多 1 次失败时说明成功率至少为 1 − 阈值所需的次数（python3 code/stats/sizes.py zero）"}
| 阈值 | 0 次 | 至多 1 次 |
|---|---|---|
| 10% | 29 | 46 |
| 5% | 59 | 93 |
| 2% | 149 | 236 |
| 1% | 299 | 473 |
| 0.5% | 598 | 947 |
| 0.1% | 2,995 | 4,742 |
:::

::: {.table #tbl-app-c-stable title="说明发生率低于阈值：真实比例为阈值的 1/4 或 1/2 时，把握从此不低于 80% 的样本量；括号里是第一次达到 80% 的样本量（python3 code/stats/sizes.py stable）"}
| 阈值 | 真实比例 = 阈值/4 | 真实比例 = 阈值/2 |
|---|---|---|
| 10% | 72（61） | 188（164） |
| 5% | 147（147） | 405（356） |
| 2% | 373（373） | 1,018（895） |
| 1% | 748（748） | 2,161（1,794） |
| 0.5% | 1,499（1,499） | 4,327（3,591） |
:::

::: {.table #tbl-app-c-power title="配对比较以双侧 5%、80% 功效检出平均差 δ 所需的任务数，s_d 是逐任务差的标准差（python3 code/stats/sizes.py power）"}
| δ（百分点） | s_d = 0.25 | s_d = 0.3 |
|---|---|---|
| 3 | 546 | 785 |
| 5 | 197 | 283 |
| 8 | 77 | 111 |
| 10 | 50 | 71 |
| 15 | 22 | 32 |
| 20 | 13 | 18 |
:::

::: {.table #tbl-app-c-props title="两个独立比例 p 与 p + δ，双侧 5%、80% 功效，每组所需的单位数；单位成组时再乘设计效应（python3 code/stats/sizes.py props）"}
| δ（百分点） | p = 50% | p = 10% |
|---|---|---|
| 1 | 39,237 | 14,749 |
| 2 | 9,804 | 3,839 |
| 5 | 1,562 | 683 |
| 10 | 385 | 197 |
:::

::: {.table #tbl-app-c-pairs title="双侧 5%、80% 功效检出相关大于 0 所需的对数（python3 code/stats/sizes.py pairs）"}
| r | 秩相关 | Pearson |
|---|---|---|
| 0.9 | 7 | 7 |
| 0.8 | 10 | 10 |
| 0.7 | 15 | 14 |
| 0.6 | 21 | 20 |
| 0.5 | 31 | 30 |
| 0.4 | 50 | 47 |
| 0.3 | 90 | 85 |
:::

::: {.table #tbl-app-c-crit title="n 个系统、没有并列时，秩相关的双侧 5% 临界值：P(|ρ| ≥ c) ≤ 0.05 的最小 c，枚举全部排列（python3 code/stats/sizes.py pairs）"}
| n | 临界值 | p |
|---|---|---|
| 5 | 1.000 | 0.017 |
| 6 | 0.886 | 0.033 |
| 7 | 0.786 | 0.048 |
| 8 | 0.738 | 0.046 |
| 9 | 0.700 | 0.043 |
:::
