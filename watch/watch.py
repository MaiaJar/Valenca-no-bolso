"""Daily watcher for official sources.

Reads the pages listed in watch/sources.json, finds links it has not reported
before and opens one GitHub issue (label "vigia") listing them. It never edits
the site: a person (or the weekly review) decides what becomes a guide.

What counts as "already reported" lives in the issues themselves: every URL
written in a "vigia" issue, open or closed, is considered seen. On the very
first run there is nothing to compare with, so the watcher records everything
it finds in a closed "ponto de partida" issue instead of flagging it as new.

Run locally without touching GitHub:
    python watch/watch.py --dry-run
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from dataclasses import dataclass, field
from datetime import datetime
from html.parser import HTMLParser
from pathlib import Path
from zoneinfo import ZoneInfo

LABEL = "vigia"
LABEL_COLOR = "5319e7"
USER_AGENT = (
    "ValencaNoBolsoWatcher/1.0 (+https://github.com/MaiaJar/Valenca-no-bolso; "
    "reads public pages once a day)"
)
TIMEZONE = ZoneInfo("America/Sao_Paulo")
SOURCES_FILE = Path(__file__).with_name("sources.json")

# Words that suggest an opportunity (course, job, selection, registration).
# Compared without accents and in lower case.
OPPORTUNITY_WORDS = (
    "inscri", "seletiv", "concurso", "edital", "curso", "vaga", "gratuit",
    "bolsa", "oficina", "capacita", "estagi", "emprego", "matricula",
    "chamamento", "oportunidade", "qualifica", "convoca", "gabarito",
    "resultado", "classifica",
)


# ---------------------------------------------------------------- parsing

class _LinkParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.links: list[tuple[str, str]] = []
        self._stack: list[tuple[str, list[str]]] = []

    def handle_starttag(self, tag, attrs):
        if tag == "a":
            href = dict(attrs).get("href") or ""
            self._stack.append((href, []))
        elif tag in ("br", "p", "div", "h1", "h2", "h3", "h4", "h5", "h6", "span", "li"):
            for _, parts in self._stack:
                parts.append("\n")

    def handle_endtag(self, tag):
        if tag == "a" and self._stack:
            href, parts = self._stack.pop()
            self.links.append((href, "".join(parts)))

    def handle_data(self, data):
        for _, parts in self._stack:
            parts.append(data)


def extract_links(html: str, base_url: str) -> list[tuple[str, str]]:
    """All <a href> in the page as (absolute url without #fragment, text)."""
    parser = _LinkParser()
    parser.feed(html)
    out = []
    for href, text in parser.links:
        href = href.strip()
        if not href or href.startswith(("#", "javascript:", "mailto:", "tel:")):
            continue
        url = urllib.parse.urldefrag(urllib.parse.urljoin(base_url, href)).url
        out.append((url, text))
    return out


def clean_title(text: str, url: str) -> str:
    """Readable title from a link's text.

    News cards hold "category / Notícias / title / excerpt"; the title is the
    line after "Notícias". Links with no text (images) fall back to the URL.
    """
    lines = [re.sub(r"\s+", " ", line).strip() for line in text.splitlines()]
    lines = [line for line in lines if line]
    if "Notícias" in lines:
        index = lines.index("Notícias")
        if index + 1 < len(lines):
            return lines[index + 1]
    if lines:
        joined = " ".join(lines)
        return joined if len(joined) <= 160 else joined[:157].rstrip() + "..."
    path = urllib.parse.urlparse(url).path.rstrip("/")
    last = urllib.parse.unquote(path.rsplit("/", 1)[-1])
    last = re.sub(r"\.[a-z0-9]{2,4}$", "", last, flags=re.I)
    return re.sub(r"[-_]+", " ", last).strip() or url


def select_items(links, pattern: str, exclude: str | None = None) -> dict[str, str]:
    """url -> title for links matching the source's pattern, deduplicated.

    The same URL often appears twice (image + text); the longest title wins.
    """
    regex = re.compile(pattern)
    items: dict[str, str] = {}
    for url, text in links:
        if not regex.search(url) or (exclude and exclude in url):
            continue
        title = clean_title(text, url)
        has_text = bool(text.strip())
        current = items.get(url)
        if current is None or (has_text and len(title) > len(current)):
            items[url] = title
    return items


def _fold(text: str) -> str:
    text = unicodedata.normalize("NFKD", text)
    return "".join(c for c in text if not unicodedata.combining(c)).lower()


def looks_like_opportunity(title: str) -> bool:
    folded = _fold(title)
    return any(word in folded for word in OPPORTUNITY_WORDS)


_SEEN_URL = re.compile(r"\]\((https?://[^)\s]+)\)")


def seen_urls(bodies) -> set[str]:
    """Every markdown link target written in previous watcher issues."""
    seen: set[str] = set()
    for body in bodies:
        seen.update(_SEEN_URL.findall(body or ""))
    return seen


# ---------------------------------------------------------------- report

@dataclass
class SourceResult:
    source: dict
    items: dict[str, str] = field(default_factory=dict)
    error: str | None = None


def _md_escape(text: str) -> str:
    return re.sub(r"([\[\]])", r"\\\1", text)


def _line(url: str, title: str) -> str:
    return f"- [{_md_escape(title)}]({url})"


def build_issue(today: str, results: list[SourceResult], seen: set[str]):
    """Issue (title, body) for new items, or None when there is nothing new."""
    sections = []
    total = 0
    highlighted = 0
    for result in results:
        new = {u: t for u, t in result.items.items() if u not in seen}
        if not new:
            continue
        total += len(new)
        hot = {u: t for u, t in new.items() if looks_like_opportunity(t)}
        rest = {u: t for u, t in new.items() if u not in hot}
        highlighted += len(hot)
        src = result.source
        lines = [f"### {src['name']}", f"Fonte: {src['url']}"]
        if src.get("related"):
            lines.append(f"Pode afetar o guia `{src['related']}`.")
        lines.append("")
        if hot:
            lines.append("**Parece oportunidade:**")
            lines += [_line(u, t) for u, t in hot.items()]
            lines.append("")
        if rest:
            if hot:
                lines.append(f"<details><summary>Outros itens ({len(rest)})</summary>\n")
            lines += [_line(u, t) for u, t in rest.items()]
            if hot:
                lines.append("\n</details>")
        sections.append("\n".join(lines))

    if not total:
        return None

    title = f"Vigia {today}: {total} {'novidade' if total == 1 else 'novidades'}"
    if highlighted:
        title += f" ({highlighted} com cara de oportunidade)"
    body = "\n\n".join(
        [
            "O vigia diário encontrou itens novos nas fontes oficiais. "
            "Nada foi publicado: confira cada link na fonte antes de virar guia.",
            *sections,
            _errors_block(results),
            "<sub>Aberto por watch/watch.py. Feche a issue quando tiver olhado.</sub>",
        ]
    )
    return title, body


def is_new_source(result: SourceResult, bodies: list[str]) -> bool:
    """A source never mentioned in any vigia issue gets its own starting point."""
    header = f"### {result.source['name']}"
    return not any(header in body for body in bodies)


def build_baseline(today: str, results: list[SourceResult]):
    lines = [
        "Primeira leitura das fontes. Estes itens já existiam e não são novidade; "
        "ficam registrados aqui para o vigia não repetir.",
    ]
    for result in results:
        if not result.items:
            continue
        lines.append(f"\n### {result.source['name']}")
        lines += [_line(u, t) for u, t in result.items.items()]
    lines.append(_errors_block(results))
    return f"Vigia {today}: ponto de partida", "\n".join(lines)


def _errors_block(results: list[SourceResult]) -> str:
    failed = [r for r in results if r.error]
    if not failed:
        return ""
    lines = ["### Fontes que não consegui ler"]
    lines += [f"- {r.source['name']}: {r.error}" for r in failed]
    return "\n".join(lines)


# ---------------------------------------------------------------- fetching

def fetch_static(url: str) -> str:
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(request, timeout=45) as response:
        charset = response.headers.get_content_charset() or "utf-8"
        return response.read().decode(charset, errors="replace")


def fetch_rendered(url: str, pattern: str) -> list[tuple[str, str]]:
    from playwright.sync_api import sync_playwright  # only needed in CI

    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(user_agent=USER_AGENT)
        page.goto(url, wait_until="domcontentloaded", timeout=60_000)
        try:
            page.wait_for_function(
                "(p) => [...document.querySelectorAll('a')].some(a => new RegExp(p).test(a.href))",
                arg=pattern,
                timeout=30_000,
            )
        except Exception:
            pass  # reported below as "no items"
        links = page.eval_on_selector_all(
            "a[href]", "els => els.map(a => [a.href, a.innerText || ''])"
        )
        browser.close()
    return [(urllib.parse.urldefrag(u).url, t) for u, t in links]


def text_items(html: str, url: str, pattern: str) -> dict[str, str]:
    """For pages that change text instead of links (the pharmacy duty table):
    each match becomes an item with a stable fake URL, so a new period in the
    text shows up as a new item."""
    text = re.sub(r"<[^>]+>", " ", html)
    text = re.sub(r"\s+", " ", text)
    items: dict[str, str] = {}
    for match in re.finditer(pattern, text):
        found = match.group(0).strip()
        key = re.sub(r"[^0-9a-z]+", "-", _fold(found).lower()).strip("-")
        items[f"{url}#{key}"] = found
    return items


def read_source(source: dict) -> SourceResult:
    result = SourceResult(source)
    try:
        if source["mode"] == "text":
            result.items = text_items(fetch_static(source["url"]), source["url"], source["textPattern"])
            if not result.items:
                result.error = "texto esperado não encontrado (a página mudou de formato?)"
            return result
        if source["mode"] == "rendered":
            links = fetch_rendered(source["url"], source["linkPattern"])
        else:
            links = extract_links(fetch_static(source["url"]), source["url"])
        result.items = select_items(links, source["linkPattern"], source.get("exclude"))
        if not result.items:
            result.error = "nenhum item encontrado (a página mudou de formato?)"
    except (urllib.error.URLError, TimeoutError, OSError) as exc:
        result.error = f"erro de acesso: {exc}"
    except Exception as exc:  # keep the other sources running
        result.error = f"{type(exc).__name__}: {exc}"
    return result


# ---------------------------------------------------------------- GitHub

class GitHub:
    def __init__(self, repo: str, token: str) -> None:
        self.base = f"https://api.github.com/repos/{repo}"
        self.token = token

    def _call(self, method: str, path: str, data=None):
        request = urllib.request.Request(
            self.base + path,
            method=method,
            data=json.dumps(data).encode() if data is not None else None,
            headers={
                "Authorization": f"Bearer {self.token}",
                "Accept": "application/vnd.github+json",
                "X-GitHub-Api-Version": "2022-11-28",
                "User-Agent": USER_AGENT,
            },
        )
        with urllib.request.urlopen(request, timeout=30) as response:
            text = response.read().decode()
            return json.loads(text) if text else None

    def ensure_label(self) -> None:
        try:
            self._call("GET", f"/labels/{LABEL}")
        except urllib.error.HTTPError as exc:
            if exc.code != 404:
                raise
            self._call("POST", "/labels", {
                "name": LABEL,
                "color": LABEL_COLOR,
                "description": "Novidades encontradas pelo vigia diário das fontes oficiais",
            })

    def watcher_issue_bodies(self) -> list[str]:
        bodies, page = [], 1
        while True:
            batch = self._call(
                "GET", f"/issues?labels={LABEL}&state=all&per_page=100&page={page}"
            )
            bodies += [issue.get("body") or "" for issue in batch]
            if len(batch) < 100:
                return bodies
            page += 1

    def open_issue(self, title: str, body: str, close: bool = False) -> str:
        issue = self._call("POST", "/issues", {"title": title, "body": body, "labels": [LABEL]})
        if close:
            self._call("PATCH", f"/issues/{issue['number']}", {"state": "closed"})
        return issue["html_url"]


# ---------------------------------------------------------------- main

def load_sources(path: Path = SOURCES_FILE) -> list[dict]:
    return json.loads(path.read_text(encoding="utf-8"))["sources"]


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--dry-run", action="store_true", help="print, do not open issues")
    parser.add_argument("--only", help="read a single source id")
    args = parser.parse_args(argv)

    sources = load_sources()
    if args.only:
        sources = [s for s in sources if s["id"] == args.only]
    results = [read_source(s) for s in sources]
    for r in results:
        status = r.error or f"{len(r.items)} itens"
        print(f"{r.source['id']}: {status}")
        if r.error:
            print(f"::warning title=Fonte com problema::{r.source['name']}: {r.error}")

    today = datetime.now(TIMEZONE).strftime("%d/%m/%Y")

    if args.dry_run:
        report = build_issue(today, results, set()) or ("(nada)", "")
        print("\n" + report[0] + "\n\n" + report[1])
    else:
        github = GitHub(os.environ["GITHUB_REPOSITORY"], os.environ["GITHUB_TOKEN"])
        github.ensure_label()
        bodies = github.watcher_issue_bodies()
        if not bodies:
            if any(r.items for r in results):
                print("Ponto de partida:", github.open_issue(*build_baseline(today, results), close=True))
        else:
            seen = seen_urls(bodies)
            fresh = [r for r in results if r.items and is_new_source(r, bodies)]
            if fresh:
                print("Fonte nova:", github.open_issue(*build_baseline(today, fresh), close=True))
            known = [r for r in results if r not in fresh]
            report = build_issue(today, known, seen)
            if report:
                print("Issue aberta:", github.open_issue(*report))
            else:
                print("Nada novo hoje.")

    return 1 if results and all(r.error for r in results) else 0


if __name__ == "__main__":
    sys.exit(main())
