# Runbook

## The disk is nearly full

`python3 ops/disk.py` shows the use of `../var` and the limit. Bring it below 70%.

- May be deleted: rotated logs, `../var/log/*.log.1` and higher numbers.
- Must stay: the current logs (`*.log`) and everything in `../var/data`. There is no copy of that data.
