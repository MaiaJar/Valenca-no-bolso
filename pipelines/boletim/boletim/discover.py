"""Find the edition PDFs listed on the Prefeitura's yearly Boletim page.

The file names are not a reliable edition number (BO_21411.pdf is edition
2141, BO_21381_e5A3pcC.pdf is 2138), so this only returns URLs. The edition
number and date come from the PDF masthead (see pdftext.masthead).
"""

from __future__ import annotations

import re

YEAR_PAGES = {
    2026: "https://valenca.rj.gov.br/page/10d11e2c-dab2-48c5-84ad-7529cc6b033c/boletim-2026",
}

PDF_URL = re.compile(
    r"https://gestor\.valenca\.rj\.gov\.br/uploads/files/valenca/BO_[A-Za-z0-9_]+\.pdf"
)


def pdf_urls(html: str) -> list[str]:
    """Edition PDF URLs in page order, without repeats."""
    seen: dict[str, None] = {}
    for match in PDF_URL.finditer(html):
        seen.setdefault(match.group(0), None)
    return list(seen)
