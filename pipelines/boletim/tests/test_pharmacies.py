from boletim import pharmacies as ph

CODES = {"5895"}


def est(fantasia, cnae="4771701", uf="RJ", mun="5895", sit="02", **kw):
    row = [""] * 30
    row[ph.FANTASIA], row[ph.CNAE], row[ph.UF], row[ph.MUNICIPIO], row[ph.SITUACAO] = fantasia, cnae, uf, mun, sit
    row[27] = "dono@exemplo.com"
    for k, v in kw.items():
        row[getattr(ph, k.upper())] = v
    return row


def test_municipality_codes_by_name():
    assert ph.municipality_codes([["5895", "VALENCA"], ["3909", "VALENÇA"], ["1", "VALENCA DO PIAUI"]]) == {"5895", "3909"}


def test_keeps_active_pharmacies_of_valenca_only():
    rows = [
        est("DROGARIA RETIRO", tipo_log="RUA", logradouro="DOS MINEIROS", numero="45", bairro="CENTRO", ddd1="24", tel1="24531048"),
        est("FARMACIA MARGIE", bairro="STA ISABEL DO RIO PR", ddd1="24", tel1="22222222", ddd2="24", tel2="24571143"),
        est("GAIA", cnae="4771702", bairro="CENTRO"),
        est("FECHADA", sit="08"),
        est("OUTRA CIDADE", uf="BA"),
        est("MERCADO", cnae="4711302"),
        est(""),
    ]
    out = ph.from_rows(rows, CODES)
    assert [p["name"] for p in out] == ["Drogaria Retiro", "Gaia", "Farmácia Margie"]
    assert out[0] == {"name": "Drogaria Retiro", "kind": "Farmácia e drogaria", "address": "Rua dos Mineiros, 45",
                      "neighbourhood": "Centro", "phone": "(24) 2453-1048"}
    assert out[1]["kind"] == "Farmácia de manipulação"
    assert out[2]["neighbourhood"] == "Santa Isabel do Rio Preto" and out[2]["phone"] == "(24) 2457-1143"
    assert "@" not in repr(out)


def test_tidy_names_and_addresses():
    assert ph.tidy("Praca DR. Paulo de Frontin, 249 - Loja a") == "Praça Dr. Paulo de Frontin, 249 - Loja A"
    assert ph.tidy("Rua do Barroso C/AV. Geraldo") == "Rua do Barroso esquina com Avenida Geraldo"
    out = ph.from_rows([est("FARMACIA VOLPI - ONDE O PRECO E COMPRIMIDO")], CODES)
    assert out[0]["name"] == "Farmácia Volpi"


def test_phone_shared_by_three_registers_is_dropped():
    rows = [est(n, ddd1="24", tel1="24534707") for n in ("A", "B", "C")] + [est("D", ddd1="24", tel1="24531048")]
    out = ph.from_rows(rows, CODES)
    assert ["phone" in p for p in out] == [False, False, False, True]
