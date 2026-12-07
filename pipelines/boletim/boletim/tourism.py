"""Tourism and leisure in Valença (ADR 0062).

Two official sources:
- Attractions: the Prefeitura's page "Atrações Turísticas de Valença", which
  lists them by district with price, address, contact and booking notes.
- Lodging: the Ministério do Turismo's Cadastur, open data on
  dados.turismo.gov.br (Meios de Hospedagem, one spreadsheet per quarter).
  Only lodging that is registered and in operation; e-mails are not kept.

    uv run python -m boletim.cli tourism
"""

from __future__ import annotations

import io
import json
import re
from datetime import date
from html.parser import HTMLParser
from pathlib import Path

from .schools import nice

OUT = Path(__file__).resolve().parents[3] / "data" / "tourism.json"
SCHEMA_VERSION = 1
ATTRACTIONS_URL = "https://valenca.rj.gov.br/page/989fee6e-d6f4-4cde-a51c-e32663e06210/atracoes-turisticas-de-valenca"
CADASTUR_API = "https://dados.turismo.gov.br/api/3/action/package_show?id=meios-de-hospedagem"
CADASTUR_PAGE = "https://dados.turismo.gov.br/dataset/meios-de-hospedagem"

DISTRICTS = {
    "distrito sede": "Valença (sede)",
    "barão de juparanã": "Barão de Juparanã",
    "pentagna": "Pentagna",
    "parapeúna": "Parapeúna",
    "santa isabel": "Santa Isabel do Rio Preto",
    "santa isabel do rio preto": "Santa Isabel do Rio Preto",
    "conservatória": "Conservatória",
    "osório": "Osório",
}
FIELDS = {"email": "email", "e-mail": "email", "endereço": "address", "contato": "contact", "telefone": "contact", "agendamento": "booking", "horário": "hours",
          "funcionamento": "hours", "site": "site", "instagram": "instagram", "observação": "note", "valor": "price"}


class _Text(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.chunks: list[str] = []
        self.skip = 0

    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style"):
            self.skip += 1

    def handle_endtag(self, tag):
        if tag in ("script", "style") and self.skip:
            self.skip -= 1

    def handle_data(self, data):
        text = re.sub(r"\s+", " ", data).strip()
        if text and not self.skip:
            self.chunks.append(text)


def attractions_from_html(html: str) -> list[dict]:
    parser = _Text()
    parser.feed(html)
    chunks = parser.chunks
    try:
        start = next(i for i, c in enumerate(chunks) if "Organizadas por Distrito" in c) + 1
    except StopIteration:
        raise SystemExit("A página de atrações mudou: não achei 'Organizadas por Distrito'.")
    out: list[dict] = []
    district = None
    label = None
    want_price = False
    for text in chunks[start:]:
        low = text.lower().strip(" :")
        if re.match(r"(?i)^(©|todos os direitos|governo do estado|rj digital|atrações turísticas de valença)", text):
            break
        if low in DISTRICTS:
            district, label, want_price = DISTRICTS[low], None, False
            continue
        if district is None:
            continue
        if text.endswith(":") and low in FIELDS:
            label, want_price = FIELDS[low], False
            continue
        if label:
            if label != "email":  # e-mails are not shown on the site
                out[-1][label] = text if label not in out[-1] else f"{out[-1][label]} {text}"
            label = None
            continue
        if want_price:
            out[-1]["price"] = text
            want_price = False
            continue
        # A name, sometimes with the price on the same line ("Nome – Gratuito"),
        # usually ending in a dash with the price in the next block.
        m = re.match(r"^(.+?)\s+[–-]\s*(.*)$", text)
        if m:
            out.append({"name": m.group(1).strip(), "district": district})
            if m.group(2).strip():
                out[-1]["price"] = m.group(2).strip()
            else:
                want_price = True
        else:
            out.append({"name": text.strip(), "district": district})
    if not out:
        print("Nenhuma atração reconhecida. Trechos depois do título:")
        for c in chunks[start : start + 60]:
            print("  ", repr(c[:120]))
    for item in out:
        item["free"] = bool(re.match(r"(?i)^gratuit", item.get("price", "")))
        item["bookingRequired"] = bool(re.search(r"(?i)agend", " ".join(str(v) for v in item.values())))
        if item.get("address"):
            item["address"] = re.sub(r",?\s*Valença,?\s*RJ\.?$", "", item["address"]).strip(" ,")
    return out


def phone(raw: str) -> str | None:
    digits = re.sub(r"\D", "", raw or "")
    if len(digits) not in (10, 11):
        return None
    ddd, local = digits[:2], digits[2:]
    if not ((len(local) == 8 and local[0] in "2345") or (len(local) == 9 and local[0] == "9")):
        return None
    return f"({ddd}) {local[:-4]}-{local[-4:]}"


def website(raw) -> str | None:
    text = str(raw or "").strip()
    if not text or text in {"-", "None"} or "@" in text:
        return None
    if text.isupper():
        text = text.lower()
    if not re.match(r"(?i)^https?://", text):
        text = "https://" + text
    return text


LODGING_WORD = re.compile(r"(?i)pousada|hotel|chal[eé]|su[ií]te|s[ií]tio|estalagem|hostel|albergue|cama|camping|fazenda|recanto|casa|hospedagem|chácara|chacara|refúgio|refugio")
LODGING_KINDS = {"Pousada": "Pousada", "Hotel": "Hotel", "Hotel Fazenda": "Hotel-fazenda", "Cama e Café": "Cama e café"}


def lodging_from_xlsx(raw: bytes) -> list[dict]:
    import openpyxl

    ws = openpyxl.load_workbook(io.BytesIO(raw), read_only=True).active
    rows = ws.iter_rows(values_only=True)
    head = [str(h or "").strip() for h in next(rows)]
    col = {h: i for i, h in enumerate(head)}
    need = ["Nome Fantasia", "Município", "UF", "Situação Cadastral", "Situação da Atividade", "Tipo de Hospedagem"]
    missing = [n for n in need if n not in col]
    if missing:
        raise SystemExit(f"Colunas que faltam no Cadastur: {missing}. Colunas: {head}")
    out = []
    for r in rows:
        get = lambda n: r[col[n]] if n in col and col[n] < len(r) else None  # noqa: E731
        if str(get("Município") or "").strip() != "Valença" or str(get("UF") or "").strip() != "RJ":
            continue
        if str(get("Situação Cadastral")).strip() != "Regular" or str(get("Situação da Atividade")).strip() != "Operação":
            continue
        name = nice(str(get("Nome Fantasia") or "").strip())
        name = re.sub(r"^(Pousada)\s+\1\b", r"\1", name, flags=re.I)
        # A business registered under the owner's own name is left out: the
        # page would show a person's name, not a place to stay.
        if not LODGING_WORD.search(name):
            continue
        item = {"name": name, "kind": LODGING_KINDS.get(str(get("Tipo de Hospedagem") or "").strip(), "Hospedagem")}
        if tel := phone(str(get("Telefone Comercial") or "")):
            item["phone"] = tel
        if site := website(get("Website")):
            item["site"] = site
        rooms = get("Unidade Habitacionais")
        if isinstance(rooms, (int, float)) and rooms > 0:
            item["rooms"] = int(rooms)
        out.append(item)
    return sorted(out, key=lambda i: i["name"].lower())


def build(attractions: list[dict], lodging: list[dict], cadastur: dict, today: date) -> dict:
    return {
        "schemaVersion": SCHEMA_VERSION,
        "sources": {
            "attractions": {"label": "Página \"Atrações Turísticas de Valença\" da Prefeitura", "url": ATTRACTIONS_URL, "checkedAt": today.isoformat()},
            "lodging": {"label": f"Cadastur, Ministério do Turismo ({cadastur['name']})", "url": CADASTUR_PAGE, "fileUrl": cadastur["url"], "checkedAt": today.isoformat()},
        },
        "attractions": attractions,
        "lodging": lodging,
    }


def save(data: dict, out: Path = OUT) -> None:
    out.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
