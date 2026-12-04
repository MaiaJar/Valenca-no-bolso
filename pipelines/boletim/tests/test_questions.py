import json

from boletim.questions import Doc, parse, rank, tokens
from collections import Counter


def doc(law, art, text):
    return Doc(law, art, art, [], text, Counter(tokens(text)))


DOCS = [
    doc("codigo-de-posturas", "art-62", "É proibido perturbar o sossego público com ruídos ou sons excessivos."),
    doc("codigo-de-posturas", "art-25", "Os resíduos domésticos deverão ser depositados nos dias de coleta."),
    doc("codigo-tributario", "art-24", "As alíquotas do IPTU são menores nos distritos."),
]


def test_rank_finds_the_article_and_respects_the_law_filter():
    assert rank(DOCS, "barulho som alto ruídos", k=1)[0].id == "art-62"
    assert rank(DOCS, "ruídos", laws=("codigo-tributario",)) == []


def test_parse_keeps_only_answers_that_cite_given_articles():
    ok = json.dumps({"covered": True, "answer": "A lei proíbe — barulho excessivo.", "cites": ["codigo-de-posturas/art-62"]})
    assert parse(ok, DOCS) == {"answer": "A lei proíbe, barulho excessivo.", "cites": [{"law": "codigo-de-posturas", "article": "art-62"}]}
    assert parse(json.dumps({"covered": True, "answer": "x", "cites": ["lei-organica/art-1"]}), DOCS) is None
    assert parse(json.dumps({"covered": False}), DOCS) is None
    assert parse(json.dumps({"covered": True, "answer": "x", "cites": []}), DOCS) is None
    assert parse("não é json", DOCS) is None


def test_parse_drops_sentences_that_only_name_ids():
    raw = json.dumps({"covered": True, "answer": "O dono cuida da calçada. O artigo que diz isso é o codigo-de-posturas/art-62.", "cites": ["codigo-de-posturas/art-62"]})
    assert parse(raw, DOCS)["answer"] == "O dono cuida da calçada."
