"""Turn an edition PDF into clean page texts and read its masthead."""

from __future__ import annotations

import io
import re
from dataclasses import dataclass
from datetime import date

import pdfplumber

from .layout import Line, Word, reading_order

# "Edição nº 2171 - 29/10/2026" appears at the top of every page.
MASTHEAD = re.compile(r"Edi[çc][ãa]o\s*n[º°o.]*\s*(\d{3,5})\s*-\s*(\d{2})/(\d{2})/(\d{4})")


@dataclass(frozen=True)
class Masthead:
    edition: int
    date: date


# Repeated on every page; not part of any act.
PAGE_FURNITURE = re.compile(
    r"^(BOLETIM OFICIAL|Prefeitura Municipal de Valença - RJ"
    r"|Edição nº \d+ - \d{2}/\d{2}/\d{4}.*|Página \d+|www\.valenca\.rj\.gov\.br)$"
)


def page_lines(pdf_bytes: bytes) -> list[list[Line]]:
    """Lines of each page in reading order, page furniture removed."""
    pages = []
    with pdfplumber.open(io.BytesIO(pdf_bytes)) as pdf:
        for page in pdf.pages:
            words = [
                Word(w["text"], w["x0"], w["x1"], w["top"], "bold" in w["fontname"].lower())
                for w in page.extract_words(extra_attrs=["fontname"])
            ]
            lines = reading_order(words, page.width)
            pages.append([l for l in lines if not PAGE_FURNITURE.match(l.text)])
    return pages


def page_texts(pdf_bytes: bytes) -> list[str]:
    return ["\n".join(l.text for l in lines) for lines in page_lines(pdf_bytes)]


def masthead(pages: list[str]) -> Masthead | None:
    for text in pages[:2]:
        match = MASTHEAD.search(text)
        if match:
            number, day, month, year = match.groups()
            return Masthead(int(number), date(int(year), int(month), int(day)))
    return None
