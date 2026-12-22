#!/bin/sh
# Every check that needs no browser, side by side: types, the companion code's unit tests,
# and the generated files against their sources. Prints the output of what failed.
cd "$(dirname "$0")/.." || exit 1
out=$(mktemp -d); trap 'rm -rf "$out"' EXIT
run() { name=$1; shift; { "$@" >"$out/$name.log" 2>&1; echo $? >"$out/$name.exit"; } & }
run types npx tsc --noEmit
for t in code/stats/test_*.py code/swebench/test_*.py; do
  run "$(basename "$t" .py)" python3 -m unittest discover -s "$(dirname "$t")" -p "$(basename "$t")"
done
run data node code/generate.ts --check
for g in catalogue app-e app-g app-i app-h; do run "$g" node "tools/$g.ts" --check; done
wait
bad=0
for e in "$out"/*.exit; do
  n=$(basename "$e" .exit)
  if [ "$(cat "$e")" = 0 ]; then echo "ok    $n"; else echo "FAIL  $n"; cat "$out/$n.log"; bad=1; fi
done
exit $bad
