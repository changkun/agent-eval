#!/bin/sh
# The starter projects' own tests, side by side. Each project pins its dependencies in its
# requirements.txt; one whose packages are missing is skipped and named, unless REQUIRED=1
# (as on GitHub). `tools/test-projects.sh coding` tests one. PROJECTS_PYTHON names the interpreter to use, python3 by default.
cd "$(dirname "$0")/../projects" || exit 1
py=${PROJECTS_PYTHON:-python3}
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
out=$(mktemp -d); trap 'rm -rf "$out"' EXIT
for t in */test_*.py; do
  p=$(dirname "$t")
  [ -z "$1" ] || [ "$1" = "$p" ] || continue
  missing=$("$py" - "$p/requirements.txt" <<'PY'
import re, sys
from importlib.metadata import PackageNotFoundError, version
for line in open(sys.argv[1], encoding="utf8"):
    m = re.match(r"([A-Za-z0-9._-]+)==(\S+)", line)
    if m:
        try:
            version(m[1])
        except PackageNotFoundError:
            print(m[1], end=" ")
PY
  ) || exit 1
  if [ -n "$missing" ]; then
    echo "skip  $p, without $missing"
    [ "$REQUIRED" = 1 ] && exit 1
    continue
  fi
  { (cd "$p" && "$py" -m unittest) >"$out/$p.log" 2>&1; echo $? >"$out/$p.exit"; } &
done
wait
bad=0
for e in "$out"/*.exit; do
  [ -e "$e" ] || continue
  n=$(basename "$e" .exit)
  if [ "$(cat "$e")" = 0 ]; then echo "ok    $n"; else echo "FAIL  $n"; cat "$out/$n.log"; bad=1; fi
done
exit $bad
