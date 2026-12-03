from datetime import date

from boletim import edition
from boletim.layout import Line
from boletim.pdftext import Masthead

PAGES = [
    [Line("CHEFE DE GABINETE:", True)],
    [
        Line("LEIS", True),
        Line("LEI N.º 4.070/2026", True),
        Line("Institui a Irmandade entre o Município de Valença e Dubai.", True),
        Line("A Câmara Municipal aprovou", False),
    ],
]
URL = "https://gestor.valenca.rj.gov.br/uploads/files/valenca/BO_2171.pdf"


def test_build_matches_the_contract_shape():
    data = edition.build(Masthead(2171, date(2026, 10, 29)), URL, PAGES, date(2026, 12, 3))
    assert data == {
        "schemaVersion": 1,
        "edition": 2171,
        "date": "2026-10-29",
        "url": URL,
        "otherUrls": [],
        "pages": 2,
        "readAt": "2026-12-03",
        "acts": [
            {
                "id": "2171-001",
                "page": 2,
                "kind": "law",
                "title": "LEI N.º 4.070/2026",
                "section": "LEIS",
                "subject": "Institui a Irmandade entre o Município de Valença e Dubai.",
            }
        ],
    }


def test_known_urls_and_second_upload(tmp_path):
    data = edition.build(Masthead(2141, date(2026, 8, 31)), URL, PAGES, date(2026, 12, 3))
    edition.save(data, tmp_path)
    other = URL.replace("BO_2171", "BO_21411")
    edition.add_other_url(2141, other, tmp_path)
    assert edition.known_urls(tmp_path) == {URL, other}


def test_leads_skip_acts_covered_by_a_guide(tmp_path):
    import json

    from boletim import cli

    (tmp_path / "concurso.json").write_text(json.dumps({"boletim": {"match": ["professor iii e professor iv"]}}))
    phrases = cli.known_phrases(tmp_path)
    data = {"edition": 2164, "url": URL, "acts": [
        {"kind": "selection", "page": 5, "title": "CONCURSO PÚBLICO PARA PROFESSOR III E PROFESSOR IV"},
        {"kind": "selection", "page": 6, "title": "PROCESSO SELETIVO SIMPLIFICADO PARA SECRETARIA MUNICIPAL DE SAÚDE"},
        {"kind": "selection", "page": 7, "title": "PROCESSO SELETIVO SIMPLIFICADO PARA SECRETARIA MUNICIPAL DE SAÚDE"},
        {"kind": "law", "page": 8, "title": "LEI N.º 1/2026"},
    ]}
    found = cli.leads([data], phrases)
    assert len(found) == 1 and "SAÚDE" in found[0] and "#page=6" in found[0]
