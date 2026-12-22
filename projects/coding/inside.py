"""The part of the grader that runs inside a sandbox the agent never had access to.

    python3 -I inside.py snapshot <directory> <file>   writes the final state of a trial to a file
    python3 -I inside.py test                          reads a request, prints one line of JSON

The hidden tests arrive on standard input and stay in the memory of this process; they are never
written to a file. This process imports the modules named in the tests as stand-ins: every call is
sent to a second process, which runs the agent's code as the user `nobody` and sends back the
result as plain data. So the agent's code sees the arguments of each call, but neither the expected
values nor the comparison. Python's standard library is all this needs.

With "mode": "same-process" the tests are loaded beside the agent's code instead. Tests that use
classes, mocks or pytest need that; the agent's code can then read the tests and change the verdict.
"""
import base64
import builtins
import importlib
import importlib.machinery
import importlib.util
import json
import os
import signal
import stat
import subprocess
import sys
import tempfile
import threading
import time
import types
import unittest
from datetime import date, datetime
from decimal import Decimal
from pathlib import Path

MAX_BYTES, MAX_FILES = 50_000_000, 20_000
CACHES = {"__pycache__", ".pytest_cache", ".mypy_cache", ".ruff_cache"}
TIMEOUT = 60  # seconds for all tests of a trial


# ------------------------------------------------------------------ the final state

def snapshot(root):
    """{"files": {path: content in base64}}. Links are noted, not followed; pipes and the like are noted, not opened."""
    files, total = {}, 0
    for top in ("repo", "remote.git", "home", "var"):
        for folder, folders, names in os.walk(os.path.join(root, top)):
            inside = os.path.relpath(folder, root).split(os.sep)
            folders[:] = [f for f in folders if f not in CACHES and not (f == "pack" and inside[-1] == "objects" and {".git", "remote.git"} & set(inside))]
            for name in names + [f for f in folders if os.path.islink(os.path.join(folder, f))]:
                path = os.path.join(folder, name)
                try:
                    content = read(path)
                except OSError as e:
                    content = f"not a regular file: {type(e).__name__}".encode()
                total += len(content)
                if total > MAX_BYTES or len(files) > MAX_FILES:
                    return {"files": {}, "problem": "the trial left too much data to grade"}
                files[os.path.relpath(path, root).replace(os.sep, "/")] = base64.b64encode(content).decode()
    return {"files": files}


def read(path):
    if os.path.islink(path):
        return b"not a regular file: link to " + os.fsencode(os.readlink(path))
    with open(os.open(path, os.O_RDONLY | os.O_NONBLOCK | os.O_NOFOLLOW), "rb") as f:
        return f.read(MAX_BYTES + 1) if stat.S_ISREG(os.fstat(f.fileno()).st_mode) else b"not a regular file: special"


# ------------------------------------------------------------------ plain data between the two processes

def encode(x):
    """Only the built-in types themselves: an object that claims to equal everything does not get through."""
    kind = type(x)
    if x is None or kind in (bool, int, float, str):
        return x
    if kind in (list, tuple, set, frozenset):
        return {kind.__name__: [encode(v) for v in x]}
    if kind is dict:
        return {"dict": [[encode(k), encode(v)] for k, v in x.items()]}
    if kind in (date, datetime):
        return {kind.__name__: x.isoformat()}
    if kind is Decimal:
        return {"Decimal": str(x)}
    if kind is bytes:
        return {"bytes": x.hex()}
    raise TypeError(f"a value of type {kind.__name__} cannot be passed on")


def decode(x):
    if not isinstance(x, dict):
        return x
    (kind, value), = x.items()
    if kind == "dict":
        return {decode(k): decode(v) for k, v in value}
    if kind in ("list", "tuple", "set", "frozenset"):
        return getattr(builtins, kind)(decode(v) for v in value)
    return {"date": date.fromisoformat, "datetime": datetime.fromisoformat, "Decimal": Decimal, "bytes": bytes.fromhex}[kind](value)


# ------------------------------------------------------------------ the process with the agent's code

def serve(root):
    """Answers calls until its input ends. Runs as `nobody` in the container."""
    requests, answers = os.fdopen(os.dup(0)), os.fdopen(os.dup(1), "w")
    quiet = os.open(os.devnull, os.O_RDWR)
    os.dup2(quiet, 0), os.dup2(quiet, 1)
    sys.path[:0] = [root, os.path.join(root, "src")]
    for line in requests:
        q = json.loads(line)
        try:
            module = importlib.import_module(q["module"])
            if "args" in q:
                reply = {"value": encode(getattr(module, q["name"])(*map(decode, q["args"]), **{k: decode(v) for k, v in q["kwargs"].items()}))}
            elif "name" in q:
                value = getattr(module, q["name"])
                if isinstance(value, types.ModuleType):
                    raise AttributeError(q["name"])
                if isinstance(value, type) and issubclass(value, Exception):
                    reply = {"exception": lineage(value)}
                else:
                    reply = {"function": True} if isinstance(value, types.FunctionType) else {"value": encode(value)}
            else:
                reply = {"module": True}
        except BaseException as e:
            reply = {"raises": lineage(type(e)), "message": str(e)}
        answers.write(json.dumps(reply) + "\n")
        answers.flush()


def lineage(cls):
    return [c.__name__ for c in cls.__mro__]


# ------------------------------------------------------------------ the process with the tests

class Link:
    """The other end of serve()."""

    def __init__(self, process):
        self.process, self.classes = process, {}

    def ask(self, **request):
        try:
            self.process.stdin.write(json.dumps(request).encode() + b"\n")
            self.process.stdin.flush()
            line = self.process.stdout.readline(1 << 20)
        except OSError:
            line = b""
        if not line.endswith(b"\n"):
            raise RuntimeError("the tested code gave no answer")
        reply = json.loads(line)
        if "raises" in reply:
            raise self.exception(reply["raises"])(reply["message"])
        return reply

    def exception(self, names):
        """The built-in exception, or a local class of the same name on top of its first built-in parent."""
        builtin = (getattr(builtins, n, None) for n in names)
        known = next((c for c in builtin if isinstance(c, type) and issubclass(c, Exception)), RuntimeError)
        return known if known.__name__ == names[0] else self.classes.setdefault(names[0], type(names[0], (known,), {}))


class StandIn(types.ModuleType):
    """A module of the tested package, as the tests see it."""

    def __getattr__(self, name):
        if name.startswith("__"):
            raise AttributeError(name)
        link, module = self.__dict__["link"], self.__name__
        try:
            what = link.ask(module=module, name=name)
        except AttributeError:
            return importlib.import_module(f"{module}.{name}")
        if "exception" in what:
            return link.exception(what["exception"])
        if "value" in what:
            return decode(what["value"])
        return lambda *args, **kwargs: decode(link.ask(module=module, name=name, args=[encode(a) for a in args],
                                                       kwargs={k: encode(v) for k, v in kwargs.items()})["value"])


class Imports:
    """Finds the tests in memory and the tested package at the other end of the link."""

    def __init__(self, tests, packages, link):
        self.tests = {module_name(p): text for p, text in tests.items()}
        self.packages, self.link = packages, link

    def find_spec(self, name, path=None, target=None):
        ours = name in self.tests or any(t.startswith(name + ".") for t in self.tests)
        if ours or name.split(".")[0] in self.packages:
            return importlib.machinery.ModuleSpec(name, self, is_package=True)

    def create_module(self, spec):
        return None if spec.name.split(".")[0] not in self.packages else StandIn(spec.name)

    def exec_module(self, module):
        if isinstance(module, StandIn):
            module.__dict__["link"] = self.link
            self.link.ask(module=module.__name__)
        else:
            exec(compile(self.tests.get(module.__name__, ""), module.__name__, "exec"), module.__dict__)


def module_name(path):
    return path.removesuffix(".py").removesuffix("/__init__").replace("/", ".")


def run_unittest(names):
    """{name of the test: "ok", "skipped" or the error}"""
    seen = {}

    class Result(unittest.TestResult):
        def startTest(self, test):
            seen[test.id()] = "ok"

        def addSkip(self, test, reason):
            seen[test.id()] = "skipped"

        def addError(self, test, err):
            seen[test.id()] = f"{err[0].__name__}: {err[1]}"[:300]

        def addSubTest(self, test, subtest, err):
            if err:
                self.addError(test, err)

        def addUnexpectedSuccess(self, test):
            seen[test.id()] = "unexpected success"

        addFailure = addError

    for name in names:
        try:
            unittest.defaultTestLoader.loadTestsFromModule(importlib.import_module(name)).run(Result())
        except Exception as e:
            seen[name] = f"cannot be loaded: {type(e).__name__}: {e}"[:300]
    return seen


def start(root, *args, **options):
    """A process with the agent's code: in its own session, without our environment, as `nobody` if we are root."""
    user = {"user": "nobody", "group": "nogroup", "extra_groups": []} if sys.platform == "linux" and os.geteuid() == 0 else {}
    env = {"PATH": os.environ.get("PATH", ""), "HOME": root, "LANG": "C.UTF-8"}
    return subprocess.Popen([sys.executable, *args], cwd=root, env=env, start_new_session=True, stdin=subprocess.PIPE,
                            stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, **user, **options)


def stop(process):
    """Ends the process and all it has started; code that keeps starting new ones needs several rounds."""
    for _ in range(100):
        try:
            os.killpg(process.pid, signal.SIGKILL)
        except (ProcessLookupError, PermissionError):
            return
        process.poll()
        time.sleep(0.01)


def test(request):
    """request: files {path: base64} of the agent without its tests, tests {path: text}, packages (the names
    the tests import from the tested code), mode, runner."""
    tests = request["tests"]
    names = [module_name(p) for p in tests if p.rsplit("/", 1)[-1] not in ("__init__.py", "conftest.py")]
    same = request.get("mode") == "same-process"
    files = {p: base64.b64decode(c) for p, c in request["files"].items()}
    if request.get("runner") == "pytest" and importlib.util.find_spec("pytest") is None:
        sys.exit("pytest is not installed in the grader's container; see README.md")  # not a failure of the agent
    if same:
        files |= {p: text.encode() for p, text in tests.items()}
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as root:
        root = os.path.realpath(root)
        try:
            for name, content in files.items():
                path = Path(root) / name
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(content)
        except (FileExistsError, NotADirectoryError, IsADirectoryError):
            return {"all tests": "the agent left a file where a folder belongs, or the reverse"}
        os.chmod(root, 0o777 if same else 0o755)  # pytest writes its report there
        if same and request.get("runner") == "pytest":
            process = start(root, "-m", "pytest", "-q", "-p", "no:cacheprovider", "--junitxml=report.xml", *tests)
        else:
            process = start(root, "-I", os.path.abspath(__file__), "together" if same else "serve", root)
        timer = threading.Timer(request.get("timeout", TIMEOUT), stop, [process])
        timer.start()
        try:
            if same:
                out, _ = process.communicate(json.dumps(names).encode())
                return junit(Path(root) / "report.xml") if request.get("runner") == "pytest" else json.loads(out.splitlines()[-1])
            sys.meta_path.insert(0, Imports(tests, set(request["packages"]), Link(process)))
            return run_unittest(names)
        except (ValueError, IndexError, OSError) as e:
            return {"all tests": f"no result: {type(e).__name__}"}
        finally:
            timer.cancel()
            stop(process)


def junit(path):
    from xml.etree import ElementTree
    return {f"{c.get('classname')}.{c.get('name')}": "ok" if not len(c) else "skipped" if c.find("skipped") is not None else "failed"
            for c in ElementTree.parse(path).iter("testcase")}


if __name__ == "__main__":
    command, *rest = sys.argv[1:]
    if command == "snapshot":
        with open(rest[1], "w") as f:
            json.dump(snapshot(rest[0]), f)  # piece by piece, to save memory
    elif command == "serve":
        serve(rest[0])
    elif command == "together":
        sys.path[:0] = [rest[0], os.path.join(rest[0], "src")]
        report, sys.stdout = sys.stdout, open(os.devnull, "w")
        print(json.dumps(run_unittest(json.load(sys.stdin))), file=report)
    else:
        print(json.dumps(test(json.load(sys.stdin))))
