# Item analysis on the public result matrix of SWE-bench Verified

The saturation figure of Chapter 18, "Item-Level Analysis" (Figure 18.5), and several groups of numbers in its advanced sections are computed from the public per-instance results of SWE-bench Verified. The data are not shipped with the book. The maintainers of SWE-bench keep the result of every submission on the 500 items in the public repository [SWE-bench/experiments](https://github.com/SWE-bench/experiments); readers download it themselves and recompute the numbers with `verified.py`. The numbers in the book were computed on December 13, 2026, from commit `40f164d5b8f1d249bf95a6df8b74b577fd8e519d` of that repository (September 3, 2026); the detections of `rebuild` were recomputed on December 16 with the threshold 3.891 on the same commit.

This page in Chinese: [README.zh.md](README.zh.md).

## Download

Git is needed. Take only the result files and the metadata of each submission under `evaluation/verified/` (about 5 MB), without logs and transcripts. In an empty directory outside the root of this repository:

```
git clone --filter=blob:none --no-checkout https://github.com/SWE-bench/experiments.git
cd experiments
git sparse-checkout set --no-cone '/evaluation/verified/*/metadata.yaml' '/evaluation/verified/*/per_instance_details.json' '/evaluation/verified/*/results/results.json'
git checkout 40f164d5b8f1d249bf95a6df8b74b577fd8e519d
```

A later commit works as well, but the numbers will change. `verified.py` reads the downloaded files as data (the text of JSON and YAML) and executes nothing in them. The commands are still run from the root of the book's repository; do not run Python inside the downloaded directory.

## Run

Python 3.10 or later and numpy are needed (as for `code/stats/`), and the fitting functions of `code/stats/items.py` are imported. The argument is the downloaded `experiments` directory:

```
python3 code/swebench/verified.py saturation ../experiments --lang en
python3 code/swebench/verified.py subsets ../experiments --lang en
python3 code/swebench/verified.py rebuild ../experiments --lang en
```

| Subcommand | Numbers in Chapter 18 |
|---|---|
| `saturation` | Counts of folders and submissions, the two submissions left out, the labels of several attempts; the counts of the 500 items in three classes by the top 5, 10, and 20 up to each date (Figure 18.5); the paired differences between number 1 and numbers 5 and 10, with intervals; the rank correlation of the ranks of the top 10 and 20 when the items are split into halves |
| `subsets` | The median of the 2PL parameter a on all submissions; with July 1, 2025 as the dividing date, the rank correlation when new submissions are ranked on the middle band, on random subsets, and on subsets chosen by information; the split-half correlation of the top 20 new submissions; the correlation of a estimated from only 6, 20, or 50 submissions with the estimate from all submissions |
| `rebuild` | Differential item functioning around the rebuild of the environment images on September 11, 2025: matched with 1PL, matched with 2PL, and comparing only submissions with a success rate between 60% and 80% |

Conventions:

- For a submission with `per_instance_details.json`, the items whose `resolved` is true are taken; for one without it, the `resolved` list in `results/results.json`. A submission whose metadata state a success rate that differs from its per-instance results by more than 0.5 percentage points is left out (two submissions in this commit).
- Every submission has one result per item. A submission whose metadata are labeled with several attempts (`attempts: 2+`) reports the one it chose itself.
- The date of a submission is the first eight digits of its folder name. It is only the date of submission and does not give the version of the environment images used at run time.
- Among submissions with the same success rate, the earlier one comes first. The rank correlation is Spearman's, and equal values take the average rank. All random parts use fixed seeds, so a rerun gives the same result.
- Many submissions share a model or a harness, so the columns are not independent. The standard errors and tests of the script treat them as independent and are optimistic.
