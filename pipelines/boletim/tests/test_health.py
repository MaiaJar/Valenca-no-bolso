import zipfile

from boletim import health

COLS = ["CO_UNIDADE", "CO_CNES", "NU_CNPJ_MANTENEDORA", "NO_RAZAO_SOCIAL", "NO_FANTASIA", "NO_LOGRADOURO", "NU_ENDERECO",
        "NO_COMPLEMENTO", "NO_BAIRRO", "NU_TELEFONE", "NU_CPF", "TP_UNIDADE", "CO_TURNO_ATENDIMENTO", "CO_MOTIVO_DESAB",
        "CO_NATUREZA_JUR", "TP_ESTAB_SEMPRE_ABERTO"]


def row(cnes, name, tp, nat, **kw):
    base = dict.fromkeys(COLS, "")
    base.update({"CO_UNIDADE": "330610" + cnes, "CO_CNES": cnes, "NO_FANTASIA": name, "TP_UNIDADE": tp, "CO_NATUREZA_JUR": nat,
                 "NU_CPF": "12345678900"})
    base.update(kw)
    return base


ROWS = [
    row("7000001", "SES RJ UPA 24H VALENCA", "73", "1023", NO_LOGRADOURO="RUA DOS MINEIROS", NU_ENDERECO="10", NO_BAIRRO="BENFICA",
        NU_TELEFONE="21 33869000", CO_TURNO_ATENDIMENTO="06"),
    row("7000002", "ESF CONSERVATORIA", "02", "1244", NO_BAIRRO="CONSERVATORIA", NU_TELEFONE="(24) 99271-3415"),
    row("7000003", "PRONTO SOCORRO ADULTO MUNICIPAL", "20", "1244", CO_MOTIVO_DESAB="10"),
    row("7000004", "FULANA DE TAL", "22", "4000"),
    row("7000005", "DROGA MAIS", "43", "2062"),
    row("7000006", "FARMACIA MUNICIPAL", "43", "1244", NU_TELEFONE="2453-1234"),
    row("7000007", "LABORATORIO ALVIM", "39", "2135", NU_TELEFONE="22 22222222"),
    row("7000008", "IRMANDADE DA SANTA CASA DA MISERICORDIA DE VALENCA", "05", "3999"),
    row("7000009", "RESIDENCIA TERAPEUTICA", "70", "1244"),
    row("7000010", "CAPS II VALENCA", "70", "1244"),
    row("7000011", "CLINICA DR SAUDE", "36", "2062"),
    {**row("7000012", "HOSPITAL DE OUTRA CIDADE", "5", "1244"), "CO_UNIDADE": "3304557000012"},
]


def make_zip(tmp_path, rows=ROWS):
    lines = [";".join(f'"{c}"' for c in COLS)] + [";".join(f'"{r[c]}"' for c in COLS) for r in rows]
    path = tmp_path / "base.zip"
    with zipfile.ZipFile(path, "w") as archive:
        archive.writestr("tbEstabelecimento202610.csv", ("\r\n".join(lines) + "\r\n").encode("latin-1"))
        archive.writestr("tbTipoUnidade202610.csv", b"x")
    return path


def test_kept_services_and_groups(tmp_path):
    found = health.read_zip(make_zip(tmp_path))
    names = [s["name"] for s in found]
    assert names == [
        "SES RJ UPA 24h Valença",
        "Irmandade da Santa Casa da Misericórdia de Valença",
        "ESF Conservatória",
        "CAPS II Valença",
        "Farmácia Municipal",
        "Clínica Dr Saúde",
        "Laboratório Alvim",
    ]
    by = {s["cnes"]: s for s in found}
    assert by["7000001"]["group"] == "urgencia" and by["7000001"]["open24h"] is True
    assert "phone" not in by["7000001"]  # Rio number of the state office
    assert by["7000002"]["phone"] == "(24) 99271-3415"
    assert by["7000006"]["phone"] == "(24) 2453-1234"
    assert "phone" not in by["7000007"]  # placeholder number
    assert by["7000008"]["sector"] == "filantropico"
    assert by["7000010"]["group"] == "publico"
    assert by["7000011"]["group"] == "clinica" and by["7000011"]["sector"] == "particular"


def test_phones():
    assert health.phone("0242429814") is None  # mixed-up digits
    assert health.phone("24 92930213") is None  # old mobile without the 9
    assert health.phone("2424534191") == "(24) 2453-4191"
    assert health.phone("(24) 99271-3415") == "(24) 99271-3415"


def test_names():
    assert health.nice("C E V O CENTRO DE ESTUDOS LTDA") == "C E V O Centro de Estudos LTDA"
    assert health.nice("CENTRO DE REFERENCIA EM ECOLOGIA") == "Centro de Referência em Ecologia"
    assert health.nice("EM PROFESSORA ANA") == "EM Professora Ana"


def test_never_writes_cpf(tmp_path):
    found = health.read_zip(make_zip(tmp_path))
    assert "12345678900" not in repr(found)
