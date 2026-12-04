from boletim.laws import Line, join_lines, nice, split_articles


def page(*rows: str) -> list[Line]:
    """'** ' marks a bold row, as in the dump output."""
    return [Line(r[3:], True) if r.startswith("** ") else Line(r, False) for r in rows]


HEADER = "CÂMARA MUNICIPAL DE VALENÇA"


def test_articles_with_their_headings_and_pages():
    pages = [
        page(HEADER, "** TÍTULO I", "** DOS PRINCÍPIOS FUNDAMENTAIS", "Art. 1º - O Município de Valença", "rege-se por esta lei.", "1"),
        page(HEADER, "** CAPÍTULO I DO MUNICÍPIO", "Art. 2o - São objetivos:", "I. - autonomia;", "II. - cidadania.", "2"),
        page(HEADER, "Art . 3- Fica criado", 'o art. 9 passa a vigorar: "Art. 9 - texto citado"', "Art. 3-A. Novo artigo.", "3"),
        page(HEADER, "Art. 4 - Esta lei entra em vigor.", "Sala das Sessões, 10 de maio", "Art. 99 - não é artigo", "4"),
    ]
    arts = split_articles(pages)
    assert [a.label for a in arts] == ["Art. 1º", "Art. 2º", "Art. 3º", "Art. 3º-A", "Art. 4º"]
    assert arts[0].text == "O Município de Valença rege-se por esta lei."
    assert arts[0].path == ["Título I, Dos princípios fundamentais"]
    assert arts[1].path == ["Título I, Dos princípios fundamentais", "Capítulo I, Do município"]
    assert arts[1].text == "São objetivos:\nI. - autonomia;\nII. - cidadania."
    assert arts[1].page == 2
    assert "texto citado" in arts[2].text  # a quoted article stays inside the one that quotes it
    assert arts[3].id == "art-3-a"
    assert arts[4].text == "Esta lei entra em vigor."  # stops at the signatures


def test_a_far_jump_is_not_a_new_article():
    arts = split_articles([page("Art. 1º - Começo", "Art. 500 da Constituição Federal", "Art. 2º - Fim")])
    assert [a.number for a in arts] == [1, 2]
    assert "Art. 500" in arts[0].text


def test_helpers():
    assert nice("SEÇÃO ÚNICA") == "Seção Única"
    assert nice("CAPÍTULO XI") == "Capítulo XI"
    assert join_lines(["prote-", "ção do meio", "§ 1º - outro"]) == "proteção do meio\n§ 1º - outro"
