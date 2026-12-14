"""Notices from the Prefeitura's news site (ADR 0066).

valenca.rj.gov.br is a Next.js site: each page carries its data in the React
Server Components payload (self.__next_f.push calls), including the result of
the news search (`/todas-as-noticias?search=...`). Long texts are written
apart, as "ID:T<hex length>,<text>" lines, and referenced as "$ID".

Kept:
- jobs: the latest post of the SINE with its list of vacancies (the
  Prefeitura publishes one every week or two, without a fixed day).
- bus: posts of the last 30 days about bus timetables (detours, changes).

    uv run python -m boletim.cli city-news
"""

from __future__ import annotations

import html
import json
import re
import unicodedata
from datetime import date, datetime, timedelta
from pathlib import Path

from . import fetch

SITE = "https://valenca.rj.gov.br"
OUT = Path(__file__).resolve().parents[3] / "data" / "city-news.json"
SCHEMA_VERSION = 1
# "transporte" alone also finds titles such as "Transporte entre Valença e
# Conservatória tem horários alterados", which say neither "ônibus" nor
# "transporte coletivo"; bus_notices still filters what is really about buses.
SEARCHES = {"jobs": ["sine"], "bus": ["ônibus", "transporte"]}
BUS_DAYS = 30


def fold(text: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFD", text or "") if unicodedata.category(c) != "Mn").upper()


def payload(page: str) -> str:
    parts = re.findall(r'self\.__next_f\.push\(\[1,"(.*?)"\]\)', page, flags=re.S)
    return "".join(json.loads(f'"{p}"') for p in parts)


def text_chunk(flight: str, ref: str) -> str | None:
    """Resolve "$35" to the text written as "35:T<hex>,..." (length in UTF-8 bytes)."""
    m = re.search(rf"(?:^|\n){re.escape(ref)}:T([0-9a-f]+),", flight)
    if not m:
        return None
    size = int(m.group(1), 16)
    return flight[m.end():].encode("utf-8")[:size].decode("utf-8", errors="ignore")


def posts(page: str) -> list[dict]:
    flight = payload(page)
    found: list[dict] = []
    decoder = json.JSONDecoder()
    for m in re.finditer(r'\{"state":\{"mutations":\[\],"queries":', flight):
        state, _ = decoder.raw_decode(flight, m.start())
        for query in state["state"]["queries"]:
            data = query["state"].get("data")
            items = data.get("results") if isinstance(data, dict) and "results" in data else [data] if isinstance(data, dict) and "slug" in data else []
            for item in items:
                content = item.get("content") or ""
                if isinstance(content, str) and re.fullmatch(r"\$\w+", content):
                    content = text_chunk(flight, content[1:]) or ""
                found.append({**item, "content": content})
    return found


def paragraphs(fragment: str) -> list[str]:
    fragment = re.sub(r"(?is)<video.*?</video>", "", fragment or "")
    pieces = re.split(r"(?i)</p>|<br\s*/?>|</li>", fragment)
    out = []
    for piece in pieces:
        text = re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", piece))).strip()
        if text:
            out.append(text)
    return out


def url(post: dict) -> str:
    return f"{SITE}/todas-as-noticias/{post['id']}"


def day(post: dict) -> str:
    return datetime.fromisoformat(post["created_at"]).date().isoformat()


def latest_jobs(found: list[dict]) -> dict | None:
    sine = [p for p in found if "SINE" in fold(p.get("title", ""))]
    if not sine:
        return None
    post = max(sine, key=lambda p: p["created_at"])
    return {"title": post["title"].strip(), "date": day(post), "url": url(post),
            "text": paragraphs(post["content"] or post.get("resume", ""))[:25]}


def bus_notices(found: list[dict], today: date) -> list[dict]:
    seen, out = set(), []
    since = (today - timedelta(days=BUS_DAYS)).isoformat()
    for post in sorted(found, key=lambda p: p["created_at"], reverse=True):
        words = fold(html.unescape(f"{post.get('title', '')} {post.get('resume', '')}"))
        if post["id"] in seen or day(post) < since or not re.search(r"ONIBUS|TRANSPORTE (COLETIVO|ENTRE|PUBLICO)|LINHA .* HORARIO", words):
            continue
        seen.add(post["id"])
        notice = {"title": post["title"].strip(), "date": day(post), "url": url(post),
                  "summary": " ".join(paragraphs(post.get("resume", "")))}
        if "<video" in (post.get("content") or "") or post.get("youtube_video_id"):
            notice["video"] = True
        out.append(notice)
    return out[:4]


def search(term: str) -> str:
    from urllib.parse import quote

    return fetch.get(f"{SITE}/todas-as-noticias?search={quote(term)}").decode("utf-8", errors="ignore")


def build(pages: dict[str, list[str]], today: date) -> dict:
    jobs = [p for page in pages.get("jobs", []) for p in posts(page)]
    bus = [p for page in pages.get("bus", []) for p in posts(page)]
    return {
        "schemaVersion": SCHEMA_VERSION,
        "source": {"label": "Notícias da Prefeitura de Valença", "url": f"{SITE}/todas-as-noticias", "checkedAt": today.isoformat()},
        "jobs": latest_jobs(jobs),
        "bus": bus_notices(bus, today),
    }


def save(data: dict, out: Path = OUT) -> None:
    out.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
