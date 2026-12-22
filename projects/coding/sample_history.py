"""Builds a git repository in which the 20 sample pull requests were merged one after another, to
try import_pr.py without a repository of your own.

    python3 sample_history.py <new directory>      prints the merge commit of each pull request
"""
import sys
from pathlib import Path

import trial


def build(directory, only=None):
    """Returns {task id: merge commit}. `only`: the ids to use instead of all 20."""
    fixes = [t for t in trial.load_tasks().values() if t["kind"] == "fix" and (only is None or t["id"] in only)]
    files = trial.read_tree(trial.HERE / "world" / "repo")
    for t in reversed(fixes):
        files = trial.patched(files, trial.reference_patch(t).encode(), "-R")
    directory = Path(directory)
    directory.mkdir(parents=True)
    trial.write_tree(directory, files)
    git = lambda *args, **options: trial.git(directory, *args, **options).decode().strip()
    git("init", "--quiet", "-b", "main")
    git("add", "--all")
    git("commit", "--quiet", "-m", "Import stockroom")
    merges = {}
    for t in fixes:
        git("checkout", "--quiet", "-b", t["id"])
        git("apply", "-", input=trial.reference_patch(t).encode())
        git("add", "--all")
        git("commit", "--quiet", "-m", f"Fix the problem of {t['id']}")
        git("checkout", "--quiet", "main")
        git("merge", "--quiet", "--no-ff", t["id"], "-m", f"Merge pull request {t['id']}")
        merges[t["id"]] = git("rev-parse", "HEAD")
    return merges


if __name__ == "__main__":
    if len(sys.argv) != 2 or Path(sys.argv[1]).exists():
        sys.exit(__doc__)
    for name, merge in build(sys.argv[1]).items():
        print(merge, name)
