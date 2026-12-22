# Text and voice compared on the public per-task results of τ-bench

In Chapter 27, "Conversation, Voice, and Customer Service Agents", the success rates of text and voice by domain, the differential item functioning, the paired differences after a change of simulated user, and the way the three domains grade tasks of refusal and transfer to a person are computed from two public data sets. The data are not shipped with the book; readers download them and recompute the numbers with `voice.py`.

This page in Chinese: [README.zh.md](README.zh.md).

- The τ-bench leaderboard (taubench.com) keeps the per-task results of every submission in every domain in a public storage bucket, with the paths listed in `https://taubench.com/visualizer-index.json`. The chapter uses 8 text submissions (from the end of February to the beginning of March 2026, GPT-5.2 as simulated user, 4 trials per task) and 17 voice submissions with GPT-4.1 as simulated user (March to November 2026, the Realistic condition, 1 trial per task), and 3 more voice submissions with GPT-5.5 as simulated user. The numbers in the book were downloaded and computed on December 13, 2026. The leaderboard will add submissions after that; the list is fixed at the top of `voice.py` and does not follow the leaderboard.
- The τ²-bench repository ([sierra-research/tau2-bench](https://github.com/sierra-research/tau2-bench), MIT license) keeps the complete results of several text systems from its release in 2025 under `data/tau2/results/final/`. The chapter uses 3 of these runs, in the telecom domain with GPT-4.1 as simulated user, from commit `d92229001ad574251e4696545abcae1e74c3edaf`. The definitions of these 114 telecom tasks are word for word the same as in the submissions of 2026 (the script checks this); the retail and airline tasks were changed later and cannot be paired in this way.

## Download

Python 3.10 or later and about 45 MB of space are needed (some files in the bucket are stored compressed with gzip; they are saved as downloaded, and `voice.py` decompresses them when it reads them). `fetch` uses only the standard library and does not need numpy. Create an empty directory outside the book's repository, then run from the root of the book's repository:

```
python3 code/taubench/voice.py fetch ../taubench-data --lang en
```

`fetch` downloads only JSON files: the index, the `results.json` of every listed submission in every domain, and the 3 files from the τ²-bench repository. Files already downloaded are not downloaded again. Without this command, the addresses can also be put together from the constants at the top of `voice.py` and downloaded with curl (the address in the bucket is `https://sierra-tau-bench-public.s3.us-west-2.amazonaws.com/submissions/<path in the index>/results.json`); the files go to `submissions/<submission>__<domain>.json` and `tau2/`. `voice.py` reads the downloaded files as data and executes nothing in them; do not run Python inside the download directory.

## Run

`gap`, `dif`, `simulator`, and `grading` need numpy (as for `code/stats/`) and import the fitting functions of `code/stats/items.py`. The argument is the download directory:

```
python3 code/taubench/voice.py gap ../taubench-data --lang en
python3 code/taubench/voice.py dif ../taubench-data --lang en
python3 code/taubench/voice.py simulator ../taubench-data --lang en
python3 code/taubench/voice.py grading ../taubench-data --lang en
```

| Subcommand | Numbers in Chapter 27 |
|---|---|
| `gap` | The success rates by domain of the three voice systems of the τ-Voice paper (Realistic) and of text GPT-5.2, their Wilson intervals, and the mean of the three domains with its interval (checked against the Realistic row and the text row of the paper's Table 6) |
| `dif` | Differential item functioning between text and voice: an arrangement on 278 tasks with GPT-5.2 as simulated user on the text side, one that keeps only voice submissions of similar ability, and one on 114 telecom tasks with GPT-4.1 as simulated user on both sides; for each, the threshold, the median standard error, and the power, and exploratory comparisons of groups fixed beforehand by mechanism (the domains; telecom against retail and airline; tasks that look the user up by email against the other retail and airline tasks), with standard errors and intervals. With `--figure` it also prints the constants embedded in `src/figures/c27-dif.ts` |
| `simulator` | For the same voice system with another simulated user (GPT-4.1 and GPT-5.5), the paired difference per task, its t interval, and the number of tasks with different results |
| `grading` | For each domain, the combinations of `reward_basis`, the tasks without reference actions and those whose reference actions do not change data (only lookups or a transfer to a person), the tasks on which doing nothing would also earn full marks by the stated grading (derived, not observed in a run), how many of the tasks that expect a transfer count this action in the grade, and the successes and failures of several submissions on such airline tasks |

Conventions:

- A trial with a reward of at least 0.999 is a success; a trial with an empty reward (infrastructure error) is left out.
- Whether two tasks are the same is decided by the content of `evaluation_criteria` and `user_scenario`, and not only by the task number. In one submission (gemini-3-flash, airline), 27 tasks have a definition that differs from the other submissions, and this cell is left out.
- There are 19 voice submissions with GPT-4.1 as simulated user, and 17 of them are on the list: the result file of pine-voice-1-0 cannot be downloaded (it returns 404); the submission type (`submissionType`) of salesforce-launa-v1 in the index is custom, and the list takes only submissions of type standard. The 3 pairs with a changed simulated user are another comparison and are listed separately as pairs.
- In the derivation for doing nothing, `transfer_to_human_agents` does not count as a write operation: in τ²-bench it is a GENERIC tool that does not change the database. A task whose reward basis includes ACTION or ENV_ASSERTION is not counted as one that a no-op can pass.
- The overall score of the paper and of the leaderboard is the macro average of the success rates of the three domains and differs from the pooled success rate on 278 tasks; `gap` prints both.
- Text submissions have 4 trials per task and voice submissions 1; the simulated users of the two sides differ as well, except in the telecom comparison. The standard errors of the script treat every column as independent; many submissions share a model or one company's platform, so they are optimistic.
- With only one trial, the tasks whose result differs after the change of simulated user also contain the differences that two runs of the same system would show anyway, so that column cannot be attributed to the simulated user alone.
