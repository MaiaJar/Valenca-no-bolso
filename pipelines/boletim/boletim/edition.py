"""Build and store the JSON for one edition (contract: site/src/schemas/boletim.ts)."""

from __future__ import annotations

import json
from datetime import date
from pathlib import Path

from . import acts as acts_mod
from .layout import Line
from .pdftext import Masthead
from .redact import redact

DATA_DIR = Path(__file__).resolve().parents[3] / "data" / "boletim"
SCHEMA_VERSION = 1
TITLE_FIXES = Path(__file__).resolve().parents[1] / "title_fixes.json"


def title_fixes() -> dict[tuple[int, int, str], str]:
    """(edition, page, title read) -> title checked on the page image."""
    if not TITLE_FIXES.exists():
        return {}
    fixes = json.loads(TITLE_FIXES.read_text(encoding="utf-8"))["fixes"]
    return {(f["edition"], f["page"], f["from"]): f["to"] for f in fixes}


def build(head: Masthead, url: str, pages: list[list[Line]], read_at: date) -> dict:
    found = acts_mod.split(pages)
    fixes = title_fixes()
    items = []
    for number, act in enumerate(found, start=1):
        item = {
            "id": f"{head.edition}-{number:03d}",
            "page": act.page,
            "kind": act.kind,
            "title": redact(fixes.get((head.edition, act.page, act.title), act.title)),
        }
        if act.section:
            item["section"] = act.section
        subject = acts_mod.subject(act)
        if subject:
            item["subject"] = subject
        value = acts_mod.amount(act)
        if value is not None:
            item["amountBRL"] = value
        items.append(item)
    return {
        "schemaVersion": SCHEMA_VERSION,
        "edition": head.edition,
        "date": head.date.isoformat(),
        "url": url,
        "otherUrls": [],
        "pages": len(pages),
        "readAt": read_at.isoformat(),
        "acts": items,
    }


def path_for(edition: int, data_dir: Path | None = None) -> Path:
    return (data_dir or DATA_DIR) / f"{edition}.json"


def known_urls(data_dir: Path | None = None) -> set[str]:
    urls: set[str] = set()
    for file in (data_dir or DATA_DIR).glob("*.json"):
        data = json.loads(file.read_text(encoding="utf-8"))
        urls.add(data["url"])
        urls.update(data.get("otherUrls", []))
    return urls


def save(data: dict, data_dir: Path | None = None) -> Path:
    data_dir = data_dir or DATA_DIR
    data_dir.mkdir(parents=True, exist_ok=True)
    target = path_for(data["edition"], data_dir)
    target.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return target


def add_other_url(edition: int, url: str, data_dir: Path | None = None) -> None:
    """Same edition uploaded twice under different file names."""
    target = path_for(edition, data_dir)
    data = json.loads(target.read_text(encoding="utf-8"))
    if url != data["url"] and url not in data["otherUrls"]:
        data["otherUrls"].append(url)
        save(data, data_dir)
