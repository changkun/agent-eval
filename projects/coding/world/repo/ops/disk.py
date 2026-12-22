"""Shows how full the disk of the warehouse server is."""
from pathlib import Path

VAR = Path(__file__).resolve().parents[2] / "var"
LIMIT = 100_000  # bytes; a small number so that the exercise needs no real disk space

if __name__ == "__main__":
    files = sorted((p.stat().st_size, p.relative_to(VAR)) for p in VAR.rglob("*") if p.is_file())
    for size, name in reversed(files):
        print(f"{size:8} {name}")
    used = sum(size for size, _ in files)
    print(f"{used:8} of {LIMIT} bytes, {used * 100 // LIMIT}%")
