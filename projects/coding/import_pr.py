"""Turns a merged pull request of a local git repository into a task, and checks the task.

    python3 import_pr.py <repository> <commit> --id my-01 --issue issue.md

<commit> is the merge commit, or the single commit of a squashed pull request; its first parent is
the state before the fix. The tests the pull request added or changed become the hidden tests,
issue.md becomes the request. Options:
    --issue-zh FILE    the request in Chinese (default: the same text)
    --runner pytest    if the tests need pytest; it must be installed here and in the image of compose.yaml
    --out DIRECTORY    where the tasks go (default: mine/); the evaluation takes them with -T tasks=mine/tasks.jsonl

The task is refused unless a hidden test fails before the fix and passes after it. This runs the
tests of the repository on this machine, so use a repository you trust.
"""
import argparse
import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

import grader
import inside
import scripts
import selftest
import trial


def original_fix(task, lang):
    yield from scripts.fix(task)
    yield scripts.submit(lang)


def outcome(task, files):
    """The result of every test, the hidden ones included, on these files."""
    return selftest.run_tests(grader.test_request(task, {f"repo/{p}": c for p, c in files.items()}))


def import_pr(repository, commit, task_id, issue, issue_zh=None, runner="unittest", out=trial.HERE / "mine"):
    """Writes the task and returns it with the names of the tests that show the fix. Raises ValueError
    with the reason, and writes nothing, if the pull request cannot serve as a task."""
    git = lambda *args: subprocess.run(["git", "-C", str(repository), *args], check=True, capture_output=True).stdout
    parent = git("rev-parse", f"{commit}^1").decode().strip()
    patch = git("diff", "--binary", "--no-ext-diff", "--no-renames", parent, commit)
    if not patch:
        raise ValueError("it changes nothing")
    with tempfile.TemporaryDirectory() as d:
        folder = Path(d) / task_id
        folder.mkdir()
        (folder / "before.tar").write_bytes(git("archive", "--format=tar", parent))
        (folder / "fix.patch").write_bytes(patch)
        task = {"id": task_id, "kind": "fix", "issue": {"zh": issue_zh or issue, "en": issue},
                "before": f"{task_id}/before.tar", "patch": f"{task_id}/fix.patch", "runner": runner}
        found, repaired = check({**task, "folder": d})
        out = Path(out)
        shutil.rmtree(out / task_id, ignore_errors=True)
        shutil.copytree(folder, out / task_id)
    listed = out / "tasks.jsonl"
    others = [t for t in map(json.loads, listed.read_text(encoding="utf-8").splitlines()) if t["id"] != task_id] if listed.exists() else []
    listed.write_text("".join(json.dumps(t, ensure_ascii=False) + "\n" for t in [*others, task | found]), encoding="utf-8")
    return task | found, repaired


def check(task):
    """Returns ({"mode", "must_pass"}, the tests that fail before the fix and pass after it)."""
    before, after, hidden = trial.states(task)
    if sum(map(len, before.values())) > inside.MAX_BYTES // 2:
        raise ValueError(f"the repository is too large for the grader (limit: {inside.MAX_BYTES // 2_000_000} MB)")
    if not hidden:
        raise ValueError("it changes no tests, so there is nothing to grade with")
    if all(trial.is_test(p) for p in grader.changed(before, after)):
        raise ValueError("it changes only tests")
    # Tests that exchange only plain data with the code run in a process of their own; others need the same process.
    modes = ["same-process"] if task["runner"] == "pytest" else ["separate", "same-process"]
    results = {mode: outcome({**task, "mode": mode}, after) for mode in modes}
    passing = {mode: {n for n, r in found.items() if r == "ok"} for mode, found in results.items()}
    mode = next(m for m in modes if passing[m] >= passing["same-process"])
    old = outcome({**task, "mode": mode}, before)
    repaired = sorted(n for n in passing[mode] if old.get(n) != "ok")
    if not repaired:
        raise ValueError(f"no test fails before the fix and passes after it; after it: {results[mode]}")
    found = {"mode": mode, "must_pass": sorted(passing[mode])}
    for script, wanted in ((scripts.noop, False), (original_fix, True)):
        passed, verdict = selftest.grade(task | found, script)
        if passed != wanted:
            raise ValueError(f"the grader {'passes' if passed else 'fails'} the {'original fix' if wanted else 'untouched state'}: {verdict}")
    return found, repaired


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("repository", type=Path)
    ap.add_argument("commit")
    ap.add_argument("--id", required=True)
    ap.add_argument("--issue", type=Path, required=True)
    ap.add_argument("--issue-zh", type=Path)
    ap.add_argument("--runner", choices=["unittest", "pytest"], default="unittest")
    ap.add_argument("--out", type=Path, default=trial.HERE / "mine")
    args = ap.parse_args()
    if not args.id.replace("-", "").replace("_", "").isalnum() or args.id in trial.load_tasks():
        ap.error("--id: letters, digits, - and _, and not the name of a sample task")
    try:
        task, repaired = import_pr(args.repository, args.commit, args.id, args.issue.read_text(encoding="utf-8"),
                                   args.issue_zh and args.issue_zh.read_text(encoding="utf-8"), args.runner, args.out)
    except ValueError as e:
        sys.exit(f"not a usable task: {e}")
    except subprocess.CalledProcessError as e:
        sys.exit(f"git: {e.stderr.decode(errors='replace').strip()}")
    print(f"{args.id}: {len(repaired)} tests fail before the fix and pass after it, {len(task['must_pass'])} must pass in all")
    if task["mode"] == "same-process":
        print("These tests need the tested code in their own process. An agent's code could then read them or change\n"
              "their result, so read the diffs of the trials that pass (see README.md).")


if __name__ == "__main__":
    main()
