"""Split the city's main laws into articles for "Pergunte às leis" (ADR 0021).

The PDFs are the consolidated texts the Prefeitura publishes on its Legislação
pages. Each law becomes data/laws/<slug>.json with one entry per article, the
headings it sits under (Título, Capítulo...) and the PDF page it starts on.
"""

from __future__ import annotations

import re
from collections import Counter
from dataclasses import dataclass, field

from .layout import Line

GESTOR = "https://gestor.valenca.rj.gov.br/uploads"
LEIS_PAGE = "https://valenca.rj.gov.br/page/641eebbd-c9ee-4c75-b2e8-249798e23e2f/leis"
CODIGOS_PAGE = "https://valenca.rj.gov.br/page/1b105051-4061-4155-9189-706b7c872d5d/codigos"


@dataclass(frozen=True)
class Source:
    slug: str
    title: str
    short_title: str
    about: str
    url: str
    listed_on: str
    note: str | None = None


CORPUS: list[Source] = [
    Source(
        "lei-organica", "Lei Orgânica do Município de Valença", "Lei Orgânica",
        "A lei maior da cidade: como funcionam a Prefeitura e a Câmara, direitos e deveres do Município.",
        f"{GESTOR}/uploads/2024/04/LEI-ORGANICA-ATUALIZADA-19-04-2024.pdf", LEIS_PAGE,
        "Texto atualizado até 19/04/2024. Depois dele vieram as Emendas 28/2024 e 29/2025, publicadas à parte.",
    ),
    Source(
        "emenda-lei-organica-28-2024", "Emenda à Lei Orgânica nº 28/2024", "Emenda 28 à Lei Orgânica",
        "Altera dispositivos da Lei Orgânica.",
        f"{GESTOR}/uploads/2025/01/Emenda-a-Lei-Organica-do-Municipio-n-28.pdf", LEIS_PAGE,
    ),
    Source(
        "emenda-lei-organica-29-2025", "Emenda à Lei Orgânica nº 29/2025", "Emenda 29 à Lei Orgânica",
        "Altera dispositivos da Lei Orgânica.",
        f"{GESTOR}/uploads/2025/08/EMENDA-A-LEI-ORGANICA-29.pdf", LEIS_PAGE,
    ),
    Source(
        "codigo-de-posturas", "Código de Posturas (Lei Complementar nº 280/2024)", "Código de Posturas",
        "Regras de convivência: limpeza, barulho, calçadas, comércio na rua, animais, obras e multas.",
        f"{GESTOR}/uploads/2024/12/lei-complementar-280-Codigo-de-Posturas.pdf", CODIGOS_PAGE,
    ),
    Source(
        "codigo-tributario", "Código Tributário (Lei Complementar nº 279/2024)", "Código Tributário",
        "Impostos e taxas da cidade: IPTU, ISS, ITBI, taxas, isenções, prazos e multas.",
        f"{GESTOR}/files/valenca/lei_complementar_279_-_C%C3%B3digo_Tribut%C3%A1rio_atualizada_em_20-08-26_kAq5p1h.pdf",
        CODIGOS_PAGE, "Versão compilada publicada pela Prefeitura, atualizada em 20/08/2026.",
    ),
    Source(
        "codigo-ambiental", "Código Ambiental (Lei nº 2.778/2014)", "Código Ambiental",
        "Proteção do meio ambiente: licenças, árvores, rios, poluição e infrações.",
        f"{GESTOR}/uploads/2025/08/LEI-No-2778-2014-compilada.pdf", CODIGOS_PAGE,
        "Versão compilada publicada pela Prefeitura, com a Lei nº 2.902/2016.",
    ),
    Source(
        "codigo-de-obras", "Código de Obras", "Código de Obras",
        "Regras para construir e reformar: licenças, projetos e normas das edificações.",
        f"{GESTOR}/uploads/2013/06/Codigo-de-obras.pdf", CODIGOS_PAGE,
        "Arquivo publicado pela Prefeitura em 2013. Confira na Prefeitura se há alterações posteriores.",
    ),
]


@dataclass
class Article:
    number: int
    suffix: str
    page: int
    path: list[str]
    lines: list[str] = field(default_factory=list)

    @property
    def id(self) -> str:
        return f"art-{self.number}" + (f"-{self.suffix.lower()}" if self.suffix else "")

    @property
    def label(self) -> str:
        ordinal = "º" if self.number < 10 else ""
        return f"Art. {self.number}{ordinal}" + (f"-{self.suffix}" if self.suffix else "")

    @property
    def text(self) -> str:
        return join_lines(self.lines)


# "Art. 1º -", "Art. 2o -", "Art . 20-", "Art. 28-A.", "Art. 812-A", "Art. 10 -"
ARTICLE = re.compile(r"^(?:Art|ART)\s*\.?\s*(\d{1,4})(?:\s*[º°o](?![a-zà-ú]))?(?:\s*\.)?(?:-([A-Z])(?![\wÀ-ú]))?\s*[-–.:]*\s*(.*)$")
HEADING = re.compile(r"^(LIVRO|T[ÍI]TULO|CAP[ÍI]TULO|SE[ÇC][ÃA]O|SUBSE[ÇC][ÃA]O)\b\s*(.*)$", re.IGNORECASE)
LEVELS = {"LIVRO": 0, "TITULO": 1, "CAPITULO": 2, "SECAO": 3, "SUBSECAO": 4}
NAMES = {0: "Livro", 1: "Título", 2: "Capítulo", 3: "Seção", 4: "Subseção"}
# Signatures and closing formulas end the text of the last article.
END = re.compile(r"^(Sala das Sess[õo]es|Gabinete do Prefeito|REGISTRE-SE|Prefeitura Municipal de Valen[çc]a, (em )?\d)", re.IGNORECASE)
NOISE = re.compile(r"^([oºª°]|\d{1,3}|[-–—_.\s]+)$")
# A new line of the article starts at an inciso, paragraph or item.
BREAK = re.compile(r"^([IVXLC]+\s*[-–.)]|§|Par[áa]grafo|[a-z]\)|\d+\s*[-–.)]\s)")
MAX_JUMP = 40


def fold(text: str) -> str:
    table = str.maketrans("ÍÇÃÁÉÓÚÂÊÔÕ", "ICAAEOUAEOO")
    return text.upper().translate(table)


def furniture(pages: list[list[Line]]) -> set[str]:
    """Lines repeated on many pages: headers, footers, publication notes."""
    if len(pages) < 4:
        return set()
    counts = Counter(t for page in pages for t in {l.text.strip() for l in page})
    return {text for text, n in counts.items() if n >= max(3, len(pages) * 0.3)}


def nice(heading: str) -> str:
    """'TÍTULO I DOS PRINCÍPIOS FUNDAMENTAIS' -> 'Título I, Dos princípios fundamentais'."""
    match = HEADING.match(heading)
    if not match:
        return heading.strip().capitalize()
    level = LEVELS[fold(match.group(1))]
    rest = match.group(2).strip()
    parts = rest.split(" ", 1)
    numeral = parts[0] if parts and re.fullmatch(r"([IVXLC]+|[ÚU]NIC[AO]|\d+)", fold(parts[0])) else ""
    name = (parts[1] if numeral and len(parts) > 1 else ("" if numeral else rest)).strip(" -–")
    label = f"{NAMES[level]} {numeral.capitalize() if fold(numeral).startswith(('UNIC', 'ÚNIC')) else numeral}".strip()
    return f"{label}, {name.capitalize()}" if name else label


def join_lines(lines: list[str]) -> str:
    out: list[str] = []
    for line in lines:
        if out and not BREAK.match(line):
            if out[-1].endswith("-") and not out[-1].endswith(" -"):
                out[-1] = out[-1][:-1] + line
            else:
                out[-1] = f"{out[-1]} {line}"
        else:
            out.append(line)
    return "\n".join(re.sub(r"\s{2,}", " ", l).strip() for l in out).strip()


def split_articles(
    pages: list[list[Line]],
    max_jump: int = MAX_JUMP,
    noise: re.Pattern[str] | None = None,
    end: re.Pattern[str] | None = None,
) -> list[Article]:
    """`max_jump` 1 keeps only articles in sequence (short laws that quote other laws' articles);
    `noise` and `end` add patterns for header lines to drop and closing lines."""
    skip = furniture(pages)
    articles: list[Article] = []
    path: dict[int, str] = {}
    pending: int | None = None  # heading level waiting for its name on the next bold line
    last = (0, "")
    for number, page in enumerate(pages, start=1):
        for line in page:
            text = line.text.strip()
            if not text or text in skip or NOISE.match(text) or (noise and noise.match(text)):
                continue
            if (END.match(text) or (end and end.match(text))) and articles:
                return articles
            heading = HEADING.match(text)
            if heading and (line.bold or text.isupper()):
                level = LEVELS[fold(heading.group(1))]
                path = {k: v for k, v in path.items() if k < level}
                path[level] = text
                # "TÍTULO I" alone: the name comes on the next bold line.
                pending = level if len(heading.group(2).split()) <= 1 else None
                continue
            if pending is not None and line.bold and text.isupper() and not ARTICLE.match(text):
                path[pending] = f"{path[pending]} {text}"
                pending = None
                continue
            pending = None
            match = ARTICLE.match(text)
            if match:
                key = (int(match.group(1)), match.group(2) or "")
                if last < key and key[0] <= last[0] + max_jump:
                    article = Article(key[0], key[1], number, [nice(p) for _, p in sorted(path.items())])
                    if match.group(3):
                        article.lines.append(match.group(3))
                    articles.append(article)
                    last = key
                    continue
            if articles:
                articles[-1].lines.append(text)
    return articles


def to_json(source: Source, articles: list[Article], checked_at: str, extra: dict | None = None) -> dict:
    return {
        "schemaVersion": 1,
        "slug": source.slug,
        "title": source.title,
        "shortTitle": source.short_title,
        "about": source.about,
        **(extra or {}),
        "source": {"url": source.url, "listedOn": source.listed_on, "checkedAt": checked_at},
        **({"note": source.note} if source.note else {}),
        "articles": [
            {"id": a.id, "label": a.label, "page": a.page, "path": a.path, "text": a.text}
            for a in articles
            if a.text
        ],
    }
