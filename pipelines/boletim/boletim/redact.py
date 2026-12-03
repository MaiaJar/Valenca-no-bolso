"""Remove personal identifiers before anything is printed or stored.

The Boletim is public, but this project keeps no personal data (ADR 0005):
CPF numbers are masked everywhere, and acts about named people are reduced
to their heading (see acts.py).
"""

from __future__ import annotations

import re

CPF = re.compile(r"\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b")
RG = re.compile(r"\bRG\s*(?:n[º°o.]*\s*)?[\d.\-/xX]{5,}", re.IGNORECASE)


def redact(text: str) -> str:
    text = CPF.sub("[CPF]", text)
    return RG.sub("RG [omitido]", text)
