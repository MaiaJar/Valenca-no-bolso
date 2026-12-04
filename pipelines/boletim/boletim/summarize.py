"""Plain-language summaries of acts, written by a model (ADR 0014, step 3).

Only acts people look for get a summary: laws, decrees, resolutions,
selection processes and notices. Contracts and purchases already carry their
subject and amount; ordinances and personnel acts are about people and are
never sent to the model.

The model receives the act's text with CPF and RG masked, cut to a few
thousand characters. It must answer in JSON with a summary and a topic.
Any answer that is not valid, too long, or mentions a name that does not
belong to an institution is dropped: the act stays with its subject only.
Everything still goes through the review pull request (ADR 0004).
"""

from __future__ import annotations

import json
import os
import re
import time
import urllib.error
import urllib.request
from dataclasses import dataclass

from .redact import redact

SUMMARIZED_KINDS = {"law", "decree", "resolution", "selection", "notice"}

TOPICS = [
    "educacao", "saude", "assistencia-social", "obras-e-urbanismo", "transito-e-transporte",
    "cultura-e-turismo", "esporte-e-lazer", "meio-ambiente", "agricultura", "financas-e-orcamento",
    "administracao", "seguranca", "outros",
]

MAX_INPUT = 3500
MAX_SUMMARY = 400

PROMPT = """Você resume atos do Boletim Oficial da Prefeitura de Valença (RJ) para moradores.

Regras:
- Escreva em português simples, em no máximo 2 frases curtas, o que o ato faz.
- Diga quem é afetado só quando isso não for óbvio, e com palavras próprias deste ato. Não termine com frases genéricas como "A medida afeta...".
- Se houver prazo, valor, vaga, local ou data importante no texto, inclua.
- Diga exatamente o tipo de ato. Parecer, voto, proposta, indicação ou recomendação é uma opinião: escreva "parecer favorável a...", "propõe...", nunca que algo foi aprovado ou decidido, a não ser que o texto diga isso.
- Não invente nada que não esteja no texto. Se o texto estiver incompleto, resuma só o que está claro.
- Nunca escreva nome de pessoa. Pode citar órgãos, secretarias, ruas, bairros e empresas.
- Não opine nem elogie. Não use travessão.
- Escolha um tema entre: {topics}.

Responda só com JSON: {{"resumo": "...", "tema": "..."}}"""

# Generic endings the model tends to add; dropped from the summary.
# Only short closing sentences: a long one usually carries real content.
GENERIC_ENDING = re.compile(r"\s*(A|Esta|Essa) (medida|norma|lei|decisão) (afeta|beneficia|impacta)[^.]{0,70}\.\s*$")

# Two or more capitalised words in a row that are not institutions or places.
NAME_LIKE = re.compile(r"\b[A-ZÀ-Ú][a-zà-ú]+(?:\s+(?:d[aeo]s?\s+)?[A-ZÀ-Ú][a-zà-ú]+)+\b")
ALLOWED_CAPITALISED = re.compile(
    r"^(Prefeitura|Secretaria|Município|Câmara|Conselho|Fundo|Fundação|Rua|Avenida|Praça|Estrada|"
    r"Valença|Conservatória|Barão|Santa|Parapeúna|Pentagna|Rio|Estado|Lei|Boletim|Escola|Hospital|"
    r"Programa|Festival|Dia|Semana|Mês|Política|Plano|Sistema|Unidade|Centro|Distrito|Bairro|Igreja|"
    r"Juparanã|Isabel|Preto|Brasil|Federal|Estadual|Municipal|Defesa|Guarda|Polícia|Universidade|"
    r"Instituto|Associação|Cooperativa|Comissão|Departamento|Coordenadoria|Ministério|Governo|Sus|"
    r"Nacional|Bíblia|Irmandade|Emirados|Dubai|Árabes|Unidos|Minas|Nascentes|Ponto|Natal|Carnaval)"
)


@dataclass(frozen=True)
class Summary:
    text: str
    topic: str


def act_text(title: str, body_lines: list[str]) -> str:
    return redact((title + "\n" + "\n".join(body_lines))[:MAX_INPUT])


def looks_like_a_person(summary: str) -> bool:
    for match in NAME_LIKE.finditer(summary):
        words = match.group(0).split()
        if not ALLOWED_CAPITALISED.match(words[0]):
            return True
    return False


def parse(answer: str) -> Summary | None:
    try:
        data = json.loads(answer)
    except json.JSONDecodeError:
        match = re.search(r"\{.*\}", answer, re.S)
        if not match:
            return None
        try:
            data = json.loads(match.group(0))
        except json.JSONDecodeError:
            return None
    text = re.sub(r"\s*[—–]\s*", ", ", str(data.get("resumo", "")).strip())
    topic = str(data.get("tema", "")).strip()
    shorter = GENERIC_ENDING.sub("", text).strip()
    if shorter and shorter != text and len(shorter) > 40:
        text = shorter
    if not text or len(text) > MAX_SUMMARY or topic not in TOPICS:
        return None
    if redact(text) != text or looks_like_a_person(text):
        return None
    return Summary(text, topic)


class RateLimited(Exception):
    pass


class Gemini:
    """Google Gemini API, free tier, key stored as the repository secret GEMINI_API_KEY.

    (GitHub Models, the first choice in ADR 0014, was retired on 2026-07-30.)
    The model is configurable with the repository variable BOLETIM_MODEL.
    """

    BASE = "https://generativelanguage.googleapis.com/v1beta/models"

    def __init__(self, key: str, model: str = "gemini-flash-lite-latest", pause: float = 4.5):
        self.key = key
        self.model = model
        self.pause = pause  # free tier allows about 15 requests a minute

    @classmethod
    def from_env(cls) -> "Gemini | None":
        key = os.environ.get("GEMINI_API_KEY")
        if not key:
            return None
        return cls(key, os.environ.get("BOLETIM_MODEL") or "gemini-flash-lite-latest")

    def ask(self, text: str, system: str | None = None) -> str:
        instruction = system if system is not None else PROMPT.format(topics=", ".join(TOPICS))
        payload = {
            "systemInstruction": {"parts": [{"text": instruction}]},
            "contents": [{"role": "user", "parts": [{"text": text}]}],
            "generationConfig": {"temperature": 0.1, "responseMimeType": "application/json"},
        }
        request = urllib.request.Request(
            f"{self.BASE}/{self.model}:generateContent",
            data=json.dumps(payload).encode(),
            headers={"x-goog-api-key": self.key, "Content-Type": "application/json"},
        )
        try:
            with urllib.request.urlopen(request, timeout=60) as response:
                raw = response.read()
        except urllib.error.HTTPError as error:
            if error.code == 429:
                raise RateLimited() from error
            raise RuntimeError(f"Gemini respondeu {error.code}: {error.read()[:200]!r}") from error
        finally:
            time.sleep(self.pause)
        body = json.loads(raw)
        return body["candidates"][0]["content"]["parts"][0]["text"]

    def summarize(self, title: str, body_lines: list[str]) -> Summary | None:
        return parse(self.ask(act_text(title, body_lines)))
