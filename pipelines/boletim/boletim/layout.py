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


def find_gutter(rows: list[list[Word]], width: float) -> float | None:
    """x of the gap between the two columns, or None for a one-column page.

    Looks in the middle 40% of the page for the x crossed by the fewest rows.
    Columns are justified, so they rarely meet exactly at width / 2.
    """
    if not rows:
        return None
    start, end = int(width * 0.3), int(width * 0.7)
    best_x, best_hits = None, None
    for x in range(start, end + 1):
        hits = sum(1 for row in rows if any(w.x0 < x < w.x1 for w in row))
        # Prefer the point closest to the centre among equally empty ones.
        if best_hits is None or hits < best_hits or (
            hits == best_hits and abs(x - width / 2) < abs(best_x - width / 2)
        ):
            best_x, best_hits = x, hits
    if best_hits > len(rows) * 0.3:
        return None
    return float(best_x)


def single_column(words: list[Word]) -> list[Line]:
    """Rows top to bottom, for one-column documents such as consolidated laws."""
    return [_line(row) for row in _group(words)]


def reading_order(words: list[Word], width: float) -> list[Line]:
    rows = _group(words)
    gutter = find_gutter(rows, width)
    if gutter is None:
        return [_line(row) for row in rows]
    mid = gutter
    out: list[Line] = []
    left: list[Line] = []
    right: list[Line] = []

    def flush():
        out.extend(left)
        out.extend(right)
        left.clear()
        right.clear()

    previous_spanning = False
    for row in rows:
        left_x, right_x = min(w.x0 for w in row), max(w.x1 for w in row)
        centred = abs((left_x + right_x) / 2 - mid) < width * 0.06 and right_x - left_x < width * 0.7
        both_sides = any(w.x1 <= mid for w in row) and any(w.x0 >= mid for w in row)
        crossing = any(w.x0 < mid < w.x1 for w in row)
        # A centred title wraps into short lines that may sit on one side of
        # the gap; they belong to the title above, not to a column.
        if crossing or (centred and (both_sides or previous_spanning)):
            flush()
            out.append(_line(row))
            previous_spanning = True
            continue
        previous_spanning = False
        lpart = [w for w in row if w.x1 <= mid]
        rpart = [w for w in row if w.x0 >= mid]
        if lpart:
            left.append(_line(lpart))
        if rpart:
            right.append(_line(rpart))
    flush()
    return out
