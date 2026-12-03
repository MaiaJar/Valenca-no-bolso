from boletim.layout import Line, Word, reading_order


def w(text, x0, top, bold=False, width=40):
    return Word(text, x0, x0 + width, top, bold)


def test_left_column_is_read_before_right_column():
    words = [w("L1", 10, 10), w("R1", 310, 10), w("L2", 10, 20), w("R2", 310, 20)]
    assert [l.text for l in reading_order(words, 600)] == ["L1", "L2", "R1", "R2"]


def test_centred_title_starts_a_new_band():
    words = [
        w("a", 10, 10), w("b", 310, 10),
        w("TITLE", 250, 30, bold=True, width=100),
        w("c", 10, 50), w("d", 310, 50),
    ]
    assert reading_order(words, 600) == [
        Line("a", False), Line("b", False), Line("TITLE", True), Line("c", False), Line("d", False),
    ]
