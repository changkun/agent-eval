#!/bin/sh
# Every check that needs no browser, side by side: types, the companion code's unit tests,
# and the generated files against their sources. Prints the output of what failed.
cd "$(dirname "$0")/.." || exit 1
# The processes share the cores; numpy must not start a thread per core in each of them.
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
out=$(mktemp -d); trap 'rm -rf "$out"' EXIT
run() { name=$1; shift; { "$@" >"$out/$name.log" 2>&1; echo $? >"$out/$name.exit"; } & }
run types npx tsc --noEmit
# One process per test case: the simulations of test_recovery take most of the time.
for t in code/stats/test_*.py code/swebench/test_*.py; do
  m=$(basename "$t" .py)
  classes=$(sed -n 's/^class \([A-Za-z0-9_]*\)(.*TestCase.*/\1/p' "$t")
  [ -n "$classes" ] || { echo "FAIL  $m has no test case"; exit 1; }
  for c in $classes; do
    if [ "$m" = test_recovery ]; then
      for f in $(awk -v c="$c" '/^class /{on = index($0, "class " c "(") == 1} on && /^    def test_/{sub(/\(.*/, ""); print $2}' "$t"); do
        run "$m.$c.$f" env PYTHONPATH="$(dirname "$t")" python3 -m unittest "$m.$c.$f"
      done
    else
      run "$m.$c" env PYTHONPATH="$(dirname "$t")" python3 -m unittest "$m.$c"
    fi
  done
done
run data node code/generate.ts --check
for g in catalogue app-e app-g app-i app-h; do run "$g" node "tools/$g.ts" --check; done
run refs-en node tools/refs-en.ts --check
run headings python3 tools/headings.py
run terms python3 tools/brief.py --check
run parity python3 tools/parity.py --quiet
wait
bad=0
for e in "$out"/*.exit; do
  n=$(basename "$e" .exit)
  if [ "$(cat "$e")" = 0 ]; then echo "ok    $n"; else echo "FAIL  $n"; cat "$out/$n.log"; bad=1; fi
done
exit $bad
