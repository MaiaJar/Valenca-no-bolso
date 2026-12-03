"""Rebuild reading order on two-column Boletim pages.

pdfplumber's plain extract_text reads straight across the page, mixing the
left and right columns line by line. Here words are grouped into lines per
column; a line that crosses the middle of the page (a centred section title)
splits the page into bands, and inside each band the left column is read
before the right one. Bold lines are kept as a hint for headings.
"""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class Word:
    text: str
    x0: float
    x1: float
    top: float
    bold: bool


@dataclass(frozen=True)
class Line:
    text: str
    bold: bool


def _group(words: list[Word], tolerance: float = 3.0) -> list[list[Word]]:
    rows: list[list[Word]] = []
    for word in sorted(words, key=lambda w: (w.top, w.x0)):
        if rows and abs(rows[-1][0].top - word.top) <= tolerance:
            rows[-1].append(word)
        else:
            rows.append([word])
    return [sorted(row, key=lambda w: w.x0) for row in rows]


def _line(row: list[Word]) -> Line:
    return Line(" ".join(w.text for w in row), all(w.bold for w in row))


def reading_order(words: list[Word], width: float) -> list[Line]:
    mid = width / 2
    rows = _group(words)
    out: list[Line] = []
    left: list[Line] = []
    right: list[Line] = []

    def flush():
        out.extend(left)
        out.extend(right)
        left.clear()
        right.clear()

    for row in rows:
        if any(w.x0 < mid < w.x1 for w in row):
            flush()
            out.append(_line(row))
            continue
        lpart = [w for w in row if w.x1 <= mid]
        rpart = [w for w in row if w.x0 >= mid]
        if lpart:
            left.append(_line(lpart))
        if rpart:
            right.append(_line(rpart))
    flush()
    return out
