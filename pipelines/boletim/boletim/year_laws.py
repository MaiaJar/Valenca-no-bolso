"""New laws for "Pergunte às leis", read on their own (ADR 0033).

The Prefeitura lists every ordinary and complementary law of a year on a page
per year, linked from its "Leis" page, each with the PDF signed and published
in the Boletim Oficial. From FIRST_YEAR on, each law becomes
data/laws/lei-<n>-<year>.json (or lei-complementar-...), with its date, its
ementa (the summary in quotes under the number) and its articles. The weekly
run reads only laws that are not there yet.

Budget laws that open "crédito adicional" are left out: their articles are
tables of budget codes that read as noise, and they change no rule a reader
would look up. They are recorded in data/law-skips.json so they are not read
again every week.
"""
from __future__ import annotations

import html
import re
from dataclasses import dataclass

from .laws import LEIS_PAGE, Source, split_articles
from .layout import Line

FIRST_YEAR = 2026
SITE = "https://valenca.rj.gov.br"

# Year pages linked from the "Leis" page: /page/<uuid>/leis-ordinarias-2026
YEAR_PAGE = re.compile(r'href="((?:https://valenca\.rj\.gov\.br)?/page/[0-9a-f-]+/leis-(ordinarias|complementares)-(\d{4}))"')
# A law on a year page: link to the PDF whose text has its number.
LAW_LINK = re.compile(r'<a\b[^>]*href="(https://gestor\.valenca\.rj\.gov\.br/[^"]+\.pdf)"[^>]*>(.*?)</a>', re.S | re.I)
NUMBER = re.compile(r"(\d[\d.]*)\s*$")

MONTHS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"]
DATE = re.compile(r"^(\d{1,2})º?\s+de\s+(" + "|".join(MONTHS) + r")\s+de\s+(\d{4})$", re.I)
# "LEI N.º 4.060/2026", "LEI N 0 4.045/2026" (º read as 0), "LEI COMPLEMENTAR Nº 298/2026"
TITLE_LINE = re.compile(r"^LEI\b.*\d\s*/\s*\d{4}", re.I)
# "Art. 1 0 -": the º of the first articles read as a separate 0.
LOOSE_ORDINAL = re.compile(r"^(Art\.?\s*\d)\s+0(?=\s*[-–.:]|\s+[A-ZÀ-Ú])")
BODY_START = re.compile(r"^(A C[âa]mara Municipal|O PREFEITO|Art\.?\s*1)", re.I)
# Header and footer of the Câmara's letterhead, on every page.
LETTERHEAD = re.compile(
    r"^(C[ÂA]MARA MUNICIPAL DE VALEN[ÇC]A|ESTADO DO RIO DE JANEIRO|Pra[çc]a XV de Novembro|CNPJ|\**\s*Publicad[ao] no Boletim|[–-]\s*\d{2}/\d{2}/\d{4}$)",
    re.I,
)
CLOSING = re.compile(r"^(Valen[çc]a,\s*\d{1,2}º?\s+de\s|Usando das atribui)", re.I)
CREDIT = re.compile(r"cr[ée]dito (adicional|suplementar|especial)", re.I)


@dataclass(frozen=True)
class Listed:
    kind: str  # "ordinaria" | "complementar"
    number: int
    year: int
    url: str
    page: str

    @property
    def slug(self) -> str:
        return f"{'lei-complementar' if self.kind == 'complementar' else 'lei'}-{self.number}-{self.year}"

    @property
    def title(self) -> str:
        n = f"{self.number:,}".replace(",", ".")
        return f"{'Lei Complementar' if self.kind == 'complementar' else 'Lei'} nº {n}/{self.year}"


def year_pages(leis_html: str) -> list[tuple[str, int, str]]:
    """(kind, year, url) for every year page from FIRST_YEAR on."""
    out = {}
    for href, kind, year in YEAR_PAGE.findall(leis_html):
        if int(year) >= FIRST_YEAR:
            url = href if href.startswith("http") else SITE + href
            out[url] = ("ordinaria" if kind == "ordinarias" else "complementar", int(year), url)
    return sorted(out.values())


def listed_laws(year_html: str, kind: str, year: int, page: str) -> list[Listed]:
    seen: dict[int, Listed] = {}
    for url, text in LAW_LINK.findall(year_html):
        label = html.unescape(re.sub(r"<[^>]+>", " ", text)).strip()
        if not re.match(r"^lei", label, re.I):
            continue
        match = NUMBER.search(label)
        if match:
            number = int(match.group(1).replace(".", ""))
            seen.setdefault(number, Listed(kind, number, year, url, page))
    return sorted(seen.values(), key=lambda x: -x.number)


def sentence_case(text: str) -> str:
    letters = [c for c in text if c.isalpha()]
    if letters and sum(c.isupper() for c in letters) / len(letters) > 0.8:
        text = text.lower()
        text = text[0].upper() + text[1:]
    return text


def header(pages: list[list[Line]]) -> tuple[str | None, str]:
    """The law's date (ISO) and its ementa, from the lines above the body."""
    lines = [l.text.strip() for l in pages[0]] if pages else []
    date = None
    ementa: list[str] = []
    started = False
    for text in lines:
        if not text or LETTERHEAD.match(text):
            continue
        if TITLE_LINE.match(text):
            started = True
            continue
        if not started:
            continue
        if BODY_START.match(text):
            break
        found = DATE.match(text)
        if found:
            day, month, year = found.groups()
            date = f"{year}-{MONTHS.index(month.lower()) + 1:02d}-{int(day):02d}"
            continue
        if re.match(r"^Autor(ia)?\b", text, re.I):
            continue
        ementa.append(text)
    joined = re.sub(r"\s+", " ", " ".join(ementa)).strip()
    # Some PDFs write "Ementa: “...”", sometimes after leftover header words: keep what follows the last label.
    joined = re.split(r"\bEmenta\s*:", joined, flags=re.I)[-1]
    joined = joined.strip().strip("“”\"' ").strip()
    joined = re.sub(r"\s+([,.])", r"\1", joined)
    joined = re.sub(r"\.{2,}$", ".", joined)
    joined = sentence_case(joined)
    return date, joined[:1].upper() + joined[1:]


def is_budget_credit(ementa: str) -> bool:
    return bool(CREDIT.search(ementa))


def tidy(pages: list[list[Line]]) -> list[list[Line]]:
    return [[Line(LOOSE_ORDINAL.sub(r"\1º", l.text.strip()), l.bold) for l in page] for page in pages]


def read(listed: Listed, pages: list[list[Line]]):
    """(Source, articles, extra) for a law, or a reason to skip it."""
    pages = tidy(pages)
    date, ementa = header(pages)
    if not ementa:
        scanned = sum(len(l.text) for page in pages for l in page) < 200
        return None, "PDF sem texto (imagem escaneada)" if scanned else "sem ementa"
    if is_budget_credit(ementa):
        return None, "crédito orçamentário"
    articles = split_articles(pages, max_jump=1, noise=LETTERHEAD, end=CLOSING)
    if not articles:
        return None, "sem artigos"
    n = f"{listed.number:,}".replace(",", ".")
    short = f"{'Lei Complementar' if listed.kind == 'complementar' else 'Lei'} {n}/{listed.year}"
    source = Source(listed.slug, listed.title, short, ementa, listed.url, listed.page)
    extra = {"law": {"kind": listed.kind, "number": listed.number, "year": listed.year, **({"date": date} if date else {})}}
    return (source, articles, extra), None


__all__ = ["FIRST_YEAR", "LEIS_PAGE", "Listed", "header", "is_budget_credit", "listed_laws", "read", "year_pages"]
