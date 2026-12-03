from boletim.summarize import act_text, looks_like_a_person, parse


def test_valid_answer_is_kept():
    s = parse('{"resumo": "Cria o Festival da Linguiça Artesanal em Valença.", "tema": "cultura-e-turismo"}')
    assert s and s.topic == "cultura-e-turismo"


def test_answers_with_names_cpf_unknown_topic_or_bad_json_are_dropped():
    assert parse('{"resumo": "Nomeia Maria Exemplo Silva como diretora.", "tema": "administracao"}') is None
    assert parse('{"resumo": "Servidor de CPF 123.456.789-09 é designado.", "tema": "administracao"}') is None
    assert parse('{"resumo": "Algo.", "tema": "futebol"}') is None
    assert parse("não sei") is None


def test_institutions_and_places_are_not_people():
    assert not looks_like_a_person("A Secretaria Municipal de Educação abre vagas no Distrito de Conservatória.")
    assert looks_like_a_person("Designa João Inventado para o cargo.")


def test_dashes_become_commas_and_text_is_redacted_before_sending():
    s = parse('{"resumo": "Abre crédito — para a saúde.", "tema": "saude"}')
    assert s.text == "Abre crédito, para a saúde."
    assert "[CPF]" in act_text("DECRETO", ["CPF 123.456.789-09"])


def test_generic_ending_is_dropped():
    s = parse('{"resumo": "Abre crédito de R$ 10.000,00 para a Secretaria de Educação. A medida afeta o orçamento da pasta.", "tema": "educacao"}')
    assert s.text == "Abre crédito de R$ 10.000,00 para a Secretaria de Educação."


def test_long_closing_sentence_with_content_is_kept():
    text = "Cria a política. A norma afeta os moradores com diagnóstico da doença, orientando prevenção, acolhimento e humanização do atendimento."
    assert parse('{"resumo": "%s", "tema": "saude"}' % text).text == text
