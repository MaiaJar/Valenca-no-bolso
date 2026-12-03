"""Command line entry point.

    uv run python -m boletim.cli dump <pdf-url> [...]   # redacted text, for building tests
    uv run python -m boletim.cli list                   # edition URLs on the 2026 page
"""

from __future__ import annotations

import argparse
import sys

from . import discover, fetch, pdftext
from .redact import redact


def cmd_list(_args) -> int:
    html = fetch.get(discover.YEAR_PAGES[2026]).decode("utf-8", "replace")
    for url in discover.pdf_urls(html):
        print(url)
    return 0


def cmd_dump(args) -> int:
    for url in args.urls:
        pages = pdftext.page_texts(fetch.get(url))
        head = pdftext.masthead(pages)
        print(f"##### {url} | {head}")
        for number, text in enumerate(pages, start=1):
            print(f"===== page {number}")
            print(redact(text))
    return 0


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(prog="boletim")
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("list").set_defaults(run=cmd_list)
    dump = sub.add_parser("dump")
    dump.add_argument("urls", nargs="+")
    dump.set_defaults(run=cmd_dump)
    args = parser.parse_args(argv)
    return args.run(args)


if __name__ == "__main__":
    sys.exit(main())
