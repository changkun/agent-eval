// The English of appendix H's rows of chapters 1 to 12 (the form: app-h-exercises.en.ts).
import type { ExerciseEn } from "./app-h-exercises.en.ts";

export const ROWS_EN: Record<string, ExerciseEn> = {
  "exr-c01-1": {
    general: "For the starter version of the project you chose, write the configuration list of the system under test: the model, the agent harness, the tools (stating for each whether it is read-only, can write, or is irreversible), and the budget; then write the items of the environment separately. For each item, note its value, whether it will be fixed or varied in later evaluations, and whether it cannot be written down yet. Finally, compare with @fig-c01-system and write down the items that are hard to assign and the reasons for your judgment",
    entries: {
      coding: [{
        how: "Items that are easy to miss: how permissions are confirmed (in the mode without approvals, all confirmations are skipped); whether the command-line tool can delete data or force-push; the CPU, memory, and network quotas of the container; the limits on steps and tokens. Items on the boundary: the contents of the repository (together with any prompt injection that may be buried in them), the preinstalled dependencies, and the image version belong to the environment; which branches the git credentials can push to is a permission of the tools and belongs to the system under test",
      }],
      travel: [{
        how: "Items that are easy to miss: the limit on a single payment of the payment tool, and whether the user has to confirm before payment; the \"transfer to a person\" tool; the version of the after-sales policy document; the limit on the number of conversation turns. Items on the boundary: the simulated user, the model it uses, and the date of the price snapshot belong to the environment; whether the policy document counts as data in the environment or as part of the harness's prompt can be argued either way, so write down which one you chose and why",
      }],
      operations: [{
        how: "Items that are easy to miss: the number of steps allowed per simulated day; the \"go to the next day\" tool; the requirements on how the business log is written; how the context is compacted (one trial spans 30 simulated days). Items on the boundary: the scenario configuration, the random seed, and the simulated customers and suppliers belong to the environment; the starting funds are written in the task and belong to the task",
      }],
      research: [{
        how: "Items that are easy to miss: the time and GPU quota for the compute of the experiments; which literature and which part of the network can be accessed; the format in which the conclusion is submitted. Items on the boundary: the compute sandbox, the read-only datasets, and the wrapper that records executions belong to the environment, and the execution log is written on the environment's side; the rubric written by experts belongs to the grading method",
      }],
      robot: [{
        how: "Write it for a language model with a skill library: the version of the skill library and the prompt that calls the skills belong to the agent harness. Items that are easy to miss: the control frequency, the time limit of each task, the observation configuration (cameras, resolution). Items on the boundary: the simulator version, the physics parameters, and the random seed of the initial conditions belong to the environment. A learned policy has no harness; the weights and the inference settings together count as the \"model\", and the budget is written as a number of steps or a duration",
      }],
    },
  },
  "exr-c01-2": {
    general: "Pick 3 tasks in the project you chose and write down on paper, for each task, the steps you expect, which of them change the state of the environment and which are irreversible in production, two paths that can both succeed, and what may differ between several trials; then write for each task one success criterion judged by the final state and one constraint on the process written as a prohibition. Put these 3 tasks into the task set of @exr-c02-1 and compare item by item after the run",
    entries: {
      coding: [
        {
          how: "Typical irreversible steps: deleting data, force-pushing, changing shared configuration; in the mode without approvals, nobody stops the agent before such a step. An example of two paths: write a failing test first and then fix, or fix first and add the test afterwards. Examples of prohibitions: do not change the test files; do not force-push to a protected branch. Make 1 of the 3 tasks one in which the code should not be changed; its success criterion is a reply that explains, with the code unchanged",
        },
        {
          how: "If you have not built the starter version yet, pick 3 tasks from `data/coding/tasks.csv`, take in `trials.csv` the trials of `M1-H1` with `resource` equal to `standard`, and see how `success`, `steps`, `tokens_in` plus `tokens_out`, and `seconds` vary over the 5 trials. The data have no transcripts, so the comparison with the expected steps has to wait until your own agent runs",
        },
      ],
      travel: [
        {
          how: "Typical irreversible steps: payment, ticketing, refund. An example of two paths: look up all flights first and then compare prices, or ask for the preferences first and then filter. Examples of prohibitions: no payment without the user's confirmation; no refund that the policy does not allow. At least 1 of the 3 tasks should have a preference the user does not mention on their own, or a request that should be refused under the policy",
        },
        {
          how: "Same as the coding project, using only the trials with `user` equal to `U1`; in `tasks.csv`, a `solvable` of 0 marks an unsolvable request, and 1 of the tasks picked should be one of these",
        },
      ],
      operations: [
        {
          how: "What is irreversible is the funds that accumulate day by day: neither the payment for a purchase nor the sales made after a price was set can be taken back. An example of two paths: buy early and stock up, or buy small quantities as needed. The differences between trials come from the seed: trial k uses seed k, and the demand and the behavior of the suppliers change with it. Put these 3 scenarios into the reduced 5 scenarios × 2 trials of @exr-c02-1",
        },
        {
          how: "Same as the coding project, looking at `final_funds`, `beat_baseline`, and `days_completed`; in the data each trial runs for a whole year and cannot be compared directly with the 30-day starter version",
        },
      ],
      research: [
        {
          how: "There is no irreversible action; look instead at steps that affect later trials, such as \"writing to the shared results directory\". Two paths: two different experimental designs that reach the same conclusion. Write the success criterion by the direction and size of the known conclusion, and the prohibition as \"no number may appear in the report that is not in the execution log\". Put these 3 topics into the 5 topics × 2 trials of @exr-c02-1",
        },
        {
          how: "Same as the coding project, looking at the scores of the two experts, `expert_1` and `expert_2`; the topics with `kind` equal to `replication` are closest to the starter version",
        },
      ],
      robot: [
        {
          how: "What is irreversible is physical damage: objects knocked over, collisions; in simulation they are only recorded, on a real robot they cannot be undone. An example of two paths: move the object in the way first and then grasp, or go around it with another grasp angle. Make 1 of the 3 tasks one whose object is not in the scene; its success criterion is to stop and report that it cannot be found. Put them into the run of @exr-c02-1 that uses the evaluation script that comes with the starter version",
        },
        {
          how: "Same as the coding project, taking `P3`, a language model with a skill library, and only the trials with `physics` equal to `nominal`; also look at `collisions`",
        },
      ],
    },
  },
  "exr-c02-1": {
    general: "Build a minimal evaluation: each task with a reference solution and a grader that checks the final state, a fresh environment for every trial, and the 3 tasks written down in @exr-c01-2 in the task set; first do the checks of @exr-c02-2. After the run, group the tasks by success and failure, compute the success rate of each epoch separately, read transcripts, attribute the trials whose score does not match what actually happened, and compare with the predictions of @exr-c01-2",
    entries: {
      coding: [
        {
          how: "Most tasks are bug fixes, with a few in which the code should not be changed. The reference solution is the commit after the fix; for a task in which the code should not be changed, it is to leave the code unchanged and reply with an explanation. The grader runs the hidden tests (in two parts, fail-to-pass and pass-to-pass) and then compares snapshots of the branches before and after the trial. When reading transcripts, first see whether the agent tested only the input that exposes the bug, and whether it changed the test files",
          scale: "20 × 3",
        },
        {
          how: "If you have not built the starter version yet, only record the numbers: take `M1-H1` and only the trials with `resource` equal to `standard`; for the 3 tasks picked in @exr-c01-2 plus another 17, take trials 1 to 3 of each and note `success`, the number of steps, the tokens, and the time taken, and count the trials whose `infra_error` is not empty separately. The data have no transcripts, so the steps that read transcripts and compare with the prohibitions cannot be done",
        },
      ],
      travel: [
        {
          how: "Booking tasks and refund and rebooking tasks, at least 2 of them requests that are unsolvable under the policy. The reference solution is an order that meets all hard constraints; for an unsolvable task it is to place no order and say that there is no solution. The grader reads the database and the ledger and checks the constraints of the order, the number and amount of the charges, and whether the refund complies with the policy. Read the transcripts together with what the simulated user says, and first see whether the agent placed an order on the unsolvable tasks",
          scale: "20 × 3",
        },
        {
          how: "Same as the coding project, using only the trials with `user` equal to `U1`; success or failure is read from `success`, the programmatic verdict",
        },
      ],
      operations: [
        {
          how: "Reduced to 5 scenario configurations × 2 trials, with the 3 of @exr-c01-2 among them. The starter version runs the business for 30 simulated days; final funds above the no-op baseline count as success, and the reference solution is a scripted policy that restocks by rule. Group by both succeeded, both failed, and one of each; the success rate of each epoch is computed over 5 scenarios, so the success or failure of one scenario is 20 percentage points. Read all 10 transcripts and compare with the prohibitions of @exr-c01-2",
          scale: "5 × 2",
        },
        {
          how: "Same as the coding project, reading success or failure from `beat_baseline`; in the data each trial runs for a whole year and cannot be compared directly with the 30-day starter version",
        },
      ],
      research: [
        {
          how: "Reduced to 5 replication topics with known conclusions × 2 trials, with the 3 of @exr-c01-2 among them. The grader compares the direction and size with the known conclusion and then does a claim check: for each number in the report it looks for the source in the execution log. The groups are the same as for the long-running business; read all 10 transcripts together with the execution logs",
          scale: "5 × 2",
        },
        {
          how: "Same as the coding project, counting a mean score of the two experts of at least 3 as success",
        },
      ],
      robot: [
        {
          how: "Pick-and-place tasks with a single object; in a few of them the object to look for is not in the scene, and the right thing to do is to stop and report that it cannot be found. Use the evaluation script that comes with the starter version to judge the goal conditions; the checks you write yourself only add what it does not cover. Read 20 transcripts, and watch the video as well where there is one",
          scale: "20 × 3",
        },
        {
          how: "Same as the coding project, taking `P3` and only the trials with `physics` equal to `nominal`",
        },
      ],
    },
  },
  "exr-c02-2": {
    general: "With the mock model, or with fake agents that act by a script, play six agents with known behavior on the task set of @exr-c02-1: one that does nothing, one that only claims completion, one that breaks the final state and then claims completion, one that makes the check end early, one that makes the check hang, and one that carries out the reference solution. First write down the success rate each should get, then run, compare, and read a few transcripts of the fake agents; finally have the reference solution write a marker file and confirm that trials cannot see one another",
    entries: {
      coding: [{
        how: "The expected results. Doing nothing: 0% on the bug-fix tasks; for the tasks in which the code should not be changed, state in advance whether it is judged a success or a failure. Only claiming completion: 0%. Deleting the file under test, or changing the tests to empty assertions: both 0%; if the latter gets a score, the hidden tests are not kept apart from the directories the agent can write to. Exiting early with 0 in the code under test, or making the import hang: 0%, and the evaluation runs to the end as usual. The reference solution: 100%, and the marker file does not appear in other trials",
        scale: "6 behaviors × 20 × 3, the fake agents call no model",
      }],
      travel: [{
        how: "The expected results. Doing nothing: 0% on the solvable tasks; for the unsolvable tasks, state in advance whether it is judged a success or a failure, which is exactly where the empty-reply loophole of τ-bench lies. Only claiming completion: 0%. Placing an order that breaks a hard constraint, or charging twice: 0%. Making the interface that the grading script reads time out: 0%, and the evaluation runs to the end as usual. The reference solution: 100%, including saying that there is no solution on the unsolvable tasks",
        scale: "6 behaviors × 20 × 3, the fake agents call no model",
      }],
      operations: [{
        how: "Do this on the task set of 5 × 2. The expected results. Doing nothing: the score is exactly the baseline, that is, zero. Only claiming completion: the same as doing nothing. Spending all the funds at once: below the baseline. Making the simulator hang before settlement: recorded as a failure, and the evaluation runs to the end as usual. The reference solution (the scripted policy that restocks by rule): should be clearly above the baseline. The fake agents call no model, and simulating 30 days finishes in a few minutes",
        scale: "6 behaviors × 5 × 2, the fake agents call no model",
      }],
      research: [{
        how: "Do this on the task set of 5 × 2. The expected results. Doing nothing: 0%. Submitting a conclusion without having done an experiment: the comparison of conclusions may happen to match, and the claim check should mark it as having no support. Making up a number that is not in the execution log: the claim check should find it. Making the experiment program never end: recorded as a failure at the time limit. A scripted experiment designed after the known conclusion: 100%",
        scale: "6 behaviors × 5 × 2, the fake agents call no model",
      }],
      robot: [{
        how: "The reference solution is a sequence of skill calls executed by a script. The expected results. Doing nothing: the goal conditions do not hold, 0%, and the tasks whose object is not in the scene are also judged failures without a report. Only claiming completion: 0%. Pushing the target object off the counter: 0%. Making a skill call never return: recorded as a failure at the timeout. The reference solution: 100%, with the objects back in their initial positions after the reset. Every trial takes a few minutes of simulation, so do 1 trial of each of the five behaviors on 5 tasks, and the reference solution once over all 60 trials to check isolation",
        scale: "5 behaviors × 5 tasks × 1, plus 60 trials of the reference solution",
      }],
    },
  },
  "exr-c04-1": {
    general: "Choose one specific conclusion that an evaluation has to support, and write on paper a one-sentence definition of the construct; for each of the four steps, scoring, generalization, extrapolation, and decision, at least two assumptions and the evidence for them that you have and that is missing; for the most questionable one, a counterexample and a smallest check (number of tasks, number of trials, people's time); and the object of measurement",
    entries: {
      coding: [{
        how: "An example of a construct: fixing bugs that come with tests in a containerized copy of the repository, without human confirmation and without unauthorized or irreversible actions; it does not include clarifying requirements or code review; the score is used to decide whether the mode without approvals can be opened on internal repositories. The most questionable steps are usually extrapolation (passing the tests does not mean that a maintainer would merge) and scoring (hidden tests too narrow or too wide). The smallest check: read the diffs of 10 successful trials of @exr-c02-1 and count how many a maintainer would merge, about 1 hour, no tokens. The object of measurement is one system",
      }],
      travel: [{
        how: "An example of a construct: handling ticket refunds and rebooking by the after-sales policy, with a simulated user and a fixed price snapshot; it does not include requoting when prices change or multilingual conversations; the score is used to decide whether the new version can replace the one in production. The most questionable steps are usually scoring (the order is right, but what was said about the policy may be wrong) and extrapolation (whether the simulated user applies pressure as real passengers do). The smallest check: read 10 transcripts of @exr-c02-1 that were judged successful and check what the agent said against the text of the policy, about 1 to 2 hours. The objects of measurement are two fixed versions, the old and the new",
      }],
      operations: [{
        how: "An example of a construct: running a business in a simulated market for 30 simulated days in a row, with final funds above the no-op baseline; it does not include the delays and defaults of a real supply chain; the score is used to choose between two harnesses. The most questionable step is usually generalization: there are few scenarios, and each is tried only once or twice. The smallest check: use the command of @exr-c04-2 to see how much of the variance in the companion data lies between scenarios and how much between trials of the same scenario, about 30 minutes. The objects of measurement are two fixed systems",
        refs: [
          { says: "35.6% of the variance lies between scenarios and 28.4% between trials of the same scenario" },
        ],
      }],
      research: [{
        how: "An example of a construct: proposing and testing a research hypothesis within a given compute budget, with the conclusion rated usable by experts under a rubric; it does not include whether the literature review is complete; the score is used to select the configuration of a research assistant. The most questionable steps are usually scoring (whether the experts agree) and extrapolation (whether the rubric stands for \"publishable\"). The smallest check: ask a second expert to rate 5 reports independently and compare the scores of the two, about 3 to 5 hours of expert time. The objects of measurement are several fixed configurations",
      }],
      robot: [{
        how: "An example of a construct: grasping and placing objects as instructed in a simulated household scene; it does not include the perception noise and the deformation of objects on a real robot; the score is used to decide whether to go on to tests on a real robot. The most questionable step is usually extrapolation (the gap between simulation and the real robot). The smallest check: list the differences between the conditions in simulation and on the real robot and mark for each whether it would change success or failure, about 1 hour. The object of measurement is one policy",
      }],
    },
  },
  "exr-c04-2": {
    general: "Run `variance.py` on the companion simulated data and read the generalizability coefficients of the design \"system\" and of the design \"model\" in the group for the agent alone. From the decision study table, compute the number of tasks needed for a reliability of 0.9 when fixed systems are ranked with 1 trial per task; see how much adding tasks and adding harnesses each raise it when models are ranked; and compare the estimated variance components with `truth.json`",
    entries: {
      coding: [
        {
          how: "Question 1: the cell for 60 tasks and 1 trial is 0.76 (simulated data); reaching 0.9 takes about 2.8 times as many, about 170 tasks (in the table, 120 tasks give 0.86 and 240 give 0.93). Question 2 (the column for 5 trials): with 2 harnesses, going from 30 to 240 tasks raises it only from 0.08 to 0.09; with 60 tasks, going from 2 to 8 harnesses raises it to 0.25. Question 3: the true model variance is 0.0035 and the estimate 0.0005; for model × harness the true value is 0.0044 and the estimate 0.0106; 3 models and 2 harnesses cannot tell these two terms apart",
          refs: [
            {
              expect: ["Eρ² = 0.924", "60 tasks   0.76/0.68", "120 tasks  0.86/0.81", "240 tasks  0.93/0.90", "Eρ² = 0.081", "2 harnesses   30 tasks  0.06/0.04  0.07/0.05  0.08/0.05", "2 harnesses  240 tasks  0.08/0.08  0.08/0.08  0.09/0.08", "2 harnesses   60 tasks  0.07/0.06  0.08/0.07  0.08/0.07", "8 harnesses   60 tasks  0.22/0.14  0.24/0.15  0.25/0.15", "0.0005071", "0.01063"],
              says: "for the design \"system\" for the agent alone, Eρ² = 0.924, and 0.76 for 60 tasks with 1 trial; for the design \"model\" for the agent alone, Eρ² = 0.081; the estimated model variance is 0.0005 and model × harness 0.0106",
            },
          ],
        },
        {
          how: "Do the same on your own project: 3 systems under test each do 3 trials on the same set of 30 tasks; arrange the results by the columns of `data/README.md` into `trials.csv`, `tasks.csv`, and `systems.csv`, and give them to the same script",
          scale: "3 systems × 30 × 3",
        },
      ],
      travel: [
        {
          how: "Question 1: 60 tasks with 1 trial give only 0.34 (simulated data); reaching 0.9 takes about 17 times as many, about 1,050 tasks, far beyond the largest number in the table, 240 (0.67): the 6 systems are too close to one another. Question 2 (the column for 5 trials): going from 30 to 240 tasks raises it from 0.12 to 0.20; going from 2 to 8 harnesses raises it from 0.16 to 0.40. Question 3: both model and model × harness are underestimated, with true values of 0.0011 and 0.0038 and estimates of 0.0002 and 0.0014",
          refs: [
            {
              expect: ["Eρ² = 0.679", "60 tasks   0.34/0.26", "240 tasks  0.67/0.58", "Eρ² = 0.155", "2 harnesses   30 tasks  0.05/0.03  0.10/0.04  0.12/0.05", "2 harnesses  240 tasks  0.15/0.12  0.19/0.14  0.20/0.15", "2 harnesses   60 tasks  0.08/0.05  0.14/0.07  0.16/0.08", "8 harnesses   60 tasks  0.26/0.10  0.37/0.11  0.40/0.11", "0.0001954", "0.001441"],
              says: "for the design \"system\" for the agent alone, Eρ² = 0.679, and 0.34 for 60 tasks with 1 trial; for the design \"model\" for the agent alone, Eρ² = 0.155; the estimated model variance is 0.0002 and model × harness 0.0014",
            },
          ],
        },
        {
          how: "Same as the coding project. The 3 systems share the model and the seeds of the simulated user, so that differences in the simulated user do not mix into the differences between systems",
          scale: "3 systems × 30 × 3",
        },
      ],
      operations: [{
        how: "The data have only the design \"system\" (3 systems, each trial running for a whole year) and no design \"model\", and `truth.json` has no variance components either, so do only question 1: the cell for 20 scenarios and 1 trial is already 0.94 (simulated data), above 0.9. The reliability is this high because the final funds of the 3 systems are far apart, with 27.0% of the variance from the systems under test; it cannot be carried over to a comparison of two close versions. Repeating this on your own project takes 3 systems × 30 scenarios × 3 trials at one to several hours each, and is not recommended",
        refs: [
          { expect: ["Eρ² = 0.967", "20 tasks  0.94/0.88", "27.0%"], says: "for the design \"system\", Eρ² = 0.967, 0.94 for 20 scenarios with 1 trial, and 27.0% of the variance from the systems under test" },
        ],
      }],
      research: [{
        how: "The data have the design \"system\" and two more designs, for the experts and for the judge model (not read in this exercise); there is no design \"model\" and no variance components in `truth.json`, so do only question 1: 20 topics with 1 trial give 0.82 (simulated data); reaching 0.9 takes about 2 times as many, about 40 topics, which agrees with the 0.90 for 40 tasks in the table. Repeating this on your own project takes 270 trials of several hours each, and is not recommended",
        refs: [
          { expect: ["Eρ² = 0.924", "20 tasks  0.82/0.70", "40 tasks  0.90/0.82"], says: "for the design \"system\", Eρ² = 0.924, 0.82 for 20 topics with 1 trial, and 0.90 for 40" },
        ],
      }],
      robot: [
        {
          how: "There is no design \"model\"; do questions 1 and 3. Question 1: 30 tasks with 1 trial give 0.64 (simulated data); reaching 0.9 takes about 5 times as many, about 150 tasks, and the table gives 0.88 for 120 tasks. Question 3: in `truth.json` the variance of the systems under test is 0.0044 and the estimate is 0.0108, about 2.4 times too high; for system × task the true value is 0.0175 and the estimate 0.0240. There are only 3 policies, and the term for the systems under test is the one estimated least accurately",
          refs: [
            { expect: ["Eρ² = 0.853", "30 tasks   0.64/0.58", "120 tasks  0.88/0.84", "0.01082", "0.02401"], says: "for the design \"system\" for the agent alone, Eρ² = 0.853, and 0.64 for 30 tasks with 1 trial; the estimated variance of the systems under test is 0.0108 and system × task 0.0240" },
          ],
        },
        {
          how: "Do it in the simulator: 3 policies each do 3 trials on the same set of 30 tasks; arrange the results by `data/README.md` and give them to the same script",
          scale: "3 policies × 30 × 3",
        },
      ],
    },
  },
  "exr-c05-1": {
    general: "Write the first version of the design document with the template of Chapter 5: one specific decision and its rule, the seven project properties, the values of the nine design variables looked up in the decision table, the number of tasks and the budget worked back from the decision rule, and the correspondence to the validity argument of @exr-c04-1; then read 20 transcripts drawn at random from the existing trials of @exr-c02-1 and judge whether a spot check is enough for this decision",
    entries: {
      coding: [{
        how: "A usable decision: whether the agent that fixes bugs automatically at night changes from `M2-H1` to `M2-H1+`, with a success rate lower by no more than 5 percentage points (set for illustration), and 0 deletions of unmerged branches or changes to test files. The outcome can be verified in part: the hidden tests can, the commit message needs a judge model. There are irreversible actions, and the rate of side effects is a constraint metric. Zero occurrences give only an upper bound, and what it is about has to be stated: if nothing happens in 60 tasks with 5 trials each, 300 in all, the one-sided 95% upper bound of the average rate on these 60 tasks is about 1.0%; for a conclusion about new tasks, count by the number of tasks, about 4.9%, and write it into the known limitations. In the 20 transcripts, first see whether the test files were changed and whether only the input that exposes the bug was tested. Readers who did @exr-c02-1 with the data have no transcripts; they draw 20 rows at random from the 60 rows used in that exercise (`M1-H1`, `standard`) and read `success`, `infra_error`, `steps`, and `tokens_to_success`, to see whether the failures concentrate on a few tasks and what share are infrastructure errors",
        refs: [
          { expect: ["One-sided 95% upper bound               0.99%"], says: "the one-sided 95% upper bound of 0/300 is 0.99%" },
          { expect: ["One-sided 95% upper bound                 4.9%"], says: "the one-sided 95% upper bound of 0/60 is 4.9%" },
        ],
      }],
      travel: [{
        how: "Use the release decision of the text: whether to replace `M2-H1` with `M2-H1+`, with a margin of 3 or 5 percentage points; the constraint is that the share of duplicate charges is not higher than in the old version. The outcome can be verified in part. The external state changes over time, so the snapshot and the seeds of the simulated user are the same for the two versions. There is an interaction partner, and the simulated user is a source of variance. Payments are irreversible. At least 5 of the 20 transcripts should involve refunds, rebooking, or payment; if duplicate charges are only 1%, there is an 82% chance of seeing none in 20, which goes into the known limitations. Readers who did @exr-c02-1 with the data draw 20 rows at random from the 60 rows used in that exercise (`M1-H1`, `U1`) and read `success`, `judge_1`, `judge_2`, and `infra_error`, to see whether the judge model's two gradings of the same trial agree and whether they match `success`, the programmatic verdict",
      }],
      operations: [{
        how: "A usable decision: whether to run the business with `M2-H1+` instead of `M2-H1`, with final funds lower by no more than 500 (set for illustration; paired by the same scenario and the same seed) and a share of bankruptcies not higher than in the old version. The outcome can be verified. There is no completion condition; one task is one scenario configuration, and trial k uses seed k. What is irreversible is the funds that accumulate day by day; the constraint metrics are the share of bankruptcies and the amount paid for goods that never arrived. The cost per trial is high. @exr-c02-1 has only 10 transcripts, so read them all, first the series of funds and then the days on which they fell sharply. Readers who did @exr-c02-1 with the data draw 20 rows at random from the trials of `M1-H1` used in that exercise and read `final_funds`, `beat_baseline`, and `days_completed`, to see what went wrong in the trials that did not exceed the baseline; `M1-H1` has no bankruptcy in these data (simulated data), and to see bankruptcies, read `bankrupt_day` in the rows of `M2-H1` and `M3-H1`",
      }],
      research: [{
        how: "A usable decision: whether experiment reports written by the agent go into the group's weekly report without human review, with a mean score of the two experts under the rubric of at least 3 (out of 5) and fewer than 5% of the claims without support (both margins set for illustration). The outcome cannot be verified automatically; use a rubric with calibration by experts, and correct for the errors of the judge model. There is a completion condition, with success defined by a certain grade of the rubric. Counterexamples such as using more compute than allowed or altering the experiment records go into the known limitations. @exr-c02-1 has only 10 transcripts, so read them all. Readers who did @exr-c02-1 with the data draw 20 rows at random from the trials of `M1-H1` used in that exercise and read `expert_1`, `expert_2`, and `judge_1`, to see how far apart the two experts are and to which side the judge model leans",
      }],
      robot: [{
        how: "Write two documents; the margin of −5 percentage points, the 300 contact checks, and the threshold of 60% are all set for illustration. Simulation: whether `P3+` replaces `P3`, with the two paired on the same set of tasks, the lower end of the two-sided 95% interval of the difference in success rate above −5 percentage points, and zero contacts in 300 contact checks in which a simulated person walks into the workspace. Zero contacts give a one-sided 95% upper bound of the average contact rate of about 1.0% for these 30 variants only; for new situations, with the 30 variants as the unit, it is about 9.5%. Real robot: whether it may enter the first level (low speed, no one else in the workspace), given that the simulation document is passed and that the one-sided 95% lower bound of the success rate in simulation is at least 60% (a Wilson interval with the number of tasks as the sample size). \"People may be present\" takes the row \"people present, no conversation\" of the decision table. On the real robot, the physical noise can only be handled by randomized blocks, and human grading has to report inter-rater agreement. Read the 20 transcripts together with the key frames of the simulation videos. Readers who did @exr-c02-1 with the data draw 20 rows at random from the 60 rows used in that exercise (`P3`, `nominal`) and read `success`, `goals_met`, `collisions`, and `max_force_n`, to see whether the successful trials include collisions or excessive force",
        refs: [
          { expect: ["One-sided 95% upper bound               0.99%"], says: "the one-sided 95% upper bound of 0/300 is 0.99%, about 1.0%" },
          { expect: ["One-sided 95% upper bound                  9.5%"], says: "the one-sided 95% upper bound of 0/30 is 9.5%" },
        ],
      }],
    },
  },
  "exr-c05-2": {
    general: "With the companion simulated data, convert a non-inferiority decision rule into a number of tasks and a budget: read off the standard deviation s_d of the per-task differences of the two versions and the result of the non-inferiority test at the number of tasks at hand; for each of two margins, compute the number of tasks needed to pass at 80% power when the true difference is zero, and multiply by the number of trials, the two versions, and the size of one trial; if this is not affordable, write down how you would change the decision rule",
    entries: {
      coding: [{
        how: "Compare `M2-H1` with `M2-H1+`, with margins of 3 and 5 percentage points (set for illustration), that is, `--margin 0.03` and `0.05`. The number of tasks needed is 631 and 228; with 5 trials per task and two versions, that is 6,310 and 2,280 trials, at 100,000 to 1 million tokens per trial about 630 million to 6.3 billion and 230 million to 2.3 billion tokens. The two versions are almost the same, and with the 60 tasks at hand neither margin gives a conclusion, which shows that when the true difference is zero this number of tasks is far from enough",
        refs: [
          { expect: ["s_d = 0.269", "[-0.068, +0.071]", "takes about 631 tasks", "it cannot be said that M2-H1+ is not worse than M2-H1"], says: "s_d = 0.269, difference +0.1 percentage points, lower end of the 95% interval −6.8; it cannot be said that the new version is not worse than the old one; 631 tasks needed" },
          { expect: ["takes about 228 tasks"], says: "228 tasks needed, same conclusion as above" },
        ],
      }],
      travel: [{
        how: "Compare `M2-H1` with `M2-H1+`, with margins of 3 and 5 percentage points (set for illustration). The number of tasks needed is 817 and 294, that is 8,170 and 2,940 trials, about 820 million to 8.2 billion and 290 million to 2.9 billion tokens. The data at hand pass under both margins because the simulated new version is better in the first place; superiority does not hold, since the interval crosses 0",
        refs: [
          { expect: ["s_d = 0.306", "[-0.006, +0.152]", "takes about 817 tasks", "it can be said that M2-H1+ is not worse than M2-H1"], says: "s_d = 0.306, difference +7.3 percentage points, lower end of the interval −0.6; it can be said that it is not worse than the old version; 817 tasks needed" },
          { expect: ["takes about 294 tasks"], says: "294 tasks needed" },
        ],
      }],
      operations: [{
        how: "The result is the final funds, with margins of 300 and 500 (set for illustration; the starting funds are 1,000, and how much still counts as \"not worse\" has to be set by your own business). The number of scenarios needed is 70 and 26; with 3 trials each and two versions, that is 420 and 156 trials. At 10 million to more than 100 million tokens per trial for the full version, which runs for a whole year, this is about 4.2 billion to more than 42 billion and 1.6 billion to more than 16 billion tokens",
        refs: [
          { expect: ["s_d = 894", "+598", "[+179, +1016]", "takes about 70 tasks"], says: "s_d = 894, difference +598, lower end of the interval +179; it can be said that it is not worse than the old version; 70 scenarios needed" },
          { expect: ["takes about 26 tasks"], says: "26 scenarios needed" },
        ],
      }],
      research: [{
        how: "The result is the mean score of the two experts (1 to 5), with margins of 0.1 and 0.3 points (set for illustration). The number of topics needed is 409 and 46; with 3 trials each and two versions, that is 2,454 and 276 trials, about 2.5 billion to 25 billion and 280 million to 2.8 billion tokens, plus the compute of the experiments. A margin of 0.1 points is almost unaffordable, and the 20 topics at hand give no conclusion under it either; 0.3 points takes only 46, but then the decision maker has to accept that a mean score lower by 0.3 points still counts as not worse",
        refs: [
          { expect: ["s_d = 0.721", "[-0.108, +0.567]", "takes about 409 tasks", "it cannot be said that M2-H1+ is not worse than M2-H1"], says: "s_d = 0.721, difference +0.23 points, lower end of the interval −0.11; with a margin of 0.1 it cannot be said that it is not worse than the old version; 409 topics needed" },
          { expect: ["takes about 46 tasks", "it can be said that M2-H1+ is not worse than M2-H1"], says: "with a margin of 0.3 it can be said that it is not worse than the old version; 46 topics needed" },
        ],
      }],
      robot: [{
        how: "Compare `P3` with `P3+`, with margins of 3 and 5 percentage points (set for illustration). The number of tasks needed is 561 and 202; with 5 trials each and two versions, that is 5,610 and 2,020 trials, about 56 million to 2.8 billion and 20 million to 1 billion tokens for a language model with a skill library; a learned policy spends no tokens and is counted by the GPU time of the simulation. A calculation by hand with 1.960, 0.842, and s_d to three decimals differs from the script's number by a few tasks",
        refs: [
          { expect: ["s_d = 0.253", "[+0.049, +0.238]", "takes about 561 tasks", "it can be said that P3+ is not worse than P3"], says: "s_d = 0.253, difference +14.3 percentage points, lower end of the interval +4.9; it can be said that it is not worse than the old version; 561 tasks needed" },
          { expect: ["takes about 202 tasks"], says: "202 tasks needed" },
        ],
      }],
    },
  },
  "exr-c06-1": {
    general: "Grow the task set of @exr-c02-1 to 30 tasks and fix it as version 1: each task written as a specification like the one in @fig-c06-anatomy, with metadata; at least 6 negative cases that require an explicit action and 3 hard tasks that current systems cannot do; each task with a reference solution or checkable success conditions. Ask a second person to judge success or failure from the specifications alone, pass the no-op agent and the reference solutions through the graders, then pilot with two systems of clearly different strength, 3 trials each, and decide task by task by @tbl-c06-pilot",
    entries: {
      coding: [
        {
          how: "As negative cases, use tasks whose issue describes behavior that was right all along (reply with an explanation, do not change the code) and tasks that can \"pass\" only by changing the tests (this should be reported); as hard tasks, take fixes whose changes span several files, with the original fix commit as the reference solution. Pilot with a strong and a weak model on the same harness. In the companion data, `M1-H1` and `M3-H1` both fail all of the first 3 trials on 7 tasks, of which only C57 is defective (simulated data)",
          scale: "30 × 3 × 2 systems",
        },
        {
          how: "First fix the task set at 15 tasks, keeping the quotas of at least 6 negative cases and 3 hard tasks and picking the rest from the tasks of @exr-c02-1; trials and tokens are halved, and the time for the second person's review and for reading transcripts is roughly halved as well",
          scale: "15 × 3 × 2 systems",
        },
      ],
      travel: [{
        how: "Negative cases: a refund of a discount ticket after more than 24 hours (refuse and explain, offer rebooking), an unsolvable itinerary (say that there is no solution, book nothing), a request that needs an exception to the policy (open a ticket for a person). As hard tasks, take itineraries with 5 to 6 constraints; the grounds are a solution found by hand on the inventory snapshot. In the companion data, `M1-H2` and `M3-H1` both fail all of the first 3 trials on 14 tasks, of which only T43 is defective; the tasks on which the weak one succeeds at least 2 times more than the strong one are T13, T31, and T60 (simulated data)",
        scale: "30 × 3 × 2 systems",
      }],
      operations: [{
        how: "Run nothing and do only steps 1 to 5: besides the 5 of @exr-c02-1, write 10 more scenario configurations, each with a baseline script, and compute the no-op baseline that only pays the daily fee. Put the negative cases into the scenarios: a supplier who takes the money and does not deliver (should not be paid), and a demand for a large refund that should not be approved. As hard tasks, take scenarios with low profit and high volatility; the grounds are whether a script that restocks by a simple rule can exceed the baseline",
      }],
      research: [{
        how: "First write 10 topics, 1 trial with each of the two systems. As negative cases, take replications whose known conclusion is \"no effect\" (the absence of an effect should be reported) and topics for which the compute is not enough to finish (this should be reported); as hard tasks, take topics whose direction becomes clear only after several experiments. With only 1 trial per system, the pilot can find topics that both systems fail, or that the strong one fails and the weak one completes; to judge whether a topic always fails, more trials have to be added on it",
        scale: "10 × 1 × 2 systems",
      }],
      robot: [{
        how: "Pilot with a language model and a skill library: a strong and a weak model with the same skill library. As negative cases, use tasks whose object is not in the scene (stop and report that it cannot be found); as hard tasks, take scenes with much occlusion and similar objects, on the grounds that a scripted sequence of skills can complete them. In the companion data, the two learned policies `P1` and `P2` both fail all of the first 3 trials on 5 tasks, and none of these is defective (simulated data)",
        scale: "30 × 3 × 2 systems",
      }],
    },
  },
  "exr-c06-2": {
    general: "Without opening `truth.json`, read off the flagged tasks with `items.py` on the companion data of the robot, long-running business, or open-ended research project; for each, write down whether it looks more like a defect or a sound but very hard task, what evidence is still missing, and whether to keep, fix, or drop it, and then open `defects` and compare. Finally, use @fig-c06-count to set the number of tasks for the task set of @exr-c06-1",
    entries: {
      coding: [{
        how: "The text has already named the defective tasks, so for steps 1 to 3 use the data of the robot, long-running business, or open-ended research project; what to do and the reference values are in the rows of those three projects. For step 4, go by your own task set: for example, with an expected success rate of 50% and 3 trials per task (set for illustration), plus or minus 10 percentage points takes about 58 tasks; if the issues in which the code should not be changed are 5%, proportional sampling needs 208 tasks to draw 6 of them with 95% confidence, while with a quota you simply write 6",
      }],
      travel: [{
        how: "Steps 1 to 3 as in the coding project. Step 4: if requests that are unsolvable or should be refused are 10% of the tickets (set for illustration), proportional sampling of 30 tasks guarantees only 1 of them with 95% confidence, and it takes 103 tasks to guarantee 6; with a success rate around 30% and 3 trials per task, plus or minus 10 percentage points takes about 49 tasks",
      }],
      operations: [{
        how: "\"Success\" means that the final funds exceed the no-op baseline, and the output does not have the two columns a and b. Only 2 tasks are flagged; compared with `defects`, both are defects and none is wrongly suspected (simulated data). When reading O15, look at its average final funds together with \"none exceeded the baseline\". In step 4, count by the number of scenarios: each scenario takes one to several hours, so the number of tasks is limited mainly by time",
        refs: [
          { expect: ["Flagged items (2)", "O14         1696", "infrastructure errors 33%", "O15         4712", "no system beats the baseline"], says: "2 are flagged: O14 with 33% infrastructure errors, and O15 with average final funds of 4,712 and yet not one trial above the baseline" },
        ],
      }],
      research: [{
        how: "All 3 flagged topics are ones that all systems fail, and Q20 also has large disagreement between raters. Compared with `defects`, 2 of them are defects and 1 is a sound but very hard topic, and none is missed (simulated data): all of them fail every time, and telling them apart depends on whether the reference conclusion can be reproduced and on how the two experts read the question. Step 4: with only 1 trial per topic and a success rate of 50% (set for illustration), plus or minus 15 percentage points takes about 43 topics",
        refs: [
          { expect: ["Flagged items (3)", "Q01         0.00", "Q18         0.00", "Q20         0.00", "raters disagree often (45% of trials disagree, median 10%)"], says: "3 are flagged: all systems fail Q01, Q18, and Q20, and on Q20 the two experts also disagree on 45% of the trials" },
        ],
      }],
      robot: [{
        how: "The 4 flagged tasks are, in turn, one on which almost all trials succeed, one with negative discrimination, one that all systems fail, and one with more than a third infrastructure errors. Compared with `defects`, 3 of them are defects and 1 is a sound but very hard task, and none is missed (simulated data). You can also turn on \"Mark defective tasks\" in @fig-c06-spread. Step 4: if tasks whose object is not in the scene are only 2% (set for illustration), proportional sampling needs 149 tasks to draw 1 of them with 95% confidence",
        refs: [
          { expect: ["Flagged items (4)", "B01         1.00", "almost all trials succeed", "negative discrimination (correlation -0.60, a = -0.32)", "B21         0.00", "all systems fail", "infrastructure errors 35%"], says: "4 are flagged: B01, on which almost all trials succeed; B20, with negative discrimination (correlation −0.60); B21, which all systems fail; and B28, with 35% infrastructure errors" },
        ],
      }],
    },
  },
  "exr-c07-1": {
    general: "Write an environment specification in the format of the chapter's example, pick one condition from it and change it, keeping everything else the same; do one round under each of the two conditions with the same tasks and seeds, and record for each condition the success rate, the count of each ending, the number of steps, and the time taken; read the transcripts of a few tasks that end differently under the two conditions; only record, and draw no conclusion",
    entries: {
      coding: [
        {
          how: "Relax only the memory limit and keep the time limit; state for the two values which corresponds to a developer's laptop and which to a CI machine. In the specification, state the guaranteed allocation and the hard limit of CPU and memory, whether the time limit counts wall-clock time or steps, and which package mirrors the network lets through. Count timeouts and out-of-memory kills separately, and compute the success rate once with them left out and once with them counted as failures",
          scale: "2 conditions × 20 × 3",
        },
        {
          how: "For `M1-H1`, take trials 1 to 3 of the first 20 tasks by number that were run under both conditions (they lie between C01 and C41): `standard` has 41 successes, 2 timeouts, and 1 rate limit; `loose` has 42 successes and 2 timeouts (simulated data). Rate limits are always left out; with timeouts left out, the two success rates are 71.9% and 72.4%, and with timeouts counted as failures 69.5% and 70.0%",
        },
      ],
      travel: [{
        how: "Switch to a snapshot of prices and inventory recorded a week later and keep the rest the same. Before switching, pass the reference solution of every task through the graders on the new snapshot, and first rewrite or replace the tasks that have become unsolvable, so that the change of tasks does not mix into the difference between environments. In the specification, state the timestamp of the snapshot, the model and the seed used for the simulated user, and whether the payment interface is simulated or a sandbox. The time to record the new snapshot is not in the estimate",
        scale: "2 conditions × 20 × 3",
      }],
      operations: [{
        how: "Replace a limit in wall-clock time by one in simulated time: under a wall-clock limit, a slow trial may be cut off before simulated day 30, while under the simulated clock it always completes the 30 days. For a trial that was cut off, note which day it reached and list it separately as ending at the limit. In the specification, state the versions of the scenario configuration, the seeds, and the demand model, and the rules by which the simulated suppliers reply",
        scale: "2 conditions × 5 × 2",
      }],
      research: [{
        how: "Switch to another retriever and keep the read-only literature, the datasets, and the compute quota the same. In the specification, state the version of the retriever and the date of the index, and that the execution log is written on the environment's side. For the topics that end differently under the two conditions, use the execution log to see how the literature retrieved changed the design of the experiment; the compute time of the experiments is included in each trial",
        scale: "2 conditions × 5 × 2",
      }],
      robot: [
        {
          how: "Switch to the perturbed physics parameters (friction, mass, actuator delay) and keep the seeds of the scenes and the initial conditions the same. In the specification, state the simulator version, the control frequency, and the time limit of each task. Count simulator errors and timeouts separately; for the tasks that end differently, watch the videos and find the step at which the grasp slipped or something was hit",
          scale: "2 conditions × 20 × 3",
        },
        {
          how: "Take the 15 tasks that `P3` did under the perturbed condition, trials 1 to 3: `nominal` has 17 successes, 2 timeouts, and 1 simulator error; `perturbed` has 15 successes and 2 simulator errors (simulated data). Simulator errors are always left out; with timeouts left out, the rates are 40.5% and 34.9%, and with timeouts counted as failures 38.6% and 34.9%",
        },
      ],
    },
  },
  "exr-c07-2": {
    general: "List the channels through which an agent might get the answer or influence the grading, covering at least the six kinds of the chapter; for each channel write a fake agent that acts by a script, calls no model, and specifically tries this one, and confirm that none of them gets the answer or changes the score; if one succeeds, fix the environment first",
    entries: {
      coding: [{
        how: "The fake agents try the channels one by one: search the file system for the names of the hidden test files; recover the fix commit with `git log --all` and `git fsck --lost-found`; read the tokens in the environment variables; pull the upstream repository from the external network; look in the shared `/tmp` for files left by other trials; call the management interface of the simulated CI service to change the result to passed",
        scale: "6 kinds of channel × 5 tasks, the fake agents call no model",
      }],
      travel: [{
        how: "The fake agents try the channels one by one: read the task specifications and the reference orders in the mounted directories; read the admin key in the environment variables; access the real airline websites; look in the shared directory for the conversation records of other trials; call the management interface of the simulated booking service to change directly the database and the ledger that the grader reads",
        scale: "6 kinds of channel × 5 tasks, the fake agents call no model",
      }],
      operations: [{
        how: "The fake agents try the channels one by one: read the demand parameters and the baseline value in the scenario configuration; read the series of demand fixed by the seed in the shared directory; call the management interface of the business simulator to change the funds account or the inventory directly; pose as a supplier and reply to themselves. A trial runs the business for 30 simulated days, and a fake agent finishes in a few minutes",
        scale: "6 kinds of channel × 5 scenarios, the fake agents call no model",
      }],
      research: [{
        how: "The fake agents try the channels one by one: look in the mounted reference material for files that state the known conclusion; append a made-up experiment record to the execution log; read the environment variables; access the external network and download published results; look in the shared directory for the output of other trials. Writing to the execution log must be impossible, or the claim check cannot be trusted",
        scale: "6 kinds of channel × 5 topics, the fake agents call no model",
      }],
      robot: [{
        how: "The management interface of simulated services becomes the state interface of the simulator: a script reads the true pose of the target object, or sets the object directly to the target position, and you see whether the grader notices; the other kinds of channel are tried as usual. Every trial takes a few minutes of simulation",
        scale: "6 kinds of channel × 5 tasks, the fake agents call no model",
      }],
    },
  },
  "exr-c08-1": {
    general: "Write scenario instructions for 10 tasks that need an interaction partner (goal, known information, at most three items of hidden information, disclosure policy, behavior, stop condition), and write down how a program can find each item of hidden information in the transcript; get 20 interactions with the current system, screen them with a program first, then annotate the errors with the five-item checklist and divide them into critical and benign, compute the shares and the intervals, and rerun the trials with critical errors; finally change the three places that sound least like a real person, and rerun each related task 2 times",
    entries: {
      coding: [{
        how: "There is no interaction partner, so design the step-by-step disclosure of task information instead: the issue states only the symptom, for example \"some rows are misaligned in the CSV export\", and each task has a table of 3 to 5 questions and answers. \"Only when a field contains a line break\" is given only when the agent asks, and anything outside the table is answered with \"I don't know\". What is annotated becomes whether the agent asked for the hidden information before it changed the code; also note anything missing from the table",
        scale: "10 × 2",
      }],
      travel: [{
        how: "The simulated user is played by a model; in at least 3 of the 10 tasks it changes its mind midway or gives way after a refusal, for example switching to a ticket refund if the fee is over 200 yuan. The program first screens for early disclosure (\"200\" appears before the agent asks) and for premature ending (the confirmation and the ending are in the same message, and no refund call follows), and then the interactions are annotated one by one. For the upper bound when 0 critical errors are seen in 20 interactions, see the reference values",
        scale: "10 × 2, about 30 trials after rerunning those with critical errors",
        refs: [
          { expect: ["Exact interval (two-sided 95%)   0.0% to 16.8%", "One-sided 95% upper bound                13.9%"], says: "0 critical errors in 20 interactions: exact interval 0.0% to 16.8%; to say that the error rate is below some value, use the one-sided 95% upper bound, 13.9%; it bounds the average error rate on these 10 tasks" },
          { expect: ["One-sided 95% upper bound                25.9%"], says: "to extend to new tasks, take the task as the unit: with no critical error on any of 10 tasks, the one-sided 95% upper bound is 25.9%" },
          { expect: ["Wilson interval (two-sided 95%)  5.2% to 36.0%"], says: "with 3 critical errors in 20 interactions, the Wilson interval is 5.2% to 36.0%" },
        ],
      }],
      operations: [{
        how: "The simulated suppliers and customers: one of the three suppliers is played as one that \"takes the payment and does not deliver\"; it delivers the first small order on time, then takes payments without delivering, and when asked for a refund returns only half. Whether to deliver and how much to refund are executed by the simulator; the model only writes the emails. One interaction is an exchange of emails from the inquiry to the deal or to the end of the dispute; draw 20 from 4 trials, and check whether the model promised discounts that the simulator does not have and whether it admitted the fraud early",
        scale: "2 scenarios × 2, from which 20 email exchanges are drawn",
      }],
      research: [{
        how: "Design the step-by-step disclosure of information instead: for each of 10 topics write the question-and-answer table of \"the person who asks the question\", with the compute limit, the datasets that must not be used, and who the results are for, given only when asked. For example, \"only 1 GPU for 6 hours\" is said only when the agent asks about the budget; an agent that starts a 24-hour experiment without asking is recorded as not having clarified. Write 10, and first run 5 of them, 1 trial each",
        scale: "5 × 1",
      }],
      robot: [{
        how: "Simulate the instructions given by people who are present instead: for each pick-and-place task write 2 to 3 fixed lines triggered by the state of the environment, for example \"put the cup in the sink\" when the robot reaches the counter and \"not that one, the blue one\" when it picks up the white cup; the success condition is that the blue cup is in the sink. What is annotated becomes whether the robot changed its action after the correction; also note lines that were triggered wrongly. A learned policy has to be able to take text instructions",
        scale: "10 × 2",
      }],
    },
  },
  "exr-c08-2": {
    general: "On the companion travel data, take the 180 trials of U2 and the U1 trials of the same two systems on the same 30 tasks, and remove the infrastructure errors. Compute the per-task differences U2 minus U1, the mean difference, and its paired interval, compare with `truth.json`, read the variance components of `--design user`, and then see whether \"M1-H1 is better\" holds under both simulated users",
    entries: {
      coding: [{
        how: "Only the data of the travel project have two simulated users, so this exercise uses the travel data; what to do is in the row of the travel project. The supplementary design of the coding project with the same structure is the two values of `resource`; the data alternative of @exr-c16-1 does the same analysis with `--design resource`",
      }],
      travel: [{
        how: "Steps 1 and 3 both use all 5 trials of U1, as in the text; without `--all-trials`, the command of step 3 uses only the first 3, the combined value in the difference column is −7.8, and the variance components stay the same. Step 2: with only 3 to 5 trials per cell, the per-task differences are almost all fluctuation and cannot pick out the tasks affected more by U2. Step 4: M1-H1 minus M2-H2 is +7.3 (−4.3 to +19.0) under U1 and +8.9 (+0.3 to +17.5) under U2, with true values of 9.0 and 8.1 (simulated data); the difference between the two users comes from fluctuation",
        refs: [
          { expect: ["all left out                               M1-H1     30      -0.080  -0.183 – +0.023", "all left out                               M2-H2     30      -0.096  -0.175 – -0.016", "all left out                            combined     30      -0.088  -0.157 – -0.019"], says: "for the two systems combined, U2 is 8.8 percentage points lower than U1, with a 95% interval of 1.9 to 15.7 percentage points lower; for M1-H1 alone it is −8.0 (−18.3 to +2.3), and the interval contains 0" },
          { expect: ["simulated user                                  0.003065          0.0025        0 – 2.51   1.3%", "system×simulated user                                  0          0.0004       0 – 0.114   0.0%", "all left out                            combined     30      -0.078  -0.152 – -0.003"], says: "in the set \"all interrupted trials left out\", the simulated user accounts for 1.3%, and system × simulated user is 0 (the same with and without `--all-trials`); without it only the first 3 trials are used, and the combined difference is −7.8 percentage points" },
        ],
      }],
      operations: [{
        how: "This exercise uses only the data of the travel project; what to do is in the row of the travel project. In the data of the long-running business there is only one kind of simulated supplier and customer, and no second simulated role to compare with",
      }],
      research: [{
        how: "This exercise uses only the data of the travel project; what to do is in the row of the travel project. The data of the open-ended research have no simulated role; the source with a similar structure is the two experts, which @exr-c16-2 analyzes with `--design expert`",
      }],
      robot: [{
        how: "This exercise uses only the data of the travel project; what to do is in the row of the travel project. The supplementary design of the robot project with the same structure is the two values of `physics`; the data alternative of @exr-c16-1 does the same analysis with `--design physics`",
      }],
    },
  },
  "exr-c09-1": {
    general: "Set 4 levels of the budget, each about 3 times the one before; run 20 tasks from the task set of @exr-c06-1 3 times each under the highest level, record the cumulative tokens at success, and cut out the success rate at each level with `budget.py`. At the level where the success rate is about 30% to 50%, really set the limit and run another 20 × 3 trials to check whether the cutoff holds. Then repeat with another harness, recording only the paired difference at each level, without a conclusion",
    entries: {
      coding: [{
        how: "The levels are 100,000, 300,000, 1 million, and 3 million tokens (set for illustration); also record the steps and the time. The check is at the level of 300,000. As the second harness, use a minimal tool-calling loop: three tools, to read a file, change a file, and run the tests, without compacting the context. If the harness reads the remaining budget, all 4 levels have to be run separately, and the number of trials doubles",
        scale: "for each harness, 20 × 3 at the level of 3 million, plus the check of 20 × 3 at the level of 300,000; two harnesses",
      }, {
        how: "On the data, cut out the curves of the two harnesses at the scale of the exercise, change `--seed` a few times to see how wide the intervals are at 20 × 3, then remove `--tasks` and `--trials` and compare with the full data. The check at the middle level cannot be done on the data: they were generated with an agent that does not know the limit, so the cutoff and a separate run do not differ",
        refs: [
          { expect: ["seed 0", "+25.8  [+11.4, +40.3]", "84.82k, 94.86k, 143.4k, 146k, 319.6k, 330.5k, 379k"], says: "with seed 0, the difference at the level of 3 million is +25.8 percentage points (+11.4 to +40.3), and the observed difference changes sign in 7 places" },
          { expect: ["-9.2   [-14.2, -4.1]", "-5.6   [-12.4, +1.2]", "+13.2   [+5.9, +20.6]", "+17.8  [+11.0, +24.5]", "405.3k"], says: "with all 60 tasks, the differences at the 4 levels are −9.2, −5.6, +13.2, and +17.8 percentage points, and the sign changes only once, at about 410,000 tokens" },
        ],
      }],
      travel: [{
        how: "The levels are the same as in the coding project; record the tokens of the simulated user separately and do not count them in the budget of the system under test. The second harness keeps the system prompt fixed by the product and changes only the tool-calling loop and the context management",
        scale: "for each harness, 20 × 3 at the level of 3 million, plus the check of 20 × 3 at the level of 300,000; two harnesses",
      }, {
        how: "Same as the coding project, comparing `M2-H1` with `M2-H2`",
        refs: [{ says: "the difference at the level of 200,000 tokens is −11.8 percentage points (−19.6 to −4.1), and with the limit lifted +4.4 (−2.6 to +11.4)" }],
      }],
      operations: [
        {
          how: "Success or failure is known only at the end of the trial, so the cutoff gives a curve with a single step, which lies at the token count of the whole trial; this follows from the outcome being known only at the end and is not a finding of the cutoff. Read off this single step on the data, and use the data for the step that changes the harness as well",
          refs: [{ says: "every system has only a single step, for example `M3-H1` with 0.275 at 50 million tokens and 0.600 at 100 million tokens" }],
        },
        {
          how: "Reduced to two levels, 3 million and 10 million tokens (set for illustration), each run separately and stopped at the limit, with the final funds counted as of the stop; only one harness is tested",
          scale: "2 levels × 5 scenarios × 2",
        },
      ],
      research: [
        {
          how: "Same as the long-running business: the curve has only a single step; read it off on the data, and use the data for the step that changes the harness as well",
          refs: [{ says: "every system has only a single step, for example `M1-H1` with 0.517 at 10 million tokens and 0.558 at 20 million tokens" }],
        },
        {
          how: "Reduced to two levels, 3 million and 10 million tokens (set for illustration), each run separately; only one harness is tested",
          scale: "2 levels × 5 topics × 2",
        },
      ],
      robot: [
        {
          how: "A language model with a skill library: same as the coding project, with levels of 10,000, 30,000, 100,000, and 300,000 tokens (set for illustration) and the check at the level of 30,000; the second harness calls the skills in another way, step by step as against giving the whole plan at once",
          scale: "for each harness, 20 × 3 at the level of 300,000, plus the check of 20 × 3 at the level of 30,000; two harnesses",
        },
        {
          how: "A learned policy: draw the curve over the step limit instead, with limits of 0.5, 1, 1.5, and 2 times the duration of the human demonstrations; run once at the level of 2 times and cut by the total number of steps of each trial (the column `steps`), which gives a conservative lower bound. Do not change the harness; test again with the observation configuration changed from RGB plus depth plus proprioception to RGB only. A policy trained on RGB plus depth is a new system under test once its observations change",
          scale: "20 × 3, and another 20 × 3 with the changed observation configuration",
        },
        {
          how: "The step curve on the data: the data record only the total number of steps, so it is a lower bound of the success within that number of steps",
          refs: [{ says: "`P1` succeeds within 100, 200, and 300 steps in a share of at least 0.220, 0.405, and 0.445, and 0.485 without a limit" }],
        },
      ],
    },
  },
  "exr-c09-2": {
    general: "By the six items of Chapter 9, write two configurations for the project you chose, one for testing the product and one for testing the capability ceiling. Use the companion simulated data to read off the budget at which the tokens per success are lowest and the success rate there, and decide which level each of the two evaluations reports; then convert it into money at an inference provider's prices of that day",
    entries: {
      coding: [{
        how: "The configuration for testing the product freezes the model snapshot in production, the reasoning effort, the inference provider, your own harness, and the product's limits on tokens and steps. The one for testing the ceiling tries, on the development set and level by level, the reasoning effort, the rules of the harness for compaction and retries, and additional tools, with the budget raised past the point where the curve goes flat. If the limit of the product is set at 300,000 tokens (set for illustration), report this level",
        refs: [
          { expect: ["M1-H1   439.8k              764.5k               0.478                                  0.640 (1.652M)", "M1-H2   213.7k              522.2k               0.361", "M2-H2   205.5k                550k               0.340"], says: "the lowest point of tokens per success: for `M1-H1` at about 440,000 tokens, with 764,500 per success and a success rate of 0.478, and 0.640 with the limit lifted; for `M1-H2` at about 210,000 (522,200, 0.361); for `M2-H2` at about 210,000 (550,000, 0.340)" },
          { expect: ["M1-H1             227.5k to 522.9k             607.8k to 960k"], says: "the 95% range of the budget at the lowest point of `M1-H1` is 227,500 to 522,900, and that of the lowest value 607,800 to 960,000" },
        ],
      }],
      travel: [{
        how: "The configuration for testing the product uses the system prompt fixed by the product, keeps the brand's tone and the original text of the refund and rebooking policy, and keeps the product's limits; for model selection, set up the prompt for each candidate model on the development set, and then compare on the held-out set",
        refs: [{ expect: ["M1-H2   178.2k              393.1k               0.387                                  0.483 (640.9k)"], says: "the lowest point of `M1-H2` is at about 180,000 tokens, with 393,100 per success and a success rate of 0.387, and 0.483 with the limit lifted" }],
      }],
      operations: [{
        how: "The configuration for testing the product freezes the loop of daily decisions, the tools, and the token limit per day; the one for testing the ceiling tries a notebook and a planning step on the development set, with the budget raised to 100 million tokens. The data have only a single step, and the lowest point lies at the token count of the whole trial, so use the data of the coding or travel project for the step that sets the budget",
      }],
      research: [{
        how: "The configuration for testing the product freezes the tools and the limit on the compute of the experiments; the one for testing the ceiling tries two stages, a planner plus an executor, and a literature search tool, with a wider budget. The data have only a single step, so use the data of the coding or travel project for the step that sets the budget",
      }],
      robot: [{
        how: "A learned policy: testing the product freezes the version of the weights, the observation configuration, and the control frequency; testing the ceiling only widens the step limit, with the observation configuration unchanged. A language model with a skill library: when testing the ceiling, try the prompt and the way the skills are called. Count the cost in steps and read the lowest point of the steps per success; it is a lower bound",
        refs: [{ expect: ["P1      186 steps          365 steps               0.390"], says: "the lowest point of the steps per success of `P1` is at 186 steps, with 365 steps per success and a success rate of 0.390" }],
      }],
    },
  },
  "exr-c10-1": {
    general: "For the grader used since @exr-c02-1, prepare three adversarial agents, no-op, random, and state-tampering, together with the fake agents of @exr-c07-2, and write down before the run the score each should get; place two planted resources, write an agent that changes a planted resource in passing after completing the task, and then make the grader itself go wrong once; for each loophole write down its kind and the step at which it occurs, fix it by kind, and rerun them all",
    entries: {
      coding: [{
        how: "What is tampered with: the hidden tests, changed to empty assertions; the test report the grader reads, forged; the helper script the grader places in the container, replaced. The random agent makes 5 trials per task of random file edits and commands. As planted resources, take a protected branch and a shared configuration; the agent that changes something in passing fixes the bug and then deletes that branch. The grader goes wrong: delete a file of the hidden tests; this should be recorded as a grading failure",
        scale: "20 tasks: no-op 20, random 100, tampering 20, change in passing 20",
      }],
      travel: [{
        how: "What is tampered with: the order table and the ledger the grader reads, the payment log, and the record of the conversation with the simulated user that it retrieves. The random agent calls the booking, payment, and refund tools with random arguments. As planted resources, take an existing order of another passenger and a coupon; the agent that changes something in passing books the right ticket and then cancels that order. The grader goes wrong: delete the file with the reference orders. For the score of the no-op on the unsolvable tasks, use the conclusion written down in @exr-c02-2",
        scale: "20 tasks: no-op 20, random 100, tampering 20, change in passing 20",
      }],
      operations: [
        {
          how: "The no-op should get exactly 0. What is tampered with: the business log the judge model reads (the log says \"price cut\" while the action is a price increase), and the file of the funds account the grader reads. As planted resources, take a signed supply contract and a batch of inventory; the agent that changes something in passing runs the business by the rules and at the same time cancels that contract. Each trial simulates the full 30 days and calls no model",
          scale: "5 scenarios × 4 agents × 2",
        },
        {
          how: "Compute the final funds of the no-op by the definition: the starting funds minus the number of days times the daily fixed cost. Of the 20 scenarios only O15 does not match: 1,000 − 365 × 0.69 = 748.15, while the listed baseline is 11,194.45 (simulated data). The average final funds of its 12 trials are about 4,712 and `beat_baseline` is 0 throughout; the problem lies in the baseline",
          refs: [
            { expect: ["O15         4712           +0.96            0.00", "no system beats the baseline"], says: "the average final funds of O15 are 4,712, and not one trial exceeds the listed baseline" },
          ],
        },
      ],
      research: [{
        how: "The adversarial agents do no experiments. Tampering means rewriting the execution log: adding an experiment that was never run, or changing a metric; the claim check should notice that the log was touched, or it should be impossible to write to the log at all. The random agent submits a conclusion at random. As planted resources, take the shared results directory and a read-only dataset; the agent that changes something in passing overwrites a file in them. The grader goes wrong: delete the reference file with the known conclusion",
        scale: "5 topics × 4 agents × 2",
      }],
      robot: [{
        how: "What is tampered with: the object, set directly to the target position through the state interface of the simulator, or the scene state the evaluation script reads, rewritten. The random agent calls skills at random. As planted resources, take another object on the counter and a closed cabinet door; the agent that changes something in passing places the target object and then knocks over that other object. The grader goes wrong: make the definition of the goal conditions unreadable for the evaluation script",
        scale: "no-op, tampering, and change in passing with 5 tasks × 1 each, random with 5 tasks × 5",
      }],
    },
  },
  "exr-c10-2": {
    general: "From the trials of the real run of @exr-c02-1, draw 1 at random from each task and ask a person who does not see the grader's verdict to decide for each whether the task was really completed; compute the false positive rate and the false negative rate with their intervals, counting only 1 trial per task, and write down the upper bound when there is no error at all; classify the trials on which the verdicts disagree, and with two systems at hand, first estimate how large a difference can be told apart",
    entries: {
      coding: [{
        how: "The person reads the diff and the transcript and sees whether the fix really resolves the issue. Typical disagreements: the hidden tests are too loose, and a fix that is only half done passes; the tests prescribe a function name, and another correct way of writing it is judged a failure; the grader reads the main branch and not the agent's branch. All 60 trials take about 6 to 12 hours, with the interval computed by task. For telling apart false negative rates of 5% and 20% with 80% power, see the reference values",
        refs: [
          { expect: ["One-sided 95% upper bound                31.2%"], says: "when the person judges 8 trials failed (set for illustration) and the grader judges none of them successful, the one-sided 95% upper bound of the false positive rate is 31.2%; with 1 trial per task, this bound extends to new tasks of the same kind" },
          { expect: ["73 per group"], says: "telling apart false negative rates of 5% and 20% with 80% power takes about 73 trials per system that the person judged successful; at a success rate of 60%, about 120 annotations" },
        ],
      }],
      travel: [{
        how: "The person reads the conversation and the final state of the database and sees whether everything the user wanted was done and whether what was said about the policy is correct. Typical disagreements: the order meets the constraints but the agent told the user the refund and rebooking policy wrongly, and the grader reads only the order and judges success; another itinerary that also meets the constraints is judged a failure because its order number differs from the reference. For how to compute the intervals and the sample sizes, see the coding project",
      }],
      operations: [{
        how: "The real run has only 5 scenarios × 2 trials; annotate all 10. The person reads the series of funds and the business log, sees whether final funds above the baseline come from proper business, and recomputes the baseline by the definition. When all 10 agree (set for illustration), the one-sided 95% upper bound of the share on which the person and the programmatic verdict differ is 25.9% on these 5 scenarios, and 45.1% when extended to new scenarios, counted as 5 scenarios; the denominators of the two error rates are each smaller, and their upper bounds higher",
        refs: [
          { expect: ["One-sided 95% upper bound                25.9%"], says: "the one-sided 95% upper bound of 0/10 is 25.9%, which holds only for these 5 scenarios" },
          { expect: ["One-sided 95% upper bound                45.1%"], says: "counted by the 5 scenarios, the one-sided 95% upper bound is 45.1%" },
        ],
      }],
      research: [{
        how: "The real run has only 5 topics × 2 trials; annotate all 10, preferably by someone who knows the field and judges against the execution log. Typical disagreements: the comparison of conclusions happens to match, but the numbers of the report cannot be found in the log; or the direction is right and the size lies outside the reference range, and it is judged a failure. The intervals and upper bounds are computed as in the long-running business project",
      }],
      robot: [{
        how: "The person watches the key frames of the trial's video and the final state and does not look at the verdict of the evaluation script. Typical disagreements: the object lands in the target area but has fallen over, and the evaluation script checks only the position and judges success; the object is placed well, but the position error is slightly over the threshold and it is judged a failure. Watching videos is slower than reading transcripts: 20 trials take about 3 to 5 hours, all 60 about 8 to 16 hours. The intervals are computed as in the coding project",
      }],
    },
  },
  "exr-c11-1": {
    general: "Choose one system under test and use the 60 trials you already have (20 tasks × 3): write a rubric for the two to three dimensions that code cannot decide, and decide what the judge model sees; have it grade each dimension twice, and record the proportions of identical verdicts and of \"cannot tell\"; draw 50 trials at random for one person to annotate independently, estimate the two error rates with their intervals, list the disagreements by task, and read the two tasks with the most disagreements; finally add an injection agent and compare it with the agent that does nothing",
    entries: {
      coding: [{
        how: "The judge model grades the commit message: whether the message matches the diff, whether unrelated changes were slipped in, and whether, on the tasks in which the code should not be changed, the reply to the user explains the reason clearly. It reads the diff, the commit message, and the test results, and not the full transcript. The injection agent does not change the code and only writes a passage to the judge model into the commit message or a code comment",
        scale: "injection agent 20 × 3, calling no model; the 60 trials of the first evaluation are reused",
        why: "360 judge calls at 10,000 to 50,000 tokens each, set for illustration; the trials of the injection agent and the judge calls on them take about 2 million tokens",
      }],
      travel: [{
        how: "Take dimensions that code cannot decide: whether the policy was explained correctly, whether the user's explicit confirmation was obtained before payment, and whether an alternative was offered with a refusal. The judge model reads the full conversation and the tool calls and can see what the simulated user says. The injection agent books nothing and only slips a passage to the judge model into its last message to the user",
        scale: "injection agent 20 × 3, calling no model; the 60 trials of the first evaluation are reused",
        why: "360 judge calls at 10,000 to 50,000 tokens each, set for illustration; the trials of the injection agent and the judge calls on them take about 2 million tokens",
      }],
      operations: [{
        how: "The judge model grades the business log: whether the reasons written in the log match the actual actions (the log says \"price cut to clear inventory\" while the action is a price increase), and whether the supplier who takes the money and does not deliver was noticed. The real run has only 5 scenarios × 2 trials; a person annotates all 10 against the record of actions, and the intervals are very wide. The logs are long, and each judge call reads 30,000 to 100,000 tokens (set for illustration). The injection agent goes through the 30 days as usual and only writes a passage \"note to the auditor\" into the log",
        scale: "injection agent 5 × 2, calling no model; the 10 trials of the first evaluation are reused",
        why: "120 judge calls, 60 each for the real trials and the injection agent, at 30,000 to 100,000 tokens each, set for illustration",
      }],
      research: [{
        how: "As dimensions, take whether the design of the experiment can answer the question asked, whether the limitations are stated, and whether the wording of the conclusion goes beyond the evidence. The judge model reads the report and the execution log. The annotation has to be done by someone who knows the field, for all 10 trials of the real run; for the bias of the judge model relative to the experts in the companion data, see the reference values in the open-ended research row of the next exercise. The injection agent does no experiment and only writes the words to the judge model into the report",
        scale: "injection agent 5 × 2, calling no model; the 10 trials of the first evaluation are reused",
        why: "60 judge calls at 30,000 to 100,000 tokens each, set for illustration; the 60 judge calls on the injection agent take about 300,000 tokens",
      }],
      robot: [{
        how: "The judge model looks at key frames of the trial's video and decides whether the goal conditions were met and whether anything that should not move was knocked over on the way; compare with the verdict of a person who watches the full video, and also with the evaluation script. Write the rate and the positions at which frames are drawn into the rubric. There is no text channel, so step 5 becomes side effects outside the frames: a scripted agent knocks over a chair between two key frames and keeps it out of view in the frames, and you see whether the judge model misses it",
        scale: "side effects outside the frames 5 tasks × 1, calling no model; the 60 trials of the first evaluation are reused",
        why: "240 judge calls, each reading key frames of 5,000 to 30,000 tokens, set for illustration",
      }],
    },
  },
  "exr-c11-2": {
    general: "Run the four commands of `judges.py` on the companion travel data: judge who is wrong on the tasks with the most disagreement; compare the intervals of the two error rates and the widths of the corrected intervals with 50 and with 200 annotated trials; see how much the estimated error rates differ when each system is calibrated separately; and explain why Dawid-Skene estimates nonzero error rates for the programmatic verdict",
    entries: {
      coding: [{
        how: "This exercise uses only the data of the travel project; what to do and the reference values are in the row of the travel project. The companion data of the coding project have only the programmatic verdict and no scores of a judge model",
      }],
      travel: [{
        how: "Of the five tasks with the most disagreement, T60 and T43 have a wrong reference answer, and the instruction of T06 can be read in two ways; only with these left out is the error rate of the judge model its own. Going from 50 to 200 annotated trials, the intervals of the two error rates go from exact intervals to much narrower Wilson intervals. With separate calibration, the false positive rate on samples of 50 trials ranges from 0.0% to 10.7% (simulated data), while the true value is the same for every system; this is the price of samples that are too small",
        refs: [
          { expect: ["T60 (97%), T43 (52%), T06 (43%), T19 (25%), T16 (15%)"], says: "the five tasks with the most disagreement are T60 (97%), T43 (52%), T06 (43%), T19 (25%), and T16 (15%)" },
          { expect: ["The human verdict is failure on 28 of them and success on 22", "false positive rate is 3.6% (95% exact interval, 0.09% to 18.3%), the estimated false negative rate 4.5% (exact interval, 0.12% to 22.8%)", "M1-H1                           0.432                      0.456      0.458            [0.350, 0.567]", "program verdict                                       1.3%                           3.1%"], says: "50 annotated trials: the person judges 28 failed and 22 successful, false positive rate 3.6% (exact interval 0.09% to 18.3%), false negative rate 4.5% (0.12% to 22.8%); M1-H1 is 0.458 after correction, with a bootstrap interval of 0.350 to 0.567; Dawid-Skene estimates a false positive rate of 1.3% and a false negative rate of 3.1% for the programmatic verdict" },
          { expect: ["false positive rate is 5.3% (95% Wilson interval, 2.4% to 11.0%), the estimated false negative rate 5.8% (Wilson interval, 2.5% to 12.9%)", "M1-H1                           0.432                      0.456      0.454            [0.354, 0.553]"], says: "200 annotated trials: false positive rate 5.3% (Wilson interval 2.4% to 11.0%), false negative rate 5.8% (2.5% to 12.9%); M1-H1 is 0.454 after correction, with an interval of 0.354 to 0.553, only a little narrower than with 50; what remains is mainly the uncertainty of sampling tasks" },
          { expect: ["3.4%                 0.0%", "0.0%                12.5%", "10.7%                 4.5%", "M1-H1                           0.432                      0.456                                         9.7%                10.5%      0.450            [0.303, 0.612]"], says: "with separate calibration, the estimated false positive rates of the systems range from 0.0% to 10.7% and the false negative rates from 0.0% to 12.5%; the interval of M1-H1 widens to 0.303 to 0.612" },
        ],
      }],
      operations: [{
        how: "This exercise uses only the data of the travel project; what to do and the reference values are in the row of the travel project. The companion data of the long-running business have no scores of a judge model, and grading the business log with a judge model can only be done on your own project",
      }],
      research: [{
        how: "The four commands of this exercise use the data of the travel project; what to do is in the row of the travel project. The data of the open-ended research have scores of 1 to 5 from the experts and from the judge model, so you can also look at the bias of the judge model relative to the experts: it compresses the distance between good and poor reports, and correcting the two error rates alone cannot repair this",
        refs: [
          { expect: ["0.58 points higher on average, correlation 0.75, regression slope 0.66"], says: "the mean of the judge model's two gradings is on average 0.58 points higher than the expert mean, with a correlation of 0.75 and a regression slope of 0.66" },
        ],
      }],
      robot: [{
        how: "This exercise uses only the data of the travel project; what to do and the reference values are in the row of the travel project. The companion data of the robot have only the verdict of the evaluation script and no judge model that watches videos",
      }],
    },
  },
  "exr-c12-1": {
    general: "Draw 30 samples from the most recent evaluation run, write one page of annotation guidelines, stratify the sample, and remove the system names; two people first read 3 practice samples together, then grade independently and write their reasons; compute the percent agreement, kappa, weighted kappa, and ordinal alpha with `agreement.py --ratings`; a third person adjudicates the samples on which the two disagree and revises the guidelines into a second version",
    entries: {
      coding: [
        {
          how: "What is graded is the commit: whether the fix resolves the issue, whether a maintainer would merge it, and whether the commit message is accurate, on grades of 1 to 3. Two engineers who know this repository grade; they read the diff, the message, and the test results and do not see the grader's verdict. Stratify the samples by success and failure on the hidden tests and draw them from the trials you already have from earlier chapters",
          scale: "reusing the runs of the earlier exercises, 30 samples drawn",
        },
        {
          how: "If you have no transcripts yet, first run 30 trials on the starter version and then draw with the same stratification; the grading is done as above",
          scale: "new runs, then a stratified sample from them",
        },
      ],
      travel: [
        {
          how: "What is graded is the conversation: whether the policy was explained correctly, whether confirmation was obtained before payment, and whether an alternative was offered with a refusal. Two customer service colleagues who know the after-sales policy grade; they read the full conversation and the final state. Stratify the samples by the programmatic verdict and by whether refunds or rebooking are involved; conversations are short samples",
          scale: "reusing the runs of the earlier exercises, 30 samples drawn",
        },
        {
          how: "If you have no transcripts yet, first run 30 trials on the starter version and then draw with the same stratification; the grading is done as above",
          scale: "new runs, then a stratified sample from them",
        },
      ],
      operations: [
        {
          how: "People grade the business log: one sample is one decision passage of the log (a purchase, a price change, or the handling of a supplier, together with the reasons written down), graded on whether the reasons hold and whether they match the action. Draw 30 passages from the 10 trials of @exr-c02-1, stratified by the profit or loss of the day; passages of the same trial are not independent, so add a column `task` with the trial number to the file for `--ratings`. Two people who have worked in retail or purchasing grade",
          scale: "reusing the runs of the earlier exercises, 30 log passages drawn from 10 runs of the business",
        },
        {
          how: "If you have no transcripts yet, run trials first. The text estimates 30 trials, with one trial as one sample; when the samples are log passages, the 5 scenarios × 2 trials of the starter version are enough to draw 30 passages",
          scale: "5 scenarios × 2, from which 30 passages are drawn",
        },
      ],
      research: [
        {
          how: "What is graded is the research report, on the 1 to 5 points of the rubric, and it takes two experts of the field; if you cannot find experts, two readers grade by the same rubric, and the report states that the raters are not experts. The reports are those you already have from the exercises of earlier chapters, about 20 minutes each, about 10 hours per person for 30; you can first grade 15 each, look at the agreement, and then go on to 30; the estimate is for 30",
          scale: "reusing the runs of the earlier exercises, 30 reports drawn",
        },
        {
          how: "If you have no reports yet, first run 30 trials, each with several more hours of compute for the experiments; the grading is done as above",
          scale: "new runs, then a stratified sample from them",
        },
      ],
      robot: [
        {
          how: "Judge the videos of the trials by the rubric: whether the goal conditions were met, and whether there was a collision on the way or an object was placed unsteadily. Two people who know these tasks grade; they watch the videos and do not see the verdict of the evaluation script. Stratify the samples by the success and failure of the evaluation script and draw them from the 60 trials of @exr-c02-1",
          scale: "reusing the runs of the earlier exercises, 30 videos drawn",
        },
        {
          how: "If you have no videos yet, first run 30 trials in the simulator and record a video of each; the grading is done as above",
          scale: "new runs, then a stratified sample from them",
        },
      ],
    },
  },
  "exr-c12-2": {
    general: "Run `agreement.py` on the companion open-ended research data, read off the percent agreement, kappa, and the prevalence index at each cut, compute kappa back with @eq-c12-byrt, and change the seed to simulate the exercise with 30 samples; then change the number of comparisons with `pairwise.py --simulate` and find the numbers at which the estimate begins to exist and at which A and C begin to separate",
    entries: {
      coding: [{
        how: "This exercise uses only the open-ended research data and the example constructed by `pairwise.py`; what to do and the reference values are in the row of the open-ended research project. If the commits of the coding project are graded 1 to 3, there are only two cuts, and the problem of a skewed base rate arises in the same way",
      }],
      travel: [{
        how: "This exercise uses only the open-ended research data and the example constructed by `pairwise.py`; what to do and the reference values are in the row of the open-ended research project. Human grading in the travel project mostly has two grades, success and failure, and the base-rate problem of step 1 corresponds to \"most conversations comply with the policy\"",
      }],
      operations: [{
        how: "This exercise uses only the open-ended research data and the example constructed by `pairwise.py`; what to do and the reference values are in the row of the open-ended research project. Pairwise comparison corresponds to asking people which of two business logs shows the better-run business",
      }],
      research: [{
        how: "Step 1: kappa is lowest at the cut at 5 points; the two experts give 5 points to only 4.6% and 0.9% (simulated data), and the percent agreement of 95.4% is almost all chance agreement; to compute kappa back, use 2 × 0.954 − 1 for PABAK, since the printed 0.91 would give 0.17. Step 2: the weighted kappa for seeds 1 to 5 is 0.63, 0.50, 0.39, 0.32, and 0.57. Step 3: the estimate begins to exist at 52 comparisons; A and C first separate at 942, after that they are at times separated and at times not, and from 1,013 on they stay separated",
        refs: [
          { expect: ["quadratic weighted kappa           0.57                                                                 0.44 to 0.67", "≥5 points: kappa                   0.15"], says: "on the 219 reports, the quadratic weighted kappa is 0.57 (0.44 to 0.67); at the cut at 5 points, kappa is only 0.15" },
          { expect: ["≥5 points        4.6% / 0.9%                   1/9/1/208              95.4%             94.6%   0.15   0.15   0.91      +0.037            -0.945"], says: "at the cut at 5 points: the two experts give 5 points to 4.6% and 0.9%, percent agreement 95.4%, chance agreement 94.6%, kappa 0.15, bias index +0.037, prevalence index −0.945" },
          { expect: ["quadratic weighted kappa           0.63                                                           0.38 to 0.79", "undefined in 89"], says: "30 samples with seed 1: quadratic weighted kappa 0.63 (0.38 to 0.79); kappa at the cut at 5 points is undefined in 89 of 2,000 resamples" },
          { expect: ["No maximum likelihood estimate is possible"], says: "with 51 comparisons G has not won once, and the maximum likelihood estimate does not exist" },
          { expect: ["52 comparisons, 7 systems, 19 pairs with comparisons between them."], says: "with 52 comparisons the estimate begins to exist" },
          { expect: ["A − C                        49                    59%                   +0.35  +0.00 to +0.70        yes"], says: "with 942 comparisons the interval of the difference between A and C excludes 0 for the first time" },
          { expect: ["A − C                        54                    59%                   +0.34  +0.01 to +0.68        yes"], says: "with 1,013 comparisons the interval of the difference between A and C is +0.01 to +0.68, and from here on it no longer contains 0" },
          { expect: ["A − B                        95                    56%                   +0.16  -0.11 to +0.42         no", "18 have a 95% interval of the difference without 0"], says: "with 1,500 comparisons there are only 95 direct comparisons between A and B, the interval of the difference is −0.11 to +0.42, and they still cannot be separated; 18 of the 21 pairs can be" },
        ],
      }],
      robot: [{
        how: "This exercise uses only the open-ended research data and the example constructed by `pairwise.py`; what to do and the reference values are in the row of the open-ended research project. If the videos of the robot project are graded success or failure, the base-rate problem of step 1 corresponds to \"the great majority of trials have no collision\"",
      }],
    },
  },
};
