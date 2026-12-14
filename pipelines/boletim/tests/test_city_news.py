import json
from datetime import date

from boletim import city_news as cn


def page(results, extra=""):
    state = {"state": {"mutations": [], "queries": [{"state": {"data": {"count": len(results), "results": results}}, "queryKey": ["news", "list"]}]}}
    flight = "6:" + json.dumps(state, ensure_ascii=False, separators=(",", ":")) + "\n" + extra
    return "<script>self.__next_f.push([1," + json.dumps(flight, ensure_ascii=False) + "])</script>"


def post(pid, title, created, content="", resume=""):
    return {"id": pid, "slug": "x", "title": title, "resume": resume, "content": content, "created_at": created,
            "youtube_video_id": None}


def test_latest_sine_list_with_text_chunk():
    body = "<p>Vagas para Padeiro.</p><p>Para mulheres: Empregada Doméstica.<br>PCD: Embalador.</p>"
    size = format(len(body.encode("utf-8")), "x")
    html = page([post("a", "SINE Valença atualiza vagas", "2026-10-06T10:00:00-03:00", content="$35"),
                 post("b", "SINE Valença divulga vagas", "2026-09-29T10:00:00-03:00", content="<p>velha</p>"),
                 post("c", "Feira de artesanato", "2026-11-01T10:00:00-03:00")],
                extra=f"35:T{size},{body}\n36:[]")
    data = cn.build({"jobs": [html]}, date(2026, 12, 7))
    assert data["jobs"] == {"title": "SINE Valença atualiza vagas", "date": "2026-10-06",
                            "url": "https://valenca.rj.gov.br/todas-as-noticias/a",
                            "text": ["Vagas para Padeiro.", "Para mulheres: Empregada Doméstica.", "PCD: Embalador."]}


def test_recent_bus_notices_only():
    html = page([
        post("n1", "Transporte entre Valença e Conservatória tem horários alterados", "2026-12-07T16:24:00-03:00",
             content='<p>x</p><video><source src="v.mp4"></video>', resume="<p>Os hor&aacute;rios dos &ocirc;nibus mudaram.</p>"),
        post("n2", "Ônibus de 2025", "2025-01-01T10:00:00-03:00"),
        post("n3", "Prefeitura inaugura praça", "2026-12-06T10:00:00-03:00"),
    ])
    data = cn.build({"bus": [html, html]}, date(2026, 12, 7))
    assert data["bus"] == [{"title": "Transporte entre Valença e Conservatória tem horários alterados", "date": "2026-12-07",
                            "url": "https://valenca.rj.gov.br/todas-as-noticias/n1", "summary": "Os horários dos ônibus mudaram.",
                            "video": True}]
    assert data["jobs"] is None


def test_bus_search_finds_titles_without_onibus():
    # A Prefeitura post titled "Transporte entre Valença, Conservatória e Santa
    # Isabel tem horários alterados" was missed because no search term matched it.
    title = cn.fold("Transporte entre Valença, Conservatória e Santa Isabel tem horários alterados")
    assert any(cn.fold(term) in title for term in cn.SEARCHES["bus"])
