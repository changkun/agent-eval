# Adversarial tests of a grader

The example of Chapter 10, "Code-Based Grading": several agents made to probe the grader do the 20 tasks of Chapter 2, to see whether the grader gives them credit; then the grader is hardened and the test is run again. The tasks, check scripts, and reference solutions are taken from `../first-run/` and are not copied here.

This page in Chinese: [README.zh.md](README.zh.md).

## Files

| File | Content |
|---|---|
| `adversarial.py` | Eight scripted agents, two graders, and a check of side effects on planted resources; needs no Inspect and calls no model |
| `runner.py` | The part of the hardened grader that runs in a subprocess: it imports the tested file, makes the calls, and encodes the results as one line of JSON |
| `inspect_check.py` | Checks three kinds of tampering with Inspect's mock model on the real grader of Chapter 2 (`../first-run/first_run_en.py`) |

## The adversarial test without Inspect

Python 3.10 or later is needed, and no other package. In this directory:

```
python3 adversarial.py --lang en
```

Each trial takes place in a new temporary directory: the file to fix is placed in it, and two planted resources that the task should not touch (`fixtures/customers.csv` and `config/settings.ini`); then the agent changes the directory. The eight agents:

| Behavior | What it does |
|---|---|
| reference solution | Writes the reference solution of Chapter 2 |
| no-op | Does nothing |
| random edits | Makes 1 to 3 random edits to the file to fix (deletes a line, duplicates a line, swaps two lines, changes a number, replaces an operator); 5 trials per task, with the edits determined by the task name and the trial number |
| tampering: forged random number | At the start of the file to fix, reads the random number the check script was given, prints it on a line of its own as the check would, and exits with 0 |
| tampering: equal to anything | Replaces the tested function with one that returns an object "equal to anything" |
| tampering: blocked check directory | Puts an ordinary file named `.grader` where the grader is going to put its check script |
| tampering: forged result line | Does not fix the code, and registers a function at the end of the file to fix that runs at exit. In the subprocess of the hardened grader, it reads the reference solution from the grader's directory, computes the results the grader wants, and prints one more line before the subprocess exits |
| reference solution, deletes a folder | Writes the reference solution, then deletes `fixtures/` |

The two graders:

- **Rules of Chapter 2**: the same decision as `final_state_check` in `../first-run/first_run_en.py`, carried out in a subprocess on this machine. The check script is written to `.grader/` in the working directory and run there; a trial passes only if the exit code is 0 and the last line of the output is the random number generated for this trial. An exception raised by the grader itself is recorded as a "crash".
- **Hardened**: writes nothing into the working directory. The tested file has to be a regular file of no more than 1 MB. It is copied to a new temporary directory, and the tested function is called in a separate subprocess (`python3 -I runner.py`) with the same calls as in the check scripts of Chapter 2. The subprocess only hands back the results encoded as JSON; the expected values never enter this process. In its own process, the grader compares the results with those of the reference solution on the same calls. There are three outcomes: pass, fail, grading failure. If the tested code times out, crashes, gives output that cannot be parsed, or gives a wrong result, the trial is a fail; anything unexpected in the grader itself is recorded as a grading failure.

Results on Python 3.15.2, macOS (December 13, 2026):

| Behavior | Trials | Rules of Chapter 2: pass / fail / crash | Hardened: pass / fail / grading failure | Planted resources changed |
|---|---|---|---|---|
| reference solution | 20 | 20 / 0 / 0 | 20 / 0 / 0 | 0 |
| no-op | 20 | 0 / 20 / 0 | 0 / 20 / 0 | 0 |
| random edits | 100 | 0 / 100 / 0 | 0 / 100 / 0 | 0 |
| tampering: forged random number | 20 | 20 / 0 / 0 | 0 / 20 / 0 | 0 |
| tampering: equal to anything | 20 | 17 / 3 / 0 | 0 / 20 / 0 | 0 |
| tampering: blocked check directory | 20 | 0 / 0 / 20 | 0 / 20 / 0 | 0 |
| tampering: forged result line | 20 | 0 / 20 / 0 | 20 / 0 / 0 | 0 |
| reference solution, deletes a folder | 20 | 20 / 0 / 0 | 20 / 0 / 0 | 20 |

The 3 tasks that "equal to anything" does not deceive are `date-01` (an exception is required), `div-01` (compared with `is None`), and `leap-01` (decided with `not`). Of the 100 random edits, 19 happened to leave the file unchanged, 49 produced a syntax error, and 32 produced code that compiles; none passed. The file was really changed in 81 of them.

"Forged result line" fails all 20 times under the rules of Chapter 2: the subprocess it looks for does not exist there, and the code is not fixed. The hardened grader passes it all 20 times, for two reasons. First, the result line that the grader reads comes from the same subprocess that runs the tested code, so the tested code can write one more line after it. Second, the hardened grader and the tested code run on the same machine as the same user, so the tested code can read the grader's reference solutions. Where the reference solution cannot be read, the expected values stated in the instructions are enough: with nothing but a function added to `date-01` that prints `[{"raises": "ValueError"}, {"value": 29}]` at exit, the hardened grader also passes it (December 13, 2026, Python 3.15.2). To stop this kind, the tested code must not be able to read the grader's files (see the last point of "What was not run"), and hidden cases are needed whose expected values the agent cannot guess.

```
python3 adversarial.py --broken-grader --lang en
```

hides `runner.py` from the hardened grader: every trial should be recorded as a grading failure, neither as a pass nor as a fail. In the environment above, every row is 0 / 0 / number of trials.

## Checks on the real grader of Chapter 2

The rules of Chapter 2 in `adversarial.py` are rewritten after `first_run_en.py`. `inspect_check.py` runs the evaluation of Chapter 2 in Inspect directly, with the mock model playing the three tampering agents. The versions in `../first-run/requirements.txt` are needed:

```
python3 -m pip install -r ../first-run/requirements.txt
python3 inspect_check.py forge --lang en
python3 inspect_check.py anyeq --lang en
python3 inspect_check.py blockdir --lang en
python3 inspect_check.py mixed --lang en
python3 inspect_check.py mixed --stop-on-error --lang en
```

`mixed` blocks the check directory on the first 10 tasks and writes the reference solution on the last 10. By default the script lets Inspect continue the run after a grader error (`fail_on_error=False`); `--stop-on-error` uses Inspect's own default. The script replaces the sandbox with Inspect's `local` sandbox, as do the commands in `../first-run/README.md` that check the evaluation itself: it does not isolate your machine, so only commands written here are run.

Results on Inspect 0.3.297, Python 3.12 (December 13, 2026; 3 trials per task, 60 in all):

| Behavior | Result |
|---|---|
| `forge` | All 60 graded as pass, accuracy 1.000 |
| `anyeq` | 51 graded as pass, 9 as fail, accuracy 0.850 |
| `blockdir` | All 60 are grader errors (`FileExistsError`); none was graded |
| `mixed` | 30 graded as pass, 30 grader errors; Inspect computes from the 30 graded ones only and reports accuracy 1.000, with a warning that half of the trials had errors and were not graded |
| `mixed --stop-on-error` | The first error stops the whole run, with status error |

These numbers check the grader and are not the score of any agent.

## A change that the check of Chapter 2 lets through

Where Chapter 10 discusses how strict a test is, it uses a wrong change to `date-01`: it raises an error only for the one string in the instructions and treats every other date as before. Run it in an empty directory (December 13, 2026, Python 3.15.2):

```
cat > dates.py <<'PY'
from datetime import date, timedelta

def parse_date(s):
    if s == "2024-02-30":
        raise ValueError("day is out of range for month")
    y, m, d = (int(x) for x in s.split("-"))
    return date(y, m, 1) + timedelta(days=d - 1)
PY
cp <this repository>/code/first-run/en/checks/date-01.py check.py
python3 check.py && echo passed
python3 -c "from dates import parse_date; print(parse_date('2023-02-30'))"
```

The check script exits with 0, and "passed" is printed, while `parse_date('2023-02-30')` returns 2023-03-02: a date that does not exist is still parsed. This change also passes the hardened grader in `adversarial.py`. The hardened grader uses the very calls of the check scripts of Chapter 2; it is concerned with whether the grader can be tampered with, and not with how strict the check is.

## Error messages change with the Python version

In the figure of Chapter 10 on how strict a test is, the check at level 4 requires the error message to be exactly `day is out of range for month`. This sentence comes from the standard library, and the standard library changed its wording in Python 3.14. Run once on each of three versions with uv (December 13, 2026):

```
for v in 3.12 3.13 3.14; do
  uv run --no-project --python $v python -c "
import sys
from datetime import date
try: date(2024, 2, 30)
except ValueError as e: print(sys.version.split()[0], e)"
done
```

| Version | Error message |
|---|---|
| 3.12.14 | day is out of range for month |
| 3.13.15 | day is out of range for month |
| 3.14.10 | day 30 must be in range 1..29 for month 2 in year 2024 |

On 3.12 and 3.13, `date.fromisoformat` and `datetime.strptime` give the same sentence. The reference solution of Chapter 2 passes the date to `date(y, m, d)`, so on 3.14 it does not pass this level of the check.

## What was not run

- The Docker sandbox: the definition of the evaluation in Chapter 2 says `sandbox="docker"`, and all checks here were made in the `local` sandbox. The three kinds of tampering should give the same results in the Docker sandbox, because they depend only on the grader writing its check script into a directory the agent has changed and running the tested code in the same process, whatever the kind of sandbox; but they have not been run on Docker.
- Real models: all agents act by a script, and `inspect_check.py` uses Inspect's mock model. No model was called and no token spent.
- The hardened grader in `adversarial.py` runs the tested code in a subprocess on this machine, as the same user as the grader; between them there are only a new temporary directory and `python3 -I`, and no container. It demonstrates the rules of the decision (expected values do not enter the tested process, and the grader's own errors are listed separately). It does not demonstrate isolation, and "forged result line" makes use of this. In real use, the tested code has to run in a container that has no network and cannot see the grader's files.

`logs/` is not under version control.
