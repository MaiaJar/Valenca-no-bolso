"""Schools of Valença from the INEP Censo Escolar microdata (ADR 0058).

The Censo Escolar covers every school of basic education (creche to ensino
médio, EJA and technical courses), public and private, with address and
phone. It is open data published by the INEP, so private schools can be
listed without asking anyone. Language and other free courses are not part
of the Censo and are not listed.

    uv run python -m boletim.cli schools --year 2025 [--zip FILE]
"""

from __future__ import annotations

import csv
import io
import json
import re
import zipfile
from datetime import date
from pathlib import Path

VALENCA_IBGE = "3306107"
OUT = Path(__file__).resolve().parents[3] / "data" / "schools.json"
SCHEMA_VERSION = 1
PAGE = "https://www.gov.br/inep/pt-br/acesso-a-informacao/dados-abertos/microdados/censo-escolar"

NETWORKS = {"1": "federal", "2": "estadual", "3": "municipal", "4": "privada"}
AREAS = {"1": "urbana", "2": "rural"}
# Censo flag column -> stage shown on the site, in school order.
STAGES = [
    ("IN_INF_CRE", "creche"),
    ("IN_INF_PRE", "pre-escola"),
    ("IN_FUND_AI", "fundamental-1"),
    ("IN_FUND_AF", "fundamental-2"),
    ("IN_MED", "medio"),
    ("IN_PROF", "tecnico"),
    ("IN_EJA", "eja"),
    ("IN_ESP_EXCLUSIVA", "especial"),
]
REQUIRED = ["CO_MUNICIPIO", "CO_ENTIDADE", "NO_ENTIDADE", "TP_DEPENDENCIA", "TP_SITUACAO_FUNCIONAMENTO"]
# Small words kept lowercase when names are converted from CAPITALS.
LOWER = {"a", "as", "o", "os", "e", "de", "da", "das", "do", "dos", "em", "na", "no", "com"}
# Abbreviations kept in capitals.
UPPER = {"RJ", "BR", "CIEP", "CE", "EM", "EMEI", "CEI", "CMEI", "ETEC", "FAETEC", "IFRJ", "SESI", "SENAI", "SESC", "SENAC", "APAE", "II", "III", "IV", "CEDERJ", "UNIFAA", "UNIFRAN"}


def zip_url(year: int) -> str:
    # The 2025 file name ends in "_" on the INEP page; the others do not.
    return f"https://download.inep.gov.br/dados_abertos/microdados_censo_escolar_{year}{'_' if year == 2025 else ''}.zip"


def nice(text: str) -> str:
    """'ESCOLA MUNICIPAL DE JOAO BONITO' -> 'Escola Municipal de Joao Bonito'."""
    text = re.sub(r"\s+", " ", (text or "").strip())
    if not text or not text.isupper():
        return text
    words = []
    for i, word in enumerate(text.split(" ")):
        bare = word.strip(".,()-")
        if bare in UPPER or (len(bare) <= 4 and "." in word):
            words.append(word)
        elif i > 0 and word.lower() in LOWER:
            words.append(word.lower())
        else:
            words.append(word[:1] + word[1:].lower())
    return " ".join(words)


def phone(row: dict) -> str | None:
    ddd = (row.get("NU_DDD") or "").strip()
    number = re.sub(r"\D", "", row.get("NU_TELEFONE") or "")
    if len(number) < 8 or number.strip("0") == "":
        return None
    return f"({ddd or '24'}) {number[:-4]}-{number[-4:]}"


def address(row: dict) -> str | None:
    street = nice(row.get("DS_ENDERECO") or "")
    if not street:
        return None
    number = (row.get("NU_ENDERECO") or "").strip()
    extra = nice(row.get("DS_COMPLEMENTO") or "")
    parts = [street + (f", {number}" if number and number.upper() not in {"S/N", "SN", "0"} else ", s/n")]
    if extra:
        parts.append(extra)
    return " - ".join(parts)


def school(row: dict) -> dict:
    data = {
        "inep": row["CO_ENTIDADE"].strip(),
        "name": nice(row["NO_ENTIDADE"]),
        "network": NETWORKS[row["TP_DEPENDENCIA"].strip()],
        "stages": [stage for column, stage in STAGES if (row.get(column) or "").strip() == "1"],
    }
    if area := AREAS.get((row.get("TP_LOCALIZACAO") or "").strip()):
        data["area"] = area
    if street := address(row):
        data["address"] = street
    if bairro := nice(row.get("NO_BAIRRO") or ""):
        data["neighbourhood"] = bairro
    if cep := re.sub(r"\D", "", row.get("CO_CEP") or ""):
        if len(cep) == 8:
            data["cep"] = f"{cep[:5]}-{cep[5:]}"
    if tel := phone(row):
        data["phone"] = tel
    return data


def from_rows(rows) -> list[dict]:
    """Schools of Valença that are open (situação 1), sorted by network then name."""
    order = {"municipal": 0, "estadual": 1, "federal": 2, "privada": 3}
    out = [
        school(r)
        for r in rows
        if r.get("CO_MUNICIPIO", "").strip() == VALENCA_IBGE and r.get("TP_SITUACAO_FUNCIONAMENTO", "").strip() == "1"
    ]
    return sorted(out, key=lambda s: (order[s["network"]], s["name"]))


def school_table(archive: zipfile.ZipFile) -> str:
    names = [n for n in archive.namelist() if n.lower().endswith(".csv") and re.search(r"(?i)escola", Path(n).name)]
    # 2023 on: "Tabela_Escola_<ano>.csv"; earlier years: "microdados_ed_basica_<ano>.csv".
    names.sort(key=lambda n: (0 if "Tabela_Escola" in n else 1, len(n)))
    if not names:
        names = [n for n in archive.namelist() if re.search(r"(?i)microdados_ed_basica.*\.csv$", n)]
    if not names:
        raise SystemExit("Nenhuma tabela de escolas no zip: " + ", ".join(archive.namelist()[:30]))
    return names[0]


def read_zip(raw: bytes) -> list[dict]:
    with zipfile.ZipFile(io.BytesIO(raw)) as archive:
        name = school_table(archive)
        print("Arquivos CSV: " + ", ".join(n for n in archive.namelist() if n.lower().endswith(".csv")))
        print(f"Tabela: {name}")
        with archive.open(name) as handle:
            text = io.TextIOWrapper(handle, encoding="latin-1", newline="")
            reader = csv.DictReader(text, delimiter=";")
            print("Colunas: " + ";".join(reader.fieldnames or []))
            missing = [c for c in REQUIRED if c not in (reader.fieldnames or [])]
            if missing:
                raise SystemExit(f"Colunas que faltam: {missing}. Colunas do arquivo: {reader.fieldnames}")
            for wanted in ["DS_ENDERECO", "NO_BAIRRO", "NU_TELEFONE"] + [c for c, _ in STAGES]:
                if wanted not in reader.fieldnames:
                    print(f"aviso: a tabela não tem a coluna {wanted}")
            return from_rows(reader)


def build(schools: list[dict], year: int, url: str, today: date) -> dict:
    return {
        "schemaVersion": SCHEMA_VERSION,
        "source": {
            "label": f"Censo Escolar {year}, microdados do INEP",
            "url": PAGE,
            "fileUrl": url,
            "year": year,
            "checkedAt": today.isoformat(),
        },
        "schools": schools,
    }


def save(data: dict, out: Path = OUT) -> None:
    out.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
