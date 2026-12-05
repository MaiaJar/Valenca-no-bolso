from boletim.layout import Line
from boletim.year_laws import Listed, header, is_budget_credit, listed_laws, read, year_pages


def page(*rows: str) -> list[Line]:
    return [Line(r[3:], True) if r.startswith("** ") else Line(r, False) for r in rows]


FOOT = "Praça XV de Novembro, nº. 676, Centro – Valença-RJ – CEP 27.600-000 – CNPJ: 39.756.648/0001-28"

# As the Lei 4.060/2026 PDF reads (page 1 and 2, shortened).
LEI_4060 = [
    page(
        "CÂMARA MUNICIPAL DE VALENÇA", "ESTADO DO RIO DE JANEIRO", "** LEI N.º 4.060/2026", "** 22 de outubro de 2026",
        "** Autoria Poder Executivo – Mensagem 108",
        "“Dispõe sobre a extensão dos efeitos financeiros", "da revisão geral anual, e dá outras", "providências.”",
        "A Câmara Municipal de Vereadores de Valença-RJ aprovou e o Prefeito Municipal sancionou", "a seguinte Lei:",
        "Art. 1º Ficam estendidos a 1º de maio de 2026 os efeitos financeiros", "da revisão geral anual.",
        "Art. 2º A extensão aplica-se aos agentes:", "I – os servidores efetivos;",
        "** * Publicada no Boletim Oficial nº 2167 – 23/10/2026", FOOT,
    ),
    page(
        "CÂMARA MUNICIPAL DE VALENÇA", "ESTADO DO RIO DE JANEIRO", "Art. 3º Esta Lei entra em vigor na data de sua publicação.",
        "Valença, 22 de outubro de 2026.", "Usando das atribuições que me são conferidas SANCIONO a presente Lei.",
        "** Prefeito Municipal", FOOT,
    ),
]


def test_header_reads_date_and_ementa():
    date, ementa = header(LEI_4060)
    assert date == "2026-10-22"
    assert ementa == "Dispõe sobre a extensão dos efeitos financeiros da revisão geral anual, e dá outras providências."


def test_header_in_capitals_becomes_a_sentence():
    pages = [page("** LEI N.º 3.886/2026", "** 20 de fevereiro de 2026", "** “ ALTERA À LEI Nº. 1.849, DE 16 DE MARÇO DE",
                  "** 2000, E DÁ OUTRAS PROVIDÊNCIAS", "A Câmara Municipal de Vereadores de Valença-RJ aprovou e")]
    assert header(pages)[1] == "Altera à lei nº. 1.849, de 16 de março de 2000, e dá outras providências"


def test_read_keeps_articles_in_sequence_and_drops_letterhead_and_signature():
    listed = Listed("ordinaria", 4060, 2026, "https://gestor.valenca.rj.gov.br/x.pdf", "https://valenca.rj.gov.br/page/a/leis-ordinarias-2026")
    (source, articles, extra), reason = read(listed, LEI_4060)
    assert reason is None
    assert source.slug == "lei-4060-2026"
    assert source.title == "Lei nº 4.060/2026"
    assert [a.label for a in articles] == ["Art. 1º", "Art. 2º", "Art. 3º"]
    assert "Publicada" not in articles[1].text and "Praça" not in articles[1].text
    assert articles[2].text == "Esta Lei entra em vigor na data de sua publicação."
    assert extra == {"law": {"kind": "ordinaria", "number": 4060, "year": 2026, "date": "2026-10-22"}}


def test_quoted_articles_of_an_amended_law_stay_inside():
    pages = [page("** LEI N.º 3.886/2026", "“Altera a Lei nº 1.849.”", "A Câmara Municipal aprovou",
                  "Art. 1° . Fica alterada a Lei nº 1.849, que passa a viger com", "Art. 6º. Os adiantamentos serão", "Art. 10. Revogado. (NR)",
                  "Art. 2º. Esta Lei entrará em vigor na data de sua publicação.")]
    (_, articles, _), _ = read(Listed("ordinaria", 3886, 2026, "u", "p"), pages)
    assert [a.label for a in articles] == ["Art. 1º", "Art. 2º"]
    assert "Art. 6º" in articles[0].text


def test_budget_credit_laws_are_left_out():
    assert is_budget_credit("Autoriza a abertura de Crédito Adicional Suplementar ao Orçamento vigente")
    pages = [page("** LEI N.º 4.049/2026", "Autoriza a abertura de Crédito Adicional Suplementar ao", "Orçamento vigente.",
                  "A Câmara Municipal aprovou", "Art. 1º . Fica o Poder Executivo autorizado")]
    assert read(Listed("ordinaria", 4049, 2026, "u", "p"), pages) == (None, "crédito orçamentário")


def test_year_pages_and_listed_laws():
    leis = (
        '<a href="/page/f77e9f17-b1fc-44eb-ad42-60a92c753c13/leis-ordinarias-2026">2026</a>'
        '<a href="https://valenca.rj.gov.br/page/40b484ae-b0fa/leis-complementares-2026">2026</a>'
        '<a href="/page/75e99f19-13cb/leis-ordinarias-2025">2025</a>'
    )
    assert year_pages(leis) == [
        ("complementar", 2026, "https://valenca.rj.gov.br/page/40b484ae-b0fa/leis-complementares-2026"),
        ("ordinaria", 2026, "https://valenca.rj.gov.br/page/f77e9f17-b1fc-44eb-ad42-60a92c753c13/leis-ordinarias-2026"),
    ]
    year = (
        '<a title="LEI Nº 4060" href="https://gestor.valenca.rj.gov.br/uploads/files/valenca/LEI_N%C2%BA_4060.pdf">LEI Nº 4060</a>'
        '<a href="https://gestor.valenca.rj.gov.br/uploads/files/valenca/LEI_COMPLEMENTAR_298.pdf"><span>Lei Compl 298</span></a>'
        '<a href="https://gestor.valenca.rj.gov.br/uploads/files/valenca/foto.pdf">Galeria</a>'
    )
    laws = listed_laws(year, "ordinaria", 2026, "p")
    assert [(l.number, l.slug) for l in laws] == [(4060, "lei-4060-2026"), (298, "lei-298-2026")]


def test_ementa_label_and_leftover_header_words_are_dropped():
    pages = [page("** LEI COMPLEMENTAR N.º 293/2026", "Municipal de Valença Ementa: “Altera o Novo Código Tributário", "Municipal.”",
                  "A Câmara Municipal aprovou")]
    assert header(pages)[1] == "Altera o Novo Código Tributário Municipal."
    pages = [page("** LEI COMPLEMENTAR N.º 292/2026", "Ementa: “ introduz alterações na Lei Complementar nº 187..", "A Câmara Municipal aprovou")]
    assert header(pages)[1] == "Introduz alterações na Lei Complementar nº 187."


def test_ordinal_read_as_zero():
    pages = [page("** LEI N 0 4.045/2026", "** 24 de setembro de 2026", "Dispõe sobre a criação da nomenclatura da Rua", "Dr. Paulo, e dá outras",
                  "providências.", "A Câmara Municipal de Vereadores de Valença-RJ aprovou e o Prefeito Municipal",
                  "Art. 1 0 - Fica denominada Rua Dr. Paulo a Rua 7 do Loteamento Campo Bello.", "Art. 2 0 - Esta Lei entra em vigor na data de sua publicação.")]
    (source, articles, extra), _ = read(Listed("ordinaria", 4045, 2026, "u", "p"), pages)
    assert source.about == "Dispõe sobre a criação da nomenclatura da Rua Dr. Paulo, e dá outras providências."
    assert [a.label for a in articles] == ["Art. 1º", "Art. 2º"]
    assert articles[0].text.startswith("Fica denominada")
    assert extra["law"]["date"] == "2026-09-24"


def test_scanned_pdf_is_left_out():
    assert read(Listed("ordinaria", 3975, 2026, "u", "p"), [page("Publicada no Boletim Oficial nº 2119 – 17/07/2026")]) == (None, "PDF sem texto (imagem escaneada)")
