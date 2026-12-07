from datetime import date

from boletim import source_status

A = "https://gestor.valenca.rj.gov.br/uploads/files/valenca/BO_2171.pdf"
B = "https://gestor.valenca.rj.gov.br/uploads/files/valenca/BO_2170.pdf"
C = "https://gestor.valenca.rj.gov.br/uploads/files/valenca/BO_2172_xY.pdf"


def test_stored_editions_are_not_downloaded():
    def read_head(url):
        raise AssertionError(f"downloaded {url}")

    known = {A: (2171, "2026-10-29"), B: (2170, "2026-10-28")}
    assert source_status.newest([A, B], known, read_head) == {"edition": 2171, "date": "2026-10-29", "url": A}


def test_new_pdf_read_from_masthead_and_highest_wins():
    known = {A: (2171, "2026-10-29")}
    # A page out of order still reports the highest edition among the first ones.
    got = source_status.newest([A, C], known, lambda url: (2172, "2026-11-03"))
    assert got == {"edition": 2172, "date": "2026-11-03", "url": C}


def test_unreadable_pdfs_are_skipped():
    assert source_status.newest([C], {}, lambda url: None) is None
    assert source_status.newest([C, A], {A: (2171, "2026-10-29")}, lambda url: None)["edition"] == 2171


def test_build():
    data = source_status.build("https://x.gov.br/p", {"edition": 1, "date": "2026-01-02", "url": A}, date(2026, 12, 7))
    assert data == {
        "schemaVersion": 1,
        "listUrl": "https://x.gov.br/p",
        "latest": {"edition": 1, "date": "2026-01-02", "url": A},
        "checkedAt": "2026-12-07",
    }
