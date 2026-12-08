"""Pharmacies of Valença from the open CNPJ data of the Receita Federal (ADR 0065).

Every month the Receita publishes the register of all companies
(arquivos.receitafederal.gov.br, a public WebDAV share, one folder per
month). The Estabelecimentos files carry the main activity (CNAE), the trade
name, the address and the phone of every establishment.

Kept: active establishments (situação 02) in Valença (RJ) whose main
activity is a pharmacy (CNAE 4771-7/01 drogaria, /02 manipulação,
/03 homeopatia). Pharmacies cannot be MEI and need a pharmacist in charge,
so they are businesses, not homes. Never read or kept: e-mails and the
company's partners. Without a trade name the establishment is left out (the
company name could be a person's).

    uv run python -m boletim.cli pharmacies --month 2026-11 FILES.zip...
"""

from __future__ import annotations

import csv
import io
import json
import re
import unicodedata
import zipfile
from datetime import date
from pathlib import Path

from .health import phone
from .schools import nice

OUT = Path(__file__).resolve().parents[3] / "data" / "pharmacies.json"
SCHEMA_VERSION = 1
SHARE = "https://arquivos.receitafederal.gov.br/index.php/s/YggdBLfdninEJX9"
PAGE = "https://dados.gov.br/dados/conjuntos-dados/cadastro-nacional-da-pessoa-juridica---cnpj"

KINDS = {"4771701": "Farmácia e drogaria", "4771702": "Farmácia de manipulação", "4771703": "Farmácia homeopática"}
DISTRICTS = ["Barão de Juparanã", "Conservatória", "Parapeúna", "Pentagna", "Santa Isabel do Rio Preto"]

# Layout of the Estabelecimentos files (no header).
FANTASIA, SITUACAO, CNAE, TIPO_LOG, LOGRADOURO, NUMERO, COMPLEMENTO, BAIRRO, UF, MUNICIPIO, DDD1, TEL1, DDD2, TEL2 = (
    4, 5, 11, 13, 14, 15, 16, 17, 19, 20, 21, 22, 23, 24)


def fold(text: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFD", text or "") if unicodedata.category(c) != "Mn").upper().strip()


def municipality_codes(rows) -> set[str]:
    """Receita codes named Valença (there is one in several states; the UF column picks RJ)."""
    return {r[0].strip() for r in rows if len(r) >= 2 and fold(r[1]) == "VALENCA"}


def neighbourhood(raw: str) -> str | None:
    name = re.sub(r"^Sta\b\.?", "Santa", nice(raw or ""))
    key = fold(name)
    for district in DISTRICTS:
        if key and fold(district).startswith(key[:12]) and len(key) >= 6:
            return district
    return name or None


FIXES = [(r"\bPecanha\b", "Peçanha"), (r"\bManipulacao\b", "Manipulação"), (r"\bPreco\b", "Preço"),
         (r"\bDR\.", "Dr."), (r"\bSRA\.", "Sra."), (r"\bXv\b", "XV"), (r"\bC/\s*", "esquina com "),
         (r"\bAV\.", "Avenida "), (r"(\d) E (\d)", r"\1 e \2"), (r"\bPraca\b", "Praça"), (r"\bAlvaro\b", "Álvaro"),
         (r"\bLoja ([a-z])\b", lambda m: f"Loja {m.group(1).upper()}"), (r"\s+", " ")]


def tidy(text: str) -> str:
    for pattern, repl in FIXES:
        text = re.sub(pattern, repl, text)
    return text.strip()


def pharmacy(row: list[str], codes: set[str]) -> dict | None:
    if len(row) <= TEL2 or row[UF].strip() != "RJ" or row[MUNICIPIO].strip() not in codes:
        return None
    if row[SITUACAO].strip() != "02" or (kind := KINDS.get(row[CNAE].strip())) is None:
        return None
    name = tidy(nice(row[FANTASIA])).split(" - ")[0]  # "Farmácia Volpi - Onde o Preço..." keeps the name
    if not name:
        return None
    data: dict = {"name": name, "kind": kind}
    street = nice(f"{row[TIPO_LOG].strip()} {row[LOGRADOURO].strip()}".strip())
    if street:
        number = re.sub(r"\s+", " ", row[NUMERO].strip())
        address = street + (f", {number}" if number and number.upper() not in {"S/N", "SN", "0"} else ", s/n")
        extra = nice(row[COMPLEMENTO])
        data["address"] = tidy(address + (f" - {extra}" if extra else ""))
    if bairro := neighbourhood(row[BAIRRO]):
        data["neighbourhood"] = bairro
    for ddd, tel in ((DDD1, TEL1), (DDD2, TEL2)):
        if number := phone(row[ddd].strip() + row[tel].strip()):
            data["phone"] = number
            break
    return data


def from_rows(rows, codes: set[str]) -> list[dict]:
    found = [p for r in rows if (p := pharmacy(r, codes))]
    seen, out = set(), []
    for p in found:
        key = (fold(p["name"]), p.get("address"))
        if key not in seen:
            seen.add(key)
            out.append(p)
    # A phone in three or more registers is usually the accountant's, not the shop's.
    counts: dict[str, int] = {}
    for p in out:
        if "phone" in p:
            counts[p["phone"]] = counts.get(p["phone"], 0) + 1
    for p in out:
        if counts.get(p.get("phone", ""), 0) >= 3:
            del p["phone"]
    return sorted(out, key=lambda p: (p.get("neighbourhood") != "Centro", fold(p.get("neighbourhood") or "ZZ"), fold(p["name"])))


def csv_rows(path: Path):
    with zipfile.ZipFile(path) as archive:
        for name in archive.namelist():
            with archive.open(name) as handle:
                yield from csv.reader(io.TextIOWrapper(handle, encoding="latin-1", newline=""), delimiter=";")


def read(municipios: Path, files: list[Path]) -> list[dict]:
    codes = municipality_codes(csv_rows(municipios))
    if not codes:
        raise SystemExit("Valença não está na tabela de municípios.")
    print(f"Códigos de município: {sorted(codes)}")
    rows = (r for f in files for r in csv_rows(f))
    return from_rows(rows, codes)


def build(items: list[dict], month: str, today: date) -> dict:
    return {
        "schemaVersion": SCHEMA_VERSION,
        "source": {
            "label": f"Cadastro Nacional da Pessoa Jurídica (Receita Federal), base de {month[5:]}/{month[:4]}",
            "url": PAGE,
            "fileUrl": SHARE,
            "month": month,
            "checkedAt": today.isoformat(),
        },
        "pharmacies": items,
    }


def save(data: dict, out: Path = OUT) -> None:
    out.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
