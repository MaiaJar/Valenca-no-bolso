import json
from datetime import date

from boletim import cli, edition
from boletim.layout import Line
from boletim.summarize import Summary

PAGES = [[
    Line("LEIS", True),
    Line("LEI N.º 4.070/2026", True),
    Line("Institui a Irmandade entre o Município de Valença e Dubai.", True),
    Line("PORTARIAS", True),
    Line("PORTARIA PMV, Nº. 815, DE 19 DE OUTUBRO DE 2026", True),
    Line("Art. 1º Designar o servidor Fulano.", False),
]]
URL = "https://gestor.valenca.rj.gov.br/uploads/files/valenca/BO_2171.pdf"


class FakeModel:
    model = "fake"

    def __init__(self):
        self.seen = []

    def summarize(self, title, body):
        self.seen.append(title)
        return Summary("Cria a cidade-irmã de Valença em Dubai.", "cultura-e-turismo")


def test_only_wanted_kinds_are_sent_and_edition_is_marked(tmp_path, monkeypatch):
    from boletim.pdftext import Masthead

    data = edition.build(Masthead(2171, date(2026, 10, 29)), URL, PAGES, date(2026, 12, 3))
    edition.save(data, tmp_path)
    model = FakeModel()
    monkeypatch.setattr(edition, "DATA_DIR", tmp_path)
    monkeypatch.setattr(cli.GitHubModels, "from_env", classmethod(lambda cls: model))
    monkeypatch.setattr(cli, "read", lambda url: (None, PAGES))

    cli.summarize_editions(limit=10, today=date(2026, 12, 3))

    saved = json.loads((tmp_path / "2171.json").read_text())
    assert model.seen == ["LEI N.º 4.070/2026"]
    assert saved["acts"][0]["summary"] == "Cria a cidade-irmã de Valença em Dubai."
    assert "summary" not in saved["acts"][1]
    assert saved["summarizedAt"] == "2026-12-03" and saved["summaryModel"] == "fake"
