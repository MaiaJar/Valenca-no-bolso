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
# Stage shown on the site -> Censo flag columns (any of them set means the
# stage is offered). Names changed over the years: 2023-2024 use IN_INF_CRE,
# IN_FUND_AI...; 2025 uses IN_COMUM_CRECHE, IN_COMUM_FUND_AI...
STAGES = [
    ("creche", ["IN_INF_CRE", "IN_COMUM_CRECHE"]),
    ("pre-escola", ["IN_INF_PRE", "IN_COMUM_PRE"]),
    ("fundamental-1", ["IN_FUND_AI", "IN_COMUM_FUND_AI"]),
    ("fundamental-2", ["IN_FUND_AF", "IN_COMUM_FUND_AF"]),
    ("medio", ["IN_MED", "IN_COMUM_MEDIO_MEDIO", "IN_COMUM_MEDIO_INTEGRADO", "IN_COMUM_MEDIO_NORMAL"]),
    ("tecnico", ["IN_PROF", "IN_PROFISSIONALIZANTE"]),
    ("eja", ["IN_EJA"]),
    ("especial", ["IN_ESP_EXCLUSIVA", "IN_ESPECIAL_EXCLUSIVA"]),
]
CONTACT = ["DS_ENDERECO", "NU_ENDERECO", "DS_COMPLEMENTO", "NO_BAIRRO", "CO_CEP", "NU_DDD", "NU_TELEFONE"]
REQUIRED = ["CO_MUNICIPIO", "CO_ENTIDADE", "NO_ENTIDADE", "TP_DEPENDENCIA", "TP_SITUACAO_FUNCIONAMENTO"]
# Small words kept lowercase when names are converted from CAPITALS.
LOWER = {"a", "as", "o", "os", "e", "de", "da", "das", "do", "dos", "em", "na", "no", "com", "por", "para"}
# Abbreviations kept in capitals.
UPPER = {"UPA", "CAPS", "CAPSI", "ESF", "UBS", "SAMU", "CEO", "TFD", "SAD", "SES", "AMI", "LTDA", "ME", "EPP", "CEMAC", "NASF", "AD", "RJ", "BR", "CIEP", "CE", "EM", "EMEI", "CEI", "CMEI", "ETEC", "FAETEC", "IFRJ", "SESI", "SENAI", "SESC", "SENAC", "APAE", "II", "III", "IV", "CEDERJ", "UNIFAA", "UNIFRAN"}


# The Censo writes names without accents. Common words get them back; a name
# the list does not know stays as the Censo has it.
ACCENTS = {
    "educacao": "Educação", "educacional": "Educacional", "basica": "Básica", "medio": "Médio", "tecnico": "Técnico",
    "tecnica": "Técnica", "tecnologico": "Tecnológico", "colegio": "Colégio", "educandario": "Educandário",
    "infancia": "Infância", "crianca": "Criança", "criancas": "Crianças", "ciencias": "Ciências", "creche": "Creche",
    "valenca": "Valença", "conservatoria": "Conservatória", "barao": "Barão", "juparana": "Juparanã",
    "parapeuna": "Parapeúna", "sao": "São", "joao": "João", "jose": "José", "antonio": "Antônio", "gloria": "Glória",
    "coracao": "Coração", "jesus": "Jesus", "conceicao": "Conceição", "assuncao": "Assunção", "fatima": "Fátima",
    "vitoria": "Vitória", "agua": "Água", "aguas": "Águas", "fria": "Fria", "esperanca": "Esperança",
    "republica": "República", "inacio": "Inácio", "lucia": "Lúcia", "lucio": "Lúcio", "monica": "Mônica",
    "angela": "Ângela", "cecilia": "Cecília", "julio": "Júlio", "claudio": "Cláudio", "sebastiao": "Sebastião",
    "estevao": "Estevão", "simao": "Simão", "joaquim": "Joaquim", "brasilia": "Brasília", "ines": "Inês",
    "integral": "Integral", "assistencia": "Assistência", "unidade": "Unidade", "municipio": "Município",
    "pratica": "Prática", "academico": "Acadêmico", "pedagogico": "Pedagógico", "nucleo": "Núcleo",
    "jardim": "Jardim", "aplicacao": "Aplicação", "formacao": "Formação", "integracao": "Integração",
    "cristao": "Cristão", "evangelico": "Evangélico", "catolico": "Católico", "patricia": "Patrícia",
    "marcia": "Márcia", "sergio": "Sérgio", "rogerio": "Rogério", "flavio": "Flávio", "fabio": "Fábio",
    "helio": "Hélio", "otavio": "Otávio", "vinicius": "Vinícius", "cicero": "Cícero", "elisio": "Elísio",
    # courses (ADR 0061)
    "administracao": "Administração", "contabeis": "Contábeis", "economicas": "Econômicas", "biologicas": "Biológicas",
    "nutricao": "Nutrição", "computacao": "Computação", "gestao": "Gestão", "logistica": "Logística",
    "matematica": "Matemática", "historia": "História", "quimica": "Química", "portugues": "Português",
    "ingles": "Inglês", "espanhol": "Espanhol", "musica": "Música", "estetica": "Estética", "cosmetica": "Cosmética",
    "veterinaria": "Veterinária", "comunicacao": "Comunicação", "seguranca": "Segurança", "mecanica": "Mecânica",
    "eletrica": "Elétrica", "producao": "Produção", "informacao": "Informação", "ciencia": "Ciência",
    "teologia": "Teologia", "florenca": "Florença", "analise": "Análise", "pedagogia": "Pedagogia", "publica": "Pública",
    "politicas": "Políticas", "juridicos": "Jurídicos", "estatistica": "Estatística", "eletronica": "Eletrônica",
    "automacao": "Automação", "fonoaudiologia": "Fonoaudiologia", "radiologia": "Radiologia",
    "universitario": "Universitário", "tecnologica": "Tecnológica", "academia": "Academia",
    # health (ADR 0060)
    "saude": "Saúde", "farmacia": "Farmácia", "clinica": "Clínica", "clinicas": "Clínicas", "policlinica": "Policlínica", "medico": "Médico",
    "medica": "Médica", "medicos": "Médicos", "medicina": "Medicina", "odontologica": "Odontológica",
    "odontologico": "Odontológico", "laboratorio": "Laboratório", "analises": "Análises", "diagnostico": "Diagnóstico",
    "diagnosticos": "Diagnósticos", "servicos": "Serviços", "servico": "Serviço", "referencia": "Referência",
    "atencao": "Atenção", "ortopedico": "Ortopédico", "ambulatorio": "Ambulatório", "psicologico": "Psicológico",
    "psicologicos": "Psicológicos", "urgencia": "Urgência", "emergencia": "Emergência", "misericordia": "Misericórdia",
    "marques": "Marquês", "alcool": "Álcool", "regulacao": "Regulação", "fisica": "Física", "reabilitacao": "Reabilitação",
    "especializacao": "Especialização", "hospitalar": "Hospitalar", "imunizacao": "Imunização", "prevencao": "Prevenção",
    "odontologicas": "Odontológicas", "lider": "Líder", "familia": "Família", "estrategia": "Estratégia", "basica": "Básica", "irmandade": "Irmandade", "unica": "Única",
}


def zip_url(year: int) -> str:
    # The 2025 file name ends in "_" on the INEP page; the others do not.
    return f"https://download.inep.gov.br/dados_abertos/microdados_censo_escolar_{year}{'_' if year == 2025 else ''}.zip"


def nice(text: str) -> str:
    """'ESCOLA MUNICIPAL DE JOAO BONITO' -> 'Escola Municipal de Joao Bonito'."""
    text = re.sub(r"\s+", " ", (text or "").strip())
    if not text:
        return text
    if not text.isupper():
        # Already in mixed case ("Engenharia De Alimentos"): only lower the small words.
        parts = text.split(" ")
        return " ".join(w.lower() if i > 0 and w.lower() in LOWER and w[:1].isupper() and (len(w) == 1 or w[1:].islower()) else w for i, w in enumerate(parts))
    words = []
    tokens = text.split(" ")
    for i, word in enumerate(tokens):
        bare = word.strip(".,()-")
        # Initials ("C E V O") stay as they are.
        initials = len(bare) == 1 and any(len(t) == 1 for t in tokens[max(0, i - 1) : i] + tokens[i + 1 : i + 2])
        if (bare in UPPER and (bare != "EM" or i == 0)) or initials or (len(bare) <= 4 and "." in word):
            words.append(word)
        elif i > 0 and word.lower() in LOWER:
            words.append(word.lower())
        elif word.lower() in ACCENTS:
            words.append(ACCENTS[word.lower()])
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
    number = re.sub(r"\s+", " ", (row.get("NU_ENDERECO") or "").strip())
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
        "stages": [stage for stage, columns in STAGES if any((row.get(c) or "").strip() == "1" for c in columns)],
    }
    if district := nice(row.get("NO_DISTRITO") or ""):
        data["district"] = district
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


def valenca_rows(rows) -> list[dict]:
    return [r for r in rows if (r.get("CO_MUNICIPIO") or "").strip() == VALENCA_IBGE]


def from_rows(rows, contacts: dict[str, dict] | None = None) -> list[dict]:
    """Schools of Valença that are open (situação 1), sorted by network then name.

    `contacts` holds address and phone by INEP code from an older Censo, for
    years whose microdata no longer carry them (2025 on).
    """
    order = {"municipal": 0, "estadual": 1, "federal": 2, "privada": 3}
    out = []
    for r in valenca_rows(rows):
        if (r.get("TP_SITUACAO_FUNCIONAMENTO") or "").strip() != "1":
            continue
        code = r["CO_ENTIDADE"].strip()
        if contacts and code in contacts and not (r.get("DS_ENDERECO") or "").strip():
            r = {**r, **{k: v for k, v in contacts[code].items() if k in CONTACT}}
        out.append(school(r))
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


def read_table(raw: bytes) -> tuple[list[str], list[dict]]:
    """Column names and the rows of Valença of the school table in a microdata zip."""
    with zipfile.ZipFile(io.BytesIO(raw)) as archive:
        name = school_table(archive)
        with archive.open(name) as handle:
            reader = csv.DictReader(io.TextIOWrapper(handle, encoding="latin-1", newline=""), delimiter=";")
            return list(reader.fieldnames or []), valenca_rows(reader)


def contacts_from(raw: bytes) -> dict[str, dict]:
    """Address and phone by INEP code, from a Censo that still publishes them."""
    columns, rows = read_table(raw)
    if "DS_ENDERECO" not in columns:
        print("aviso: o Censo de endereços não tem a coluna DS_ENDERECO")
        return {}
    return {r["CO_ENTIDADE"].strip(): r for r in rows}


def read_zip(raw: bytes, contacts: dict[str, dict] | None = None) -> list[dict]:
    with zipfile.ZipFile(io.BytesIO(raw)) as archive:
        name = school_table(archive)
        print(f"Tabela: {name}")
        with archive.open(name) as handle:
            text = io.TextIOWrapper(handle, encoding="latin-1", newline="")
            reader = csv.DictReader(text, delimiter=";")
            missing = [c for c in REQUIRED if c not in (reader.fieldnames or [])]
            if missing:
                raise SystemExit(f"Colunas que faltam: {missing}. Colunas do arquivo: {reader.fieldnames}")
            for stage, columns in STAGES:
                if not any(c in reader.fieldnames for c in columns):
                    print(f"aviso: a tabela não tem coluna para a etapa {stage}")
            return from_rows(reader, contacts)


def build(schools: list[dict], year: int, url: str, today: date, contacts_year: int | None = None) -> dict:
    source = {
        "label": f"Censo Escolar {year}, microdados do INEP",
        "url": PAGE,
        "fileUrl": url,
        "year": year,
        "checkedAt": today.isoformat(),
    }
    if contacts_year:
        source["contactsYear"] = contacts_year
    return {"schemaVersion": SCHEMA_VERSION, "source": source, "schools": schools}


def save(data: dict, out: Path = OUT) -> None:
    out.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
