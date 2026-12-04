"""Lines below are copied from real editions (2141, 2169, 2170, 2171) as
read by layout.py; people's names were replaced by invented ones."""

from boletim import acts
from boletim.layout import Line


def B(text):
    return Line(text, True)


def N(text):
    return Line(text, False)


PAGE_DIRECTORY = [B("CHEFE DE GABINETE:"), N("Maria Exemplo"), B("UFIVA - R$ 116,00")]

PAGE_CONTRACTS = [
    N("ATOS DO PODER EXECUTIVO"),
    B("CONTRATOS E CONVÊNIOS"),
    B("EXTRATO DE PUBLICAÇÃO DE TERMO ADITIVO A CONVÊNIO"),
    B("7° TERMO ADITIVO AO CONVÊNIO 414/2023"),
    B("PROCESSO ADMINISTRATIVO Nº 020508/000065/2026"),
    N("PARTES : MUNICÍPIO DE VALENÇA – FUNDO MUNICIPAL DE SAÚDE e"),
    N("FUNDAÇÃO EDUCACIONAL D. ANDRÉ ARCOVERDE"),
    N("OBJETO: O PRESENTE 7º TERMO ADITIVO AO CONVÊNIO N° 414/2023"),
    N("TEM POR OBJETO A REVISÃO DO PLANO DE TRABALHO INICIALMENTE"),
    N("PACTUADO, EM DECORRÊNCIA DE AJUSTES OPERACIONAIS."),
    N("VALOR: O VALOR GLOBAL DO CONVÊNIO PASSA A SER DE R$"),
    N("R$ 3.526.066,82 (TRÊS MILHÕES, QUINHENTOS E VINTE E SEIS MIL"),
    B("DATA: 29 DE OUTUBRO DE 2026"),
    B("EXTRATO DE DISPENSA ELETRÔNICA"),
    B("Partes:"),
    N("Contratante: Fundo Municipal de Saúde"),
    N("Contratado : 11.222.333 JOAO INVENTADO SILVA"),
    N("CNPJ : 11.222.333/0001-81"),
    N("Objeto : Aquisição de materiais de consumo, destinados a atender a"),
    N("Secretaria Municipal de Saúde."),
    N("Empenho nº : 1506/2026"),
    N("Valor: R$ 6.936,40 (seis mil novecentos e trinta e seis reais e quarenta"),
    B("EXTRATO DE CONTRATO DE PESSOAL PRAZO DETERMINADO"),
    B("Contratado: PESSOA INVENTADA"),
    B("Objeto: Desempenhar Função de RECEPCIONISTA."),
    B("Valor Mensal: R$ R$1.926,18"),
]

PAGE_LAWS = [
    B("COMPRAS E LICITAÇÕES"),
    B("INEXIGIBILIDADE DE LICITAÇÃO"),
    B("Processo Administrativo nº VLC – 020507/000422/2026"),
    N("Objeto : Contratação de empresa especializada em agenciamento"),
    N("de profissionais para atividades artísticas e culturais, denominada"),
    N("12.345.678 FULANO INVENTADO, CNPJ nº 12.345.678/0001-"),
    B("LEIS"),
    B("LEI N.º 4.070/2026"),
    B("29 de outubro de 2026"),
    B("Autoria Poder Executivo – Mensagem 113"),
    B("Institui a Irmandade (Cidade-Irmã) entre o Município de Valen-"),
    B("ça/RJ e a cidade de Dubai, nos Emirados Árabes Unidos, esta-"),
    B("belece diretrizes para cooperação internacional descentralizada."),
    N("A Câmara Municipal de Vereadores de Valença-RJ aprovou e o Prefeito"),
    B("DECRETOS"),
    B("DECRETO Nº. 270, DE 14 DE OUTUBRO DE 2026"),
    B("“Dispõe sobre a alteração do sentido"),
    B("de circulação da Rua Alberto Leite,"),
    B("no Distrito de Conservatória, no"),
    B("Município de Valença, e dá outras"),
    B("providências.”"),
    N("SAULO DE TARSO PEREIRA CORRÊA DA SILVA , Prefeito"),
    B("PORTARIAS"),
    B("PORTARIA PMV, Nº. 815, DE 19 DE OUTUBRO DE 2026"),
    N("Art. 1º . DESIGNAR o (a) servidor (a) PESSOA INVENTADA, CPF 123.456.789-09"),
    B("PROCESSOS SELETIVOS"),
    B("PROCESSO SELETIVO SIMPLIFICADO PARA CONTRATAÇÃO POR"),
    B("TEMPO DETERMINADO PARA OS CARGOS DE"),
    B("PEDREIRO, AUXILIAR DE SERVIÇOS DIVERSOS/GERAIS, ELETRICISTA, CARPINTEIRO, BOMBEIRO HIDRÁULICO,"),
    B("SOLDADOR E PINTOR PARA PREFEITURA MUNICIPAL DE VALENÇA"),
    B("COMISSÃO PERMANENTE DE PROCESSOS SELETIVOS SIMPLIFICADOS"),
    N("50º PESSOA INVENTADA"),
    B("ERRATA"),
    N("Errata para corrigir erro material, no Decreto Nº. 217,"),
    N("de 27 de agosto de 2026, publicado no Boletim Oficial Edição Nº."),
    N("2140, datado de 28/08/2026, página 13. Desta forma, torna-se necessária"),
    B("DECRETO Nº. 217, DE"),
    B("27 DE AGOSTO DE 2026."),
    N("Ementa: “ Dispõe sobre a abertura de Crédito Especial dando providências"),
    N("correlatas”."),
    N("O Prefeito do Município de Valença, Estado do Rio de"),
]

FOUND = acts.split([PAGE_DIRECTORY, PAGE_CONTRACTS, PAGE_LAWS])


def summary():
    return [(a.page, a.kind, a.title, acts.subject(a), acts.amount(a)) for a in FOUND]


def test_directory_page_has_no_acts_and_every_act_is_found():
    assert [a.kind for a in FOUND] == [
        "contract", "procurement", "personnel", "procurement", "law", "decree",
        "ordinance", "selection", "correction", "decree",
    ]
    assert {a.page for a in FOUND} == {2, 3}


def test_contract_subject_and_amount():
    act = FOUND[0]
    assert act.section == "CONTRATOS E CONVÊNIOS"
    assert act.title == "EXTRATO DE PUBLICAÇÃO DE TERMO ADITIVO A CONVÊNIO"
    assert acts.subject(act) == (
        "O PRESENTE 7º TERMO ADITIVO AO CONVÊNIO N° 414/2023 TEM POR OBJETO A REVISÃO "
        "DO PLANO DE TRABALHO INICIALMENTE PACTUADO, EM DECORRÊNCIA DE AJUSTES OPERACIONAIS."
    )
    assert acts.amount(act) == 3526066.82


def test_dispensa_keeps_subject_but_not_the_supplier():
    act = FOUND[1]
    assert acts.subject(act) == "Aquisição de materiais de consumo, destinados a atender a Secretaria Municipal de Saúde."
    assert acts.amount(act) == 6936.40


def test_acts_about_people_keep_only_the_title():
    personnel, ordinance, selection = FOUND[2], FOUND[6], FOUND[7]
    for act in (personnel, ordinance, selection):
        assert acts.subject(act) is None
        assert acts.amount(act) is None
    assert selection.title.endswith("SOLDADOR E PINTOR PARA PREFEITURA MUNICIPAL DE VALENÇA")


def test_subject_stops_before_the_named_company():
    assert acts.subject(FOUND[3]) == (
        "Contratação de empresa especializada em agenciamento de profissionais "
        "para atividades artísticas e culturais"
    )


def test_law_and_decree_ementa():
    law, decree = FOUND[4], FOUND[5]
    assert law.section == "LEIS"
    assert acts.subject(law) == (
        "Institui a Irmandade (Cidade-Irmã) entre o Município de Valença/RJ e a cidade de Dubai, "
        "nos Emirados Árabes Unidos, estabelece diretrizes para cooperação internacional descentralizada."
    )
    assert acts.subject(decree) == (
        "Dispõe sobre a alteração do sentido de circulação da Rua Alberto Leite, "
        "no Distrito de Conservatória, no Município de Valença, e dá outras providências."
    )


def test_correction_and_republished_decree():
    correction, decree = FOUND[8], FOUND[9]
    assert acts.subject(correction) == (
        "Errata para corrigir erro material, no Decreto Nº. 217, de 27 de agosto de 2026, "
        "publicado no Boletim Oficial Edição Nº. 2140, datado de 28/08/2026, página 13"
    )
    assert decree.title == "DECRETO Nº 217, DE 27 DE AGOSTO DE 2026"
    assert acts.subject(decree) == "Dispõe sobre a abertura de Crédito Especial dando providências correlatas."


def test_ordinance_title_does_not_swallow_the_signature():
    found = acts.split([[
        B("PORTARIA PMV, Nº. 839, DE 26 DE AGOSTO DE 2026"),
        B("SAULO DE TARSO PEREIRA CORRÊA DA SILVA,"),
        N("PREFEITO DO MUNICÍPIO DE VALENÇA"),
    ]])
    assert found[0].title == "PORTARIA PMV Nº 839, DE 26 DE AGOSTO DE 2026"


def test_object_stops_at_considerando_and_at_the_responsible_person():
    found = acts.split([[
        B("EXTRATO DE PUBLICAÇÃO DE CONVÊNIO DE REPASSE"),
        N("Objeto: Aquisição de implante subdérmico."),
        N("Considerando o procedimento ora realizado pela Pregoeira."),
        B("EXTRATO TERMO DE AUTORIZAÇÃO DE USO DE ESPAÇO PÚBLICO"),
        N("OBJETO: USO DE ESPAÇO PÚBLICO - PRAÇA GETÚLIO VARGAS, para o festival"),
        N("no período de 7 e 8 de agosto. RESPONSÁVEL – PESSOA INVENTADA"),
    ]])
    assert acts.subject(found[0]) == "Aquisição de implante subdérmico."
    assert acts.subject(found[1]) == "USO DE ESPAÇO PÚBLICO - PRAÇA GETÚLIO VARGAS, para o festival no período de 7 e 8 de agosto."


def test_parecer_keeps_only_its_title():
    found = acts.split([[B("PARECER TÉCNICO Nº 005/CMAS/2026"), B("INTERESSADAS (OSCs):"), N("1 - ASSOCIAÇÃO EXEMPLO")]])
    assert acts.subject(found[0]) is None


def test_decree_title_is_normalised_and_its_inline_ementa_kept():
    found = acts.split([[
        B("DECRETO Nº.: Tarso Pereira Corrêa da Silva Prefeito Municipal 278, DE 21 DE OUTUBRO DE 2026 Ementa: “Dispõe sobre a abertura de Crédito Adicional Suplementar, dando providências correlatas."),
        N("O Prefeito do Município de Valença"),
        B("PORTARIA PMV, Nº. 844, DE 27 DE OUTUBRO DE 2026."),
    ]])
    assert found[0].title == "DECRETO Nº 278, DE 21 DE OUTUBRO DE 2026"
    assert acts.subject(found[0]) == "Dispõe sobre a abertura de Crédito Adicional Suplementar, dando providências correlatas."
    assert found[1].title == "PORTARIA PMV Nº 844, DE 27 DE OUTUBRO DE 2026"


def test_heading_stops_at_chapter_and_commission_lines():
    found = acts.split([[
        B("PROCESSO SELETIVO SIMPLIFICADO PARA SECRETARIA MUNICIPAL DE EDUCAÇÃO"),
        B("COMISSÃO PERMANENTE DE PROCESSOS SELETIVOS"),
        B("DECRETO Nº. 273, DE 14"),
        B("CAPÍTULO III"),
    ]])
    assert found[0].title == "PROCESSO SELETIVO SIMPLIFICADO PARA SECRETARIA MUNICIPAL DE EDUCAÇÃO"
    assert found[1].title == "DECRETO Nº. 273, DE 14"


def test_price_registration_is_procurement_not_a_notice():
    found = acts.split([[B("ATA DE REGISTRO DE PREÇOS Nº 054/2026 ( PUBLICAÇÃO)"), N("Objeto: Aquisição de medicamentos.")]])
    assert found[0].kind == "procurement"
    assert found[0].title == "ATA DE REGISTRO DE PREÇOS Nº 054/2026"


def test_selection_edital_joins_the_title_and_date_tail_without_day():
    found = acts.split([[
        B("CONCURSO PÚBLICO PARA CARGOS DE PROFESSOR"),
        B("III E PROFESSOR IV DA REDE MUNICIPAL DE ENSINO"),
        B("EDITAL Nº 002, DE 29"),
        B("DE SETEMBRO DE 2026"),
        N("A Prefeitura torna pública a retificação."),
    ]])
    assert len(found) == 1
    assert found[0].title == (
        "CONCURSO PÚBLICO PARA CARGOS DE PROFESSOR III E PROFESSOR IV DA REDE MUNICIPAL DE ENSINO, "
        "EDITAL Nº 002, DE 29 DE SETEMBRO DE 2026"
    )


def test_repeated_selection_heading_on_the_next_pages_is_one_act():
    head = [B("PROCESSO SELETIVO SIMPLIFICADO PARA SECRETARIA MUNICIPAL"), B("DE EDUCAÇÃO")]
    found = acts.split([
        [*head, N("EDITAL Nº 002/PMV/2026"), N("1º PESSOA")],
        [*head, N("2º PESSOA")],
        [B("DECRETOS"), B("DECRETO Nº. 1, DE 1 DE AGOSTO DE 2026")],
    ])
    assert [a.kind for a in found] == ["selection", "decree"]
    assert found[0].title == "PROCESSO SELETIVO SIMPLIFICADO PARA SECRETARIA MUNICIPAL DE EDUCAÇÃO"


SCRAMBLED = [B("PROCESSO SELETIVO PARA SECRETARIA MUNICIPAL"), B("ENVELHECIMENTO SAUDÁVEL"), B("DE ASSISTÊNCIA, ESPORTE E")]
ORDERED = [B("PROCESSO SELETIVO PARA SECRETARIA MUNICIPAL"), B("DE ASSISTÊNCIA, ESPORTE E"), B("ENVELHECIMENTO SAUDÁVEL")]
GOOD = "PROCESSO SELETIVO PARA SECRETARIA MUNICIPAL DE ASSISTÊNCIA, ESPORTE E ENVELHECIMENTO SAUDÁVEL"


def test_scrambled_title_takes_the_order_of_its_twin():
    found = acts.split([[*SCRAMBLED, N("x")], [N("y")], [*ORDERED, N("z")]])
    assert [a.title for a in found] == [GOOD, GOOD]


def test_scrambled_title_takes_the_order_of_its_repeat():
    found = acts.split([[*SCRAMBLED, N("x")], [*ORDERED, N("y")]])
    assert [a.title for a in found] == [GOOD]


def test_scrambled_title_without_twin_is_reordered():
    found = acts.split([[B("PROCESSO SELETIVO PARA SECRETARIA MUNICIPAL DE"), B("ENVELHECIMENTO SAUDÁVEL"), B("ASSISTÊNCIA, ESPORTE E"), N("x")]])
    assert found[0].title == "PROCESSO SELETIVO PARA SECRETARIA MUNICIPAL DE ASSISTÊNCIA, ESPORTE E ENVELHECIMENTO SAUDÁVEL"


def test_ementa_stops_where_articles_leak_in():
    found = acts.split([[
        B("LEI N.º 4.060/2026"),
        N("Dispõe sobre a extensão dos efeitos financeiros da revisão geral anual. Art. 5º As despesas decorrentes"),
        B("LEI N.º 4.054/2026"),
        N("Reconhece a Bíblia Sagrada como patArt. 4º O Poder Executivo poderá"),
    ]])
    assert acts.subject(found[0]) == "Dispõe sobre a extensão dos efeitos financeiros da revisão geral anual."
    assert acts.subject(found[1]) == "Reconhece a Bíblia Sagrada como…"


def test_garbled_ementa_is_dropped():
    found = acts.split([[
        B("LEI N.º 3.956/2026"),
        N("Art. 3º As Praças Sensoriais poderão conter: I – jardins sensoriais; “Dispõe sobre a denominação de via II – pisos táteis"),
        N("A Câmara Municipal aprovou"),
    ]])
    assert acts.subject(found[0]) is None


def test_quoted_name_inside_ementa_is_kept():
    found = acts.split([[B("LEI N.º 3.975/2026"), N("Institui o Programa “Adote uma Árvore” no Município de Valença."), N("A Câmara Municipal aprovou")]])
    assert acts.subject(found[0]) == "Institui o Programa “Adote uma Árvore” no Município de Valença."


def test_number_on_the_line_after_the_heading():
    bold = lambda t: Line(t, True)  # noqa: E731
    pages = [[
        Line("DECRETOS", True),
        bold("DECRETO Nº."), bold("277, DE 21 DE OUTUBRO DE 2026"),
        bold("Ementa: “Dispõe sobre crédito adicional”."), Line("Art. 1º Fica aberto crédito.", False),
        bold("DECRETO Nº."), bold("Fulano de Tal"), bold("Prefeito Municipal"), bold("278, DE 21 DE OUTUBRO DE 2026"),
        Line("Art. 1º Fica aberto outro crédito.", False),
        bold("EXTRATO DE TERMO ADITIVO AO CONTRATO Nº"), bold("126/2025"), Line("Partes: Município", False),
    ]]
    found = acts.split(pages)
    titles = [a.title for a in found]
    assert "DECRETO Nº 277, DE 21 DE OUTUBRO DE 2026" in titles
    assert "DECRETO Nº 278, DE 21 DE OUTUBRO DE 2026" in titles
    assert "EXTRATO DE TERMO ADITIVO AO CONTRATO Nº 126/2025" in titles
    assert not any("Fulano" in t for t in titles)


def test_title_fixes_file_is_well_formed():
    from boletim import edition

    fixes = edition.title_fixes()
    assert fixes, "title_fixes.json has entries"
    for (number, page, wrong), right in fixes.items():
        assert number > 2000 and page >= 1 and right.startswith(wrong.rstrip("°º.").rstrip())
