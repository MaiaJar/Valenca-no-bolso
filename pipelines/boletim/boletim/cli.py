"""Command line entry point.

    uv run python -m boletim.cli run [--limit 10] [--report FILE]
        reads editions not yet in data/boletim and writes one JSON per edition
    uv run python -m boletim.cli summarize [--limit 60] [--report FILE]
        plain-language summaries for stored editions (needs GEMINI_API_KEY)
    uv run python -m boletim.cli refresh [--report FILE]
        reads again the editions already in data/boletim (after the extractor changed)
    uv run python -m boletim.cli preview <pdf-url> [...]
        prints the acts it would store, without writing
    uv run python -m boletim.cli dump <pdf-url> [...]
    uv run python -m boletim.cli page <html-url> [...]
        prints the text of a web page of the Prefeitura, table rows as " | " lines
        redacted text in reading order, for building tests
    uv run python -m boletim.cli list
        edition URLs on the 2026 page
    uv run python -m boletim.cli source-status
        newest edition on the 2026 page, into data/boletim-source.json (ADR 0056)
    uv run python -m boletim.cli schools --year 2025 --zip FILE [--contacts-zip FILE --contacts-year 2024]
        schools of Valença from the Censo Escolar microdata, into data/schools.json (ADR 0058)
    uv run python -m boletim.cli health --zip FILE --month 202610
        health services of Valença from the CNES, into data/health.json (ADR 0060)
    uv run python -m boletim.cli colleges --year 2024 --zip FILE
        colleges and courses in Valença from the Censo da Educação Superior, into data/colleges.json (ADR 0061)
    uv run python -m boletim.cli tourism
        attractions (Prefeitura) and lodging (Cadastur), into data/tourism.json (ADR 0062)
        newest edition on the 2026 page, into data/boletim-source.json (ADR 0056)
    uv run python -m boletim.cli laws [--only SLUG] [--print]
        splits the city's main laws into articles (data/laws, ADR 0021)
    uv run python -m boletim.cli laws-new [--limit 40] [--print] [--report FILE]
        reads the laws of the year pages not yet in data/laws (ADR 0033)
    uv run python -m boletim.cli questions [--redo ID ...]
        answers the common questions from the articles (data/law-questions.json, ADR 0023; needs GEMINI_API_KEY)
"""

from __future__ import annotations

import argparse
import json
import re
import time
import sys

from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

from . import acts as acts_mod
from . import colleges, discover, tourism, edition, fetch, laws, pdftext, health, questions, schools, source_status, year_laws
from .summarize import SUMMARIZED_KINDS, Gemini, RateLimited
from .redact import redact

TIMEZONE = ZoneInfo("America/Sao_Paulo")
KIND_LABELS = {
    "law": "Lei", "decree": "Decreto", "ordinance": "Portaria", "resolution": "Resolução",
    "contract": "Contrato ou convênio", "procurement": "Compra ou licitação",
    "selection": "Processo seletivo ou concurso", "personnel": "Contratação de pessoal",
    "correction": "Errata", "notice": "Edital ou ata", "other": "Outro",
}


def read(url: str):
    return pdftext.read_pdf(fetch.get(url))


HIGHLIGHT = ("selection", "notice", "law", "decree", "resolution")
PLURALS = {
    "law": "leis", "decree": "decretos", "ordinance": "portarias", "resolution": "resoluções",
    "contract": "contratos ou convênios", "procurement": "compras ou licitações",
    "selection": "processos seletivos ou concursos", "personnel": "contratações de pessoal",
    "correction": "erratas", "notice": "editais ou atas", "other": "outros",
}


def brief(data: dict) -> list[str]:
    """Short version for the review issue: counts plus the acts people look for."""
    counts: dict[str, int] = {}
    for act in data["acts"]:
        counts[act["kind"]] = counts.get(act["kind"], 0) + 1
    parts = ", ".join(f"{n} {PLURALS[k] if n > 1 else KIND_LABELS[k].lower()}" for k, n in counts.items())
    seen: set[str] = set()
    lines = [f"**Edição {data['edition']}**, {data['date']}: {parts or 'nenhum ato encontrado'}"]
    for act in data["acts"]:
        if act["kind"] in HIGHLIGHT:
            note = f": {act['subject']}" if "subject" in act else ""
            key = act["title"] + note
            if key not in seen:
                seen.add(key)
                lines.append(f"- {act['title']}{note} (p.{act['page']})")
    return lines


def describe(data: dict) -> list[str]:
    lines = [f"### Edição {data['edition']}, {data['date']} ({data['pages']} páginas, {len(data['acts'])} atos)"]
    for act in data["acts"]:
        extra = f" R$ {act['amountBRL']:,.2f}" if "amountBRL" in act else ""
        lines.append(f"- p.{act['page']} {KIND_LABELS[act['kind']]}: {act['title']}{extra}")
        if "subject" in act:
            lines.append(f"  - {act['subject']}")
    return lines


def cmd_list(_args) -> int:
    html = fetch.get(discover.YEAR_PAGES[2026]).decode("utf-8", "replace")
    for url in discover.pdf_urls(html):
        print(url)
    return 0


def cmd_source_status(_args) -> int:
    today = datetime.now(TIMEZONE).date()
    list_url = discover.YEAR_PAGES[2026]
    html = fetch.get(list_url).decode("utf-8", "replace")

    def read_head(url: str):
        try:
            head, _pages = read(url)
        except Exception as error:  # a broken PDF on top must not hide the others
            print(f"não consegui ler {url}: {error}")
            return None
        return (head.edition, head.date.isoformat()) if head else None

    latest = source_status.newest(discover.pdf_urls(html), source_status.stored_heads(), read_head)
    if latest is None:
        print("Nenhuma edição encontrada na página; o arquivo fica como está.")
        return 1
    source_status.save(source_status.build(list_url, latest, today))
    print(f"Edição mais recente na página: {latest['edition']}, de {latest['date']} (conferido em {today}).")
    return 0


def cmd_schools(args) -> int:
    url = schools.zip_url(args.year)
    raw = Path(args.zip).read_bytes() if args.zip else fetch.get(url, timeout=600)
    contacts = schools.contacts_from(Path(args.contacts_zip).read_bytes()) if args.contacts_zip else None
    found = schools.read_zip(raw, contacts)
    if not found:
        print("Nenhuma escola de Valença na tabela; o arquivo fica como está.")
        return 1
    schools.save(schools.build(found, args.year, url, datetime.now(TIMEZONE).date(), args.contacts_year if contacts else None))
    counts: dict[str, int] = {}
    for s in found:
        counts[s["network"]] = counts.get(s["network"], 0) + 1
    print(f"{len(found)} escolas em atividade: " + ", ".join(f"{n} {k}" for k, n in counts.items()))
    print(f"{sum('address' in s for s in found)} com endereço, {sum('phone' in s for s in found)} com telefone")
    return 0


def cmd_health(args) -> int:
    found = health.read_zip(Path(args.zip))
    if not found:
        print("Nenhum serviço de saúde de Valença na tabela; o arquivo fica como está.")
        return 1
    url = f"{health.FTP_DIR}BASE_DE_DADOS_CNES_{args.month}.ZIP"
    health.save(health.build(found, args.month, url, datetime.now(TIMEZONE).date()))
    counts: dict[str, int] = {}
    for item in found:
        counts[item["group"]] = counts.get(item["group"], 0) + 1
    print(f"{len(found)} serviços: " + ", ".join(f"{n} {k}" for k, n in counts.items()))
    return 0


def cmd_city_news(_args) -> int:
    from . import city_news

    pages = {kind: [city_news.search(term) for term in terms] for kind, terms in city_news.SEARCHES.items()}
    data = city_news.build(pages, datetime.now(TIMEZONE).date())
    city_news.save(data)
    jobs = data["jobs"]
    print(f"SINE: {jobs['date'] + ' ' + jobs['title'] if jobs else 'nenhuma lista'}")
    print(f"Ônibus: {len(data['bus'])} aviso(s)" + "".join(f"\n- {n['date']} {n['title']}" for n in data["bus"]))
    return 0


def cmd_pharmacies(args) -> int:
    from . import pharmacies

    found = pharmacies.read(Path(args.municipios), [Path(f) for f in args.files])
    if not found:
        print("Nenhuma farmácia de Valença nos arquivos; o arquivo fica como está.")
        return 1
    pharmacies.save(pharmacies.build(found, args.month, datetime.now(TIMEZONE).date()))
    print(f"{len(found)} farmácias")
    return 0


def cmd_colleges(args) -> int:
    found = colleges.read_zip(Path(args.zip))
    if not found:
        print("Nenhum curso superior em Valença no arquivo; o arquivo fica como está.")
        return 1
    colleges.save(colleges.build(found, args.year, colleges.zip_url(args.year), datetime.now(TIMEZONE).date()))
    print(f"{len(found)} instituições, {sum(len(i['courses']) for i in found)} cursos")
    for item in found:
        print(f"- {item['name']}: {len(item['courses'])} cursos")
    return 0


def cmd_tourism(_args) -> int:
    today = datetime.now(TIMEZONE).date()
    attractions = tourism.attractions_from_html(fetch.get(tourism.ATTRACTIONS_URL).decode("utf-8", "replace"))
    package = json.loads(fetch.get(tourism.CADASTUR_API))["result"]
    newest = max(package["resources"], key=lambda r: r.get("created") or "")
    lodging = tourism.lodging_from_xlsx(fetch.get(newest["url"], timeout=300))
    if not attractions or not lodging:
        print(f"Atrações: {len(attractions)}, hospedagens: {len(lodging)}; o arquivo fica como está.")
        return 1
    tourism.save(tourism.build(attractions, lodging, {"name": newest["name"], "url": newest["url"]}, today))
    print(f"{len(attractions)} atrações, {len(lodging)} hospedagens ({newest['name']})")
    for a in attractions:
        print("-", a["district"], "|", a["name"], "|", a["price"], "|", {k: v for k, v in a.items() if k not in ("name", "district", "price")})
    return 0


def cmd_page(args) -> int:
    """Text of a web page, one line per paragraph or table row, to transcribe data from it."""
    import html as htmllib
    import re

    for url in args.urls:
        page = fetch.get(url).decode("utf-8", "replace")
        page = re.sub(r"(?is)<(script|style|noscript|svg)\b.*?</\1>", " ", page)
        page = re.sub(r"(?i)</t[dh]>", " | ", page)
        page = re.sub(r"(?i)<br\s*/?>|</(p|div|tr|li|h[1-6]|table|section)>", "\n", page)
        text = htmllib.unescape(re.sub(r"<[^>]+>", " ", page))
        print(f"##### {url}")
        for line in text.splitlines():
            line = re.sub(r"[ \t\xa0]+", " ", line).strip(" |")
            if line:
                print(line)
    return 0


def cmd_dump(args) -> int:
    for url in args.urls:
        head, pages = read(url)
        print(f"##### {url} | {head}")
        for number, lines in enumerate(pages, start=1):
            print(f"===== page {number}")
            for line in lines:
                print(("** " if line.bold else "   ") + redact(line.text))
    return 0


def cmd_render(args) -> int:
    """Pages as PNG (base64) to check a layout by eye: URL#page. Delete the run after."""
    import base64
    import io

    import pdfplumber

    for item in args.urls:
        url, _, page = item.partition("#")
        with pdfplumber.open(io.BytesIO(fetch.get(url))) as pdf:
            image = pdf.pages[int(page or 1) - 1].to_image(resolution=110)
            buffer = io.BytesIO()
            image.original.save(buffer, format="PNG")
        print(f"##IMG {item}")
        data = base64.b64encode(buffer.getvalue()).decode()
        for i in range(0, len(data), 4000):
            print("##B64 " + data[i : i + 4000])
        print("##END")
    return 0


LAWS_DIR = edition.DATA_DIR.parent / "laws"


def cmd_laws(args) -> int:
    import json

    today = datetime.now(TIMEZONE).date().isoformat()
    LAWS_DIR.mkdir(parents=True, exist_ok=True)
    for source in laws.CORPUS:
        if args.only and source.slug != args.only:
            continue
        _, pages = pdftext.read_pdf(fetch.get(source.url), columns=False)
        articles = laws.split_articles(pages)
        data = laws.to_json(source, articles, today)
        numbers = sorted({a.number for a in articles})
        gaps = [n for n in range(1, numbers[-1] + 1) if n not in numbers] if numbers else []
        print(f"{source.slug}: {len(data['articles'])} artigos, páginas {len(pages)}, números ausentes {gaps[:20]}")
        if args.print:
            print(f"##LAW {source.slug}")
            print(json.dumps(data, ensure_ascii=False))
            print("##END")
        else:
            path = LAWS_DIR / f"{source.slug}.json"
            path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return 0


SKIPS_FILE = edition.DATA_DIR.parent / "law-skips.json"


def cmd_laws_new(args) -> int:
    """New laws from the year pages (ADR 0033): only those not yet in data/laws or in the skip list."""
    import json

    today = datetime.now(TIMEZONE).date().isoformat()
    LAWS_DIR.mkdir(parents=True, exist_ok=True)
    skips = json.loads(SKIPS_FILE.read_text(encoding="utf-8")) if SKIPS_FILE.exists() else {"skipped": {}}
    have = {p.stem for p in LAWS_DIR.glob("*.json")} | set(skips["skipped"])
    listed: list[year_laws.Listed] = []
    for kind, year, url in year_laws.year_pages(fetch.get(laws.LEIS_PAGE).decode("utf-8", "replace")):
        found = year_laws.listed_laws(fetch.get(url).decode("utf-8", "replace"), kind, year, url)
        print(f"{url}: {len(found)} leis listadas")
        listed += found
    todo = [l for l in listed if l.slug not in have]
    print(f"{len(todo)} leis novas; lendo até {args.limit}.")
    report = []
    for item in todo[: args.limit]:
        try:
            _, pages = pdftext.read_pdf(fetch.get(item.url), columns=False)
            result, reason = year_laws.read(item, pages)
        except Exception as error:  # one bad PDF should not stop the others
            print(f"{item.slug}: erro {error}")
            continue
        if result is None:
            print(f"{item.slug}: deixada de fora ({reason})")
            skips["skipped"][item.slug] = {"reason": reason, "url": item.url}
            continue
        source, articles, extra = result
        data = laws.to_json(source, articles, today, extra)
        line = f"{source.title}: {len(data['articles'])} artigos. {source.about}"
        print(line)
        report.append(f"- {line}")
        if args.print:
            print(f"##LAW {source.slug}")
            print(json.dumps(data, ensure_ascii=False))
            print("##END")
        else:
            (LAWS_DIR / f"{source.slug}.json").write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
            time.sleep(1)  # be gentle with the Prefeitura's server
    if not args.print:
        skips["skipped"] = dict(sorted(skips["skipped"].items()))
        SKIPS_FILE.write_text(json.dumps(skips, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    if args.report and report:
        with open(args.report, "a", encoding="utf-8") as out:
            out.write("\n".join(report) + "\n")
    return 0


QUESTIONS_FILE = edition.DATA_DIR.parent / "law-questions.json"


def cmd_questions(args) -> int:
    import json

    client = Gemini.from_env()
    if client is None:
        print("GEMINI_API_KEY não configurada.")
        return 1
    laws_data = {p.stem: json.loads(p.read_text(encoding="utf-8")) for p in sorted(LAWS_DIR.glob("*.json"))}
    docs = questions.load_docs(laws_data)
    old = json.loads(QUESTIONS_FILE.read_text(encoding="utf-8")) if QUESTIONS_FILE.exists() else {"questions": []}
    kept = {q["id"]: q for q in old["questions"] if q["id"] not in set(args.redo or [])}
    out = []
    for q in questions.QUESTIONS:
        if q.id in kept:
            out.append({**kept[q.id], "question": q.question, "topic": q.topic})
            continue
        candidates = questions.rank(docs, f"{q.question} {q.keywords}", q.laws, k=10)
        answer, stop = None, False
        for attempt in range(3):
            try:
                answer = questions.parse(client.ask(questions.question_text(q, candidates), questions.PROMPT), candidates)
                break
            except RateLimited:
                print("Limite da API atingido; o resto fica para a próxima rodada.")
                stop = True
                break
            except RuntimeError as error:  # 503 "high demand" is common on the free tier
                print(f"  {q.id}: {str(error)[:80]}; tentando de novo")
                time.sleep(20 * (attempt + 1))
        else:
            print("A API não respondeu; o resto fica para a próxima rodada.")
            stop = True
        if stop:
            break
        if answer is None:
            print(f"- {q.id}: sem resposta segura, ficou de fora")
            continue
        print(f"+ {q.id}: {answer['answer'][:90]}")
        out.append({"id": q.id, "question": q.question, "topic": q.topic, **answer, "model": client.model, "writtenAt": datetime.now(TIMEZONE).date().isoformat()})
    QUESTIONS_FILE.write_text(json.dumps({"schemaVersion": 1, "questions": out}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return 0


def cmd_preview(args) -> int:
    today = datetime.now(TIMEZONE).date()
    for url in args.urls:
        head, pages = read(url)
        if head is None:
            print(f"Sem cabeçalho de edição: {url}")
            continue
        print("\n".join(describe(edition.build(head, url, pages, today))))
    return 0


OPPORTUNITIES_DIR = edition.DATA_DIR.parent / "opportunities"
LEAD_KINDS = {"selection", "notice"}


def _fold(text: str) -> str:
    import unicodedata

    plain = unicodedata.normalize("NFD", text)
    return " ".join("".join(c for c in plain if not unicodedata.combining(c)).upper().split())


def known_phrases(directory: Path = OPPORTUNITIES_DIR) -> list[str]:
    import json

    phrases: list[str] = []
    for file in directory.glob("*.json"):
        data = json.loads(file.read_text(encoding="utf-8"))
        phrases += [_fold(p) for p in data.get("boletim", {}).get("match", [])]
    return phrases


def leads(editions: list[dict], phrases: list[str]) -> list[str]:
    """Selections and editais that no guide in Oportunidades covers yet (ADR 0016)."""
    out: list[str] = []
    seen: set[str] = set()
    for data in editions:
        for act in data["acts"]:
            title = _fold(act["title"])
            if act["kind"] not in LEAD_KINDS or title in seen or any(p in title for p in phrases):
                continue
            seen.add(title)
            out.append(f"- {act['title']} ([edição {data['edition']}, p. {act['page']}]({data['url']}#page={act['page']}))")
    return out


def cmd_run(args) -> int:
    today = datetime.now(TIMEZONE).date()
    html = fetch.get(discover.YEAR_PAGES[2026]).decode("utf-8", "replace")
    known = edition.known_urls()
    todo = [u for u in discover.pdf_urls(html) if u not in known][: args.limit]
    report: list[str] = []
    new_editions: list[dict] = []
    problems: list[str] = []
    for url in todo:
        try:
            head, pages = read(url)
        except Exception as error:  # one bad PDF must not stop the others
            problems.append(f"- não consegui ler {url}: {error}")
            continue
        if head is None:
            problems.append(f"- sem número de edição no PDF: {url}")
            continue
        if edition.path_for(head.edition).exists():
            edition.add_other_url(head.edition, url)
            report.append(f"- edição {head.edition} também está em {url}")
            continue
        data = edition.build(head, url, pages, today)
        edition.save(data)
        new_editions.append(data)
        report += brief(data) + [""]
    found = leads(new_editions, known_phrases())
    if found:
        report += [
            "### Possíveis oportunidades novas",
            "Seleções e editais que ainda não têm guia no Oportunidades. Se valer um guia, ele é escrito a partir do edital completo.",
            *found,
            "",
        ]
    if problems:
        report += ["", "### Problemas", *problems]
    text = "\n".join(report) if report else "Nenhuma edição nova."
    print(text)
    if args.report:
        Path(args.report).write_text(text + "\n", encoding="utf-8")
    return 0


def cmd_refresh(args) -> int:
    """Read again every edition already stored, after the extractor changed."""
    import json

    today = datetime.now(TIMEZONE).date()
    report: list[str] = []
    for file in sorted(edition.DATA_DIR.glob("*.json")):
        old = json.loads(file.read_text(encoding="utf-8"))
        try:
            head, pages = read(old["url"])
        except Exception as error:
            report.append(f"- não consegui reler a edição {old['edition']}: {error}")
            continue
        data = edition.build(head, old["url"], pages, today)
        data["otherUrls"] = old.get("otherUrls", [])
        # Ids can shift when the extractor merges or splits acts: match by
        # kind and title, in order, so reviewed summaries are kept.
        previous: dict[tuple[str, str], list[dict]] = {}
        for a in old["acts"]:
            if "summary" in a:
                previous.setdefault((a["kind"], a["title"]), []).append(a)
        for act in data["acts"]:
            queue = previous.get((act["kind"], act["title"]))
            if queue:
                kept = queue.pop(0)
                act["summary"], act["topic"] = kept["summary"], kept["topic"]
        # A title that only gained its number ("DECRETO Nº." -> "DECRETO Nº 277, ...")
        # keeps the summary of the same kind on the same page, in order.
        for act in data["acts"]:
            if "summary" in act:
                continue
            for (kind, title), queue in previous.items():
                stem = re.sub(r"\s*N[º°o]\.?$", "", title)
                match = next((a for a in queue if a["page"] == act["page"]), None)
                if kind == act["kind"] and stem != title and act["title"].startswith(stem) and match:
                    queue.remove(match)
                    act["summary"], act["topic"] = match["summary"], match["topic"]
                    break
        for key in ("summarizedAt", "summaryModel"):
            if key in old:
                data[key] = old[key]
        edition.save(data)
        report.append(f"- edição {data['edition']}: {len(data['acts'])} atos")
    text = "\n".join(report) or "Nada para reler."
    print(text)
    if args.report:
        Path(args.report).write_text(text + "\n", encoding="utf-8")
    return 0


def summarize_editions(limit: int, today) -> list[str]:
    """Fill in summaries for stored editions, newest first, at most `limit` model calls.

    An edition is done when it gets `summarizedAt`; acts whose answer was
    dropped stay without a summary and are not retried.
    """
    import json

    model = Gemini.from_env()
    if model is None:
        return ["- resumos: o segredo GEMINI_API_KEY não está configurado, nada resumido"]
    report: list[str] = []
    calls = 0
    files = sorted(edition.DATA_DIR.glob("*.json"), key=lambda f: int(f.stem), reverse=True)
    for file in files:
        data = json.loads(file.read_text(encoding="utf-8"))
        if data.get("summarizedAt"):
            continue
        wanted = [a for a in data["acts"] if a["kind"] in SUMMARIZED_KINDS and "summary" not in a]
        if wanted:
            if calls >= limit:
                break
            _, pages = read(data["url"])
            fresh = {f"{data['edition']}-{n:03d}": act for n, act in enumerate(acts_mod.split(pages), start=1)}
        done = kept = 0
        for item in wanted:
            if calls >= limit:
                break
            act = fresh.get(item["id"])
            if act is None or act.title != item["title"]:
                continue  # extractor changed since; refresh first
            calls += 1
            try:
                found = model.summarize(act.title, [l.text for l in act.body])
            except RateLimited:
                report.append("- resumos: limite gratuito do Gemini atingido, continua amanhã")
                edition.save(data)
                return report
            except Exception as error:  # one failed call must not stop the run
                report.append(f"- resumo de {item['id']} falhou: {error}")
                continue
            done += 1
            if found:
                item["summary"], item["topic"] = found.text, found.topic
                kept += 1
        if all("summary" in a or a["kind"] not in SUMMARIZED_KINDS for a in data["acts"]) or done == len(wanted):
            data["summarizedAt"] = today.isoformat()
            data["summaryModel"] = model.model
        edition.save(data)
        if wanted:
            report.append(f"- edição {data['edition']}: {kept} resumos de {len(wanted)} atos")
    return report


def cmd_summarize(args) -> int:
    today = datetime.now(TIMEZONE).date()
    text = "\n".join(summarize_editions(args.limit, today)) or "Nada para resumir."
    print(text)
    if args.report:
        with open(args.report, "a", encoding="utf-8") as out:
            out.write("\n### Resumos\n" + text + "\n")
    return 0


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(prog="boletim")
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("list").set_defaults(run=cmd_list)
    sub.add_parser("source-status").set_defaults(run=cmd_source_status)
    school = sub.add_parser("schools")
    school.add_argument("--year", type=int, required=True)
    school.add_argument("--zip")
    school.add_argument("--contacts-zip", help="older Censo zip with addresses and phones")
    school.add_argument("--contacts-year", type=int)
    school.set_defaults(run=cmd_schools)
    cnes = sub.add_parser("health")
    cnes.add_argument("--zip", required=True)
    cnes.add_argument("--month", required=True, help="AAAAMM of the CNES base")
    cnes.set_defaults(run=cmd_health)
    sub.add_parser("city-news").set_defaults(run=cmd_city_news)
    pharm = sub.add_parser("pharmacies")
    pharm.add_argument("--month", required=True, help="AAAA-MM of the CNPJ base")
    pharm.add_argument("--municipios", required=True, help="Municipios.zip")
    pharm.add_argument("files", nargs="+", help="Estabelecimentos*.zip")
    pharm.set_defaults(run=cmd_pharmacies)
    college = sub.add_parser("colleges")
    college.add_argument("--zip", required=True)
    college.add_argument("--year", type=int, required=True)
    college.set_defaults(run=cmd_colleges)
    sub.add_parser("tourism").set_defaults(run=cmd_tourism)
    law = sub.add_parser("laws")
    law.add_argument("--only")
    law.add_argument("--print", action="store_true")
    law.set_defaults(run=cmd_laws)
    new_laws = sub.add_parser("laws-new")
    new_laws.add_argument("--limit", type=int, default=40)
    new_laws.add_argument("--print", action="store_true")
    new_laws.add_argument("--report")
    new_laws.set_defaults(run=cmd_laws_new)

    ask = sub.add_parser("questions")
    ask.add_argument("--redo", nargs="*")
    ask.set_defaults(run=cmd_questions)

    render = sub.add_parser("render")
    render.add_argument("urls", nargs="+")
    render.set_defaults(run=cmd_render)

    page = sub.add_parser("page")
    page.add_argument("urls", nargs="+")
    page.set_defaults(run=cmd_page)
    dump = sub.add_parser("dump")
    dump.add_argument("urls", nargs="+")
    dump.set_defaults(run=cmd_dump)
    run = sub.add_parser("run")
    run.add_argument("--limit", type=int, default=10)
    run.add_argument("--report")
    run.set_defaults(run=cmd_run)
    summarize = sub.add_parser("summarize")
    summarize.add_argument("--limit", type=int, default=60)
    summarize.add_argument("--report")
    summarize.set_defaults(run=cmd_summarize)
    refresh = sub.add_parser("refresh")
    refresh.add_argument("--report")
    refresh.set_defaults(run=cmd_refresh)
    preview = sub.add_parser("preview")
    preview.add_argument("urls", nargs="+")
    preview.set_defaults(run=cmd_preview)
    args = parser.parse_args(argv)
    return args.run(args)


if __name__ == "__main__":
    sys.exit(main())
