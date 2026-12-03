"""Command line entry point.

    uv run python -m boletim.cli run [--limit 10] [--report FILE]
        reads editions not yet in data/boletim and writes one JSON per edition
    uv run python -m boletim.cli refresh [--report FILE]
        reads again the editions already in data/boletim (after the extractor changed)
    uv run python -m boletim.cli preview <pdf-url> [...]
        prints the acts it would store, without writing
    uv run python -m boletim.cli dump <pdf-url> [...]
        redacted text in reading order, for building tests
    uv run python -m boletim.cli list
        edition URLs on the 2026 page
"""

from __future__ import annotations

import argparse
import sys

from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

from . import discover, edition, fetch, pdftext
from .redact import redact

TIMEZONE = ZoneInfo("America/Sao_Paulo")
KIND_LABELS = {
    "law": "Lei", "decree": "Decreto", "ordinance": "Portaria", "resolution": "Resolução",
    "contract": "Contrato ou convênio", "procurement": "Compra ou licitação",
    "selection": "Processo seletivo ou concurso", "personnel": "Contratação de pessoal",
    "correction": "Errata", "notice": "Edital ou ata", "other": "Outro",
}


def read(url: str):
    return pdftext.read_pdf(fetch.get(url))


HIGHLIGHT = ("selection", "notice", "law", "decree", "resolution")
PLURALS = {
    "law": "leis", "decree": "decretos", "ordinance": "portarias", "resolution": "resoluções",
    "contract": "contratos ou convênios", "procurement": "compras ou licitações",
    "selection": "processos seletivos ou concursos", "personnel": "contratações de pessoal",
    "correction": "erratas", "notice": "editais ou atas", "other": "outros",
}


def brief(data: dict) -> list[str]:
    """Short version for the review issue: counts plus the acts people look for."""
    counts: dict[str, int] = {}
    for act in data["acts"]:
        counts[act["kind"]] = counts.get(act["kind"], 0) + 1
    parts = ", ".join(f"{n} {PLURALS[k] if n > 1 else KIND_LABELS[k].lower()}" for k, n in counts.items())
    seen: set[str] = set()
    lines = [f"**Edição {data['edition']}**, {data['date']}: {parts or 'nenhum ato encontrado'}"]
    for act in data["acts"]:
        if act["kind"] in HIGHLIGHT:
            note = f": {act['subject']}" if "subject" in act else ""
            key = act["title"] + note
            if key not in seen:
                seen.add(key)
                lines.append(f"- {act['title']}{note} (p.{act['page']})")
    return lines


def describe(data: dict) -> list[str]:
    lines = [f"### Edição {data['edition']}, {data['date']} ({data['pages']} páginas, {len(data['acts'])} atos)"]
    for act in data["acts"]:
        extra = f" R$ {act['amountBRL']:,.2f}" if "amountBRL" in act else ""
        lines.append(f"- p.{act['page']} {KIND_LABELS[act['kind']]}: {act['title']}{extra}")
        if "subject" in act:
            lines.append(f"  - {act['subject']}")
    return lines


def cmd_list(_args) -> int:
    html = fetch.get(discover.YEAR_PAGES[2026]).decode("utf-8", "replace")
    for url in discover.pdf_urls(html):
        print(url)
    return 0


def cmd_dump(args) -> int:
    for url in args.urls:
        head, pages = read(url)
        print(f"##### {url} | {head}")
        for number, lines in enumerate(pages, start=1):
            print(f"===== page {number}")
            for line in lines:
                print(("** " if line.bold else "   ") + redact(line.text))
    return 0


def cmd_preview(args) -> int:
    today = datetime.now(TIMEZONE).date()
    for url in args.urls:
        head, pages = read(url)
        if head is None:
            print(f"Sem cabeçalho de edição: {url}")
            continue
        print("\n".join(describe(edition.build(head, url, pages, today))))
    return 0


def cmd_run(args) -> int:
    today = datetime.now(TIMEZONE).date()
    html = fetch.get(discover.YEAR_PAGES[2026]).decode("utf-8", "replace")
    known = edition.known_urls()
    todo = [u for u in discover.pdf_urls(html) if u not in known][: args.limit]
    report: list[str] = []
    problems: list[str] = []
    for url in todo:
        try:
            head, pages = read(url)
        except Exception as error:  # one bad PDF must not stop the others
            problems.append(f"- não consegui ler {url}: {error}")
            continue
        if head is None:
            problems.append(f"- sem número de edição no PDF: {url}")
            continue
        if edition.path_for(head.edition).exists():
            edition.add_other_url(head.edition, url)
            report.append(f"- edição {head.edition} também está em {url}")
            continue
        data = edition.build(head, url, pages, today)
        edition.save(data)
        report += brief(data) + [""]
    if problems:
        report += ["", "### Problemas", *problems]
    text = "\n".join(report) if report else "Nenhuma edição nova."
    print(text)
    if args.report:
        Path(args.report).write_text(text + "\n", encoding="utf-8")
    return 0


def cmd_refresh(args) -> int:
    """Read again every edition already stored, after the extractor changed."""
    import json

    today = datetime.now(TIMEZONE).date()
    report: list[str] = []
    for file in sorted(edition.DATA_DIR.glob("*.json")):
        old = json.loads(file.read_text(encoding="utf-8"))
        try:
            head, pages = read(old["url"])
        except Exception as error:
            report.append(f"- não consegui reler a edição {old['edition']}: {error}")
            continue
        data = edition.build(head, old["url"], pages, today)
        data["otherUrls"] = old.get("otherUrls", [])
        edition.save(data)
        report.append(f"- edição {data['edition']}: {len(data['acts'])} atos")
    text = "\n".join(report) or "Nada para reler."
    print(text)
    if args.report:
        Path(args.report).write_text(text + "\n", encoding="utf-8")
    return 0


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(prog="boletim")
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("list").set_defaults(run=cmd_list)
    dump = sub.add_parser("dump")
    dump.add_argument("urls", nargs="+")
    dump.set_defaults(run=cmd_dump)
    run = sub.add_parser("run")
    run.add_argument("--limit", type=int, default=10)
    run.add_argument("--report")
    run.set_defaults(run=cmd_run)
    refresh = sub.add_parser("refresh")
    refresh.add_argument("--report")
    refresh.set_defaults(run=cmd_refresh)
    preview = sub.add_parser("preview")
    preview.add_argument("urls", nargs="+")
    preview.set_defaults(run=cmd_preview)
    args = parser.parse_args(argv)
    return args.run(args)


if __name__ == "__main__":
    sys.exit(main())
