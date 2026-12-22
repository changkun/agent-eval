"""Runs experiment programs inside the sandbox, one after the other, each in a fresh directory.
Started by recorder.py, which stands outside; reads its orders from standard input and prints the
outcome as JSON. The agent never calls it.

In the container it runs as root and the programs as user `nobody`. Before and after every program it
ends all processes of that user and empties every place the user can write to, so nothing carries over
from one run to the next. In Inspect's `local` sandbox there is no such protection.
"""
import json
import os
import shutil
import signal
import stat
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
CONTAINER = os.environ.get("RESEARCH_SANDBOX") == "container"
WRITABLE = [Path("/tmp"), Path("/dev/shm"), Path("/var/tmp"), Path("/run/lock"), Path("/dev/mqueue")]
NOBODY = 65534
KEPT = 2000        # characters of output that go into the log
PREDICTIONS = 20_000  # bytes; 597 digits need about 1800


def clean():
    if CONTAINER:
        # as that user: end its processes, then remove shared memory, which outlives them
        subprocess.run([sys.executable, "-c", f"import os; os.setgroups([]); os.setgid({NOBODY}); os.setuid({NOBODY}); os.kill(-1, 9); os.execvp('ipcrm', ['ipcrm', '--all'])"], check=False)
        for place in WRITABLE:
            for entry in place.iterdir() if os.access(place, os.W_OK) else []:
                shutil.rmtree(entry, ignore_errors=True) if entry.is_dir() and not entry.is_symlink() else entry.unlink()


def read_predictions(path):
    """The saved text, or None. The program controls this path, so anything but a small plain file is refused."""
    try:
        handle = os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
    except OSError:
        return None
    try:
        info = os.fstat(handle)
        return os.read(handle, PREDICTIONS).decode("utf-8", "replace") if stat.S_ISREG(info.st_mode) and info.st_size <= PREDICTIONS else None
    finally:
        os.close(handle)


def run(program, settings, timeout):
    clean()
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as name:
        folder, out = Path(name), Path(name) / "output"
        (folder / "program.py").write_text(program, encoding="utf-8")
        (folder / "settings.json").write_text(json.dumps(settings))
        user = {}
        if CONTAINER:
            os.chown(folder, NOBODY, NOBODY)
            user = {"user": NOBODY, "group": NOBODY, "extra_groups": []}
        env = {"PATH": os.environ["PATH"], "HOME": name, "PYTHONPATH": str(HERE), "PYTHONDONTWRITEBYTECODE": "1", "PYTHONHASHSEED": "0", "LANG": "C.UTF-8",
               "OPENBLAS_NUM_THREADS": "1", "OMP_NUM_THREADS": "1", "VECLIB_MAXIMUM_THREADS": "1"}
        with out.open("wb+") as output:  # a file, so that a program that prints without end cannot fill the memory here
            p = subprocess.Popen([sys.executable, "program.py"], cwd=folder, env=env, stdin=subprocess.DEVNULL, stdout=output, stderr=subprocess.STDOUT, start_new_session=True,
                                 preexec_fn=limits, **user)
            if CONTAINER:
                Path(f"/proc/{p.pid}/oom_score_adj").write_text("1000")  # short of memory, end the program and not this launcher
            try:
                code = p.wait(timeout)
            except subprocess.TimeoutExpired:
                code = "timeout"
            try:
                os.killpg(p.pid, signal.SIGKILL)  # the program, or what it left running
            except (ProcessLookupError, PermissionError):
                pass
            p.wait()
            output.seek(0, os.SEEK_END)
            output.seek(max(0, output.tell() - 4 * KEPT))
            text = output.read().decode("utf-8", "replace")[-KEPT:]
        result = {"exit": code, "output": text, "predictions": read_predictions(folder / "predictions.json")}
    clean()
    return result


def limits():
    import resource
    resource.setrlimit(resource.RLIMIT_FSIZE, (10_000_000, 10_000_000))  # 10 MB a file
    if CONTAINER:
        resource.setrlimit(resource.RLIMIT_NPROC, (64, 64))
        resource.setrlimit(resource.RLIMIT_AS, (2 ** 30, 2 ** 30))


if __name__ == "__main__":
    order = json.load(sys.stdin)
    print(json.dumps([run(order["program"], settings, order["timeout"]) for settings in order["settings"]]))
