import io

import openpyxl

from boletim import tourism

HTML = """<html><body><h1>Atrações Turísticas Organizadas por Distrito</h1>
<div>Distrito Sede</div>
<div>Catedral Nossa Senhora da Glória – Gratuito</div>
<div><strong>Endereço:</strong> Praça Padre Gomes Leal, 365, Centro, Valença, RJ</div>
<div><strong>Contato:</strong> (24) 2453-4248</div>
<div>Casa Lea Pentagna – R$10,00 por pessoa</div>
<div><strong>Endereço:</strong> Rua Padre Luna, 99, Centro, Valença, RJ</div>
<div>Fazenda Vista Alegre –</div><div>Precisa agendamento</div>
<div>Museu Ferroviário de Valença</div>
<div><strong>Endereço:</strong> Praça Doutor Paulo de Frontin 137, Valença, RJ</div>
<div><strong>Email:</strong> museu@exemplo.com</div>
<div>Conservatória</div>
<div>Túnel que Chora – Gratuito</div>
<div><strong>Endereço:</strong> Rua das Flores, Conservatória, Valença, RJ</div>
<script>var x = "Pentagna";</script>
<div>Atrações Turísticas de Valença</div><div>Portal</div>
<footer>© 2026 Governo do Estado</footer></body></html>"""


def test_attractions():
    found = tourism.attractions_from_html(HTML)
    assert [a["name"] for a in found] == ["Catedral Nossa Senhora da Glória", "Casa Lea Pentagna", "Fazenda Vista Alegre", "Museu Ferroviário de Valença", "Túnel que Chora"]
    cat, casa, fazenda, museu, tunel = found
    assert "price" not in museu and "museu@exemplo.com" not in repr(museu)
    assert cat == {"name": "Catedral Nossa Senhora da Glória", "district": "Valença (sede)", "price": "Gratuito",
                   "address": "Praça Padre Gomes Leal, 365, Centro", "contact": "(24) 2453-4248", "free": True, "bookingRequired": False}
    assert casa["free"] is False and casa["price"] == "R$10,00 por pessoa"
    assert fazenda["bookingRequired"] is True
    assert tunel["district"] == "Conservatória" and tunel["address"] == "Rua das Flores, Conservatória"


def test_lodging():
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.append(["Atividade Turística", "Nome Fantasia", "Situação Cadastral", "Situação da Atividade", "UF", "Município",
               "Telefone Comercial", "E-mail Comercial", "Website", "Tipo de Hospedagem", "Unidade Habitacionais"])
    ws.append(["Meio de Hospedagem", "Pousada Pousada São Manoel", "Regular", "Operação", "RJ", "Valença", "(24)99231-9185", "a@b.com", "-", "Pousada", 33])
    ws.append(["Meio de Hospedagem", "HOTEL PALMEIRA IMPERIAL", "Regular", "Operação", "RJ", "Valença", "(24)2453-1995", "x@y.com", "WWW.PALMEIRAIMPERIAL.COM.BR", "Hotel", 32])
    ws.append(["Meio de Hospedagem", "FULANA DE TAL", "Regular", "Operação", "RJ", "Valença", "", "", "", "Pousada", 5])
    ws.append(["Meio de Hospedagem", "POUSADA FECHADA", "Cancelado", "Operação", "RJ", "Valença", "", "", "", "Pousada", 3])
    ws.append(["Meio de Hospedagem", "POUSADA BAHIA", "Regular", "Operação", "BA", "Valença", "", "", "", "Pousada", 3])
    buf = io.BytesIO()
    wb.save(buf)
    found = tourism.lodging_from_xlsx(buf.getvalue())
    assert found == [
        {"name": "Hotel Palmeira Imperial", "kind": "Hotel", "phone": "(24) 2453-1995", "site": "https://www.palmeiraimperial.com.br", "rooms": 32},
        {"name": "Pousada São Manoel", "kind": "Pousada", "phone": "(24) 99231-9185", "rooms": 33},
    ]
    assert "a@b.com" not in repr(found)
