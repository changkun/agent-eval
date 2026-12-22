#!/bin/sh
# The one command for a page of the English edition:
#
#   tools/check_en.sh statistics/14-intervals.md [page …]
#
# For each page: parity with the Chinese (tools/parity.py), the English of the figures it
# shows (tools/figure-text.ts --check), and the output of the scripts it quotes
# (tools/program_output.py, for the scripts that have an English mode). Then the headings,
# the generated tables, and a strict build of both editions into a temporary directory.
# Exit status 1 when anything has to be fixed; parity's notes are to be read, not all fixed.
cd "$(dirname "$0")/.." || exit 1
[ $# -gt 0 ] || { sed -n '2,10p' "$0"; exit 1; }
bad=0
step() { echo "-- $1"; shift; "$@" || bad=1; }
for page in "$@"; do
  page=${page#en/}; page=${page#zh/}; page=${page%.md}.md
  step "parity" python3 tools/parity.py "$page"
  figs=$(sed -n 's,^//| figure: *,,p' "zh/$page")
  [ -z "$figs" ] || step "figure labels" node tools/figure-text.ts --check $figs
  scripts=$(grep -oE 'code/[a-z/-]+/[a-z_]+\.py' "zh/$page" | sort -u)
  [ -z "$scripts" ] || step "program output" python3 tools/program_output.py --quiet $scripts
done
step "headings" python3 tools/headings.py
for g in catalogue app-e app-g app-h app-i refs-en; do step "$g" node "tools/$g.ts" --check; done
out=$(mktemp -d); trap 'rm -rf "$out"' EXIT
step "strict build" node node_modules/bookkit/bin/bookkit.ts build --out "$out/site"
[ $bad = 0 ] && echo "all checks passed" || echo "something above has to be fixed"
exit $bad
