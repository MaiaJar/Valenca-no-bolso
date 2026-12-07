"""Colleges and higher-education courses in Valença (ADR 0061).

The INEP publishes every year the Censo da Educação Superior microdata, with
every institution (MICRODADOS_ED_SUP_IES_<ano>.CSV) and every course
(MICRODADOS_CADASTRO_CURSOS_<ano>.CSV) of the country. Kept: courses offered
in Valença (the course's municipality), grouped by institution, and the
institutions based in Valença. Distance courses offered through a "polo"
are not in the microdata; the page points to the e-MEC search for those.

    uv run python -m boletim.cli colleges --year 2024 --zip FILE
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

VALENCA_IBGE = "3306107"
OUT = Path(__file__).resolve().parents[3] / "data" / "colleges.json"
SCHEMA_VERSION = 1
PAGE = "https://www.gov.br/inep/pt-br/acesso-a-informacao/dados-abertos/microdados/censo-da-educacao-superior"

DEGREES = {"1": "Bacharelado", "2": "Licenciatura", "3": "Tecnólogo", "4": "Bacharelado e licenciatura"}
MODES = {"1": "presencial", "2": "a distância"}
# TP_REDE: 1 pública, 2 privada. TP_CATEGORIA_ADMINISTRATIVA 1-3 públicas (federal, estadual, municipal).
NETWORK = {"1": "publica", "2": "privada"}
LEVELS = {"1": "graduacao", "2": "sequencial"}


def zip_url(year: int) -> str:
    return f"https://download.inep.gov.br/microdados/microdados_censo_da_educacao_superior_{year}.zip"


def find(archive: zipfile.ZipFile, pattern: str) -> str:
    names = [n for n in archive.namelist() if re.search(pattern, Path(n).name, re.I) and n.lower().endswith(".csv")]
    if not names:
        raise SystemExit(f"Nenhum arquivo {pattern} no zip: " + ", ".join(archive.namelist()[:30]))
    return names[0]


def rows(archive: zipfile.ZipFile, name: str):
    with archive.open(name) as handle:
        reader = csv.DictReader(io.TextIOWrapper(handle, encoding="latin-1", newline=""), delimiter=";")
        print(f"{name}: " + ";".join(reader.fieldnames or []))
        yield from reader


def course(row: dict) -> dict:
    data = {"code": row["CO_CURSO"].strip(), "name": nice(row.get("NO_CURSO") or "")}
    if degree := DEGREES.get((row.get("TP_GRAU_ACADEMICO") or "").strip()):
        data["degree"] = degree
    data["mode"] = MODES.get((row.get("TP_MODALIDADE_ENSINO") or "").strip(), "presencial")
    if (row.get("IN_GRATUITO") or "").strip() == "1":
        data["free"] = True
    for column, key in [("QT_VG_TOTAL", "seats"), ("QT_MAT", "students")]:
        value = (row.get(column) or "").strip()
        if value.isdigit() and int(value) > 0:
            data[key] = int(value)
    return data


def col(row: dict, name: str) -> str:
    """The IES table names its columns with an _IES suffix (CO_MUNICIPIO_IES); older ones did not."""
    return (row.get(f"{name}_IES") or row.get(name) or "").strip()


def merge(items) -> list[dict]:
    """One line per course name, degree and mode: the Censo has a record per shift and curriculum."""
    merged: dict[tuple, dict] = {}
    for c in items:
        key = (c["name"].lower(), c.get("degree"), c["mode"])
        if key not in merged:
            merged[key] = dict(c)
            continue
        m = merged[key]
        for k in ("seats", "students"):
            if k in c:
                m[k] = m.get(k, 0) + c[k]
        if c.get("free"):
            m["free"] = True
    return sorted(merged.values(), key=lambda c: (c["mode"] != "presencial", c["name"]))


def institution(row: dict) -> dict:
    data = {"code": row["CO_IES"].strip(), "name": nice(row.get("NO_IES") or "")}
    if sigla := (row.get("SG_IES") or "").strip():
        data["acronym"] = sigla
    data["network"] = NETWORK.get((row.get("TP_REDE") or "").strip(), "privada")
    if col(row, "CO_MUNICIPIO") == VALENCA_IBGE:
        street = nice(col(row, "DS_ENDERECO"))
        number = col(row, "DS_NUMERO_ENDERECO") or col(row, "NU_ENDERECO")
        if street:
            data["address"] = street + (f", {number}" if number and number.upper() not in {"S/N", "SN", "0"} else ", s/n")
        if bairro := nice(col(row, "NO_BAIRRO")):
            data["neighbourhood"] = bairro
    return data


def read_zip(path: Path) -> list[dict]:
    with zipfile.ZipFile(path) as archive:
        courses = [
            r for r in rows(archive, find(archive, r"CADASTRO_CURSOS"))
            if (r.get("CO_MUNICIPIO") or "").strip() == VALENCA_IBGE
            and (r.get("TP_SITUACAO") or "1").strip() in {"1", ""}  # 1 = em atividade
            and (r.get("TP_NIVEL_ACADEMICO") or "1").strip() == "1"  # graduação
        ]
        wanted = {r["CO_IES"].strip() for r in courses}
        ies = {
            r["CO_IES"].strip(): r
            for r in rows(archive, find(archive, r"ED_SUP_IES"))
            if r["CO_IES"].strip() in wanted or col(r, "CO_MUNICIPIO") == VALENCA_IBGE
        }
    out = []
    for code, row in ies.items():
        item = institution(row)
        mine = merge(course(r) for r in courses if r["CO_IES"].strip() == code)
        if not mine:
            continue
        item["courses"] = mine
        out.append(item)
    return sorted(out, key=lambda i: (i["network"] != "publica", -len(i["courses"]), i["name"]))


def build(items: list[dict], year: int, url: str, today: date) -> dict:
    return {
        "schemaVersion": SCHEMA_VERSION,
        "source": {
            "label": f"Censo da Educação Superior {year}, microdados do INEP",
            "url": PAGE,
            "fileUrl": url,
            "year": year,
            "checkedAt": today.isoformat(),
        },
        "institutions": items,
    }


def save(data: dict, out: Path = OUT) -> None:
    out.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
