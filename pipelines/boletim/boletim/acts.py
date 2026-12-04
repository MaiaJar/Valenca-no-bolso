"""Split an edition's lines into acts and keep only what the site needs.

Input: lines in reading order (layout.py), with the bold hint.
Output: one Act per law, decree, ordinance, contract extract, procurement
notice, selection notice and so on, each with its page, a kind, its title
and, when it is about a subject rather than a person, a short subject and
the amount in reais.

Privacy (ADR 0005, ADR 0014): ordinances, personnel contracts and selection
results are mostly about named people, so only their title is kept. For the
other acts the subject stops before company registrations and names
("denominada ...", "CNPJ ...") and CPF/RG numbers are masked.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field

from .layout import Line
from .redact import redact

SECTIONS = {
    "ATOS DO PODER EXECUTIVO", "ATOS DO PODER LEGISLATIVO", "CONTRATOS E CONVÊNIOS",
    "COMPRAS E LICITAÇÕES", "LICITAÇÕES", "DECRETOS", "PORTARIAS", "LEIS", "RESOLUÇÕES",
    "PROCESSOS SELETIVOS", "CONCURSOS PÚBLICOS", "EDITAIS", "AVISOS", "ERRATAS", "DIVERSOS",
}

ACT_START = re.compile(
    r"^(LEI(?: COMPLEMENTAR)? N|DECRETO N|PORTARIA\b|RESOLUÇÃO N|PARECER TÉCNICO|EXTRATO\b"
    r"|INEXIGIBILIDADE DE LICITAÇÃO|DISPENSA DE LICITAÇÃO|AVISO\b|EDITAL\b|ERRATA\b"
    r"|PROCESSO SELETIVO\b|CONCURSO PÚBLICO|CONVOCAÇÃO|PÓS-CONVOCAÇÃO|RESULTADO\b"
    r"|HOMOLOGAÇÃO|ADJUDICAÇÃO|RATIFICAÇÃO|TERMO DE (?:HOMOLOGA|ADJUDICA|RATIFICA)|ATA DE)"
)

# (kind, pattern on the title). First match wins, so order matters.
KINDS = [
    ("selection", r"PROCESSO SELETIVO|CONCURSO PÚBLICO|CONVOCAÇÃO|RESULTADO"),
    ("personnel", r"PESSOAL|PRAZO DETERMINADO|TEMPO DETERMINADO"),
    ("law", r"^LEI"),
    ("decree", r"^DECRETO"),
    ("ordinance", r"^PORTARIA"),
    ("resolution", r"^RESOLUÇÃO|^PARECER"),
    ("correction", r"^ERRATA"),
    ("procurement", r"INEXIGIBILIDADE|DISPENSA|LICITAÇÃO|PREGÃO|HOMOLOGAÇÃO|ADJUDICAÇÃO|RATIFICAÇÃO|^AVISO|REGISTRO DE PREÇOS|^ATA DE REGISTRO"),
    ("contract", r"^EXTRATO|CONVÊNIO|TERMO ADITIVO|CONTRATO"),
    ("notice", r"^EDITAL|^ATA"),
]

# Kinds whose subject is a person: title only.
TITLE_ONLY = {"ordinance", "personnel", "selection"}
WITH_AMOUNT = {"contract", "procurement"}

CONTINUATION_STOP = ("PROCESSO", "CAPÍTULO", "SEÇÃO", "TÍTULO", "ANEXO", "COMISSÃO")
# "DECRETO Nº.: <stray words> 278, DE 21 DE OUTUBRO DE 2026 Ementa: ..."
NUMBERED_ACT = re.compile(
    r"^(DECRETO|PORTARIA(?: [A-Z]+)?,?)\b.*?\b(\d{1,4}),?\s+DE\s+(\d{1,2}º?)\s+DE\s+([A-ZÇ]+)\s+DE\s+(\d{4})"
)
# "DECRETO Nº." or "CONTRATO Nº" with the number on the next line.
NUMBER_PENDING = re.compile(r"\bN[º°o]\.?$")
# A signature of the act above that the two-column layout put between a
# heading and its number ("Fulano de Tal", "Prefeito Municipal"); dropped.
STRAY_SIGNATURE = re.compile(
    r"^(Prefeit[oa] Municipal|Secret[áa]ri[oa]\b.*|[A-ZÀ-Ú][a-zà-ú]+(?: (?:d[aeo]s?|e|[A-ZÀ-Ú][a-zà-ú]+))+)$"
)
DATE_TAIL = re.compile(r"^(\d{1,2}º? )?DE [A-ZÇ]+ DE \d{4}\.?$")
DATE_LINE = re.compile(r"^\d{1,2}º? de [a-zç]+ de \d{4}\.?$", re.IGNORECASE)
BODY_START = re.compile(
    r"^(O PREFEITO|O Prefeito|A CÂMARA|A Câmara|A Secretária|O Secretário|A Secretaria|"
    r"O Presidente|A Presidente|SAULO|Art\. ?1|CONSIDERANDO|Considerando|RESOLVE|DECRETA)"
)
FIELD = re.compile(r"^[A-ZÀ-Úa-zà-ú][\wÀ-ú /.º°]{1,40}\s*:")
SUBJECT_FIELD = re.compile(r"^OBJETO\s*:\s*", re.IGNORECASE)
CUT_BEFORE_PARTY = re.compile(
    r",?\s*(denominad|CNPJ|CPF|inscrit|representand|respons[áa]vel\b)", re.IGNORECASE
)
AMOUNT = re.compile(r"R\$\s*(?:R\$\s*)?(\d{1,3}(?:\.\d{3})*,\d{2})")
SUBJECT_MAX = 300


@dataclass
class Act:
    page: int
    section: str | None
    title_lines: list[str]
    body: list[Line] = field(default_factory=list)

    repeat: bool = False
    repeat_lines: list[str] = field(default_factory=list)

    @property
    def raw_title(self) -> str:
        return " ".join(self.title_lines)

    @property
    def title(self) -> str:
        """Decrees and ordinances in one canonical form, even when a stray
        signature or the ementa got into the heading lines."""
        raw = self.raw_title.split(" Ementa:")[0].strip()
        raw = re.sub(r"\s*\(\s*PUBLICAÇÃO\s*\)", "", raw)
        match = NUMBERED_ACT.match(raw)
        if match:
            kind, number, day, month, year = match.groups()
            return f"{kind.rstrip(',')} Nº {number}, DE {day} DE {month} DE {year}"
        return raw

    @property
    def kind(self) -> str:
        for kind, pattern in KINDS:
            if re.search(pattern, self.title):
                return kind
        return "other"


def _is_title_continuation(line: Line, title_lines: list[str]) -> bool:
    text = line.text
    if not line.bold or len(title_lines) >= 6 or ":" in text:
        return False
    if ACT_START.match(text) or text in SECTIONS or text.startswith(CONTINUATION_STOP):
        return False
    if text != text.upper() or text in " ".join(title_lines):
        return False
    if re.search(r"DE \d{4}\.?$", title_lines[-1]):  # "PORTARIA ..., DE 19 DE OUTUBRO DE 2026"
        return False
    return not re.search(r"\d", text) or bool(DATE_TAIL.match(text))


def split(pages: list[list[Line]]) -> list[Act]:
    acts: list[Act] = []
    section: str | None = None
    current: Act | None = None
    in_title = False
    for page_number, lines in enumerate(pages, start=1):
        for line in lines:
            text = line.text.strip()
            if text in SECTIONS:
                section = text
                current, in_title = None, False
                continue
            if line.bold and ACT_START.match(text):
                # "EDITAL Nº 002" right under a selection title, with nothing
                # in between, is that selection's edital, not a new act.
                if current and not current.body and current.kind == "selection" and text.startswith(("EDITAL", "CONVOCAÇÃO", "PÓS-CONVOCAÇÃO")):
                    current.title_lines[-1] += ","
                    current.title_lines.append(text)
                    in_title = True
                    continue
                # Long lists repeat the selection heading on every page.
                if current and current.kind == "selection" and page_number - current.page <= 1 and text == current.title_lines[0]:
                    current.repeat = True
                    current.repeat_lines = [text]
                    in_title = True
                    continue
                current = Act(page_number, section, [text])
                acts.append(current)
                in_title = True
                continue
            if current is None:
                continue
            if in_title and getattr(current, "repeat", False):
                if line.bold and text.isupper() and ":" not in text and not text.startswith(CONTINUATION_STOP):
                    current.repeat_lines.append(text)  # rest of the repeated heading
                    continue
                current.repeat = False
                # The repeat may have the lines in a better order than the first copy.
                if (
                    sorted(" ".join(current.repeat_lines).split()) == sorted(current.raw_title.split())
                    and CONNECTOR_END.search(current.raw_title)
                    and not CONNECTOR_END.search(" ".join(current.repeat_lines))
                ):
                    current.title_lines = list(current.repeat_lines)
            if in_title and NUMBER_PENDING.search(current.title_lines[-1]):
                if re.match(r"^\d", text):
                    current.title_lines.append(text)
                    continue
                if STRAY_SIGNATURE.match(text):
                    continue
            if in_title and _is_title_continuation(line, current.title_lines):
                current.title_lines.append(text)
                continue
            in_title = False
            current.body.append(line)
    fix_scrambled_titles(acts)
    return acts


CONNECTOR_END = re.compile(r"\b(E|DE|DA|DO|DAS|DOS|PARA|POR|A|AO|EM|NA|NO)$")


def fix_scrambled_titles(found: list[Act]) -> None:
    """A wrapped centred title sometimes comes out with its lines swapped
    ("...MUNICIPAL ENVELHECIMENTO SAUDÁVEL DE ASSISTÊNCIA, ESPORTE E").
    When the same words appear in another act of the edition in a better
    order (not ending in a connector), use that order."""
    for act in found:
        lines = act.title_lines
        # A last line ending in "E"/"DE" belongs before the line above it.
        if len(lines) >= 3 and CONNECTOR_END.search(lines[-1]) and not CONNECTOR_END.search(lines[-2]):
            lines[-2], lines[-1] = lines[-1], lines[-2]
    by_words: dict[tuple[str, ...], list[Act]] = {}
    for act in found:
        by_words.setdefault(tuple(sorted(act.raw_title.split())), []).append(act)
    for group in by_words.values():
        good = [a for a in group if not CONNECTOR_END.search(a.raw_title)]
        if good and len(good) < len(group):
            for act in group:
                if CONNECTOR_END.search(act.raw_title):
                    act.title_lines = list(good[0].title_lines)


def _join(lines: list[str]) -> str:
    out = ""
    for text in lines:
        text = text.strip()
        if out.endswith("-") and text[:1].isalpha():
            out = out[:-1] + text
        else:
            out = f"{out} {text}" if out else text
    return re.sub(r"\s+", " ", out).strip()


def _clip(text: str) -> str:
    text = text.strip(" ;,")
    if len(text) <= SUBJECT_MAX:
        return text
    return text[: SUBJECT_MAX].rsplit(" ", 1)[0] + "…"


def _ementa(body: list[Line]) -> str | None:
    picked: list[str] = []
    for line in body[:12]:
        text = line.text.strip()
        if DATE_LINE.match(text) or text.startswith(("Autoria", "Mensagem")):
            continue
        if BODY_START.match(text):
            break
        picked.append(text)
        joined = _join(picked)
        if re.search(r"(providências[.”\"]+|correlatas\W*)$", joined) or joined.endswith(("”", '."')):
            break
    text = re.sub(r"^Ementa\s*:\s*", "", _join(picked))
    # Two-column pages can pull the first articles into the ementa: cut there.
    cut = re.search(r"\s*(Art\.?\s*\d+\s*[º°o]?|A Câmara Municipal|O Prefeito)", text)
    if cut and cut.start() > 0:
        before = text[: cut.start()]
        if before and before[-1].isalpha() and not text[cut.start()].isspace():
            before = before.rsplit(" ", 1)[0] + "…"  # the cut fell inside a word
        text = before
    text = text.strip("“”\" .")
    # Still mixed with article text (lists like "II –", articles): better none than a wrong ementa.
    if re.search(r"\b[IVX]{1,4}\s*[–-]\s|\bArt\.?\s*\d", text):
        return None
    text = text + "." if text and not text.endswith("…") else text
    return _clip(text) if text else None


def _object(body: list[Line]) -> str | None:
    for index, line in enumerate(body):
        match = SUBJECT_FIELD.match(line.text.strip())
        if not match:
            continue
        picked = [line.text.strip()[match.end():]]
        for following in body[index + 1 : index + 10]:
            text = following.text.strip()
            if following.bold or FIELD.match(text) or text.lower().startswith("considerando"):
                break
            picked.append(text)
            if text.endswith("."):
                break
        text = CUT_BEFORE_PARTY.split(_join(picked), maxsplit=1)[0]
        return _clip(text) if text else None
    return None


def _correction(body: list[Line]) -> str | None:
    text = _join([l.text for l in body[:4]])
    text = re.split(r"\.\s+Desta forma|:\s*$", text, maxsplit=1)[0]
    return _clip(text) if text else None


def _ementa_in_title(act: Act) -> str | None:
    if " Ementa:" not in act.raw_title:
        return None
    text = act.raw_title.split(" Ementa:", 1)[1].strip("“”\" .")
    return _clip(text) + "." if text else None


def subject(act: Act) -> str | None:
    kind = act.kind
    if kind in TITLE_ONLY or act.title.startswith("PARECER"):
        return None
    if kind in {"law", "decree", "resolution"}:
        found = _ementa_in_title(act) or _ementa(act.body)
    elif kind == "correction":
        found = _correction(act.body)
    else:
        found = _object(act.body)
    return redact(found) if found else None


def amount(act: Act) -> float | None:
    if act.kind not in WITH_AMOUNT:
        return None
    match = AMOUNT.search(_join([l.text for l in act.body]))
    if not match:
        return None
    return float(match.group(1).replace(".", "").replace(",", "."))
