import io
import zipfile

from boletim import schools

HEADER = "NU_ANO_CENSO;CO_MUNICIPIO;CO_ENTIDADE;NO_ENTIDADE;TP_DEPENDENCIA;TP_LOCALIZACAO;TP_SITUACAO_FUNCIONAMENTO;DS_ENDERECO;NU_ENDERECO;DS_COMPLEMENTO;NO_BAIRRO;CO_CEP;NU_DDD;NU_TELEFONE;IN_INF_CRE;IN_INF_PRE;IN_FUND_AI;IN_FUND_AF;IN_MED;IN_PROF;IN_EJA;IN_ESP_EXCLUSIVA"
ROWS = [
    "2025;3306107;33000001;ESCOLA MUNICIPAL JOSE DA SILVA;3;1;1;RUA DOS MINEIROS;120;;CENTRO;27600000;24;24531234;0;1;1;0;0;0;0;0",
    "2025;3306107;33000002;COLEGIO ESTADUAL TEODORICO;2;2;1;ESTRADA RJ 145;S/N;KM 3;CONSERVATORIA;27640000;;;0;0;0;1;1;0;1;0",
    "2025;3306107;33000003;CIEP 123 BRIZOLAO;2;1;2;RUA A;1;;CENTRO;27600000;24;0;0;0;1;0;0;0;0;0",
    "2025;3306107;33000004;EDUCANDARIO PEQUENO PRINCIPE;4;1;1;AV NILO PECANHA;10;;CENTRO;27600000;24;99998888;1;1;0;0;0;0;0;0",
    "2025;3300100;33000005;ESCOLA DE OUTRA CIDADE;3;1;1;RUA B;2;;CENTRO;27000000;24;1;0;0;1;0;0;0;0;0",
]


def make_zip(rows, name="microdados/dados/Tabela_Escola_2025.csv"):
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w") as archive:
        archive.writestr("microdados/leia-me.pdf", b"x")
        archive.writestr(name, ("\n".join([HEADER, *rows]) + "\n").encode("latin-1"))
    return buffer.getvalue()


def test_only_open_schools_of_valenca_sorted_by_network():
    found = schools.read_zip(make_zip(ROWS))
    assert [s["inep"] for s in found] == ["33000001", "33000002", "33000004"]
    assert [s["network"] for s in found] == ["municipal", "estadual", "privada"]


def test_fields():
    municipal, estadual, privada = schools.read_zip(make_zip(ROWS))
    assert municipal == {
        "inep": "33000001",
        "name": "Escola Municipal José da Silva",
        "network": "municipal",
        "stages": ["pre-escola", "fundamental-1"],
        "area": "urbana",
        "address": "Rua dos Mineiros, 120",
        "neighbourhood": "Centro",
        "cep": "27600-000",
        "phone": "(24) 2453-1234",
    }
    assert estadual["address"] == "Estrada RJ 145, s/n - Km 3"
    assert estadual["area"] == "rural"
    assert estadual["stages"] == ["fundamental-2", "medio", "eja"]
    assert "phone" not in estadual
    assert privada["phone"] == "(24) 9999-8888"


def test_names_keep_abbreviations():
    assert schools.nice("CIEP 291 BRIZOLAO") == "CIEP 291 Brizolao"
    assert schools.nice("E.M. PROFESSORA ANA DE SOUZA") == "E.M. Professora Ana de Souza"
    assert schools.nice("Já Formatado") == "Já Formatado"
    assert schools.nice("COLEGIO ESTADUAL DE BARAO DE JUPARANA") == "Colégio Estadual de Barão de Juparanã"


def test_missing_columns_stop_the_run():
    bad = io.BytesIO()
    with zipfile.ZipFile(bad, "w") as archive:
        archive.writestr("Tabela_Escola_2025.csv", "A;B\n1;2\n".encode("latin-1"))
    try:
        schools.read_zip(bad.getvalue())
    except SystemExit as error:
        assert "Colunas que faltam" in str(error)
    else:
        raise AssertionError("should stop")


NEW_HEADER = "NU_ANO_CENSO;CO_MUNICIPIO;NO_DISTRITO;CO_ENTIDADE;NO_ENTIDADE;TP_DEPENDENCIA;TP_LOCALIZACAO;TP_SITUACAO_FUNCIONAMENTO;IN_COMUM_CRECHE;IN_COMUM_PRE;IN_COMUM_FUND_AI;IN_COMUM_FUND_AF;IN_COMUM_MEDIO_MEDIO;IN_PROFISSIONALIZANTE;IN_EJA;IN_ESPECIAL_EXCLUSIVA"


def test_2025_layout_with_contacts_from_an_older_census():
    new = io.BytesIO()
    with zipfile.ZipFile(new, "w") as archive:
        archive.writestr(
            "dados/Tabela_Escola_2025_V2.csv",
            (NEW_HEADER + "\n2025;3306107;CONSERVATORIA;33000001;ESCOLA MUNICIPAL JOSE DA SILVA;3;2;1;1;1;0;0;0;0;0;0\n").encode("latin-1"),
        )
    contacts = schools.contacts_from(make_zip(ROWS))
    [found] = schools.read_zip(new.getvalue(), contacts)
    assert found["district"] == "Conservatória"
    assert found["stages"] == ["creche", "pre-escola"]
    assert found["address"] == "Rua dos Mineiros, 120"
    assert found["phone"] == "(24) 2453-1234"
    data = schools.build([found], 2025, "https://x.br/a.zip", __import__("datetime").date(2026, 12, 7), 2024)
    assert data["source"]["contactsYear"] == 2024
