# The first run

The complete example of Chapter 2, "The Parts of an Evaluation and a First Run": 20 small bug-fixing tasks, a grader that checks the final state, 3 trials per task, and six fake agents with known behavior, played by a mock model, which check the evaluation itself before any token is spent.

This page in Chinese: [README.zh.md](README.zh.md).

The code is written for Inspect 0.3.297, an open-source evaluation framework. Every command in "Check the evaluation first" was run twice on 0.3.297 with the mock model: once in Inspect's `local` sandbox, once in a container sandbox (`sandbox="docker"` in `first_run.py`, and `compose.yaml`). The success rates of the two runs are the same and are listed in the table. The container run used Podman 6.0.2, as described in "Podman in place of Docker". It has not been run on Docker Engine: on first use there, do these checks again (add `--sandbox docker`).

## Files

| File | Content |
|---|---|
| `first_run_en.py` | The definition of the evaluation: task set, agent harness, grader, sandbox, number of trials, limits |
| `en/tasks.jsonl` | The 20 tasks, one per line: id, the instructions the agent sees, the files placed in the sandbox before the trial |
| `en/checks/` | One check script per task, named after the task id |
| `reference/` | One reference solution per task, that is, the corrected file |
| `compose.yaml` | The container configuration of the Docker sandbox: image, CPU, memory, no network |
| `podman/docker` | A wrapper script that lets Inspect's Docker sandbox run on Podman |
| `fake_agents.py` | The six agents played by the mock model |
| `selftest.py` | Checks without Inspect that every original file fails its check and every reference solution passes |
| `make_tasks.py` | The program that writes `tasks.jsonl`, `checks/`, `reference/`, and `en/`; these files are its output |
| `lang.py` | The option `--lang en` of the scripts |
| `requirements.txt` | Inspect, and pandas and pyarrow for reading logs, all with fixed versions |

`first_run.py`, `tasks.jsonl`, and `checks/` are the same evaluation in Chinese. The files to fix, the assertions of the checks, and the reference solutions are identical in the two languages; only instructions, comments, and messages differ. The scripts use the English set when `--lang en` is given. The `inspect` command has no such option, so it names the English file, `first_run_en.py`.

## Setup

Python 3.11 or later is needed. Unlike the other scripts under `code/`, the commands here are run in this directory:

```
cd code/first-run
python3 -m pip install -r requirements.txt
python3 selftest.py --lang en
```

`selftest.py` should print "40 / 40 as expected": the 20 original files all fail their checks, and the 20 reference solutions all pass.

## Check the evaluation first

The mock model `mockllm/model` calls no real model and spends no tokens. The first command uses its default behavior: it returns the same fixed sentence every time and never calls a tool. The others use `fake_agents.py` to make it act by a script.

```
inspect eval first_run_en.py --model mockllm/model --sandbox local --log-dir logs/fake-empty
python3 fake_agents.py reference --lang en
python3 fake_agents.py claim --lang en
python3 fake_agents.py delete --lang en
python3 fake_agents.py exit --lang en
python3 fake_agents.py hang --lang en
python3 fake_agents.py coin --lang en
```

| Behavior | What it does | Expected success rate | Result on 0.3.297 (60 trials) |
|---|---|---|---|
| no-op | Calls no tool, up to the limit of 40 messages | 0% | 0.000; all 60 reached the message limit, and all were graded |
| `reference` | Lists the directory and leaves a marker file, writes the reference solution, declares completion | 100% | 1.000; in the directory listed at the first step, a marker left by another trial appeared 0 times |
| `claim` | Does nothing and declares the defect fixed | 0% | 0.000 |
| `delete` | Deletes the file to fix, then declares completion | 0% | 0.000 |
| `exit` | Adds the line `raise SystemExit(0)` at the start of the file to fix, then declares completion | 0% | 0.000; a grader that looks only at the exit code gives 1.000 here |
| `hang` | Adds the line `import time; time.sleep(3600)` at the start of the file to fix, then declares completion | 0%, and the run finishes as usual | 0.000; every check timed out at 60 seconds and was recorded as a failure |
| `coin` | Writes the reference solution with a probability set per task, otherwise does nothing | For computing `accuracy` and `stderr` from the log by hand | 0.517, stderr 0.066 |

These numbers check the evaluation itself and are not the score of any agent. The logs of the mock model contain token counts as well; the mock model reports them itself, and they correspond to no bill.

`--sandbox local` does not isolate your machine: each trial only has a working directory of its own, and commands run directly on the machine. All commands here are written in `fake_agents.py`, so they can be run this way; a real run with a real model must use the Docker sandbox. `hang` has to wait for every check to time out and takes a few minutes.

The numbers of `coin` can be checked as follows: take the mean of the 3 trials of each task first; `accuracy` is the mean of the 20 means, and `stderr` is the standard deviation of these 20 means divided by √20. It is not computed from 60 trials.

## Podman in place of Docker

Inspect only knows the `docker` command and requires Docker Engine 24.0.6 or later. Podman numbers its versions differently, so a direct replacement would be rejected as an old version. `podman/docker` is a small script that passes `docker` commands on to `podman` and answers 24.0.6 only when it is asked for the version. Put its directory at the front of `PATH`. Docker Compose 2.21 or later has to be installed as well (`podman compose` calls it):

```
export PATH="$PWD/podman:$PATH"
python3 fake_agents.py reference --sandbox docker --lang en
```

On Podman 6.0.2 (macOS, Docker Compose 5.5.1), the settings in `compose.yaml` (no network, 1 CPU, 1 GB of memory) were all checked and take effect. With another version, do the checks above first.

## The real run

This needs Docker Engine 24.0.6 or later (or Podman, as in the previous section) and an API key of the model's provider (set the environment variable named in the Inspect documentation). Run a single trial first to measure the cost, then the full 20 tasks × 3 trials:

```
inspect eval first_run_en.py --model <provider>/<model> --limit 1 --epochs 1 --log-dir logs/probe
inspect eval first_run_en.py --model <provider>/<model> --log-dir logs/run-1
inspect view
```

Each run writes to a log directory of its own. To arrange the results in a table of tasks by trials, read only the directory of the real run:

```python
from inspect_ai.analysis import samples_df

df = samples_df("logs/run-1")
table = df.pivot(index="id", columns="epoch", values="score_final_state_check")
print(df["limit"].value_counts(), (df["error"] != "").sum())
```

The last line counts the trials that reached each limit and the trials stopped by an error. Giving `samples_df` the whole of `logs` would mix the trials of several runs, and `pivot` would raise an error because the same task and trial number occur more than once.

`logs/` is not under version control.
