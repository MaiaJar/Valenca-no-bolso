import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

import watch  # noqa: E402

CONCURSOS_HTML = """
<main>
  <a href="/page/aaaaaaaa-0000-0000-0000-000000000001/concurso-publico-edital-0012026">
    Concurso Público de 2026 (Professores III e IV)</a>
  <a href="https://valenca.rj.gov.br/page/aaaaaaaa-0000-0000-0000-000000000002/processo-seletivo-cultura-2026"><img src="x.png"></a>
  <a href="https://gestor.valenca.rj.gov.br/uploads/files/valenca/PSS_001-2026_-_Edital.pdf">Processo Seletivo - 001/2026</a>
  <a href="/page/8d2fa037-7196-4c39-8c9a-67816552c6bb/concursos#topo">esta página</a>
  <a href="https://falabr.cgu.gov.br/">Ouvidoria</a>
  <a href="#conteudo">Pular</a>
</main>
"""

NEWS_LINKS = [
    (
        "https://valenca.rj.gov.br/todas-as-noticias/23824efe-d166-42a9-80d6-0beb4194e85d",
        "Ciência e Tecnologia\n\nNotícias\n\nValença inaugura unidade de projeto educacional gratuito voltado a games\n\nO GameCraft, p",
    ),
    (
        "https://valenca.rj.gov.br/todas-as-noticias/9652108d-e6f8-4708-bf1b-82eb1af69e1b",
        "Infraestrutura\n\nNotícias\n\nRua Tanguara permanece interditada até sexta-feira\n\nA obra",
    ),
    ("https://valenca.rj.gov.br/todas-as-noticias", "Ver todas"),
]

SOURCES = {s["id"]: s for s in watch.load_sources()}


class ExtractTest(unittest.TestCase):
    def test_static_page_items(self):
        src = SOURCES["prefeitura-concursos"]
        links = watch.extract_links(CONCURSOS_HTML, src["url"])
        items = watch.select_items(links, src["linkPattern"], src.get("exclude"))
        self.assertEqual(len(items), 3)
        self.assertIn(
            "Concurso Público de 2026 (Professores III e IV)",
            items["https://valenca.rj.gov.br/page/aaaaaaaa-0000-0000-0000-000000000001/concurso-publico-edital-0012026"],
        )
        # image-only link falls back to the slug
        self.assertEqual(
            items["https://valenca.rj.gov.br/page/aaaaaaaa-0000-0000-0000-000000000002/processo-seletivo-cultura-2026"],
            "processo seletivo cultura 2026",
        )

    def test_news_title_is_line_after_noticias(self):
        src = SOURCES["prefeitura-noticias"]
        items = watch.select_items(NEWS_LINKS, src["linkPattern"])
        self.assertEqual(len(items), 2)
        self.assertEqual(
            items["https://valenca.rj.gov.br/todas-as-noticias/23824efe-d166-42a9-80d6-0beb4194e85d"],
            "Valença inaugura unidade de projeto educacional gratuito voltado a games",
        )

    def test_duplicate_url_keeps_text_title(self):
        links = [("https://x.br/a/doc.pdf", ""), ("https://x.br/a/doc.pdf", "Gabarito preliminar")]
        self.assertEqual(watch.select_items(links, "x.br/a/"), {"https://x.br/a/doc.pdf": "Gabarito preliminar"})


class ReportTest(unittest.TestCase):
    def setUp(self):
        self.news = watch.SourceResult(
            SOURCES["prefeitura-noticias"],
            items=watch.select_items(NEWS_LINKS, SOURCES["prefeitura-noticias"]["linkPattern"]),
        )

    def test_opportunity_words_ignore_accents(self):
        self.assertTrue(watch.looks_like_opportunity("INSCRIÇÕES abertas para oficina"))
        self.assertTrue(watch.looks_like_opportunity("Matrícula na rede municipal"))
        self.assertFalse(watch.looks_like_opportunity("Rua Tanguara permanece interditada"))

    def test_nothing_new_gives_no_issue(self):
        seen = set(self.news.items)
        self.assertIsNone(watch.build_issue("02/12/2026", [self.news], seen))

    def test_issue_lists_new_items_and_round_trips_as_seen(self):
        title, body = watch.build_issue("02/12/2026", [self.news], set())
        self.assertIn("2 novidades", title)
        self.assertIn("1 com cara de oportunidade", title)
        self.assertIn("**Parece oportunidade:**", body)
        # what the issue lists is exactly what the next run treats as seen
        self.assertEqual(watch.seen_urls([body]), set(self.news.items))

    def test_brackets_in_titles_do_not_break_links(self):
        result = watch.SourceResult(SOURCES["prefeitura-concurso-2026"], items={
            "https://gestor.valenca.rj.gov.br/uploads/files/valenca/a.pdf": "Edital [retificado]",
        })
        _, body = watch.build_issue("02/12/2026", [result], set())
        self.assertEqual(watch.seen_urls([body]), set(result.items))
        self.assertIn("Pode afetar o guia `concurso-professores-valenca-2026`", body)

    def test_errors_are_listed(self):
        broken = watch.SourceResult(SOURCES["prefeitura-concursos"], error="erro de acesso: 403")
        _, body = watch.build_issue("02/12/2026", [self.news, broken], set())
        self.assertIn("Fontes que não consegui ler", body)
        self.assertIn("403", body)

    def test_baseline_records_everything(self):
        title, body = watch.build_baseline("02/12/2026", [self.news])
        self.assertIn("ponto de partida", title)
        self.assertEqual(watch.seen_urls([body]), set(self.news.items))


class SourcesFileTest(unittest.TestCase):
    def test_sources_are_valid(self):
        import re
        ids = set()
        for src in watch.load_sources():
            self.assertNotIn(src["id"], ids)
            ids.add(src["id"])
            self.assertIn(src["mode"], ("static", "rendered", "text"))
            self.assertTrue(src["url"].startswith("https://"))
            re.compile(src["textPattern"] if src["mode"] == "text" else src["linkPattern"])


class NewSourceTest(unittest.TestCase):
    def test_source_seen_before_is_not_new(self):
        r = watch.SourceResult(source={"id": "a", "name": "Fonte A"}, items={"https://x/1": "1"}, error=None)
        self.assertFalse(watch.is_new_source(r, ["### Fonte A\n- [1](https://x/0)"]))
        self.assertTrue(watch.is_new_source(r, ["### Fonte B\n- [1](https://x/0)"]))


class TextItemsTest(unittest.TestCase):
    def test_period_in_text_becomes_an_item(self):
        html = "<p>PLANTÃO NOTURNO</p><p>Para o período de 01/05/2025 a 31/12/2025</p>"
        items = watch.text_items(html, "https://x/plantao", r"[Pp]ara o per[íi]odo de \d{2}/\d{2}/\d{4} a \d{2}/\d{2}/\d{4}")
        self.assertEqual(items, {"https://x/plantao#para-o-periodo-de-01-05-2025-a-31-12-2025": "Para o período de 01/05/2025 a 31/12/2025"})


if __name__ == "__main__":
    unittest.main()
