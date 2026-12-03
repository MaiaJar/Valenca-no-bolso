"""Turn an edition PDF into clean page texts and read its masthead."""

from __future__ import annotations

import io
import re
from dataclasses import dataclass
from datetime import date

import pdfplumber

# "Edição nº 2171 - 29/10/2026" appears at the top of every page.
MASTHEAD = re.compile(r"Edi[çc][ãa]o\s*n[º°o.]*\s*(\d{3,5})\s*-\s*(\d{2})/(\d{2})/(\d{4})")


@dataclass(frozen=True)
class Masthead:
    edition: int
    date: date


def page_texts(pdf_bytes: bytes) -> list[str]:
    with pdfplumber.open(io.BytesIO(pdf_bytes)) as pdf:
        return [page.extract_text() or "" for page in pdf.pages]


def masthead(pages: list[str]) -> Masthead | None:
    for text in pages[:2]:
        match = MASTHEAD.search(text)
        if match:
            number, day, month, year = match.groups()
            return Masthead(int(number), date(int(year), int(month), int(day)))
    return None
