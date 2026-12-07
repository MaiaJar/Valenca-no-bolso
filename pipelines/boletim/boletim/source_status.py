"""Newest edition listed on the Prefeitura's Boletim page (ADR 0056).

The site tells visitors when the Prefeitura stops adding editions to its page,
so this records which edition is on top of the list and when it was checked.
It is a fact copied from the official page, not a summary, so the workflow
commits it straight to main.
"""

from __future__ import annotations

import json
from datetime import date
from pathlib import Path
from typing import Callable

from . import edition

OUT = Path(__file__).resolve().parents[3] / "data" / "boletim-source.json"
SCHEMA_VERSION = 1


def stored_heads(data_dir: Path | None = None) -> dict[str, tuple[int, str]]:
    """Edition number and date of every stored edition, by each of its URLs."""
    heads: dict[str, tuple[int, str]] = {}
    for file in (data_dir or edition.DATA_DIR).glob("*.json"):
        data = json.loads(file.read_text(encoding="utf-8"))
        for url in [data["url"], *data.get("otherUrls", [])]:
            heads[url] = (data["edition"], data["date"])
    return heads


def newest(
    urls: list[str],
    known: dict[str, tuple[int, str]],
    read_head: Callable[[str], tuple[int, str] | None],
    look: int = 3,
) -> dict | None:
    """Highest edition among the first `look` PDFs of the page (the page lists newest first).

    Stored editions are not downloaded again; the others are read from the PDF masthead.
    """
    best: dict | None = None
    for url in urls[:look]:
        head = known.get(url) or read_head(url)
        if head is None:
            continue
        number, day = head
        if best is None or number > best["edition"]:
            best = {"edition": number, "date": day, "url": url}
    return best


def build(list_url: str, latest: dict, today: date) -> dict:
    return {
        "schemaVersion": SCHEMA_VERSION,
        "listUrl": list_url,
        "latest": latest,
        "checkedAt": today.isoformat(),
    }


def save(data: dict, out: Path = OUT) -> None:
    out.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
