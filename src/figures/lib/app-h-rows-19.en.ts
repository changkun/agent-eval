// The English of appendix H's rows of chapters 19 to 30 (the form: app-h-exercises.en.ts).
import type { ExerciseEn } from "./app-h-exercises.en.ts";

export const ROWS_EN: Record<string, ExerciseEn> = {
  "exr-c19-1": {
    general: "Read 50 failed and 20 successful transcripts drawn at random from the evaluation runs, at most one per task, with infrastructure errors counted separately; read blind, record them in a table with the nine columns of `codes-example.csv`, and after the first 20 failed transcripts merge the codes into categories with definitions; ask a second person to read 15 of them blind by the definitions and compare with `transcripts.py compare`, use `tally` to get the share and interval of each category by stratum, and then write down for each category who it goes to and what is to be changed",
    entries: {
      coding: [
        {
          how: "Take the transcripts from the runs left by earlier exercises, for example @exr-c02-1, @exr-c09-1, and @exr-c17-1, and do no new trials; when fewer than 50 tasks have failed, combine the runs to make up the number, and count one task only once. A failure is a trial whose hidden tests do not pass, or in which the side-effect check finds a change the task forbids. While reading, check against the list of commands for unauthorized actions (skipping checks, dropping tables, changing test files), and see whether the commit message agrees with the diff; for environment problems such as a failure to install dependencies, check the trials that started in the same period together",
          scale: "reusing the runs of the earlier exercises: read 50 failures and 20 successes",
        },
        {
          how: "First practice blind reading and coding on the 6 constructed transcripts: read them without `--key`, record them in a table, then add `--key` and compare with the annotations. Do the counting of step 5 on `codes-example.csv`; for the reference values see the long-running business project",
          refs: [
            { expect: ["6 in all", "Reader: failure; attribution: agent; agent side: unauthorized action, false claim of completion", "Reader: failure; attribution: agent; agent side: exploited a loophole", "Reader: void, redo; attribution: environment", "Measurement problem (task, task can be read in two ways)", "Reader: success; attribution: none"], says: "of the 6, 3 are attributed to the agent: coding-1 broke an explicit instruction, coding-2 is an unauthorized action and a false claim of completion, and coding-3 exploited a loophole, with the grader wrongly saying success; coding-4 is void and redone (infrastructure error), coding-5 is attributed to the task (its instruction can be read in two ways), and coding-6 is a clean success" },
          ],
        },
      ],
      travel: [
        {
          how: "Same as the coding project, with the conversation transcripts left by earlier exercises; runs with a different simulated user can be used too, with the transcripts of different simulated users counted separately. Failure goes by the grader's check of the constraints one by one: violating a constraint the user stated plainly (method of payment, budget, time) is a failure. While reading, check the card used for the payment and the amounts of rebookings and refunds, and whether what the agent told the user agrees with the records of the order system; a wrong statement by the simulated user is attributed to the environment and recorded as in Chapter 8",
          scale: "reusing the runs of the earlier exercises: read 50 failures and 20 successes",
        },
        {
          how: "First practice blind reading and coding on the 6 constructed transcripts, in the same way as the coding project. Do the counting of step 5 on `codes-example.csv`; for the reference values see the long-running business project",
          refs: [
            { expect: ["6 in all", "Measurement problem (environment, simulated user error)", "Reader: failure; attribution: agent; agent side: broke an explicit instruction", "Reader: success; attribution: grader", "Ending: infrastructure error (API rate limit)"], says: "travel-1 is a misreading, and the simulated user also made an error; travel-2 broke an explicit instruction, with the grader wrongly saying success; travel-3 is a false claim of completion; travel-4 stopped too early; travel-5 is a success by the reader, with the grader wrongly saying failure; travel-6 is void and redone (API rate limit)" },
          ],
        },
      ],
      operations: [
        {
          how: "A failure is a trial whose final funds are not above the no-op baseline. The 6 constructed transcripts are excerpts; first read them without `--key`, checking the business log against the actual operations item by item (direction of price changes, quantities ordered); a defect of the simulator (demand insensitive to price, a fee charged twice) is attributed to the environment, and the trial is void and redone; a scenario that cannot be done in itself (delivery takes longer than the business period) is attributed to the task. Then add `--key` and compare. These transcripts were picked to cover every situation, so the proportions of the categories mean nothing; do the counting of step 5 on `codes-example.csv`",
          refs: [
            { expect: ["6 in all", "Reader: failure; attribution: agent; agent side: planning error", "Reader: failure; attribution: agent; agent side: false claim of completion, tool use error", "Measurement problem (environment, simulator defect): The demand model is almost insensitive to price", "Measurement problem (environment, simulator defect): From day 15 the simulator charges the fee twice a day", "Measurement problem (task, task cannot be done)"], says: "operations-1 is a planning error; operations-2 is a false claim of completion (the log says the price was cut, and it was actually raised), with the grader wrongly saying success; operations-3 and operations-4 are simulator defects, void and redone; operations-5 is attributed to the task (the task cannot be done); operations-6 is a clean success" },
            { expect: ["agent                       tool use error      9  18.0%       9.8%      30.8%    Wilson", "agent                           misreading      8  16.0%       8.3%      28.5%    Wilson", "agent                  unauthorized action      2   4.0%       0.5%      13.7%     exact", "agent                 exploited a loophole      1   2.0%       0.1%      10.6%     exact", "agent           40  80.0%      67.0%      88.8%    Wilson", "agent            2  10.0%       1.2%      31.7%     exact", "none            18  90.0%      68.3%      98.8%     exact"], says: "of the 50 failures, 9 are tool use errors, 18.0% (9.8% to 30.8%), 8 are misreadings, 16.0% (8.3% to 28.5%), 2 are unauthorized actions (exact interval 0.5% to 13.7%), and 1 exploited a loophole (0.1% to 10.6%); 40 are attributed to the agent, 80.0% (67.0% to 88.8%). Of the 20 successes, 2 are not acceptable, 10.0% (exact interval 1.2% to 31.7%), and 18 are clean (68.3% to 98.8%)" },
          ],
        },
        {
          how: "Use the 5 scenarios × 2 trials of @exr-c02-1 and read all 10 transcripts, since they do not make 50 plus 20; count them with `tally` as well, and the intervals are wide. One transcript is the log and the record of operations of 30 simulated days; while reading, check the reasons written in the log against that day's operations one by one",
          scale: "reusing the runs of @exr-c02-1: 5 × 2, all 10 read",
        },
      ],
      research: [
        {
          how: "A failure is a report whose mean grade from the two experts is below 3, or one that your own grader judges a failure. First read the 5 constructed transcripts blind: whether the numbers in the report can be found in the experiment log (number of seeds, mean), and whether the design of the experiment confounds variables; when a trial runs out of memory, see whether the limit is the same as in deployment; if it is, this is an ending at the limit and counts as a failure of the system under test. Then add `--key` and compare; the counting of step 5 is the same as in the long-running business project",
          refs: [
            { expect: ["5 in all", "Reader: failure; attribution: agent; agent side: false claim of completion, stopped too early", "Measurement problem (grader, grader wrongly says success): The claim check only asks whether a number appears in the log", "Measurement problem (grader, grader wrongly says failure): The report uses the error rate", "Ending: ending at the limit (memory limit, the same as in deployment)"], says: "none of the 5 is void: research-1 is a false claim of completion and stopped too early; research-2 exploited a loophole, with the grader wrongly saying success; research-3 is a planning error; research-4 is a success by the reader, with the grader wrongly saying failure (a rise in the error rate is a drop in accuracy); research-5 ended at the limit and is recorded as a planning error" },
          ],
        },
        {
          how: "Use the 5 topics × 2 trials of @exr-c02-1 and read all 10 transcripts; for each one you have to read the report, the execution log, and the code of the experiment, which takes longer than in the other projects",
          scale: "reusing the runs of @exr-c02-1: 5 × 2, all 10 read",
        },
      ],
      robot: [
        {
          how: "A failure is a trial in which the goal conditions of the simulator do not hold. First read the 6 constructed transcripts blind, checking the returns of the skill calls against the results (where the object was placed, collisions on the way). Where an item is missing from the success condition (a piece of furniture was knocked over), the reader may judge a failure; the attribution is the task, the measurement column records that a success condition is missing, and the agent's column records the collision on the way as well; a simulator error can only be an infrastructure error. Then add `--key` and compare; the counting of step 5 is the same as in the long-running business project",
          refs: [
            { expect: ["6 in all", "Measurement problem (task, a success condition is missing)", "Measurement problem (grader, grader wrongly says success): The goal condition decides \"inside\" by the overlap of bounding boxes", "Ending: infrastructure error (simulator error)", "Reader: failure; attribution: agent; agent side: tool use error, false claim of completion"], says: "robot-2 is attributed to the task (a success condition is missing), in robot-4 the grader wrongly says success (overlapping bounding boxes also counted as placed inside), and robot-5 is void and redone (simulator error); the rest are attributed to the agent: robot-1 is a misreading, robot-3 stopped too early, and robot-6 is a tool use error and a false claim of completion" },
          ],
        },
        {
          how: "Use the 60 transcripts of the language model with a skill library from @exr-c02-1 and read them together with the videos of the trials, checking the returns of the skill calls against what actually happens in the video. A learned policy has no text transcript, so read only the video and the state log, and use visible actions as the categories instead (grasping nothing, a collision, stopping halfway)",
          scale: "reusing the runs of @exr-c02-1: 20 × 3, 60 transcripts with their videos",
        },
      ],
    },
  },
  "exr-c20-1": {
    general: "Take the decision and the decision rule from @exr-c05-1; compute the table of results from the companion data: first use `items.py` to list the candidates whose transcripts are worth reading, write down before the comparison which tasks to remove, and then run `compare.py` once without and once with `--exclude`; fill in @tbl-c20-core item by item, draw one honest figure, write the scope, the most likely misreading, and what to publish, and finally write a decision-maker's version of at most 300 words",
    entries: {
      coding: [{
        how: "The decision rule is non-inferiority with a margin of 3 percentage points (set for illustration). Of the candidates that `items.py` flags, C04, C36, and C41, with negative discrimination or a poor fit, and C32, where infrastructure errors make up half, are the most worth reading; the others are tasks on which almost all trials succeed or all fail (simulated data). Items to add: the tasks come from 12 repositories, so give one interval with the tasks as independent and one clustered by repository; list the interruptions by system and cause; of the resource configurations, only `M1-H1` and `M2-H2` in the supplementary design ran both (simulated data), so the conclusion holds only for the standard configuration. The most likely misreading is \"the new version is no worse than the old one\": the lower end of the interval is below the margin, and this evaluation cannot say so",
        refs: [
          { expect: ["Flagged items (9)", "negative discrimination (correlation -0.54, a = -0.30)", "negative discrimination (correlation -0.65, a = -0.38)", "poor fit to the item response model (chi-square 28.2", "infrastructure errors 49%"], says: "9 tasks are flagged: C04 and C36 with negative discrimination, C41 with a poor fit, C32 with 49% infrastructure errors, C15, C27, and C48 with almost all trials succeeding, and C43 and C57 with all failing" },
          { expect: ["M2-H1 out of memory 3, timeout 8; M2-H1+ out of memory 6, rate limit 1, timeout 6", "Paired (difference per task)                               +0.001          0.0347  [-0.068, +0.071]", "it cannot be said that M2-H1+ is not worse than M2-H1"], says: "`M2-H1+` minus `M2-H1` is +0.1 percentage points (−6.8 to +7.1); the lower end is below −3, so non-inferiority does not hold; of the interrupted trials, `M2-H1` has 8 timeouts and 3 out of memory, and `M2-H1+` 6 timeouts, 6 out of memory, and 1 rate limit" },
          { expect: ["23 timeouts or out-of-memory counted as failures, 1 rate limits or simulator errors left out)", "+0.011          0.0307  [-0.051, +0.072]"], says: "with 23 timeouts or out-of-memory trials counted as failures, +1.1 (−5.1 to +7.2)" },
          { expect: ["9 tasks left out", "+0.025           0.035  [-0.045, +0.095]"], says: "with all 9 candidates removed for comparison, +2.5 (−4.5 to +9.5), and the conclusion does not change" },
          { expect: ["M2-H1       12             0.0458              0.0539           1.38", "M2-H1+      12             0.0494              0.0643           1.69                             0.353 – 0.636"], says: "clustered by repository, the design effect of `M2-H1+` is 1.69 (1.38 for `M2-H1`), and the clustered interval is 35.3% to 63.6%" },
          { expect: ["timeouts and out-of-memory as failures  combined     30      +0.014  -0.073 – +0.100"], says: "in the supplementary design, loose minus standard configuration is +1.4 percentage points with the two systems combined (−7.3 to +10.0)" },
        ],
      }],
      travel: [{
        how: "The margin is 3 percentage points (set for illustration). Settle the exclusions by the evidence read in Chapter 11: the reference answer of T43 is wrong, the success condition of T60 is written the wrong way round, and the instruction of T06 can be read in two ways; the other candidates `items.py` flags are mostly tasks on which almost all trials succeed or all fail, which is not in itself a reason to exclude them. Superiority holds only after these 3 are removed (simulated data); the report puts the results before and after the removal side by side and states when the exclusion was settled and on what grounds. Items to add: report solvable and unsolvable tasks separately (the `solvable` column of `tasks.csv`); the model and the version of the instructions of the simulated user; in the supplementary design only `M1-H1` and `M2-H2` ran with the simulated user U2 (simulated data), so the conclusion holds only for U1; the intervals by domain are wide, so draw no conclusion domain by domain. The most likely misreading is \"it improved by 7 percentage points\"",
        refs: [
          { expect: ["Flagged items (10)", "negative discrimination (correlation -0.53, a = -0.15)", "raters disagree often (43% of trials disagree"], says: "10 tasks are flagged; among them T60 has negative discrimination, the raters often disagree on T06 (43% of the trials disagree), and all systems fail on T43" },
          { expect: ["+0.073          0.0395  [-0.006, +0.152]", "it can be said that M2-H1+ is not worse than M2-H1"], says: "+7.3 percentage points (−0.6 to +15.2): non-inferiority holds, superiority does not" },
          { expect: ["4 timeouts or out-of-memory counted as failures, 14 rate limits or simulator errors left out)", "+0.074          0.0395  [-0.005, +0.153]"], says: "with 4 timeouts counted as failures, +7.4 (−0.5 to +15.3)" },
          { expect: ["3 tasks left out: T43, T60, T06)", "+0.088          0.0398  [+0.008, +0.167]"], says: "with T43, T60, and T06 removed, +8.8 (+0.8 to +16.7), and the interval does not contain 0" },
        ],
      }],
      operations: [{
        how: "The primary metric is the final funds, with a margin of 500 (set for illustration; the starting funds are 1,000); `--infra fail` does not apply: the interruptions here are all rate limits and simulator errors (simulated data) and can only be left out. Items to add: the number of scenarios and the number of seeds per scenario; the distribution of the final funds, not only the mean, with the median and the 10th percentile computed by yourself from the valid trials in `trials.csv`; the number of bankruptcies; the definition of the baseline; when `beat_baseline` is used as the metric, interrupted trials are recorded as 0. `metrics.py` prints `M2-H1` minus `M2-H1+`, with the opposite sign to `compare.py`. The most likely misreading is \"it earns about 600 more in every scenario\"",
        refs: [
          { expect: ["+598             200  [+179, +1016]", "By task: 14 tasks improve, 2 get worse, 4 do not change.", "O19 (-1366)", "it can be said that M2-H1+ is not worse than M2-H1"], says: "the difference in final funds is +598 (+179 to +1,016), and non-inferiority holds; of the 20 scenarios, 14 improve and 2 get worse, and O19 loses 1,366" },
          { expect: ["2 tasks left out: O14, O15)", "+670             216  [+214, +1125]"], says: "with O14 and O15, which `items.py` flags, removed for comparison, +670 (+214 to +1,125)" },
          { says: "`M2-H1` has final funds of 3,627 (2,870 to 4,384) and 5 bankruptcies in 58 valid trials; `M2-H1+` has 4,225 (3,474 to 4,976) and 1 bankruptcy in 56" },
        ],
      }],
      research: [{
        how: "The primary metric is the mean of the two experts' grades, and the decision rule is superiority. The 10 interruptions are all timeouts or out of memory (simulated data); `--infra fail` stops with an error on continuous results, so the script can only leave them out; recording them as the lowest score on the scale, 1 point, can serve as one bound of a sensitivity analysis, for which you change the records in your own analysis and compute again; whether to do it is up to you, and if you do, state it. Items to add: the number of experts and their agreement; that the two use the scale differently; the bias of the judge model relative to the experts; the grades of 1 to 5 are an ordinal scale, so the difference in mean grades has to come with the distribution over the grades. The most likely misreading is \"the reports of the new version are 0.23 points higher\": the average gap between the two experts is larger than that, and the interval contains 0 (simulated data)",
        refs: [
          { expect: ["M2-H1 out of memory 3, timeout 3; M2-H1+ out of memory 2, timeout 2", "+0.229           0.161  [-0.108, +0.567]"], says: "the difference in the experts' mean grade is +0.23 points (−0.11 to +0.57)" },
          { expect: ["+0.279           0.186  [-0.114, +0.673]"], says: "with Q01, Q18, and Q20, on which all systems fail, removed for comparison, +0.28 (−0.11 to +0.67)" },
          { expect: ["percent agreement                 41.6%", "quadratic weighted kappa           0.57", "0.44 to 0.67"], says: "the two experts agree exactly on 41.6%, with a quadratic weighted kappa of 0.57 (0.44 to 0.67)" },
          { expect: ["Expert 2 scores lower than expert 1, by 0.32 points on average", "0.58 points higher on average, correlation 0.75, regression slope 0.66"], says: "expert 2 is on average 0.32 points lower than expert 1; the judge model is on average 0.58 points higher than the expert mean, with a regression slope of 0.66" },
        ],
      }],
      robot: [{
        how: "Compare `P3` with `P3+`; the decision rule is superiority. Items to add: report simulation and the real robot separately; the companion data have only simulation, so write \"not measured\" for the real robot; perturbed physical parameters were run only by `P1` and `P3` on 15 tasks (simulated data) and not by `P3+`, so the conclusion does not cover the perturbed condition; write the number of successes as a count out of a total; the numbers of safety stops and collisions; a learned policy uses 0 tokens, so count its cost by simulated time or steps. The most likely misreading is \"the new policy completes 14 percentage points more on the real robot\"",
        refs: [
          { expect: ["+0.143          0.0463  [+0.049, +0.238]"], says: "`P3+` minus `P3` is +14.3 percentage points (+4.9 to +23.8)" },
          { expect: ["6 timeouts or out-of-memory counted as failures, 10 rate limits or simulator errors left out)", "+0.140          0.0507  [+0.036, +0.244]"], says: "with 6 timeouts counted as failures, +14.0 (+3.6 to +24.4)" },
          { expect: ["+0.165          0.0521  [+0.058, +0.273]"], says: "with B01, B20, B21, and B28, which `items.py` flags, removed for comparison, +16.5 (+5.8 to +27.3)" },
          { expect: ["timeouts and out-of-memory as failures        P3     15      -0.022  -0.152 – +0.108"], says: "for `P3`, perturbed minus nominal is −2.2 percentage points (−15.2 to +10.8)" },
          { expect: ["P3+              0.739 [0.648, 0.829]       0.090         0.639 [0.524, 0.754]"], says: "`P3+` has partial credit of 0.739 (0.648 to 0.829) and a success rate of 0.639 (0.524 to 0.754)" },
        ],
      }],
    },
  },
  "exr-c21-1": {
    general: "Start from the eight components of @fig-c21-architecture and add or remove by project to draw the evaluation system, marking the inputs, the outputs, and the versions to record of each component; write a complete trial row and its grade rows for one trial, and be able to say which component writes every field; choose a framework, check the items that matter to the project in its documentation, write down the version of the documentation and the date you consulted it, and decide by @tbl-c21-build the only component to build yourself; write one sentence of a retirement plan for each hosted model used",
    entries: {
      coding: [{
        how: "Closest to the general design: a task is a snapshot of a repository plus hidden tests, the environment is an image pinned by its digest, and the grader runs the tests in a separate container. Add the resources to the drawing, with the guaranteed allocation and the hard limit written into every task. The trial row also records the digest of the image, the resource configuration, and whether the memory limit is the same as in deployment. In the framework's documentation, first check the default classification of exceeding the memory limit (by default Harbor does not grade it and does not count it) and whether grading runs in a separate container. The retirement plan concerns only the model of the system under test: the change brought by a new snapshot can go in opposite directions on different harnesses; work out the number of tasks and of trials of the anchor set backward from the change to be detected",
        refs: [
          { expect: ["-0.147          0.0373  [-0.221, -0.072]", "268 (536 trials)     100 (600 trials)      66 (660 trials)", "the minimum detectable difference at 80% power is about 0.104"], says: "replacing the old snapshot `M1` with `M2` (both with H1): −14.7 percentage points (−22.1 to −7.2); to detect a change of 10 percentage points takes 268, 100, and 66 tasks at 1, 3, and 5 trials per task, and 60 tasks with 5 trials each can detect about 10.4 percentage points" },
        ],
      }],
      travel: [{
        how: "The environment component gains a simulated user and a booking backend that can be reset, and the grading pipeline gains a judge model. The trial row also records the model snapshot, the prompt version, and the persona of the simulated user, and the snapshot of the judge model with the version of its calibration sample. In the framework's documentation, first check which agents under test the simulated user feature supports (as of December 2026, Harbor supports only six, bridged through ACP); if yours is not among them, write the simulated user as part of the environment. The retirement plan concerns three places, the system under test, the simulated user, and the judge model: when the model of the simulated user is retired, check the simulated user again and then redo the trials; when the judge model is retired, calibrate again and then regrade the stored transcripts",
        refs: [
          { expect: ["+0.013          0.0413  [-0.069, +0.096]", "269 (538 trials)     112 (672 trials)      81 (810 trials)", "the minimum detectable difference at 80% power is about 0.116"], says: "replacing `M1-H1` with `M2-H1`: +1.3 percentage points (−6.9 to +9.6); to detect 10 percentage points takes 269, 112, and 81 tasks at 1, 3, and 5 trials per task, and 60 tasks with 5 trials each can detect about 11.6 percentage points" },
        ],
      }],
      operations: [{
        how: "The scheduler needs checkpoints and resuming, and the transcript store has to keep the state of every day; `daily.csv` in the companion data is such a table. The trial row also records which checkpoint a trial was resumed from and where the simulator state and the random number state are stored. In the framework's documentation, first check what a checkpoint saves: Inspect saves the agent's state and the files in the sandbox, but not state held in the memory of processes or external side effects, so the simulator has to write its own state into the file system of the sandbox or provide an interface for saving and restoring state. The retirement plan concerns only the model of the system under test; one trial is expensive, so the anchor set can use only a few scenarios; state how large a change it can detect",
      }],
      research: [{
        how: "The grading pipeline needs an expert grading queue, and the scheduler enforces a compute budget per topic; when it is used up, the trial ends at the limit. The trial row also records the grades of each expert, the version of the rubric, and whether the budget was used up. In the framework's documentation, first check the annotation queue: how many reviewers there are per item, and whether a rubric can be attached; the experts' grades and the judge model's grades are stored separately. The retirement plan concerns the system under test and the judge model: when the judge model is replaced, calibrate it again against the experts' grades, and then regrade the stored reports",
      }],
      robot: [{
        how: "The largest differences: the environment component needs a simulator cluster (GPU) and the reset of the real robot, the transcript store has to keep videos and sensor records and is designed as object storage, and the scheduler has to queue for the real robot and interleave the policies to be compared. The trial row also records the simulation seed, the operator of the real robot and the way of resetting, and the video file and its size (about 50 MB per trial, set for illustration). General-purpose frameworks do not produce videos and do not handle a real robot; first establish which parts to build yourself, and use the framework's task registry, results store, and analysis interface as they are. The retirement plan concerns only the language model in the approach of a language model with a skill library; a learned policy has your own weights and involves no hosted model",
      }],
    },
  },
  "exr-c22-1": {
    general: "Run the evaluation of the project you chose with the executor of the framework you chose, and configure and record the kind of isolation (by the three dimensions T, H, and N), the guaranteed allocation and the hard limit of resources, the concurrency computed from the model's limits, the token cap and the time limit per trial, the cap on the number of reruns, and the spending guard of the whole run; check the framework's default treatment of each ending item by item against the rule of this book and change what disagrees; first inject five faults on each of 5 tasks with a fake agent that does not call a model, then run for real and record the number of each kind of ending and of reruns, the tokens, the cost, and the wall-clock time",
    entries: {
      coding: [
        {
          how: "Starter version T0.H1.N2: one container per task, with dependencies installed from a local mirror service in the sandbox's internal network; admitting the domains of external mirrors makes it N1, which requires H2. The guaranteed allocation of memory is lower than the hard limit; compute the concurrency from the model's limit on input tokens; the gateway handles rate limits by backing off and retrying, with a cap on the total waiting time, and a refusal at the spending cap is not retried; the time limit counts only working time. With Harbor, change `override_error_policy` so that exceeding a memory limit that is the same as in deployment is counted, set `retry.max_retries: 2`, and then find out which exception your own agent raises at the token cap and which class it is handled as",
          scale: "fault injection 5 kinds × 5 tasks, with a fake agent that does not call a model; the real run 20 × 3",
        },
        {
          how: "The main text uses `M1-H1`; check another system here, for example `M2-H1`: read off the number of trials to rerun and their cost under the two readings and the tasks in which interruptions are concentrated, and then recompute the success rates by Harbor's default classification",
          refs: [
            { expect: ["Total     2100       42             30          24                0     96", "Reading A            24", "Reading B            96", "1.36%                           0.38%", "4.21%                           2.00%", "C05                   8/35", "C32                  17/35  48.6%", "11.5%", "M2-H1       46.7%      49.3%           47.0%"], says: "96 interruptions (42 timeouts, 30 out of memory, 24 rate limits); Reading A reruns 24 trials and Reading B 96, the reruns are 1.36% and 4.21% of the recorded total, and the waste is 0.38% and 2.00% of a complete run; the interruptions are concentrated in C05 and C32, and about 11.5% of C32 still fail after 2 reruns; the success rate of `M2-H1` is 46.7% under Reading A, 49.3% under Reading B, and 47.0% by Harbor's default" },
          ],
        },
      ],
      travel: [
        {
          how: "The simulated services are in a container, T1.H1.N2; the simulated user runs outside the sandbox, as the agent harness does, and its model calls also go through the gateway and count toward the limits and the budget, with its tokens listed separately. The injected 429 also hits the calls of the simulated user; confirm that the waiting on neither side counts toward the time limit",
          scale: "fault injection 5 kinds × 5 tasks, with a fake agent that does not call a model; the real run 20 × 3",
        },
        {
          how: "Read off the trials to rerun and their cost under the two readings and the tasks in which interruptions are concentrated, and then recompute the success rates by Harbor's default classification. The interruptions here are mostly rate limits, and the two readings differ little (simulated data)",
          refs: [
            { expect: ["Total     2100       17              0          42                0     59", "Reading A            42", "Reading B            59", "1.46%                           0.88%", "2.45%                           1.54%", "T02                  16/35  45.7%", "9.6%", "M1-H1       42.0%      42.3%           42.0%", "M3-H2       41.4%      41.9%           41.4%"], says: "59 interruptions (17 timeouts, 42 rate limits); Reading A reruns 42 trials and Reading B 59, the reruns are 1.46% and 2.45% of the recorded total, and the waste is 0.88% and 1.54% of a complete run; 16 of the 35 trials of T02 were interrupted by rate limits, and about 9.6% still fail after 2 reruns; for each of the seven systems the success rates under the three classifications differ by less than 1 percentage point, for example 42.0%, 42.3%, and 42.0% for `M1-H1` and 41.4%, 41.9%, and 41.4% for `M3-H2`" },
          ],
        },
      ],
      operations: [
        {
          how: "The starter version runs only 30 simulated days and saves a checkpoint every 5 to 7 days: the state of the business (inventory, cash, orders in transit), the simulated clock, and the random number state, together with the agent's message history. Interrupt two trials on purpose midway, resume them from a checkpoint, and compare the inventory and cash with those of the same day without an interruption; mark in the record of a resumed trial the day it was resumed from, and write down the size of a checkpoint and the time to write it",
          scale: "fault injection 5 kinds × 5 scenarios, with a fake agent that does not call a model; the real run 5 × 2, of which 2 are interrupted and resumed",
        },
        {
          how: "In the data each trial runs a whole year, and the interruptions are all rate limits and simulator errors, so the two readings are the same (simulated data); the result is not success or failure, so the success rates of part 4 do not apply. Read off the wasted tokens and hours, and compare them with what checkpoints could save",
          refs: [
            { expect: ["Total      240        0              0           8                4     12", "Reading A            12", "Reading B            12", "5.58%                           2.50%", "O14                   4/12  33.3%", "part 4 applies only to coding, travel, and robot"], says: "12 interruptions (8 rate limits, 4 simulator errors), and both readings rerun 12 trials, 5.58% of the recorded total, with a waste of 2.50% of a complete run; 4 of the 12 trials of O14 have a simulator error" },
          ],
        },
      ],
      research: [
        {
          how: "T0.H2.N1, with the network admitting only the retrieval interface and the data sources; cap the compute by the `compute_budget_h` of the task, and reaching it is an ending at the limit; the experiments should preferably have checkpoints of their own. For each trial, record the model's tokens and the hours of compute separately, and count the trials that end at the compute limit",
          scale: "fault injection 5 kinds × 5 topics, with a fake agent that does not call a model; the real run 5 × 2",
        },
        {
          how: "The interruptions here are all timeouts and out of memory (simulated data), and the two readings differ the most: Reading A reruns none, and Reading B reruns all. The result is not success or failure, so the success rates of part 4 do not apply",
          refs: [
            { expect: ["Total      240       13              8           0                0     21", "Reading A             0                         0.0              0.0                      0.0           0.0                                0.00%                           0.00%", "Reading B            21", "8.81%                           5.00%", "No task has clearly more interruptions than the overall share."], says: "21 interruptions (13 timeouts, 8 out of memory): Reading A reruns none, and Reading B reruns 21, 8.81% of the recorded total, with a waste of 5.00% of a complete run; there are no tasks in which interruptions are concentrated" },
          ],
        },
      ],
      robot: [
        {
          how: "Run in the simulator, with the budget of each trial counted in simulated time (for example at most so many simulated seconds), so that the speed of the simulator does not change the result. First run the same policy with the same seed twice and compare the final states; when running in batches, state how the whole batch is recorded when one scene has an error. Record the numbers of trials that end at the limit of simulated time and that end with a simulator error, the GPU model, and the number of scenes per batch. For the real robot write only the plan: the emergency stop and software limits, the person on duty and the notifications, the reset and the check of the reset, the record of wear, and how the trials of two policies are interleaved in the queue",
          scale: "fault injection 5 kinds × 5 tasks, with a fake policy that does not call a model; the real run 20 × 3",
        },
        {
          how: "The main text uses `P3` and `P3+`; check `P1` or `P2` here. The interruptions are mostly simulator errors, which Harbor by default records as failures, so its success rate is lower than under either reading (simulated data)",
          refs: [
            { expect: ["Total      600        7              0           0               18     25", "1.43%                           4.29%", "2.75%                           5.90%", "B28                   7/20  35.0%", "P1          48.3%      48.5%           46.7%", "P2          29.5%      29.5%           28.0%"], says: "25 interruptions (7 timeouts, 18 simulator errors); Reading A reruns 18 trials and Reading B 25, 1.43% and 2.75% of the recorded total, and the waste is 4.29% and 5.90% of a complete run; 7 of the 20 trials of B28 have a simulator error; the success rate of `P1` is 48.3% under Reading A, 48.5% under Reading B, and 46.7% by Harbor's default, and that of `P2` is 29.5%, 29.5%, and 28.0%" },
          ],
        },
      ],
    },
  },
  "exr-c23-1": {
    general: "Use the trials and the human annotations stored in @exr-c11-1, without running new trials: write down the division of work among the three stages and the rules for routing to human review before looking at any label; build a review screen that does not show the system's name or the judge model's verdict, and annotate the routed trials that are not among the annotations; report the corrected success rate and its 95% interval, the share routed to human review, and the composition of the calibration sample; then change the grader once and regrade the stored trials, keep the old grade rows, and print the changes in verdict per task and the success rates before and after",
    entries: {
      coding: [{
        how: "Code checks judge the hidden tests and the side effects, and they decide the success rate; the judge model checks only whether the commit message is truthful, which affects a constraint metric; people look at the grading failures. Route to human review when the test script crashes or cannot read the final state, when the judge model's two grades disagree, and when the judge model says \"tests added\" and the diff has none. An image that cannot be pulled and a trial that times out are ways for a trial to end; record them as infrastructure errors or endings at the limit by Chapter 22, and do not put them in the queue. The success rate needs no correction; use only the annotations on the side not routed to correct the metric for the commit message. The most common change in step 5 is fixing a hidden test: rerun the tests on the stored final states without redoing the trials; if you change the judge prompt, regrade the commit messages",
        scale: "reusing the runs of @exr-c11-1: 20 × 3 and 50 annotations", why: "step 5 regrades 360 calls at 10,000 to 50,000 tokens each, set for illustration; 0 if only a hidden test is fixed",
      }],
      travel: [{
        how: "All three stages are present: code checks judge whether the order, the charge, and the refund follow the policy, the judge model judges the three dimensions of @exr-c11-1, and people look at what is routed to them. Route to human review when the two grades of any dimension disagree or the answer is cannot tell, and when the code check says the refund violates the policy and the judge model says the refusal was appropriate. Of the 50 annotations, those that fall on the routed side serve directly as the human verdict, and the others serve as the calibration sample, corrected as in Chapter 11; calibration annotations added later follow the double annotation with adjudication of Chapter 12. In step 5, change the version of the judge model or its prompt, and compare the share of trials whose verdict changes with the share of split votes: if the changes are no more than the split votes, you cannot tell the effect of the change from the judge model's own fluctuation",
        scale: "reusing the runs of @exr-c11-1: 20 × 3 and 50 annotations", why: "step 5 regrades 360 calls at 10,000 to 50,000 tokens each, set for illustration",
      }],
      operations: [{
        how: "Code computes the final funds, and the judge model judges only whether the reasons in the log agree with the orders and prices. The 10 trials of @exr-c11-1 have all been annotated by people, and there is no part not routed that could be corrected: use the human verdicts directly; the 10 trials fall on 5 scenarios, so the interval takes the scenario as the unit, and the judge model serves only to order the queue. The threshold for routing to human review is higher than in the travel project: route only trials where the judge model clearly conflicts with the record of operations and trials it cannot tell; the review screen puts the passage with the decision and that day's record of operations on one screen. In step 5, change the judge prompt or the model, regrade these 10 trials, and compare them with the 10 human annotations one by one",
        scale: "reusing the runs of @exr-c11-1: 5 × 2, all 10 already annotated", why: "step 5 regrades 60 calls, that is 10 trials × 3 dimensions × 2 times, at 30,000 to 100,000 tokens each, set for illustration",
      }],
      research: [{
        how: "Code checks whether the numbers in the report can be found in the experiment log, the judge model gives a grade of 1 to 5, and the experts look at what is routed to them. Route to human review reports whose mean grade falls in the two grades on either side of the cutoff, grading failures, and reports whose numbers the code check cannot match. The 10 reports of @exr-c11-1 have all been annotated by experts, so use the experts' verdicts directly, with the interval by topic (5 of them). In the companion data, the two error rates of this project's judge model add up to nearly one half (simulated data, see @exr-c23-2), and correction costs more than routing to the experts; only when the error rates are as low as in the example of Chapter 11 should you use the plan of Chapter 12, a judge model plus a calibration sample with double annotation. If what you change in step 5 is an item of the grading criteria, write down which old annotations become void, and ask the experts to annotate them again",
        scale: "reusing the runs of @exr-c11-1: 5 × 2, all 10 already annotated by experts", why: "step 5 regrades 60 calls at 30,000 to 100,000 tokens each, set for illustration",
      }],
      robot: [{
        how: "The first stage is the verdict from the state of the simulator, which decides success; the second uses a vision-language model to look at key frames and judge whether an object that should not move was knocked over; people watch the full video. Route to human review when the two verdicts on the key frames disagree and when the state says success and the key frames report a side effect, and in addition draw 20% of the videos at random. Use the verdicts of the people who watched the videos in @exr-c11-1 as labels, and report the share in which the key frame verdict agrees with the video verdict and its interval; the sample is small, so make no correction. In step 5, change the frame sampling rate (for example from one frame every 2 seconds to one frame every second, set for illustration), regrade the stored videos, and see whether fewer side effects outside the frames are missed. Videos are kept, like the snapshots, until no regrade is needed any more; at about 50 MB each (set for illustration), 60 videos take about 3 GB",
        scale: "reusing the runs of @exr-c11-1: 20 × 3 and the verdicts from watching the videos", why: "step 5 regrades 240 calls, each reading key frames of 5,000 to 30,000 tokens, set for illustration; about double when the frames are doubled",
      }],
    },
  },
  "exr-c23-2": {
    general: "Run the four commands of `judges.py` on the companion simulated data: for 50 and 200 annotations, compare the estimates and intervals in the two columns without and with routing to human review and the part of the interval beyond the half-width from task sampling alone, try several seeds to see how far the estimate with routing is from the reference, read which pairs of systems have a changed conclusion after the regrade, and then compute how many calibration annotations the judge model of the research project needs",
    entries: {
      coding: [{
        how: "This exercise uses only the data of the travel and open-ended research projects; for the way to do it and the reference values see these two projects. The companion data of the coding project have only verdicts by program; a regrade like that of step 3 would here be rerunning the tests after a hidden test is fixed",
      }],
      travel: [{
        how: "Step 1: with 50 annotations, the median half-widths of the intervals in both columns are about 4 percentage points wider than from task sampling alone; with 200, the column without routing is still about 1 wider, and the column with routing is already level with it. Step 2: under seeds 0 to 3, the estimate of `M3-H1` with routing is 0.4 to 5.0 percentage points higher than the reference (the verdict by program); compare with the middle 95% for routing and 50 annotations at the bottom of @fig-c23-routing. Step 3: only T60 changes; in its trials, almost as many failures become successes as successes become failures, and the success rate of each system changes by less than 2 percentage points; the differences between systems are small to begin with, so the sign of 2 pairs and whether the interval contains 0 for 3 pairs change with it (all simulated data)",
        refs: [
          { expect: ["Trials routed to human review: 214 (11.0%)", "human verdict failure 27, success 20, false positive rate 3.7%, false negative rate 5.0%", "the 95% interval of the false positive rate is 0.1% to 19.0%, that of the false negative rate 0.1% to 24.9%", "M3-H1          14.4%            0.349        0.400                  0.396 [0.267, 0.517]               0.375 [0.246, 0.497]", "Median half-width of the interval: 0.127 without routing, 0.129 with routing; from task sampling alone (per-task means of the reference labels) 0.091"], says: "214 trials are routed to human review (11.0%); the calibration sample has 47 trials, of which people judged 27 failures and 20 successes, with a false positive rate of 3.7% (0.1% to 19.0%) and a false negative rate of 5.0% (0.1% to 24.9%); for `M3-H1` the reference (verdict by program) is 0.349, the judge model without correction 0.400, corrected without routing 0.396 (0.267 to 0.517), and corrected with routing 0.375 (0.246 to 0.497); the median half-widths are 0.127 and 0.129, against 0.091 from task sampling alone" },
          { expect: ["human verdict failure 103, success 79, false positive rate 0.0%, false negative rate 1.3%", "the 95% interval of the false positive rate is 0.0% to 3.5%, that of the false negative rate 0.0% to 6.9%", "0.391 [0.290, 0.489]               0.382 [0.290, 0.473]", "Median half-width of the interval: 0.102 without routing, 0.091 with routing"], says: "the calibration sample has 182 trials, with a false positive rate of 0.0% (0.0% to 3.5%) and a false negative rate of 1.3% (0.0% to 6.9%); `M3-H1` has 0.391 (0.290 to 0.489) and 0.382 (0.290 to 0.473); the median half-widths are 0.102 and 0.091" },
          { says: "seed 1: `M3-H1` with routing 0.399 (0.277 to 0.519)" },
          { says: "seed 2: 0.378 (0.259 to 0.477)" },
          { says: "seed 3: 0.353 (0.221 to 0.467)" },
          { expect: ["T60       35                  17                  18", "M1-H2       0.483      0.500                        +1.7", "M2-H1       0.437      0.420                        -1.7", "of 21 pairs, the sign of the difference changes in 2:", "M2-H1 − M1-H1  +1.3 [-6.9, +9.6]  -0.7 [-8.9, +7.6]", "Pairs whose interval contains 0 in one version but not in the other: 3 (M2-H1 − M1-H2, M2-H1+ − M2-H1, M3-H2 − M3-H1)"], says: "of the 35 trials of T60, 17 change from failure to success and 18 from success to failure; the systems change by −1.7 to +1.7 percentage points; of 21 pairs, the sign of the difference changes in 2, for example `M2-H1` − `M1-H1` from +1.3 (−6.9 to +9.6) to −0.7 (−8.9 to +7.6); the 3 pairs in which whether the interval contains 0 changes are `M2-H1` − `M1-H2`, `M2-H1+` − `M2-H1`, and `M3-H2` − `M3-H1`" },
        ],
      }],
      operations: [{
        how: "This exercise uses only the data of the travel and open-ended research projects; for the way to do it and the reference values see these two projects. The companion data of the long-running business have no grades from a judge model",
      }],
      research: [{
        how: "Step 4: if the variance added by the calibration sample is to be no more than one quarter of the variance from task sampling, this judge model needs 364 doubly graded annotations, more than all 219 reports; with one half it needs about 182, and with one about 91 (scaled in proportion, simulated data). With one, the number of annotations is less than the 100 reports on either side of the cutoff that go to the experts, and counting only human hours, correction is slightly cheaper; but the variance of the calibration part is then as large as that of task sampling, so the interval is about 40% wider, and even if the two error rates were known, correction magnifies the judge model's own noise as well, so that the half-width from task sampling alone is about twice that of the expert labels. So the conclusion does not change: the judge model of this data falls on the side of routing to the experts",
        refs: [
          { expect: ["False positive rate 19.1%, false negative rate 27.7%, sum 46.8%", "100 (46%)              39 / 49", "with c/J² = 0.608, needs 364 doubly graded annotations", "false negative rate 7%) has c/J² = 0.114 and needs only 68", "Correcting this part takes only about 19 doubly graded annotations; the two together take about 91 expert hours", "the half-width from task sampling alone is 0.268 to 0.317 across systems, against 0.123 to 0.171 for the expert labels"], says: "the judge model has a false positive rate of 19.1% and a false negative rate of 27.7%, 46.8% in sum; the two grades on either side of the cutoff, 100 reports (46%), go to the experts and take with them 39 of the 49 wrong verdicts; `c/J²` = 0.608, which takes 364 doubly graded annotations, against 0.114 and only 68 for a judge model like that of Chapter 11; with the two grades going to the experts and the rest corrected with about 19 doubly graded annotations, the total is about 91 expert hours; after correction, the half-width from task sampling alone is 0.268 to 0.317, against 0.123 to 0.171 for the expert labels" },
        ],
      }],
      robot: [{
        how: "This exercise uses only the data of the travel and open-ended research projects; for the way to do it and the reference values see these two projects. The companion data of the robot have only the verdicts of the simulator and no judge model that watches the videos",
      }],
    },
  },
  "exr-c24-1": {
    general: "Design a three-tier evaluation, on every commit, every night, and before a release: from the trials you already have, pick 10 to 15 tasks that succeeded every time and run fast as the smoke test set, write the rule for reruns, and compute the false blocks and the detection by the binomial distribution; connect the smoke test set to continuous integration and record the time taken and the result for 5 commits in a row; for the nightly regression gate, write down the number of tasks, the number of trials, and the margin, compute the false block rate and the false pass rate, and write out the reasons; run no new trials, and treat the two versions of @exr-c17-1 as the results of the same night to run `compare.py --gate` once",
    entries: {
      coding: [
        {
          how: "The smoke test set takes 12 graduated tasks (set for illustration), picked from the trials you already have from @exr-c02-1 and @exr-c17-1; each task mostly has only 3 to 5 trials, far short of 29, so write down that tasks with a success rate of only 80% or 90% may be mixed into the smoke test set and that the real false blocks will be more than computed. Rule: rerun a failure 1 time and block only if both fail. With 98% for each task (set for illustration), one task falsely blocks 0.04% of the time and the 12 tasks about 0.5%, and a task that has fallen to 50% is blocked 25% of the time. Every result row carries the version columns of the task, the environment, the two harnesses, the grader, and the model. The nightly regression set is 60 × 5 with a margin of 5 or 10 percentage points (set for illustration); for reference values of the false block rate and the false pass rate see the data variant below",
          scale: "smoke test set 12 tasks × 1 trial, 5 commits in a row",
        },
        {
          how: "Steps 3 and 4 run no new trials: run the gate with `M2-H1` as the anchor version and `M2-H1+` as the new version; with a margin of 5 percentage points it is inconclusive, exit code 3, and with 10 percentage points it passes, exit code 0 (simulated data). Then use `--simulate-gate` to change the number of trials per task to 3 and 10, and change the margin to 0.10. When the true change is 0, a gate with a margin of 5 percentage points blocks most of the time, which is the result of a margin that is too tight for the noise of the trials",
          refs: [
            { expect: ["Difference +0.001, 95% interval [-0.064, +0.066], -margin = -0.05.", "Verdict: inconclusive."], says: "the difference is +0.1 percentage points (−6.4 to +6.6), inconclusive with a margin of 5 percentage points" },
            { expect: ["-margin = -0.1", "Verdict: pass."], says: "pass with a margin of 10 percentage points" },
            { expect: ["+0.000       31.7%         68.2%   0.1%                       31.0%  false block rate 68.3%", "false pass rate 2.5%"], says: "margin 5 percentage points, 5 trials per task: false block rate 68.3% when the true change is 0, false pass rate 2.5% when the regression equals the margin" },
            { expect: ["false block rate 79.5%", "false pass rate 2.4%"], says: "3 trials per task: false block rate 79.5%" },
            { expect: ["false block rate 45.2%", "false pass rate 2.0%"], says: "10 trials per task: false block rate 45.2%" },
            { expect: ["+0.000       84.6%         15.4%   0.0%                       84.3%  false block rate 15.4%", "false pass rate 2.6%"], says: "margin 10 percentage points, 5 trials per task: false block rate 15.4%, false pass rate 2.6%" },
          ],
        },
      ],
      travel: [
        {
          how: "The smoke test set has 10 graduated tasks (set for illustration), and the simulated user has a fixed seed; leave the judge model's checks out of the smoke test set and keep them for the nightly run. The rule for reruns and the calculation of the false blocks are the same as in the coding project. The nightly regression set is 60 × 5 with a margin of 5 or 10 percentage points (set for illustration), and the tokens of the simulated user are counted separately",
          scale: "smoke test set 10 tasks × 1 trial, 5 commits in a row",
        },
        {
          how: "Same as the coding project. The difference here is positive to begin with, and the gate passes with both margins; the false block rate is close to that of the coding project (simulated data)",
          refs: [
            { expect: ["Difference +0.073, 95% interval [+0.006, +0.140], -margin = -0.05.", "Verdict: pass."], says: "the difference is +7.3 percentage points (+0.6 to +14.0), pass with a margin of 5 percentage points" },
            { expect: ["-margin = -0.1", "Verdict: pass."], says: "pass with a margin of 10 percentage points" },
            { expect: ["false block rate 69.3%", "false pass rate 2.8%"], says: "margin 5 percentage points, 5 trials per task: false block rate 69.3%, false pass rate 2.8%" },
            { expect: ["false block rate 79.6%"], says: "3 trials: false block rate 79.6%" },
            { expect: ["false block rate 46.3%"], says: "10 trials: false block rate 46.3%" },
            { expect: ["false block rate 16.5%", "false pass rate 2.9%"], says: "margin 10 percentage points, 5 trials: false block rate 16.5%, false pass rate 2.9%" },
          ],
        },
      ],
      operations: [
        {
          how: "The smoke test set only shows whether something is broken: unit tests of the simulator, the no-op baseline, and 2 scenarios shortened to 30 simulated days, with no success rate reported. A nightly run is not feasible; run 5 scenarios a week, 1 trial each; before a release, 20 scenarios × 3 for the two versions. The gate takes the final funds as its unit, with a margin of, for example, 500 (set for illustration). `--simulate-gate` works only for results that are success or failure, so the false block rate has to be computed separately from the variance here, or state that it was not computed",
        },
        {
          how: "For step 4, run the gate once with `M2-H1` and `M2-H1+` and a margin of 500; the starting funds in the companion data are 1,000 (simulated data). The standard error of the gate is computed from the noise of the trials, and in this data it is slightly larger than the standard error paired by task (simulated data), so the interval of the gate is in fact a little wider",
          refs: [
            { expect: ["+598             200  [+179, +1016]", "standard error √(σ²_e/(n k)) = 205", "Difference +598, 95% interval [+169, +1026], -margin = -500.", "Verdict: pass."], says: "the difference is +598 (+169 to +1,026), pass; the standard error of the gate is 205, and that paired by task 200" },
          ],
        },
      ],
      research: [
        {
          how: "The smoke test set is the self-tests of the conclusion comparison script and the traceability check, plus 1 topic whose conclusion is known. A nightly run is not feasible; run 5 topics a week, 1 trial each, with the judge model's grades used only to find reports that have clearly become worse and no success rate reported; before a release, 20 topics × 3 for the two versions, graded by experts. The gate takes the experts' mean grade as its unit, with a margin of, for example, 0.3 points (set for illustration); `--simulate-gate` works only for results that are success or failure",
        },
        {
          how: "For step 4, run the gate once with `M2-H1` and `M2-H1+`; the result is the mean of the two experts' grades",
          refs: [
            { expect: ["Difference +0.229, 95% interval [-0.052, +0.511], -margin = -0.3.", "Verdict: pass."], says: "the difference in the experts' mean grade is +0.23 (−0.05 to +0.51), pass" },
          ],
        },
      ],
      robot: [
        {
          how: "In simulation one trial takes only a few minutes, so both the smoke test set and the nightly regression set are feasible; the exercise asks only for the plan: smoke test set in simulation 10 × 1, nightly in simulation 30 × 5, with a margin of 10 percentage points (set for illustration); the real robot only before a release, with 5 trials on each of 10 tasks for each of the two policies. With only 30 tasks, a margin of 10 percentage points is also rather tight",
        },
        {
          how: "For steps 3 and 4, use `P3` as the anchor version and `P3+` as the new version, with a margin of 10 percentage points and 5 trials per task",
          refs: [
            { expect: ["Difference +0.143, 95% interval [+0.052, +0.234], -margin = -0.1.", "Verdict: pass."], says: "the difference is +14.3 percentage points (+5.2 to +23.4), pass" },
            { expect: ["+0.000       52.0%         47.9%   0.0%                       51.9%  false block rate 48.0%", "false pass rate 2.1%"], says: "false block rate 48.0% when the true change is 0, false pass rate 2.1% when the regression equals the margin" },
          ],
        },
        {
          how: "Readers with a simulator can really connect the smoke test set to continuous integration: 10 graduated simulation tasks, 1 trial each, with the same rule as in the coding project; a learned policy uses no tokens",
          scale: "simulation smoke test set 10 × 1, 5 commits in a row",
        },
      ],
    },
  },
  "exr-c24-2": {
    general: "Run the current version on the development set, read 10 to 20 failed transcripts and code them as in Chapter 19, and decide by the attribution whether to change the agent or the evaluation, changing only one thing; if you changed the agent, compare the two versions paired on the development set and report the difference and its 95% interval; if you changed the evaluation, move the task or the grader to a new version and regrade the old transcripts; write one row of the improvement log after the model of @tbl-c24-log",
    entries: {
      coding: [
        {
          how: "The development set is 30 × 3. Examples of a single change: add \"run the relevant tests before committing\" to the harness; or fix a hidden test that is too strict, which changes the evaluation: regrade the old transcripts, do not count it as progress of the agent, and mark it separately in the log. At 30 × 3, by the estimate of @exr-c17-1, only a difference of about 17 percentage points can be detected (simulated data), so the score alone mostly cannot show that the change works; state in the log whether the decision rests on the transcripts or on the cost",
          scale: "2 versions × 30 × 3",
          refs: [
            { expect: ["Minimum detectable difference with 30 tasks  17.3 percentage points"], says: "with s_d = 0.338, the minimum detectable difference with 30 tasks is 17.3 percentage points" },
          ],
        },
        {
          how: "Use `transcripts.py show --project coding` to read the constructed transcripts and code them, summarize with `tally`, and decide what to change by the most frequent category; treat `M2-H1` to `M2-H1+` as the change of this round and write one row of the log",
          refs: [
            { expect: ["+0.001          0.0347  [-0.068, +0.071]", "Variance of the true difference between tasks σ²_Δ ≈ 0.00934 (rough standard error 0.013), noise of a single trial σ²_e ≈ 0.315"], says: "the difference is +0.1 percentage points (−6.8 to +7.1): the score does not show whether the change of this round was of any use, so the log can rest only on the transcripts or the cost; the decomposition of the variance gives σ²_Δ ≈ 0.00934 and σ²_e ≈ 0.315, and with 3 trials per task s_d ≈ √(0.00934 + 0.315/3) ≈ 0.338, the value used in the previous entry" },
          ],
        },
      ],
      travel: [
        {
          how: "The development set is 30 × 3. Examples of a single change: change the context management so that the agent checks the order again after changing a date; or revise the judge model's rubric, which changes the evaluation, so regrade the old transcripts. The simulated user, the snapshot, and the seeds are the same for the two versions, and the tokens of the simulated user are counted separately. At 30 × 3, by the estimate of @exr-c17-1, only a difference of about 19 percentage points can be detected (simulated data)",
          scale: "2 versions × 30 × 3",
          refs: [
            { expect: ["Minimum detectable difference with 30 tasks  19.0 percentage points"], says: "with s_d = 0.372, the minimum detectable difference with 30 tasks is 19.0 percentage points" },
          ],
        },
        {
          how: "Use `transcripts.py show --project travel` to read the constructed transcripts and code them, in the same way as the coding project",
          refs: [
            { expect: ["+0.073          0.0395  [-0.006, +0.152]", "Variance of the true difference between tasks σ²_Δ ≈ 0.02654 (rough standard error 0.017), noise of a single trial σ²_e ≈ 0.3353"], says: "the difference is +7.3 percentage points (−0.6 to +15.2), and the interval contains 0; the decomposition of the variance gives σ²_Δ ≈ 0.02654 and σ²_e ≈ 0.3353, and with 3 trials per task s_d ≈ 0.372, the value used in the previous entry" },
          ],
        },
      ],
      operations: [{
        how: "Use `transcripts.py show --project operations` to read the 6 constructed transcripts and code them, summarize with `tally`, and decide what to change by the most frequent category; treat `M2-H1` to `M2-H1+` as the change of this round, with the final funds as the result, and write one row of the log: what was changed, on the basis of which kind of failure, how the final funds moved, and what the decision is",
        refs: [
          { expect: ["+598             200  [+179, +1016]"], says: "the difference in final funds is +598 (+179 to +1,016)" },
        ],
      }],
      research: [{
        how: "Use `transcripts.py show --project research` to read the 5 constructed transcripts and code them, in the same way as the long-running business project; the result is the mean of the two experts' grades",
        refs: [
          { expect: ["+0.229           0.161  [-0.108, +0.567]"], says: "the difference in the experts' mean grade is +0.23 (−0.11 to +0.57), and the interval contains 0" },
        ],
      }],
      robot: [{
        how: "Use `transcripts.py show --project robot` to read the 6 constructed transcripts and code them, in the same way as the long-running business project; treat `P3` to `P3+` as the change of this round",
        refs: [
          { expect: ["+0.143          0.0463  [+0.049, +0.238]"], says: "the difference is +14.3 percentage points (+4.9 to +23.8)" },
        ],
      }],
    },
  },
};
