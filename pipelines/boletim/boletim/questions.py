"""Common questions about the city's laws, answered from the articles (ADR 0023).

For each question: find candidate articles with a small keyword ranking
(BM25) over data/laws, give their text to the model and ask for a short answer
that cites only those articles. Answers that cite anything else, have no
citation or say the laws do not cover the question are dropped. Everything is
reviewed in a pull request before it reaches the site.
"""

from __future__ import annotations

import json
import math
import re
import unicodedata
from collections import Counter
from dataclasses import dataclass

LAW_NAMES = {
    "lei-organica": "Lei Orgânica",
    "emenda-lei-organica-28-2024": "Emenda 28 à Lei Orgânica",
    "emenda-lei-organica-29-2025": "Emenda 29 à Lei Orgânica",
    "codigo-de-posturas": "Código de Posturas",
    "codigo-tributario": "Código Tributário",
    "codigo-ambiental": "Código Ambiental",
    "codigo-de-obras": "Código de Obras",
}


@dataclass(frozen=True)
class Question:
    id: str
    question: str
    topic: str
    keywords: str
    laws: tuple[str, ...] = ()


QUESTIONS: list[Question] = [
    Question("calcada-quem-conserta", "Quem é responsável pela calçada em frente à minha casa?", "Rua e vizinhança", "passeio calçada conservação proprietário imóvel construir", ("codigo-de-posturas", "codigo-de-obras")),
    Question("barulho-som-alto", "Som alto e barulho: o que a lei da cidade permite?", "Rua e vizinhança", "ruídos sons barulho sossego público perturbar aparelhos sonoros", ("codigo-de-posturas", "codigo-ambiental")),
    Question("terreno-baldio-mato", "O dono de um terreno vazio é obrigado a mantê-lo limpo?", "Rua e vizinhança", "terreno baldio limpo capina mato lote vago proprietário", ("codigo-de-posturas",)),
    Question("lixo-fora-do-dia", "Posso colocar o lixo na rua fora do dia da coleta?", "Rua e vizinhança", "lixo doméstico coleta dias acondicionamento disposição véspera", ("codigo-de-posturas",)),
    Question("animais-soltos", "Animais soltos na rua: o que diz a lei?", "Rua e vizinhança", "animais soltos vias logradouros apreensão cães", ("codigo-de-posturas",)),
    Question("muro-cerca-terreno", "Preciso construir muro ou cerca no meu terreno?", "Rua e vizinhança", "muros cercas terrenos frente via pública fechamento arame", ("codigo-de-posturas", "codigo-de-obras")),
    Question("mesas-na-calcada", "Bar ou restaurante pode colocar mesas na calçada?", "Comércio", "mesas cadeiras passeio bares restaurantes ocupação licença", ("codigo-de-posturas",)),
    Question("vender-na-rua", "Preciso de licença para vender na rua como ambulante?", "Comércio", "ambulante comércio eventual licença vendedor via pública", ("codigo-de-posturas", "codigo-tributario")),
    Question("horario-comercio", "Existe horário de funcionamento para o comércio?", "Comércio", "horário funcionamento estabelecimentos comerciais abertura fechamento", ("codigo-de-posturas",)),
    Question("faixas-e-propaganda", "Posso colocar faixa, cartaz ou propaganda na rua?", "Comércio", "anúncios publicidade cartazes faixas propaganda licença", ("codigo-de-posturas",)),
    Question("multa-posturas-valor", "Como são calculadas as multas do Código de Posturas?", "Multas e impostos", "multa UFIVA valor infração reincidência penalidades", ("codigo-de-posturas",)),
    Question("iptu-quem-paga", "Quem precisa pagar o IPTU?", "Multas e impostos", "IPTU contribuinte proprietário possuidor imóvel urbano fato gerador", ("codigo-tributario",)),
    Question("iptu-isencao", "Quem tem direito a isenção de IPTU?", "Multas e impostos", "IPTU isenção isentos aposentado pensionista único imóvel renda", ("codigo-tributario",)),
    Question("iptu-distritos", "O IPTU é diferente nos distritos?", "Multas e impostos", "alíquotas IPTU sede distrito Barão Juparanã Conservatória Santa Isabel Parapeúna Pentagna", ("codigo-tributario",)),
    Question("itbi-compra-imovel", "Comprei um imóvel: preciso pagar ITBI?", "Multas e impostos", "ITBI transmissão bens imóveis inter vivos compra venda", ("codigo-tributario",)),
    Question("iss-autonomo", "Quem presta serviço como autônomo paga ISS?", "Multas e impostos", "ISS serviços profissional autônomo contribuinte prestador", ("codigo-tributario",)),
    Question("taxa-de-lixo", "Existe taxa de coleta de lixo?", "Multas e impostos", "taxa coleta lixo resíduos sólidos remoção", ("codigo-tributario",)),
    Question("parcelar-divida", "Posso parcelar uma dívida com a Prefeitura?", "Multas e impostos", "parcelamento débitos dívida ativa parcelas", ("codigo-tributario",)),
    Question("estacionar-proibido", "Onde é proibido parar ou estacionar o carro?", "Rua e vizinhança", "parar estacionar veículos passeios calçada faixa de pedestre jardins ciclovia remoção multa", ("codigo-de-posturas",)),
    Question("defesa-multa-prefeitura", "Recebi uma multa da Prefeitura: como faço minha defesa?", "Multas e impostos", "autuado prazo defesa protocolo geral auto de infração recurso multa julgamento", ("codigo-de-posturas", "codigo-ambiental")),
    Question("entulho-obra", "O que fazer com o entulho de uma obra?", "Obras", "terras excedentes restos materiais construção demolição caçambas entulho remoção via pública", ("codigo-de-posturas", "codigo-de-obras")),
    Question("atraso-imposto", "O que acontece se eu pagar um imposto atrasado?", "Multas e impostos", "pagamento após vencimento tributos multa de mora juros acréscimos IPTU ISS", ("codigo-tributario",)),
    Question("cortar-arvore", "Posso cortar uma árvore no meu quintal?", "Meio ambiente", "corte poda árvore supressão vegetação autorização", ("codigo-ambiental", "codigo-de-posturas")),
    Question("queimada", "Pode fazer queimada ou queimar lixo no quintal?", "Meio ambiente", "queimada queimar fogo lixo incinerar quintais", ("codigo-ambiental", "codigo-de-posturas")),
    Question("esgoto-na-rua", "Pode jogar esgoto ou água suja na rua ou no rio?", "Meio ambiente", "esgoto águas servidas lançamento rios cursos poluição", ("codigo-ambiental", "codigo-de-posturas")),
    Question("licenca-obra", "Preciso de licença para construir ou reformar?", "Obras", "licença construção reforma obra alvará aprovação projeto", ("codigo-de-obras", "codigo-de-posturas")),
    Question("habite-se", "O que é o habite-se e quando é preciso?", "Obras", "habite-se conclusão obra vistoria ocupação", ("codigo-de-obras", "codigo-tributario")),
    Question("cidadao-propor-lei", "Um morador pode propor um projeto de lei?", "Direitos e Câmara", "iniciativa popular projetos lei eleitorado assinaturas", ("lei-organica",)),
    Question("contas-a-disposicao", "Posso ver as contas da Prefeitura?", "Direitos e Câmara", "contas disposição contribuinte exame apreciação questionar legitimidade", ("lei-organica",)),
    Question("sessoes-camara", "As sessões da Câmara são abertas ao público?", "Direitos e Câmara", "sessões Câmara públicas reuniões", ("lei-organica",)),
]


def fold(text: str) -> str:
    text = unicodedata.normalize("NFD", text.lower())
    return "".join(c for c in text if unicodedata.category(c) != "Mn")


STOP = set(fold("a o as os de da do das dos e em no na nos nas um uma para por com que se ao aos sua seu suas seus ou pelo pela este esta deste desta").split())


def tokens(text: str) -> list[str]:
    out = []
    for word in re.findall(r"[a-z0-9]+", fold(text)):
        if word in STOP or len(word) < 2:
            continue
        # light stemming: plural and a few verb endings, enough for matching
        for suffix in ("coes", "oes", "res", "is", "es", "s"):
            if word.endswith(suffix) and len(word) - len(suffix) >= 4:
                word = word[: -len(suffix)] + ("cao" if suffix == "coes" else "ao" if suffix == "oes" else "r" if suffix == "res" else "")
                break
        out.append(word)
    return out


@dataclass
class Doc:
    law: str
    id: str
    label: str
    path: list[str]
    text: str
    terms: Counter


def load_docs(laws: dict[str, dict]) -> list[Doc]:
    docs = []
    for slug, law in laws.items():
        for a in law["articles"]:
            docs.append(Doc(slug, a["id"], a["label"], a["path"], a["text"], Counter(tokens(" ".join(a["path"]) + " " + a["text"]))))
    return docs


def rank(docs: list[Doc], query: str, laws: tuple[str, ...] = (), k: int = 8) -> list[Doc]:
    """BM25 over article text and headings, optionally limited to some laws."""
    pool = [d for d in docs if not laws or d.law in laws]
    if not pool:
        return []
    n = len(pool)
    avg = sum(sum(d.terms.values()) for d in pool) / n
    df = Counter(t for d in pool for t in d.terms)
    q = set(tokens(query))
    scored = []
    for d in pool:
        length = sum(d.terms.values())
        score = 0.0
        for t in q:
            f = d.terms.get(t, 0)
            if f:
                idf = math.log(1 + (n - df[t] + 0.5) / (df[t] + 0.5))
                score += idf * f * 2.2 / (f + 1.2 * (0.25 + 0.75 * length / avg))
        if score > 0:
            scored.append((score, d))
    scored.sort(key=lambda x: -x[0])
    return [d for _, d in scored[:k]]


PROMPT = """Você explica as leis de Valença (RJ) para moradores, em português simples.
Responda à pergunta usando SOMENTE os artigos fornecidos. Regras:
- Responda em 2 a 4 frases curtas, diretas, sem jargão. Não use travessão.
- Diga o que a lei diz, sem opinar e sem aconselhar ("procure um advogado" não é necessário).
- Cite só os artigos que sustentam a resposta, pelo id exato (ex.: "codigo-de-posturas/art-18"), no campo "cites". Não escreva ids nem números de artigo no texto da resposta.
- Se valores de multa ou alíquotas aparecerem nos artigos, use os números exatos.
- Se os artigos não respondem à pergunta, responda {"covered": false}.
Responda só com JSON: {"covered": true, "answer": "...", "cites": ["lei/art-n", ...]}"""


def question_text(question: Question, candidates: list[Doc]) -> str:
    parts = [f"Pergunta: {question.question}", "", "Artigos:"]
    for d in candidates:
        where = " · ".join(d.path)
        parts.append(f"[{d.law}/{d.id}] {LAW_NAMES.get(d.law, d.law)}, {d.label}" + (f" ({where})" if where else ""))
        parts.append(d.text[:2500])
        parts.append("")
    return "\n".join(parts)


ID_IN_TEXT = re.compile(r"\b[a-z]+(-[a-z0-9]+)*/art-\d+")


def parse(answer: str, candidates: list[Doc]) -> dict | None:
    try:
        data = json.loads(answer)
    except json.JSONDecodeError:
        return None
    if not isinstance(data, dict) or not data.get("covered"):
        return None
    text = re.sub(r"\s*[—–]\s*", ", ", re.sub(r"\s+", " ", str(data.get("answer", "")))).strip()
    # Sentences that only point to ids ("O artigo que diz isso é o codigo-de-obras/art-64.") are dropped.
    text = " ".join(x for x in re.split(r"(?<=[.!?])\s+", text) if not ID_IN_TEXT.search(x)).strip()
    allowed = {f"{d.law}/{d.id}" for d in candidates}
    cites = [c for c in data.get("cites", []) if isinstance(c, str)]
    if not text or len(text) > 700 or not cites or any(c not in allowed for c in cites):
        return None
    ordered = list(dict.fromkeys(cites))
    return {"answer": text, "cites": [{"law": c.split("/")[0], "article": c.split("/")[1]} for c in ordered]}
