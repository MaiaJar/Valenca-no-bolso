from datetime import date

from boletim import discover, pdftext
from boletim.redact import redact


def test_pdf_urls_keeps_order_and_drops_repeats():
    html = (
        '<a href="https://gestor.valenca.rj.gov.br/uploads/files/valenca/BO_2171.pdf">'
        '"https://gestor.valenca.rj.gov.br/uploads/files/valenca/BO_21381_e5A3pcC.pdf"'
        '<a href="https://gestor.valenca.rj.gov.br/uploads/files/valenca/BO_2171.pdf">'
    )
    assert discover.pdf_urls(html) == [
        "https://gestor.valenca.rj.gov.br/uploads/files/valenca/BO_2171.pdf",
        "https://gestor.valenca.rj.gov.br/uploads/files/valenca/BO_21381_e5A3pcC.pdf",
    ]


def test_masthead_reads_edition_and_date():
    pages = ["Edição nº 2171 - 29/10/2026Página 1BOLETIM OFICIAL"]
    assert pdftext.masthead(pages) == pdftext.Masthead(2171, date(2026, 10, 29))


def test_redact_masks_cpf_and_rg():
    text = "CPF 123.456.789-09, RG nº 12.345.678-9, CNPJ 39.756.648/0001-28"
    assert redact(text) == "CPF [CPF], RG [omitido], CNPJ 39.756.648/0001-28"
