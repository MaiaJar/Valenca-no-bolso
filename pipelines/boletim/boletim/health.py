"""Health services of Valença from the CNES (ADR 0060).

The DATASUS publishes every month the full Cadastro Nacional de
Estabelecimentos de Saúde as open data (ftp.datasus.gov.br/cnes,
BASE_DE_DADOS_CNES_AAAAMM.ZIP). Its table tbEstabelecimento lists every
health service of the country, public and private, with address and phone.

Kept: services a resident goes to (UPA, pronto-socorro, hospitals, postos,
public specialised services, clinics, laboratories and imaging) that are not
deactivated. Left out on purpose: individual offices (consultório isolado,
often a person's name and home address), private pharmacies (the site has
the duty roster), ambulances, administrative units and therapeutic homes
(people live there). The CPF columns of the table are never read.

    uv run python -m boletim.cli health --zip FILE --month 202610
"""

from __future__ import annotations

import csv
import io
import json
import re
import zipfile
from datetime import date
from pathlib import Path

from .schools import nice

VALENCA_IBGE6 = "330610"
OUT = Path(__file__).resolve().parents[3] / "data" / "health.json"
SCHEMA_VERSION = 1
FTP_DIR = "ftp://ftp.datasus.gov.br/cnes/"
PAGE = "https://cnes.datasus.gov.br/"

# TP_UNIDADE -> (label shown on the site, group). None: not listed.
TYPES: dict[str, tuple[str, str] | None] = {
    "1": ("Posto de saúde", "posto"),
    "2": ("Posto de saúde", "posto"),
    "4": ("Policlínica", "clinica"),
    "5": ("Hospital", "hospital"),
    "7": ("Hospital especializado", "hospital"),
    "15": ("Unidade mista", "hospital"),
    "20": ("Pronto-socorro", "urgencia"),
    "21": ("Pronto-socorro especializado", "urgencia"),
    "36": ("Clínica ou centro de especialidades", "clinica"),
    "39": ("Laboratório ou exames de imagem", "exames"),
    "43": ("Farmácia", "clinica"),
    "62": ("Hospital-dia", "hospital"),
    "70": ("CAPS (saúde mental)", "clinica"),
    "73": ("Pronto atendimento (UPA)", "urgencia"),
    "74": ("Academia da Saúde", "clinica"),
    "77": ("Atendimento em casa", "clinica"),
    "81": ("Tratamento fora do município", "clinica"),
    "83": ("Centro de referência", "clinica"),
}
# Only listed when public: elsewhere these are shops, gyms or companies.
PUBLIC_ONLY = {"1", "43", "74", "77", "81", "83"}
SKIP_NAMES = re.compile(r"(?i)resid[eê]ncia terap|\bsamu\b|secretaria|vigil[aâ]ncia|rede de frio|nasf|almoxarifado|central de ambul")
REQUIRED = ["CO_UNIDADE", "CO_CNES", "NO_FANTASIA", "TP_UNIDADE", "CO_NATUREZA_JUR", "CO_MOTIVO_DESAB"]


def sector(natureza: str) -> str:
    """Natureza jurídica: 1xxx public, 3xxx non-profit (filantrópico), others private."""
    n = (natureza or "").strip()
    if n.startswith("1"):
        return "publico"
    if n.startswith("3"):
        return "filantropico"
    return "particular"


def phone(raw: str) -> str | None:
    """Only numbers of the region (DDD 24, or local numbers without DDD)."""
    digits = re.sub(r"\D", "", raw or "").lstrip("0")
    if len(digits) in (8, 9):
        digits = "24" + digits
    if len(digits) not in (10, 11) or not digits.startswith("24"):
        return None
    local = digits[2:]
    # Landlines have 8 digits starting with 2-5; mobiles 9 digits starting with 9.
    if not ((len(local) == 8 and local[0] in "2345") or (len(local) == 9 and local[0] == "9")):
        return None
    if len(set(local)) <= 2:  # 22222222, 99999999...
        return None
    return f"(24) {local[:-4]}-{local[-4:]}"


def service(row: dict) -> dict | None:
    code = (row.get("TP_UNIDADE") or "").strip().lstrip("0")  # the base writes "02", "05"...
    kind = TYPES.get(code)
    if kind is None:
        return None
    who = sector(row.get("CO_NATUREZA_JUR", ""))
    if code in PUBLIC_ONLY and who != "publico":
        return None
    name = nice(row.get("NO_FANTASIA") or row.get("NO_RAZAO_SOCIAL") or "")
    if not name or SKIP_NAMES.search(name):
        return None
    label, group = kind
    if group == "clinica" and who == "publico":
        group = "publico"
    data: dict = {"cnes": row["CO_CNES"].strip().zfill(7), "name": name, "kind": label, "group": group, "sector": who}
    street = nice(row.get("NO_LOGRADOURO") or "")
    if street:
        number = re.sub(r"\s+", " ", (row.get("NU_ENDERECO") or "").strip())
        extra = nice(row.get("NO_COMPLEMENTO") or "")
        address = street + (f", {number}" if number and number.upper() not in {"S/N", "SN", "0"} else ", s/n")
        data["address"] = address + (f" - {extra}" if extra else "")
    if bairro := nice(row.get("NO_BAIRRO") or ""):
        data["neighbourhood"] = bairro
    if tel := phone(row.get("NU_TELEFONE") or ""):
        data["phone"] = tel
    if (row.get("CO_TURNO_ATENDIMENTO") or "").strip() == "06" or (row.get("TP_ESTAB_SEMPRE_ABERTO") or "").strip() == "S":
        data["open24h"] = True
    return data


ORDER = {"urgencia": 0, "hospital": 1, "posto": 2, "publico": 3, "clinica": 4, "exames": 5}


def from_rows(rows) -> list[dict]:
    out = []
    for row in rows:
        if not (row.get("CO_UNIDADE") or "").startswith(VALENCA_IBGE6):
            continue
        if (row.get("CO_MOTIVO_DESAB") or "").strip():  # deactivated
            continue
        if item := service(row):
            out.append(item)
    return sorted(out, key=lambda s: (ORDER[s["group"]], s["name"]))


def table_name(archive: zipfile.ZipFile) -> str:
    names = [n for n in archive.namelist() if re.match(r"(?i)(.*/)?tbEstabelecimento\d*\.csv$", n)]
    if not names:
        raise SystemExit("Sem tbEstabelecimento no zip: " + ", ".join(archive.namelist()[:20]))
    return names[0]


def read_zip(path: Path) -> list[dict]:
    with zipfile.ZipFile(path) as archive:
        name = table_name(archive)
        print(f"Tabela: {name}")
        with archive.open(name) as handle:
            reader = csv.DictReader(io.TextIOWrapper(handle, encoding="latin-1", newline=""), delimiter=";")
            missing = [c for c in REQUIRED if c not in (reader.fieldnames or [])]
            if missing:
                raise SystemExit(f"Colunas que faltam: {missing}. Colunas: {reader.fieldnames}")
            return from_rows(reader)


def build(services: list[dict], month: str, file_url: str, today: date) -> dict:
    return {
        "schemaVersion": SCHEMA_VERSION,
        "source": {
            "label": f"CNES (DATASUS), base de {month[4:]}/{month[:4]}",
            "url": PAGE,
            "fileUrl": file_url,
            "month": f"{month[:4]}-{month[4:]}",
            "checkedAt": today.isoformat(),
        },
        "services": services,
    }


def save(data: dict, out: Path = OUT) -> None:
    out.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
