import zipfile

from boletim import colleges

CUR = "NU_ANO_CENSO;CO_MUNICIPIO;CO_IES;CO_CURSO;NO_CURSO;TP_GRAU_ACADEMICO;TP_MODALIDADE_ENSINO;TP_NIVEL_ACADEMICO;TP_SITUACAO;IN_GRATUITO;QT_VG_TOTAL;QT_MAT"
IES = "NU_ANO_CENSO;CO_IES;NO_IES;SG_IES;TP_REDE;CO_MUNICIPIO_IES;DS_ENDERECO_IES;DS_NUMERO_ENDERECO_IES;NO_BAIRRO_IES"


def make_zip(tmp_path):
    path = tmp_path / "s.zip"
    with zipfile.ZipFile(path, "w") as z:
        z.writestr("dados/MICRODADOS_CADASTRO_CURSOS_2024.CSV", "\n".join([
            CUR,
            "2024;3306107;100;1;MEDICINA;1;1;1;1;0;120;700",
            "2024;3306107;100;2;PEDAGOGIA;2;2;1;1;0;50;30",
            "2024;3306107;100;6;Medicina Veterinária;1;1;1;1;0;90;250",
            "2024;3306107;100;7;Medicina Veterinária;1;1;1;1;0;98;260",
            "2024;3306107;200;3;ADMINISTRACAO;1;1;1;1;1;40;80",
            "2024;3306107;100;4;CURSO EXTINTO;1;1;1;3;0;0;0",
            "2024;3300100;300;5;DIREITO;1;1;1;1;0;100;200",
        ]).encode("latin-1"))
        z.writestr("dados/MICRODADOS_ED_SUP_IES_2024.CSV", "\n".join([
            IES,
            "2024;100;CENTRO UNIVERSITARIO DE VALENCA;UNIFAA;2;3306107;RUA SARGENTO VITOR HUGO;161;FATIMA",
            "2024;200;UNIVERSIDADE ESTADUAL TESTE;UET;1;3304557;RUA X;1;CENTRO",
            "2024;300;OUTRA;OUT;2;3300100;RUA Y;2;CENTRO",
        ]).encode("latin-1"))
    return path


def test_courses_in_valenca_grouped_by_institution(tmp_path):
    found = colleges.read_zip(make_zip(tmp_path))
    assert [i["acronym"] for i in found] == ["UET", "UNIFAA"]  # public first
    uet, unifaa = found
    assert uet["courses"] == [{"code": "3", "name": "Administração", "degree": "Bacharelado", "mode": "presencial", "free": True, "seats": 40, "students": 80}]
    assert "address" not in uet  # based elsewhere
    assert unifaa["address"] == "Rua Sargento Vitor Hugo, 161"
    assert [c["name"] for c in unifaa["courses"]] == ["Medicina", "Medicina Veterinária", "Pedagogia"]  # presencial first
    assert unifaa["courses"][1]["seats"] == 188 and unifaa["courses"][1]["students"] == 510  # two records, one line
    assert unifaa["courses"][2]["mode"] == "a distância"


def test_mixed_case_small_words():
    assert colleges.nice("Análise E Desenvolvimento De Sistemas") == "Análise e Desenvolvimento de Sistemas"
