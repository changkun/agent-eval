"""The language of what a script prints: Chinese by default, English with --lang en.

    from lang import by_lang
    print(by_lang(f"被测系统 {s}：{n} 个任务", f"System under test {s}: {n} tasks"))

Both texts stand next to each other in the source. The English prints the same lines in the
same order with the same numbers; tools/program_output.py checks that. The option is taken
out of sys.argv here, before a script's own argparse sees it, so it works in any position and
does not change --help. Import this module before the modules whose texts depend on it.
"""

from __future__ import annotations

import sys

LANGS = ("zh", "en")


def _take(argv: list[str]) -> str:
    lang = "zh"
    i = 1
    while i < len(argv):
        if argv[i] == "--lang":
            lang = argv[i + 1] if i + 1 < len(argv) else ""
            del argv[i:i + 2]
        elif argv[i].startswith("--lang="):
            lang = argv.pop(i).split("=", 1)[1]
        else:
            i += 1
    if lang not in LANGS:
        sys.exit("--lang: zh or en")
    return lang


LANG = _take(sys.argv)


def by_lang(zh, en):
    """The text in the chosen language."""
    return en if LANG == "en" else zh
