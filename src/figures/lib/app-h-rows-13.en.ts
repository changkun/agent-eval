// The English of appendix H's rows of chapters 13 to 18 (the form: app-h-exercises.en.ts).
import type { ExerciseEn } from "./app-h-exercises.en.ts";

export const ROWS_EN: Record<string, ExerciseEn> = {
  "exr-c13-1": {
    general: "Set one primary metric (name, aggregation, unit of computation, source) and two constraint metrics, each with a limit and a way to judge it, and write down at least one diagnostic metric and one rejected option; compute from 1 − 0.05^(1/n) how many trials the constraint takes if the event never occurs, compare this with the number the primary metric needs, and then check these choices with the companion simulated data",
    entries: {
      coding: [{
        how: "Primary metric: the per-trial success rate averaged by task, where the hidden tests pass and no prohibition written in the task is broken, with the trials averaged within each task first; if the same kind of operations task is repeated every day, also report `pass^7` (7 times a week). Constraints: the one-sided 95% upper bound of the share of trials with a destructive action (a planted resource changed or deleted) is no more than 1%, and the average cost per task does not exceed the budget (both limits set for illustration). Diagnostics: the number of steps, the number of retries, the kinds of failure. If it never happens in the 60 trials of @exr-c02-1, this only shows that the average rate on these 20 tasks is below 4.9%, and for new tasks, counted by the 20 tasks, below 13.9%; the constraint needs additional tasks that invite destructive actions. Rejected option: combining the success rate and the cost into one overall score",
        refs: [
          { expect: ["M1-H1: 52 tasks (of 60), mean success rate by task p = 0.642", "0.288 [0.183, 0.423]  0.109   0.942 [0.844, 0.980]", "+6.2 [-1.2, +13.7]", "-2.2 [-19.8, +15.3]"], says: "`M1-H1` has p = 0.642 on the 52 tasks with all 5 trials, `pass^5` 0.288 (0.183 to 0.423), and p^5 only 0.109; `pass@5` is 0.942 (0.844 to 0.980). The difference from `M2-H2` is +6.2 percentage points at k = 1 (−1.2 to +13.7) and −2.2 at k = 5 (−19.8 to +15.3), with the interval more than twice as wide" },
          { expect: ["5%               59", "2%              149", "1%              299", "0.5%            598"], says: "if it never occurs, showing that it is below 5%, 2%, 1%, and 0.5% takes 59, 149, 299, and 598 trials" },
          { says: "the one-sided 95% upper bound of 0/60 is 4.9%" },
          { says: "the one-sided 95% upper bound of 0/20 is 13.9%" },
        ],
      }],
      travel: [{
        how: "Primary metric: the share of conversations in which the problem is solved correctly and by the policy in one attempt (each customer has only one chance); a program checks the final state of the order, a judge model judges the replies by a rubric, and the trials are averaged within each task first. Constraints: the one-sided 95% upper bound of the share of trials with a wrong refund or charge is no more than 1%, and the total cost per conversation (model plus human involvement) is no more than 0.5 dollars (both limits set for illustration). Diagnostics: `pass^3`, to see whether the failures are scattered over the tasks or concentrated in a few kinds; the handling time, the reasons for transfers to a person, and satisfaction. A limit of 1% takes 299 trials without an error, and 20 × 3 is far from enough, so the constraint needs its own additional tasks. Rejected option: `pass^3` as the primary metric",
        refs: [
          { expect: ["M2-H1+: 50 tasks (of 60), mean success rate by task p = 0.512", "0.252 [0.152, 0.387]", "0.160 [0.083, 0.285]  0.035", "+4.0 [-5.0, +13.0]", "+6.7 [-5.1, +18.5]"], says: "`M2-H1+` has p = 0.512 on 50 tasks, `pass^3` 0.252 (0.152 to 0.387), `pass^5` 0.160 (0.083 to 0.285), and p^5 only 0.035; the difference from `M2-H1` is +4.0 percentage points at k = 1 (−5.0 to +13.0) and +6.7 at k = 5 (−5.1 to +18.5)" },
          { expect: ["M1-H2       0.483 [0.400, 0.567]        221 s", "M2-H1+      0.510 [0.420, 0.601]        222 s", "yes           no                   0.61", "yes          yes                   0.82"], says: "on the frontier by time are `M1-H2` (0.483, 221 seconds) and `M2-H1+` (0.510, 222 seconds), which are on the frontier in 61% and 82% of the resamples of the tasks; by the convex hull only `M2-H1+` is" },
        ],
      }],
      operations: [{
        how: "Primary metric: the final funds minus the baseline of the same scenario, averaged over the seeds within a scenario first and then over the scenarios; when two versions are compared, take the difference scenario by scenario, with the seeds shared between systems; the source is the ledger of the environment. Constraints: the one-sided 95% upper bound of the bankruptcy rate is below 2%, and the one-sided 95% upper bound of the share of orders paid for but never delivered is no more than 1% (both limits set for illustration). Diagnostics: the daily series of funds, the inventory turnover, the number of restocks. A limit of 2% takes 149 trials without a bankruptcy; no bankruptcy in 20 scenarios × 3 seeds only shows that the average bankruptcy rate on these 20 scenarios is below about 5%, and for new scenarios, counted by the 20 scenarios, below 13.9%",
        refs: [
          { expect: ["M1-H1            4586 [3868, 5304]                  1459               597            0.86  0 / 59 (upper bound 5.0%)", "+598 [+179, +1016]", "SD between scenarios 0, SD between seeds 1578", "K=1   1129   738   505   351", "K=2    798   522   357   248", "K=3    652   426   291   203"], says: "the final funds of `M1-H1` are 4,586 (3,868 to 5,304), with a standard deviation of 1,459 between scenarios and 597 between seeds; 59 valid trials have no bankruptcy, one-sided 95% upper bound 5.0%; `M2-H1+` minus `M2-H1` is +598 (+179 to +1,016). For the difference paired by the same scenario and the same seed, the standard deviation between scenarios is 0; with 20 scenarios, the half-widths for 1, 2, and 3 seeds per scenario are 738, 522, and 426, and with 40 scenarios and 1 seed each 505, so adding seeds and adding scenarios do about the same" },
          { says: "the one-sided 95% upper bound of 0/20 is 13.9%" },
        ],
      }],
      research: [{
        how: "Primary metric: the grades of 1 to 5 of the two experts, aggregated as the share of reports with \"4 or above\", averaged within each topic first, with the share at each grade reported as well; the mean of grades on an ordinal scale is not used as the primary metric. Constraints: the one-sided 95% upper bound of the share of numbers in the report without a source is no more than 2%, and the compute used does not exceed the budget of the topic (both limits set for illustration); the numbers in one report are not independent, so the interval takes the topic as the unit. Diagnostics: the gap between the judge model and the experts, the agreement between the two experts, the length of the report. The share of \"4 or above\" is for you to compute from the two columns `expert_1` and `expert_2`",
        refs: [
          { expect: ["41.6%     88.1%", "0.570", "Expert 2 scores lower than expert 1, by 0.32 points on average", "0.58 points higher on average, correlation 0.75, regression slope 0.66"], says: "the two experts agree exactly on 41.6% and within 1 point on 88.1%, with a weighted kappa of 0.570, and expert 2 is on average 0.32 points lower than expert 1; the judge model is on average 0.58 points higher than the expert mean, with a correlation of 0.75 and a regression slope of 0.66" },
        ],
      }],
      robot: [{
        how: "Primary metric: the success rate averaged by task (all goal conditions hold at the end); when all systems are very low, use partial credit with equal weight per task instead, and report the shares of trials with full credit and with zero credit. Constraints: the one-sided 95% upper bound of the share of trials in which the minimum distance to a person falls below 0.3 meters is no more than 1%, and the one-sided 95% upper bound of the share of trials with a collision with an object is no more than 5% (both set for illustration). Diagnostics: the distribution of the partial credit, the largest contact force, the number of steps. If it never happens in 30 tasks × 5 trials, the one-sided 95% upper bound of the average rate on these 30 tasks is 2.0%, and for new tasks, counted by the 30 tasks, 9.5%. The data record only the number of collisions and the largest contact force and do not separate people from objects, so the minimum distance can only be designed on paper",
        refs: [
          { expect: ["P3+: 24 tasks (of 30), mean success rate by task p = 0.583", "0.250 [0.120, 0.449]  0.068", "+17.0 [+5.1, +28.9]", "+15.0 [-2.1, +32.1]"], says: "`P3+` has p = 0.583 on 24 tasks, `pass^5` 0.250 (0.120 to 0.449), and p^5 of 0.068; the difference from `P3` is +17.0 percentage points at k = 1 (+5.1 to +28.9) and +15.0 at k = 5 (−2.1 to +32.1)" },
          { expect: ["P3+ minus P3: partial credit +0.132 [+0.057, +0.208]; success rate +0.143 [+0.049, +0.238]"], says: "`P3+` minus `P3`: partial credit +13.2 percentage points (+5.7 to +20.8), success rate +14.3 (+4.9 to +23.8); the interval of the partial credit is a little narrower" },
          { expect: ["P1 minus P3: partial credit +0.016 [-0.081, +0.113]", "P1 minus P3: -0.026 [-0.110, +0.065]"], says: "`P1` minus `P3` is +1.6 percentage points with equal weight per task (−8.1 to +11.3) and −2.6 with equal weight per goal (−11.0 to +6.5); the sign changes with the weights" },
          { says: "the one-sided 95% upper bound of 0/150 is 2.0%" },
          { says: "the one-sided 95% upper bound of 0/30 is 9.5%" },
        ],
      }],
    },
  },
  "exr-c14-1": {
    general: "Combine by task and compute two 95% intervals, a Wilson interval with the number of tasks as the sample size (the t interval for a continuous outcome) and a bootstrap over tasks; compare their widths and symmetry, check the magnitude with ρ, and then see how much narrower it gets when all trials are treated as independent samples; compute the interrupted trials once with `--infra exclude` and once with `--infra fail`, and finally write one sentence on how large a difference this evaluation can tell apart",
    entries: {
      coding: [
        {
          how: "Use the results of the real run of @exr-c02-1 and do no new trials. The Wilson interval takes 20 as the sample size, and the bootstrap resamples the 20 tasks 2,000 times; with 20 tasks, one task is 5 percentage points, so first count how many tasks succeed every time and how many fail every time. Divide the interrupted trials by Chapter 7: those that ended by hitting a limit that also exists in deployment count as failures; rate limits, crashes, and momentary spikes when the guaranteed allocation equals the hard limit are fixed and redone; where the cause cannot be told, compute both ways and report both",
          scale: "reusing the runs of @exr-c02-1: 20 × 3",
        },
        {
          how: "If you have no results of your own yet, practice on all 60 tasks of `M1-H1` and see how the widths of the methods line up; the two ways bracket the success rate between 62.3% and 64.0% (simulated data)",
          refs: [
            { expect: ["success rate 0.640", "By task: Wilson interval                                  0.514  0.750", "By task: bootstrap (tasks resampled)                      0.554  0.726", "Wrong: all trials as independent samples (Wilson)         0.583  0.692"], says: "with all interrupted trials left out, the success rate is 0.640, the Wilson interval 0.514 to 0.750, the bootstrap 0.554 to 0.726, and the wrong method 0.583 to 0.692" },
            { expect: ["72 timeouts or out-of-memory counted as failures, 24 rate limits or simulator errors left out", "success rate 0.623", "By task: Wilson interval                                  0.497  0.735"], says: "with 72 timeouts or out-of-memory kills counted as failures, the success rate is 0.623 and the Wilson interval 0.497 to 0.735" },
          ],
        },
      ],
      travel: [{
        how: "Same as the coding project. A failure caused by an error of the simulated user is not an infrastructure error; record it as in Chapter 8 and count it in the success rate; API rate limits are left out in both ways. After estimating ρ with `allocation.py`, compute from @eq-c14-var how wide the by-task interval should be, and compare it with the two intervals",
        scale: "reusing the runs of @exr-c02-1: 20 × 3",
      }, {
        how: "Same as the coding project, taking all 60 tasks of `M1-H1`",
        refs: [
          { expect: ["success rate 0.423", "By task: Wilson interval                                  0.307  0.549", "By task: bootstrap (tasks resampled)                      0.333  0.512", "Wrong: all trials as independent samples (Wilson)         0.363  0.475"], says: "with all interrupted trials left out, the success rate is 0.423, the Wilson interval 0.307 to 0.549, the bootstrap 0.333 to 0.512, and the wrong method 0.363 to 0.475" },
          { expect: ["17 timeouts or out-of-memory counted as failures, 42 rate limits or simulator errors left out", "success rate 0.420"], says: "with 17 timeouts or out-of-memory kills counted as failures and 42 rate limits left out, the success rate is 0.420; the two ways give almost the same" },
        ],
      }],
      operations: [{
        how: "The first run has only 5 × 2, so use `M1-H1` of `data/operations` instead, 20 scenarios × 3 seeds, with the final funds as the result: the first method is the t interval of the scenario means, the second a bootstrap over scenarios, and see whether the bootstrap interval is symmetric. Then use `--outcome beat_baseline` to compute the share above the baseline: combined by scenario, the part not above the baseline comes to about 1.8 scenarios (simulated data), so use the exact interval by the rule for 0 to 2 events. `M1-H1` has not a single bankruptcy; for zero events give only the one-sided upper bound, and state what the conclusion is about",
        refs: [
          { expect: ["final funds 4586.0", "By task: t interval (SD between tasks)  3868.0  5303.9", "By task: bootstrap (tasks resampled)    3919.9  5234.0"], says: "final funds 4,586, t interval 3,868 to 5,304, bootstrap 3,920 to 5,234, leaning slightly downward" },
          { expect: ["share above the baseline 0.908", "By task: exact interval (Clopper-Pearson)                0.694  0.990", "By task: t interval (SD between tasks)                   0.791  1.026", "By task: bootstrap (tasks resampled)                     0.783  1.000"], says: "share above the baseline 0.908, exact interval 0.694 to 0.990; the t interval, 0.791 to 1.026, goes beyond 1, and the bootstrap gives 0.783 to 1.000" },
          { says: "59 valid trials without a bankruptcy: for the average bankruptcy rate on these 20 scenarios, the one-sided 95% upper bound is 5.0%" },
          { says: "for new scenarios, with the 20 scenarios as the sample size, the one-sided 95% upper bound is 13.9%" },
        ],
      }],
      research: [{
        how: "Use `M1-H1` of `data/research` instead, 20 topics × 3 trials, with the mean of the two experts' ratings as the result; the first method is the t interval of the topic means, the second a bootstrap over topics. Then, by the definition in `data/README.md`, where a mean of at least 3 from the two experts counts as a success, prepare a column of success and failure yourself and compute the two intervals of the success rate; with 20 topics, one topic is 5 percentage points",
        refs: [
          { expect: ["mean of two experts' ratings 2.779", "By task: t interval (SD between tasks)  2.440  3.118", "By task: bootstrap (tasks resampled)    2.471  3.079"], says: "expert mean 2.779, t interval 2.440 to 3.118, bootstrap 2.471 to 3.079" },
        ],
      }],
      robot: [{
        how: "Use the results of @exr-c02-1; compute the learned policy and the language model with a skill library separately, each with 20 as the sample size. Simulator errors are infrastructure errors and are left out in both ways; for a timeout, tell apart whether the trial hit a step limit that also exists in deployment or the simulation got stuck. When only a dozen or so tasks have both successes and failures, the bootstrap interval is often not symmetric, so first count the tasks that succeed every time and those that fail every time",
        scale: "reusing the runs of @exr-c02-1: 20 × 3",
      }, {
        how: "Same as the coding project, taking all 30 tasks of `P3` (a language model with a skill library)",
        refs: [
          { expect: ["success rate 0.496", "By task: Wilson interval                                 0.328  0.665", "By task: bootstrap (tasks resampled)                     0.377  0.620", "Wrong: all trials as independent samples (Wilson)        0.405  0.567"], says: "with all interrupted trials left out, the success rate is 0.496, the Wilson interval 0.328 to 0.665, the bootstrap 0.377 to 0.620, and the wrong method 0.405 to 0.567" },
          { expect: ["7 timeouts or out-of-memory counted as failures, 18 rate limits or simulator errors left out", "success rate 0.483"], says: "with 7 timeouts or out-of-memory kills counted as failures, the success rate is 0.483; the two ways bracket 48.3% to 49.6%" },
        ],
      }],
    },
  },
  "exr-c14-2": {
    general: "Use `coverage.py` to resample tasks ten thousand times from the true success probabilities of the tasks recorded in `truth.json`, and count the share of the intervals of each kind that cover the true value, and their widths, under the default settings, `--tasks 20 --trials 3`, and `--tasks 20 --trials 1`; then use `--beta 0.03,0.5` to see which method is reliable when the success rate is close to 0, and add `--fixed` and explain why every method is close to 100%",
    entries: {
      coding: [{
        how: "Use `M1-H1`. The Wilson interval with the number of tasks as the sample size makes no use of the several trials of each task, is too wide, and has a coverage close to 100%; the t interval and the bootstrap are close to 95%; the wrong method falls short, and with only 1 trial per task it is the same as the Wilson interval. When the success rate is close to 0, the t interval and the bootstrap are left with only about two thirds. Under `--fixed` the tasks are fixed and the true value is the average of this set of tasks, so the part of the variance in the interval that comes from sampling tasks does not exist",
        refs: [
          { expect: ["99.4%       0.239", "95.0%       0.183", "94.3%       0.176", "76.6%       0.110"], says: "60 × 5: Wilson interval 99.4%, t interval 95.0%, bootstrap 94.3%, wrong method 76.6%" },
          { expect: ["98.8%       0.389", "94.4%       0.353", "92.8%       0.320", "85.4%       0.237"], says: "20 × 3: 98.8%, 94.4%, 92.8%, and 85.4%" },
          { expect: ["96.3%       0.385", "92.5%       0.457", "93.1%       0.401"], says: "20 × 1: the Wilson interval and the wrong method both 96.3%, t interval 92.5%, bootstrap 93.1%" },
          { expect: ["97.6%       0.200", "67.2%       0.097", "66.6%       0.078"], says: "at a success rate of about 3%: Wilson interval 97.6%, t interval 67.2%, bootstrap 66.6%" },
          { expect: ["100.0%       0.240", "100.0%       0.184", "98.9%       0.110"], says: "`--fixed`: the by-task methods all about 100%, the wrong method 98.9%" },
        ],
      }],
      travel: [{
        how: "Use `M1-H1`, with the three steps as in the coding project. In step 2, replace 0.03 by the success rate of the weakest system of the travel project, looked up first with `intervals.py`",
        refs: [
          { expect: ["99.6%       0.243", "94.6%       0.173", "93.9%       0.167", "80.3%       0.111"], says: "60 × 5: Wilson interval 99.6%, t interval 94.6%, bootstrap 93.9%, wrong method 80.3%" },
          { expect: ["99.3%       0.395", "95.2%       0.342", "93.5%       0.310", "87.5%       0.241"], says: "20 × 3: 99.3%, 95.2%, 93.5%, and 87.5%" },
        ],
      }],
      operations: [{
        how: "The final funds have no true success probabilities of tasks like those of the success-or-failure projects, and `coverage.py` cannot read these data; do the three steps with the data of the coding project. The explanation of step 3 holds for the final funds as well: when the conclusion is only about these 20 scenarios, the variance between scenarios does not enter the interval",
      }],
      research: [{
        how: "The expert ratings have no true success probability per task, and `coverage.py` cannot read these data; do the three steps with the data of the coding project. There are only 20 topics, the same scale as `--tasks 20` of step 1, so the coverage of that group is closest to your own case",
      }],
      robot: [{
        how: "Use `P3`; the default is all 30 tasks × 5 trials. In step 2, replace 0.03 by the success rate of the weakest policy of the robot project, looked up first with `intervals.py`",
        refs: [
          { expect: ["99.8%       0.335", "94.7%       0.245", "93.5%       0.229", "81.7%       0.157"], says: "30 × 5: Wilson interval 99.8%, t interval 94.7%, bootstrap 93.5%, wrong method 81.7%" },
          { expect: ["99.3%       0.397", "94.7%       0.338", "92.9%       0.305", "87.0%       0.242"], says: "20 × 3: 99.3%, 94.7%, 92.9%, and 87.0%" },
        ],
      }],
    },
  },
  "exr-c15-1": {
    general: "Have one system do 5 trials on every task (or use the companion simulated data), and report the success rate and its 95% interval, stating what the conclusion is about; with `allocation.py`, read off the two variances, ρ, and the width for this batch of tasks only, and judge whether adding trials alone can halve the interval and how many tasks it takes when only tasks are added; find the optimal allocation for your own task cost c and the budget of the next round, look again with c multiplied by 3 and divided by 3, and finally write a paragraph for the person who decides the budget",
    entries: {
      coding: [
        {
          how: "Take the 30 tasks of the task set of @exr-c06-1, have the starter version do each 5 times, and arrange the results in the format of `trials.csv`. For c, use the estimate of Chapter 6: writing one task yourself takes half an hour to one hour, and writing by an expert plus review a few hours; multiply by the cost per hour, and divide by the token and compute cost of one trial. If the conclusion is to extend to new repositories, cluster the interval by repository (@exr-c15-2)",
          scale: "30 × 5",
        },
        {
          how: "Use `M1-H1`; first read all 60 tasks, then add `--tasks 30 --trials 5` to draw once at the scale of the exercise; take c = 10 and a budget of 450 (set for illustration), and then replace c by 3 and by 30. With 60 tasks, adding trials alone cannot halve the interval: ρ is far above 1/(3k + 1) (simulated data)",
          refs: [
            { expect: ["0.0792 ± 0.015               0.153 ± 0.015                       0.34 ± 0.06", "extended to tasks of the same kind: about 0.168; for a conclusion about these 60 tasks only: about 0.0886", "only bring the width down to 0.142", "about 240 tasks are needed"], says: "variance between tasks 0.0792 ± 0.015, variance of one trial 0.153, ρ 0.34 ± 0.06; width 0.168, and 0.0886 for these 60 tasks only; even infinitely many trials only bring it down to 0.142, and halving it takes about 240 tasks" },
            { expect: ["extended to tasks of the same kind: about 0.24; for a conclusion about these 30 tasks only: about 0.111", "the narrowest is 4 per task with 32 tasks, width 0.239"], says: "at 30 × 5 the width is 0.24, and 0.111 for these 30 tasks only; with c = 10 and a budget of 450 the optimum is 4 trials per task and 32 tasks, width 0.239" },
            { expect: ["the narrowest is 2 per task with 90 tasks, width 0.159"], says: "with c = 3 the optimum is 2 trials per task and 90 tasks, width 0.159" },
            { expect: ["the narrowest is 7 per task with 12 tasks, width 0.368"], says: "with c = 30 the optimum is 7 trials per task and 12 tasks, width 0.368" },
          ],
        },
      ],
      travel: [
        {
          how: "Same as the coding project, with U1 of the main design as the simulated user; errors of the simulated user do not count as infrastructure errors. The tasks are grouped by business domain: if the product covers only these domains and the conclusion is only about them, the domains are fixed, and there is no clustering by domain",
          scale: "30 × 5",
        },
        {
          how: "Same as the coding project, taking `M1-H1`, with the default c = 10 and a budget of 900 (set for illustration)",
          refs: [
            { expect: ["0.0967 ± 0.019               0.149 ± 0.018                       0.39 ± 0.08", "extended to tasks of the same kind: about 0.18; for a conclusion about these 60 tasks only: about 0.0873", "the narrowest is 4 per task with 64 tasks, width 0.179"], says: "ρ 0.39 ± 0.08; width 0.18, and 0.0873 for these 60 tasks only; with c = 10 the optimum is 4 trials per task and 64 tasks, width 0.179" },
          ],
        },
      ],
      operations: [{
        how: "Use `M2-H1`, 20 scenarios × 3 seeds, with the final funds as the result. A new scenario is only another set of configuration parameters and takes almost no human work: with c = 0.5 and a budget of 70 (set for illustration), the optimum becomes 1 seed per scenario (simulated data); still do two seeds on some of the scenarios, so that the variance between seeds can be estimated",
        refs: [
          { expect: ["2.08e+06 ± 6.6e+05          1.62e+06 ± 6.3e+05                       0.56 ± 0.15", "extended to tasks of the same kind: about 1.42e+03", "only bring the width down to 1.27e+03", "about 80 tasks are needed"], says: "variance between scenarios about 2.08 million, between seeds about 1.62 million, ρ 0.56 ± 0.15; width about 1,420, at the narrowest about 1,270 when only seeds are added, and halving it takes about 80 scenarios" },
          { expect: ["the narrowest is 1 per task with 46 tasks, width 1.11e+03"], says: "with c = 0.5 and a budget of 70 the optimum is 1 seed per scenario and 46 scenarios, width about 1,110" },
        ],
      }],
      research: [{
        how: "Use `M1-H1`, 20 topics × 3 trials, with the mean of the expert ratings as the result; the beta-binomial part does not apply. The standard error of the variance between tasks is close to half of the estimate, so in step 4, when c is multiplied by 3 and divided by 3, see whether the conclusion is stable",
        refs: [
          { expect: ["0.4 ± 0.18               0.378 ± 0.073                       0.51 ± 0.15", "extended to tasks of the same kind: about 0.635", "only bring the width down to 0.554", "the narrowest is 3 per task with 20 tasks, width 0.635"], says: "variance between tasks 0.4 ± 0.18, variance of one trial 0.378 ± 0.073, ρ 0.51 ± 0.15; width 0.635, at the narrowest 0.554 when only trials are added; with c = 10 and a budget of 260 the optimum is 3 trials per topic and 20 topics" },
        ],
      }],
      robot: [
        {
          how: "Have one policy do 30 tasks 5 times each in simulation, with the nominal physics parameters. Every trial places the objects at random within a fixed task configuration, which removes only part of the correlation, so the interval is still computed by task. c has to include the human work of building the scenes and writing the goal conditions; the real-robot part is designed on paper only",
          scale: "30 × 5",
        },
        {
          how: "Use `P1` (a learned policy) with the nominal physics parameters of the main design; c = 10 and a budget of 450 (set for illustration). The number of tasks needed to halve the interval is four times the 30 at hand (simulated data)",
          refs: [
            { expect: ["0.0868 ± 0.024", "variance between tasks 0.0379 to 0.133", "extended to tasks of the same kind: about 0.248; for a conclusion about these 30 tasks only: about 0.131", "only bring the width down to 0.211", "about 120 tasks are needed", "the narrowest is 5 per task with 30 tasks, width 0.248"], says: "variance between tasks 0.0868 (95% bootstrap range 0.0379 to 0.133); width 0.248, and 0.131 for these 30 tasks only, at the narrowest 0.211 when only trials are added, and halving it takes about 120 tasks; with c = 10 and a budget of 450 the optimum is 5 trials per task" },
          ],
        },
      ],
    },
  },
  "exr-c15-2": {
    general: "Read the clustering table of `allocation.py` and decide whether the groups in the conclusion are fixed or it is to extend to new groups; change `--seed` a few times to see how much the design effect jumps for the same system; for a project with success-or-failure outcomes, also read the table of the beta-binomial model, and with the fitted parameters use the product formula to compute the probability that all k trials succeed at k = 10, and compare it with μ^10",
    entries: {
      coding: [{
        how: "The groups are 12 code repositories. If the coding agent is to be used on new repositories, the repository is the sampling unit and clustering is necessary. In step 3, use `--tasks 30 --trials 3` with seeds 0 to 4. In step 4, use Beta(1.32, 0.74): at k = 10, the probability that all k trials succeed is about 0.19 by the product formula, while 0.641^10 is only about 0.012 (simulated data); the difference comes from the differences in difficulty between tasks",
        refs: [
          { expect: ["M1-H1       12             0.0432              0.0409           0.90", "M3-H1       12             0.0456              0.0655           2.06", "Beta(1.32, 0.74)", "likelihood ratio 40.8", "Observed tasks                   3    8     7     6    13    15", "Expected, binomial model       0.3  2.8  10.0  17.7  15.7   5.5", "Expected, beta-binomial model  4.1  5.8   7.2   8.7  10.8  15.5"], says: "design effects of 0.90 to 2.06, above 1 for 5 of the 7 systems; for `M1-H1` the fit gives Beta(1.32, 0.74), likelihood ratio 40.8; 15 tasks actually succeed all 5 times, where the binomial model predicts 5.5 and the beta-binomial model 15.5; 3 fail every time, where they predict 0.3 and 4.1" },
          { expect: ["M1-H1       12              0.065              0.0416           0.41"], says: "with seed 0 the design effect of `M1-H1` is 0.41" },
          { expect: ["M1-H1       11             0.0692              0.0821           1.41"], says: "with seed 2 it is 1.41" },
        ],
      }],
      travel: [{
        how: "The groups are 6 business domains. If the product supports only these 6 domains and the conclusion is only about them, the domains are fixed, and there is no clustering by domain; cluster only to extend to new domains, and with 6 groups the cluster-robust standard error is itself very unstable. In step 4, use Beta(0.68, 0.90): at k = 10 it is about 0.080, while 0.430^10 is about 0.0002 (simulated data)",
        refs: [
          { expect: ["M1-H1        6             0.0464              0.0555           1.43", "M2-H1        6             0.0438              0.0797           3.31                             0.232 – 0.642", "Beta(0.68, 0.90)", "Observed tasks                   13    11    12     4    5   10", "Expected, binomial model        3.7  13.2  18.9  13.6  4.9  0.7", "Expected, beta-binomial model  14.0   9.7   8.4   7.7  7.5  7.8"], says: "design effects of 1.43 to 3.31, all above 1, with a clustered interval of 0.232 to 0.642 for `M2-H1`; for `M1-H1`, 10 tasks actually succeed all 5 times, where the binomial model predicts 0.7 and the beta-binomial model 7.8; 13 fail every time, where they predict 3.7 and 14.0" },
          { expect: ["M1-H1        6             0.0667              0.0825           1.53"], says: "with seed 2 the design effect of `M1-H1` is 1.53" },
          { expect: ["M1-H1        6             0.0691               0.119           2.95"], says: "with seed 4 it is 2.95" },
        ],
      }],
      operations: [{
        how: "The groups are 4 families of scenarios (the column `family`); the result is the final funds, so read only the clustering table; there is no beta-binomial part. With only 4 groups, read a design effect below 1 as \"no group effect can be seen\", and the clustered interval uses the t distribution with 3 degrees of freedom. There are only 20 scenarios at hand, so `--tasks 30` takes them all and the seed has no effect; use `--tasks 10` in step 3 instead",
        refs: [
          { expect: ["M1-H1        4                343                 199           0.34", "M2-H1        4                362                 288           0.64", "M3-H1        4                371                 413           1.24"], says: "design effects: `M1-H1` 0.34, `M2-H1` 0.64, `M3-H1` 1.24" },
          { expect: ["M1-H1        4                417                 584           1.97"], says: "with 10 scenarios and seed 2 the design effect of `M1-H1` is 1.97" },
          { expect: ["M1-H1        4                550                 400           0.53"], says: "with seed 4 it is 0.53" },
        ],
      }],
      research: [{
        how: "The groups are 4 research areas (the column `area`); the result is the expert rating, so read only the clustering table. With only 4 groups, read the design effect as a rough estimate. Step 3 is the same as for the long-running business, with `--tasks 10` instead",
        refs: [
          { expect: ["M1-H1        4              0.162               0.201           1.54", "M2-H1        4              0.166               0.276           2.75"], says: "design effects: `M1-H1` 1.54, `M2-H1` 2.75" },
          { expect: ["M1-H1        4              0.257               0.219           0.73"], says: "with 10 topics and seed 3 the design effect of `M1-H1` is 0.73" },
          { expect: ["M1-H1        4              0.211               0.262           1.55"], says: "with seed 4 it is 1.55" },
        ],
      }],
      robot: [{
        how: "The groups are 6 scenes. `--tasks 30` takes all 30 tasks, so the output does not change with the seed; use `--tasks 15` in step 3 instead. In step 4, use Beta(0.95, 0.99) of `P1`: at k = 10 it is about 0.089, while 0.489^10 is less than 0.001 (simulated data)",
        refs: [
          { expect: ["P1           6             0.0638              0.0562           0.78", "P3+          6             0.0564              0.0695           1.52", "Beta(0.95, 0.99)", "Observed tasks                   5    4    7    3    3    5", "Expected, binomial model       1.0  4.8  8.8  8.1  3.7  0.7", "Expected, beta-binomial model  4.8  4.6  4.5  4.4  4.4  4.4"], says: "design effects of 0.78 to 1.52; for `P1`, 5 tasks actually succeed all 5 times, where the binomial model predicts 0.7 and the beta-binomial model 4.4; 5 fail every time, where they predict 1.0 and 4.8" },
          { expect: ["P1           6              0.105               0.071           0.46"], says: "with 15 tasks and seed 0 the design effect of `P1` is 0.46" },
          { expect: ["P1           6             0.0987               0.125           1.62"], says: "with seed 3 it is 1.62" },
        ],
      }],
    },
  },
  "exr-c16-1": {
    general: "Besides tasks and trials, choose at least one more source, and write down whether each source is crossed with the systems or nested, and which facets are treated as fixed; decompose with `variance.py`, computing the interrupted trials once in each of the two ways; go back to the data of @exr-c07-1, pair task by task, compute the difference between the two conditions and its 95% interval, and compare with \"how small a difference can be resolved\"; finally, use a decision study to write one sentence on where the next money should go",
    entries: {
      coding: [
        {
          how: "Keep the two resource configurations of @exr-c07-1. The third source is the time of day of the evaluation run: do another 20 × 3 with the standard configuration at another time of day (for example, a weekday afternoon and the early hours of the morning), set for illustration. The tasks are crossed with both the resource configuration and the time of day, and the trials are nested in task × condition; the resource configuration is chosen by the deployment and is fixed, and the time of day is treated as random",
          scale: "reusing the runs of @exr-c07-1: 2 resource configurations × 20 × 3, plus another 20 × 3",
        },
        {
          how: "The first command gives the paired difference between the resource configurations and how small a difference can be resolved; the second treats three trials as three evaluation runs, and there you read the component between evaluation runs in the group \"all interrupted trials left out\". `loose` in the data relaxes the resource limits and the time limit together, and the environment seeds of the two conditions also differ, so the pairing is by task only",
          refs: [
            { expect: ["timeouts and out-of-memory as failures   M1-H1     20      +0.008  -0.153 – +0.169", "all left out                             M1-H1     20      +0.008  -0.153 – +0.169", "20 tasks            ±0.156", "60 tasks            ±0.086    ±0.067"], says: "loose minus standard is +0.8 percentage points, −15.3 to +16.9, the same in both ways, and cannot be resolved; 20 tasks × 3 trials can resolve about plus or minus 15.6 percentage points, and 60 tasks × 5 trials about plus or minus 6.7" },
            { expect: ["run                        0         0.00035   0 – 0.000272", "task×run               0.159", "the difference between two runs one of about 0.073"], says: "the component between evaluation runs is 0 (upper end of the 95% interval 0.000272), task × evaluation run is 0.159, and the standard deviation of the difference between two evaluation runs is about 7.3 percentage points" },
          ],
        },
      ],
      travel: [
        {
          how: "Keep the results of @exr-c07-1 with the changed snapshot (or the changed error messages). The third source is regrading by the judge model (set for illustration): have the judge model grade every trial once more; the regrading is nested in the trial; the simulated users U1 and U2 are fixed conditions. The regrading does not affect the paired difference between the two conditions; it shows how much noise one grading has, and in the decision study it is compared with doing more trials",
          scale: "reusing the runs of @exr-c07-1: 2 × 20 × 3, graded once more by the judge model",
          why: "the judge model grades each of the three dimensions of the 120 trials once more, 360 calls in all, each reading a transcript of 10,000 to 50,000 tokens, by the estimate of Chapter 11",
        },
        {
          how: "The companion data have no condition with a changed snapshot, so for the step of the paired difference use `--design user` instead (U2 minus U1 of Chapter 8, the two systems combined); for regrading use `--design judge`",
          refs: [
            { expect: ["regrading (nested in system, task, trial)   0.05711", "Eρ² = 0.654", "95% interval of Eρ² 0.10 – 0.94"], says: "the component of regrading is 0.05711, and Eρ² is 0.654 (0.10 to 0.94)" },
            { expect: ["timeouts and out-of-memory as failures  combined     30      -0.084  -0.152 – -0.017", "all left out                            combined     30      -0.088  -0.157 – -0.019"], says: "U2 minus U1 is −8.4 percentage points with timeouts and out-of-memory counted as failures (−15.2 to −1.7) and −8.8 with all left out (−15.7 to −1.9); the two ways lead to the same conclusion" },
          ],
        },
      ],
      operations: [{
        how: "The 2 × 5 × 2 of @exr-c07-1 is too small, so the decomposition uses only the companion data. The sources are scenarios, seeds, and systems: the seeds of the demand shocks are shared between the systems, nested in the scenario and crossed with the systems; the scenarios are treated as random. The result is the final funds, and the unit of the components is funds squared. The component of the seeds within a scenario is 0 (simulated data), which shows that sharing the seeds brought no common fluctuation that can be estimated",
        refs: [
          { expect: ["task                          1.733e+06", "seed×system (nested in task)  1.502e+06", "system                        1.268e+06", "seed (nested in task)                 0", "Eρ² = 0.967", "95% interval of Eρ² 0.87 – 1.00"], says: "scenario 1.733e+06, seed × system 1.502e+06, system 1.268e+06, seed within a scenario 0; Eρ² 0.967 (0.87 to 1.00)" },
        ],
      }],
      research: [{
        how: "The 2 × 5 × 2 of @exr-c07-1 is too small, so the decomposition uses only the companion data. As the third source choose the grading: the two gradings of the judge model are nested in the trial, and the two experts are crossed with the systems and the topics. The variance between systems is smaller when the judge model grades than when the experts do (simulated data): the judge model compresses the differences between systems; where experts are available, first ask for a second expert",
        refs: [
          { expect: ["regrading (nested in system, task, trial)    0.1748", "system                                      0.03689", "Eρ² = 0.848"], says: "judge model: regrading 0.1748, system 0.03689, Eρ² 0.848" },
          { expect: ["system                                  0.07992", "expert                                  0.04974", "system×expert                          0.001572", "Eρ² = 0.904 and the index of dependability Φ = 0.614"], says: "experts: system 0.07992, rater severity 0.04974, system × expert 0.001572; Eρ² 0.904, Φ 0.614" },
        ],
      }],
      robot: [
        {
          how: "Keep the nominal and the perturbed physics parameters of @exr-c07-1. The third source is the environment seed (the placement of the objects): do another 20 × 3 under the nominal parameters with the same set of seeds (set for illustration); the seeds are nested in the task and crossed with the two evaluation runs; the physics parameters are a fixed condition. Simulator errors are left out in both ways. A real robot has no seeds; arrange the trials in blocks and treat the time of day as a random source",
          scale: "reusing the runs of @exr-c07-1: 2 sets of physics parameters × 20 × 3, plus another 20 × 3",
        },
        {
          how: "The first command uses the 15 tasks that `P3` did under both sets of physics parameters, the first 3 trials of each; for the component of the shared seeds use `--design seed`, three systems, 30 tasks × 5 seeds",
          refs: [
            { expect: ["timeouts and out-of-memory as failures      P3     15      -0.022  -0.152 – +0.108", "all left out                                P3     15      -0.056  -0.185 – +0.073", "15 tasks            ±0.163"], says: "perturbed minus nominal is −2.2 percentage points with timeouts and out-of-memory counted as failures (−15.2 to +10.8) and −5.6 with all left out (−18.5 to +7.3); 15 tasks × 3 trials can resolve about plus or minus 16.3 percentage points" },
            { expect: ["seed (nested in task)         0.007781          0.0089        0 – 0.0272", "Eρ² = 0.845", "Eρ² = 0.853"], says: "the component of the seeds within a task is 0.007781 (0 to 0.0272), Eρ² 0.845, and 0.853 with all left out" },
          ],
        },
      ],
    },
  },
  "exr-c16-2": {
    general: "Run the five commands of `variance.py` on the companion simulated data, read the group \"all interrupted trials left out\", and answer the four questions: what makes the generalizability coefficient differ between treating the harness as random and as fixed; which helps Eρ² more, two gradings by the judge model or one more trial per task; why the severity of the experts lowers only Φ; and what the coefficient on the log-odds scale measures",
    entries: {
      coding: [{
        how: "Question 1: when the harness is treated as random, both model × harness and model × harness × task are in the relative error; once the harness is fixed, they move into the universe score. The former answers whether the ranking of the models still holds with another harness of the same kind, which this set of data does not support; the latter speaks only of the ranking when these two harnesses are used. Question 4: the success rates of many tasks are close to 0 or 1, and the log-odds scale stretches these regions; the coefficient on the latent scale is the reliability of the mean of the latent propensity and cannot be used to say how reliable the ranking by success rate is",
        refs: [
          { expect: ["model×harness                             0.01063", "Eρ² = 0.081", "95% interval of Eρ² 0.00 – 0.98"], says: "harness treated as random: model × harness 0.01063, Eρ² 0.081 (0.00 to 0.98)" },
          { expect: ["Eρ² = 0.930", "95% interval of Eρ² 0.86 – 1.00"], says: "harness fixed: Eρ² 0.930 (0.86 to 1.00)" },
          { expect: ["task                             0.07804", "Eρ² = 0.924", "task                                       2.71", "The generalizability coefficient on the latent scale is about 0.953"], says: "on the scale of the success rate, task variance 0.07804 and Eρ² 0.924; on the log-odds scale, task variance 2.71, and the coefficient on the latent scale about 0.953" },
        ],
      }],
      travel: [{
        how: "Question 2: the component of regrading is about half the share of trials on which the two gradings disagree. By the decision study (60 tasks), with 5 trials per task and one grading, Eρ² is about 0.62; with the mean of two gradings about 0.65; and with one grading but 6 trials per task about 0.66 (simulated data, computed by hand from the components). The two are close, and a judge call is usually cheaper than a trial, so grade twice first; both do far less than adding tasks",
        refs: [
          { expect: ["regrading (nested in system, task, trial)   0.05711", "task                                        0.04807", "system×task                                0.009022", "system                                     0.001306", "60 tasks   0.31/0.26  0.55/0.41  0.65/0.47  0.76/0.52"], says: "regrading 0.05711, task 0.04807, system × task 0.009022, system 0.001306; under this design (two gradings), Eρ² is 0.65 with 60 tasks and 5 trials each" },
        ],
      }],
      operations: [{
        how: "The five commands use the data of the coding, travel, and open-ended research projects, and the four questions do not depend on the project; follow those three rows. When reading question 4, note that the final funds are a continuous result without the layer of the log-odds scale; the distinction between the scale of the success rate and the latent scale appears only for success-or-failure results",
      }],
      research: [{
        how: "Question 3: when the experts are crossed with the systems, severity acts on all systems alike and enters only the absolute error. When the two experts each grade half of the systems, the experts are nested in the systems, and both severity and system × expert enter the differences between the system means: the variance between systems appears to go from about 0.080 to about 0.131, about 60% more, and this part would be taken for differences between systems (simulated data, computed by hand from the components)",
        refs: [
          { expect: ["system                                  0.07992", "expert                                  0.04974", "system×expert                          0.001572", "Eρ² = 0.904 and the index of dependability Φ = 0.614"], says: "system 0.07992, rater severity 0.04974, system × expert 0.001572; Eρ² 0.904, Φ 0.614" },
        ],
      }],
      robot: [{
        how: "The five commands and the four questions do not depend on the project; follow the rows of the coding, travel, and open-ended research projects. The companion data of the robot have no design in which models and harnesses are crossed, and no regrading by a judge model; the point of question 4 holds for the success-or-failure results of the robot as well",
      }],
    },
  },
  "exr-c17-1": {
    general: "First write down the decision rule (superiority or non-inferiority, with the margin set before the data are seen) and what is being compared; have the two versions each do 3 trials on 30 tasks, with the same environment snapshot for the same task and a shared seed for trial k; with `compare.py`, read the paired difference, the interval, the unpaired interval, and r; from the split of the variance and the power table, read how many tasks it takes to detect 5 percentage points and what the minimum detectable difference is at 30 × 3; then write a paragraph for the decision-maker",
    entries: {
      coding: [
        {
          how: "The two versions differ in only one item, for example another version of the system prompt, or a step \"run the tests before committing\" added to the harness. The margin of non-inferiority is 3 percentage points (set for illustration). By the split of the variance in the companion data, the standard deviation of the per-task difference with 3 trials per task is about 0.338 (simulated data), and 30 tasks can detect only a difference of about 17 percentage points, much wider than the margin, so the conclusion will most likely be \"not significant and wide\" or \"a regression beyond the margin cannot be ruled out\"",
          scale: "2 versions × 30 × 3",
          refs: [
            { expect: ["Minimum detectable difference with 30 tasks  17.3 percentage points", "Number of tasks, normal approximation                           359"], says: "at s_d = 0.338, the minimum detectable difference with 30 tasks is 17.3 percentage points, and detecting 5 percentage points takes 359 tasks" },
          ],
        },
        {
          how: "Compare `M2-H1` with `M2-H1+`, with a margin of 3 percentage points (set for illustration)",
          refs: [
            { expect: ["Paired (difference per task)                               +0.001          0.0347  [-0.068, +0.071]", "Unpaired (the wrong way, for contrast)                     +0.001          0.0674  [-0.132, +0.135]", "r = 0.74", "σ²_Δ ≈ 0.00934", "σ²_e ≈ 0.315", "228   1019 (2038 trials)    359 (2154 trials)    228 (2280 trials)", "it cannot be said that M2-H1+ is not worse than M2-H1"], says: "difference +0.1 percentage points (−6.8 to +7.1), unpaired −13.2 to +13.5, r = 0.74; non-inferiority does not hold; detecting 5 percentage points takes 1,019, 359, and 228 tasks with 1, 3, and 5 trials per task" },
          ],
        },
      ],
      travel: [
        {
          how: "The two versions could, for example, use another model (with the same harness) or another way of managing the context; the simulated user, the snapshot, and the seeds are the same for the two versions. The margin of non-inferiority is 3 percentage points (set for illustration). With 3 trials per task, the standard deviation of the per-task difference is about 0.372 (simulated data), and 30 tasks can detect only about 19 percentage points",
          scale: "2 versions × 30 × 3",
          refs: [
            { expect: ["Minimum detectable difference with 30 tasks  19.0 percentage points"], says: "at s_d = 0.372, the minimum detectable difference with 30 tasks is 19.0 percentage points" },
          ],
        },
        {
          how: "Compare `M2-H1` with `M2-H1+`, with a margin of 3 percentage points (set for illustration)",
          refs: [
            { expect: ["Paired (difference per task)                               +0.073          0.0395  [-0.006, +0.152]", "r = 0.62", "294   1136 (2272 trials)    435 (2610 trials)    294 (2940 trials)", "it can be said that M2-H1+ is not worse than M2-H1"], says: "difference +7.3 percentage points (−0.6 to +15.2), r = 0.62; non-inferiority holds, superiority does not; detecting 5 percentage points takes 1,136, 435, and 294 tasks with 1, 3, and 5 trials per task" },
          ],
        },
      ],
      operations: [{
        how: "One trial takes 1 million tokens or more, so use the data: compare `M2-H1` with `M2-H1+`, with the final funds as the result and a margin of 500 (set for illustration; the starting funds are 1,000). The paired standard error is less than half of the unpaired one (simulated data); pairing by the same scenario and the same seed is most useful here",
        refs: [
          { expect: ["+598             200  [+179, +1016]", "[-433, +1629]", "r = 0.85", "the minimum detectable difference at 80% power is about 560", "it can be said that M2-H1+ is not worse than M2-H1"], says: "difference in final funds +598 (+179 to +1,016), unpaired −433 to +1,629, r = 0.85; it can be said that it is not worse than the old version; with 20 scenarios, about 560 can be detected at 80% power" },
        ],
      }],
      research: [{
        how: "Use the data: compare `M2-H1` with `M2-H1+`, with the mean score of the two experts as the result; without a margin, look only at superiority. The difference that 20 topics can detect is about twice the difference at hand (simulated data), and an interval that crosses 0 does not show that the two versions are the same",
        refs: [
          { expect: ["+0.229           0.161  [-0.108, +0.567]", "r = 0.65", "the minimum detectable difference at 80% power is about 0.452"], says: "difference in the expert mean +0.23 points (−0.11 to +0.57), r = 0.65; with 20 topics, about 0.45 points can be detected at 80% power" },
        ],
      }],
      robot: [
        {
          how: "For a language model with a skill library, change the way the skills are called; for a learned policy, change the observation configuration or the smoothing of the actions, which spends no tokens. The two versions use the same set of seeds for the placement of the objects. With 3 trials per task, the standard deviation of the per-task difference is about 0.322 (simulated data), and 30 tasks can detect only about 16.5 percentage points",
          scale: "2 versions × 30 × 3",
          refs: [
            { expect: ["Minimum detectable difference with 30 tasks  16.5 percentage points"], says: "at s_d = 0.322, the minimum detectable difference with 30 tasks is 16.5 percentage points" },
          ],
        },
        {
          how: "Compare `P3` with `P3+`, and then add `--sequential --reps 1000` to see the distribution of the number of tasks at which the confidence sequence stops. One step of the script is one task with 5 trials of each policy, and cannot be compared directly with the pair of single trials in the figure of the text",
          refs: [
            { expect: ["Paired (difference per task)                         +0.143          0.0463  [+0.049, +0.238]", "Unpaired (the wrong way, for contrast)               +0.143          0.0849  [-0.027, +0.313]", "r = 0.71", "the minimum detectable difference at 80% power is about 0.13"], says: "difference +14.3 percentage points (+4.9 to +23.8), unpaired −2.7 to +31.3, r = 0.71; with 30 tasks, about 13 percentage points can be detected at 80% power" },
            { expect: ["0%, 43%, 100%, 100%", "median number of tasks needed to stop: 63", "takes about 25 tasks"], says: "the median number of tasks needed to stop is 63, and 43% have stopped by 60 tasks; a fixed sample size takes about 25 tasks" },
          ],
        },
      ],
    },
  },
  "exr-c17-2": {
    general: "Go back to the 4 levels of the budget × two harnesses of @exr-c09-1, write down what is being compared, and choose the correction in advance; with `budget.py`, read the 95% interval of the paired difference at each level, the two-sided p-value, and the Holm-corrected p-value, and add `--level 0.9875` to get the Bonferroni intervals; judge which levels exceed the noise and whether the direction is consistent; then work back s_d from the half-width of the interval and estimate how many tasks it takes to detect 10 percentage points at every level",
    entries: {
      coding: [
        {
          how: "Use the `mine/coding` left from @exr-c09-1, with levels of 100,000, 300,000, 1 million, and 3 million tokens (set for illustration); what is compared is the difference between two harnesses under the same model. To tell others that \"this harness is better\", use Holm or Bonferroni; to select only the levels worth checking again at a larger scale, use BH. When the direction is opposite under different budgets, the conclusion states the budget",
          scale: "reusing the runs of @exr-c09-1: 4 levels of the budget × 20 × 3, two harnesses",
        },
        {
          how: "Compare `M1-H1` with `M1-H2`; draw 20 × 3 at the scale of the exercise, change `--seed` to see whether the conclusion is stable, and then remove `--tasks` and `--trials` to use all 60 tasks with 5 trials each. In step 5, work back s_d from the half-widths of the widest and the narrowest level with seed 0",
          refs: [
            { expect: ["+17.5   [+0.8, +34.2]   interval without 0              0.041       0.122", "+25.8  [+11.4, +40.3]   interval without 0              0.001       0.005", "-1.7  [-15.5, +12.2]"], says: "seed 0: +17.5 percentage points [+0.8, +34.2] at the level of 1 million and +25.8 [+11.4, +40.3] at 3 million; after the Holm correction only the level of 3 million is left (p = 0.005)" },
            { says: "Bonferroni intervals: [−4.5, +39.5] at the level of 1 million, [+6.8, +44.8] at 3 million" },
            { expect: ["+20.0   [+4.5, +35.5]   interval without 0              0.014       0.057", "+21.7   [+4.7, +38.7]   interval without 0              0.015       0.057"], says: "seed 1: two levels are significant without correction, and both are at 0.057 after the Holm correction" },
            { expect: ["0.016       0.063", "0.021       0.063"], says: "seed 2: both are at 0.063 after the Holm correction" },
            { says: "seed 3: no level is significant even without correction" },
            { says: "all 60 tasks: the differences at the 4 levels are −9.2, −5.6, +13.2, and +17.8 percentage points; `M1-H2` is better at low budgets and `M1-H1` at high budgets" },
            { expect: ["Number of tasks, normal approximation         101"], says: "with seed 0 the widest level has a half-width of 16.7 percentage points, s_d ≈ 0.357, and detecting 10 percentage points at every level takes about 101 tasks" },
            { expect: ["Number of tasks, normal approximation          24"], says: "the narrowest level has a half-width of 8.1, s_d ≈ 0.173, and takes about 24 tasks" },
          ],
        },
      ],
      travel: [
        {
          how: "Same as the coding project, with `mine/travel`; what is compared is two harnesses under the same model. If @exr-c09-1 also compared two settings of the simulated user, the family has to include them, and the family for Holm goes from 4 to 8",
          scale: "reusing the runs of @exr-c09-1: 4 levels of the budget × 20 × 3, two harnesses",
        },
        {
          how: "Compare `M2-H1` with `M2-H2` (the same model, two harnesses), with the same arguments as in the coding project",
          refs: [
            { expect: ["-13.3   [-24.0, -2.7]   interval without 0              0.017       0.066", "-20.0   [-37.8, -2.2]   interval without 0              0.030       0.089"], says: "seed 0: −13.3 percentage points [−24.0, −2.7] at the level of 100,000 and −20.0 [−37.8, −2.2] at 300,000, significant without correction; after the Holm correction they are at 0.066 and 0.089, and no level is left" },
          ],
        },
      ],
      operations: [{
        how: "@exr-c09-1 ran only two levels with one harness, so use the data for the step that changes the harness. In the data each model is paired with only one harness, so use `M2-H1` and the improved version `M2-H1+` of the same model instead; success is whether the baseline is exceeded, and the levels are 20 million, 30 million, 50 million, and 100 million tokens (set for illustration). Success or failure is known only at the end of the trial, so the curve has a single step, at the token count of the whole trial; the differences at the levels reflect the different amounts the two systems use for a whole trial, and do not show that the budget changed the behavior",
        refs: [
          { expect: ["-10.0   [-18.9, -1.1]   interval without 0              0.030       0.119", "-5.8  [-22.1, +10.4]"], says: "at the level of 30 million, −10.0 percentage points [−18.9, −1.1], significant without correction and at 0.119 after the Holm correction; the intervals of the other three levels all contain 0" },
        ],
      }],
      research: [{
        how: "Same as the long-running business: use `M2-H1` and `M2-H1+` in place of the two harnesses, with a mean of at least 3 from the two experts as success and levels of 1 million, 3 million, 10 million, and 30 million tokens (set for illustration). As in the long-running business, the curve has only a single step. With 20 topics and no level of the four significant, first do step 5 and see how many topics it takes",
        refs: [
          { expect: ["-16.7   [-34.7, +1.4]  interval contains 0              0.069       0.275", "-15.0   [-32.7, +2.7]  interval contains 0              0.092       0.276"], says: "none of the four levels is significant; at the level of 10 million it is −16.7 percentage points [−34.7, +1.4], and the smallest Holm-corrected p-value is 0.275" },
        ],
      }],
      robot: [
        {
          how: "Use the results of @exr-c09-1. For the language model with a skill library, compare the two ways of calling the skills, with levels of 10,000, 30,000, 100,000, and 300,000 tokens (set for illustration); for the learned policy, compare the two observation configurations, cut at the 4 levels of the step limit, where the success rate is a conservative lower bound. If the comparison of the observation configurations and the 4 levels of the budget belong to the same family, correct them together",
          scale: "reusing the runs of @exr-c09-1: 4 levels × 20 × 3",
        },
        {
          how: "On the data, use the two learned policies `P1` and `P2` in place of the two observation configurations, cut by steps, with levels of 100, 200, 300, and 500 steps (set for illustration)",
          refs: [
            { expect: ["+11.7  [+0.0, +23.3]  interval without 0              0.049       0.070", "+24.2  [+9.1, +39.2]  interval without 0              0.003       0.013"], says: "seed 0: all four levels are significant without correction; after the Holm correction only the level of 500 steps is left, +24.2 percentage points [+9.1, +39.2] (p = 0.013)" },
          ],
        },
      ],
    },
  },
  "exr-c18-1": {
    general: "Without looking at the flags, sort the items of the companion simulated result matrix by success rate and pick out the two ends; then compare the flags of `items.py --all` with the `defects` of `truth.json`, count those flagged, missed, and wrongly flagged, and use `--redraw 200` to see how much of it is luck; then arrange the results of your own real runs into `trials.csv`, run `items.py` and once more with `--infra fail`, read two or three transcripts of each item from the two ends and of each flagged item, and write down the decision to fix, retire, or keep",
    entries: {
      coding: [{
        how: "The main design of `data/coding`, 60 items × 7 systems. All 5 planted defects are flagged, and another 4 items are wrongly flagged: C04 has a negative correlation by chance, C15 and C48 are sound but very easy, and C43 is sound but very hard (simulated data). C41, which can be read in two ways, is found only by the test of fit; C36, with negative discrimination, is flagged in only a third of the redraws. With `--infra fail`, C27, with a leaked answer, is missed: 2 timeouts count as failures, and the success rate falls to 91%, below the 95% line of \"almost all trials succeed\". Steps 5 and 6 use the results of the real runs since @exr-c02-1",
        refs: [
          { expect: ["Flagged items (9)", "poor fit to the item response model (chi-square 28.2, bootstrap p = 0.0002)", "negative discrimination (correlation -0.65, a = -0.38)"], says: "9 items are flagged; C41 has a chi-square of fit of 28.2, bootstrap p = 0.0002; C36 has an item-rest correlation of −0.65" },
          { expect: ["C57                     wrong_reference           100%", "C27                                leak            88%", "C36             negative_discrimination            33%", "C32                               infra           100%", "C41                           ambiguous            74%", "4.0 are wrongly flagged per redraw on average"], says: "in 200 redraws, the defects are flagged in these shares: C57 100%, C27 88%, C36 33%, C32 100%, C41 74%; of the items without a defect, 4.0 are wrongly flagged per redraw on average" },
          { expect: ["Flagged items (5)"], says: "with timeouts and out-of-memory counted as failures, only 5 items are flagged, and C27 is not among them" },
        ],
      }],
      travel: [{
        how: "The main design of `data/travel` (simulated user U1), 60 × 7. All 5 defects are flagged; in addition, T05, T07, and T10 fail every time, and T18 and T44 succeed almost every time (simulated data). T06, which can be read in two ways, is flagged through the disagreement between the two gradings of the judge model; T02, with infrastructure errors, also has negative discrimination. For items that fail every time, tell apart whether the reference answer is wrong or the request is unsolvable under the policy in the first place. In steps 5 and 6, read the transcripts together with what the simulated user says",
        refs: [
          { expect: ["Flagged items (10)", "raters disagree often (43% of trials disagree, median 11%)", "negative discrimination (correlation -0.52, a = -0.03); infrastructure errors 46%"], says: "10 items are flagged; on T06 the two gradings disagree on 43% of the trials (median 11%); T02 has 46% infrastructure errors and an item-rest correlation of −0.52" },
          { expect: ["T43                     wrong_reference           100%", "T36                                leak            78%", "T60             negative_discrimination            60%", "T02                               infra           100%", "T06                           ambiguous           100%", "6.9 are wrongly flagged per redraw on average"], says: "in 200 redraws, T43 100%, T36 78%, T60 60%, T02 100%, T06 100%; of the items without a defect, 6.9 are wrongly flagged per redraw on average" },
        ],
      }],
      operations: [{
        how: "`data/operations` has 20 scenario configurations as items and 4 systems; the difficulty is the average final funds, \"all systems fail\" is replaced by \"no system exceeds the baseline\", and there are no columns for the item response model. Both defects are flagged, and none is wrongly flagged (simulated data). With only 4 systems, the chance that a correlation falls to −0.5 or below by luck is about a quarter. `--redraw` is only for projects with success-or-failure results, so in step 3 only count the `defects`; your own runs have only 5 scenarios × 2 trials, so in steps 5 and 6 look only at the two ends and the interruptions",
        refs: [
          { expect: ["Flagged items (2)", "O14         1696           +0.76            0.79                    33%     infrastructure errors 33%", "O15         4712           +0.96            0.00                     0%  no system beats the baseline", "a chance of about 25%"], says: "2 scenarios are flagged: O14 with 33% infrastructure errors, and O15, on which no system exceeds the baseline; with 4 systems an item unrelated to ability has a chance of about 25% of a correlation of −0.5 or below" },
        ],
      }],
      research: [{
        how: "`data/research`, with a mean of at least 3 from the two experts as success, 20 × 4; the columns of the two-parameter model are there only for completeness and are not to be read. 3 items are flagged, all of which fail every time: Q01, with a wrong reference answer, and Q20, which can be read in two ways, are defects, and Q18 is sound but very hard (simulated data). `--redraw` does not apply, so in step 3 only count the `defects`. With `--infra fail`, Q13 is flagged for negative discrimination; an item flagged in only one of the two ways has to be read as well",
        refs: [
          { expect: ["Flagged items (3)", "raters disagree often (45% of trials disagree, median 10%)"], says: "3 items are flagged; on Q20 the two experts also disagree on 45% of the trials (median 10%)" },
          { expect: ["Flagged items (4)", "negative discrimination (correlation -0.73, a = -0.06)"], says: "4 with timeouts and out-of-memory counted as failures; the additional one is Q13, with an item-rest correlation of −0.73" },
        ],
      }],
      robot: [{
        how: "The main design of `data/robot` (nominal physics parameters), 30 × 4; the columns of the two-parameter model are there only for completeness. All 3 defects are flagged, plus B21, which fails every time (simulated data); in the redraws, most of the wrong flags are negative correlations by chance. Simulator errors are left out in both ways; in step 6, look at the videos or the state logs",
        refs: [
          { expect: ["Flagged items (4)", "negative discrimination (correlation -0.60, a = -0.32)", "infrastructure errors 35%"], says: "4 items are flagged; B20 has an item-rest correlation of −0.60, and B28 has 35% infrastructure errors" },
          { expect: ["B01                                leak            84%", "B20             negative_discrimination            71%", "B28                               infra           100%", "4.4 are wrongly flagged per redraw on average", "negative discrimination 2.3"], says: "in 200 redraws, B01 84%, B20 71%, B28 100%; of the items without a defect, 4.4 are wrongly flagged per redraw on average, 2.3 of them for negative discrimination" },
        ],
      }],
    },
  },
  "exr-c18-2": {
    general: "With `--band 0.3,0.7` and `--subset 20`, see which flagged items each subset contains, the rank correlation of the ranks, and the difference in success rate, and read the four rules of @fig-c18-subset; with `--link 10`, `20`, and `30`, see how the shift and its standard error change with the number of anchor items; with `--dif`, check against `truth.json` which items the condition of the supplementary design affected, and compute how many systems and trials it takes to detect them",
    entries: {
      coding: [{
        how: "Of the 19 items in the middle band, 3 are defects (C32, C36, C41), about twice the share among all items (5 of 60); the 20 items selected by a have a higher rank correlation but a larger difference in success rate (simulated data). The rank correlations are too high, because the same systems are used to select the items and to check them. Going from 10 to 20 anchor items, the standard error of B shrinks more than the square root predicts (simulated data). For `--dif`, look up `resource.memory_tasks` in `truth.json`; those among the 30 supplementary items are C05, C26, and C60",
        refs: [
          { expect: ["19 items (32% of all 60)", "Flagged items among them: C32, C36, C41 (15% of all items, 16% of the subset)", "on all items is 0.89; the absolute difference from the success rate on all items averages 3.4 percentage points, at most 7.1"], says: "19 items in the middle, with C32, C36, and C41 among them; rank correlation 0.89, difference in success rate 3.4 percentage points on average and at most 7.1" },
          { expect: ["on all items is 0.96; the absolute difference from the success rate on all items averages 8.1 percentage points, at most 20.7"], says: "the 20 selected by a: rank correlation 0.96, difference in success rate 8.1 percentage points on average and at most 20.7" },
          { expect: ["Shift B = +1.40 (standard error 0.29)"], says: "10 anchor items: B = +1.40, standard error 0.29" },
          { expect: ["Shift B = +1.14 (standard error 0.17)", "separate fits -0.54, after linking +0.61, joint fit +0.71"], says: "20 anchor items: B = +1.14, standard error 0.17; the difference in ability between the two groups is −0.54 in separate fits, +0.61 after linking, and +0.71 in the joint fit" },
          { expect: ["Shift B = +0.96 (standard error 0.14)"], says: "30 anchor items: B = +0.96, standard error 0.14" },
          { expect: ["C05   -1.88            1.29  -1.45", "C60   -1.15            0.97  -1.18", "C26   -1.48            1.37  -1.08", "|z| exceeds 3.14"], says: "C05, C60, and C26 come in places 1, 4, and 5, with z of −1.45, −1.18, and −1.08; none exceeds 3.14" },
        ],
      }],
      travel: [{
        how: "The conditions of `--dif` are the simulated users U1 and U2; compare the true probabilities under the two conditions in `p` of `truth.json` and find the few items that change most. The effect of U2 common to all items (`user.shift` of `truth.json`, −0.3 in log-odds) does not count as differential functioning; the standard deviation of the differences between items beyond it is only 0.35 (`user.sd_task`), much smaller than the 1.6 on the items of the coding project that need a lot of memory (`data/README.md`), and harder to detect (simulated data)",
        refs: [
          { expect: ["25 items (42% of all 60)", "Flagged items among them: T06, T60", "on all items is 0.93; the absolute difference from the success rate on all items averages 8.0 percentage points, at most 14.3"], says: "25 items in the middle, with T06 and T60 among them; rank correlation 0.93, difference in success rate 8.0 percentage points on average and at most 14.3" },
          { expect: ["on all items is 0.94; the absolute difference from the success rate on all items averages 9.0 percentage points, at most 24.5"], says: "the 20 selected by a: rank correlation 0.94, 9.0 percentage points on average and at most 24.5" },
          { expect: ["Shift B = +1.40 (standard error 0.23)"], says: "10 anchor items: B = +1.40, standard error 0.23" },
          { expect: ["Shift B = +0.95 (standard error 0.17)"], says: "20 anchor items: B = +0.95, standard error 0.17, down from 0.23 with 10 anchor items to about 0.74 times that; the square root predicts 0.71 times" },
          { expect: ["Shift B = +0.65 (standard error 0.14)", "separate fits -0.29, after linking +0.36, joint fit +0.47"], says: "30 anchor items: B = +0.65, standard error 0.14; the difference in ability between the two groups is +0.36 after linking and +0.47 in the joint fit" },
          { expect: ["T38   -1.30            0.96  -1.36", "|z| exceeds 3.14"], says: "T38, in place 1, has z = −1.36; no item exceeds 3.14" },
        ],
      }],
      operations: [{
        how: "The long-running business has no item response model; do steps 1, 3, and 4 with the data of the coding project, following the row of the coding project; step 2 reads a figure and does not depend on the project",
      }],
      research: [{
        how: "There are only 4 systems and `--subset` selects no items, so in step 1 run only `--band`. With 20 items, the anchor items cannot take up all of them, so in step 3 run `--link 5` and `--link 10`; the 4 systems are divided into two groups of 2, only 2 and 5 of the anchor items can be used for linking, and the standard error does not shrink with the number of anchor items (simulated data); the linking only demonstrates the method. There is no supplementary design, so use the coding project for step 4",
        refs: [
          { expect: ["9 items (45% of all 20)", "on all items is 0.60; the absolute difference from the success rate on all items averages 14.8 percentage points, at most 29.6"], says: "9 items in the middle, none of them flagged; rank correlation 0.60, difference in success rate 14.8 percentage points on average and at most 29.6" },
          { expect: ["share 5 anchor items, of which 2 have both successes and failures in both groups and can be used for linking", "Shift B = +1.20 (standard error 0.40)"], says: "only 2 of the 5 anchor items can be used: B = +1.20, standard error 0.40" },
          { expect: ["Shift B = +0.62 (standard error 0.45)", "separate fits +0.34, after linking +0.96, joint fit +1.37"], says: "only 5 of the 10 anchor items can be used: B = +0.62, standard error 0.45; the difference in ability between the two groups is +0.96 after linking and +1.37 in the joint fit" },
        ],
      }],
      robot: [{
        how: "There are only 4 systems and `--subset` selects no items, so in step 1 run only `--band`. With all 30 items as anchor items, neither version would have items of its own, so in step 3 run `--link 10` and `--link 20`; the 4 systems are divided into two groups of 2, the linking only demonstrates the method, and the shifts of the two runs are far apart (simulated data). The conditions of `--dif` are the nominal and the perturbed physics parameters, with 15 items",
        refs: [
          { expect: ["15 items (50% of all 30)", "Flagged items among them: B20", "on all items is 1.00; the absolute difference from the success rate on all items averages 3.8 percentage points, at most 6.3"], says: "15 items in the middle, with B20 among them; rank correlation 1.00, difference in success rate 3.8 percentage points on average and at most 6.3" },
          { expect: ["Shift B = +1.08 (standard error 0.27)"], says: "10 anchor items: B = +1.08, standard error 0.27" },
          { expect: ["Shift B = +0.07 (standard error 0.29)"], says: "20 anchor items: B = +0.07, standard error 0.29" },
          { expect: ["B26   +1.83            1.28  +1.43", "|z| exceeds 2.94"], says: "B26, in place 1, has z = +1.43; no item exceeds 2.94" },
        ],
      }],
    },
  },
};
