from boletim.layout import Line, Word, reading_order


def w(text, x0, top, bold=False, width=40):
    return Word(text, x0, x0 + width, top, bold)


def test_left_column_is_read_before_right_column():
    words = [w("L1", 10, 10), w("R1", 310, 10), w("L2", 10, 20), w("R2", 310, 20)]
    assert [l.text for l in reading_order(words, 600)] == ["L1", "L2", "R1", "R2"]


def test_centred_title_starts_a_new_band():
    words = [
        w("a", 10, 10, width=280), w("b", 310, 10, width=280),
        w("TITLE", 250, 30, bold=True, width=100),
        w("c", 10, 50, width=280), w("d", 310, 50, width=280),
        w("e", 10, 60, width=280), w("f", 310, 60, width=280),
    ]
    assert reading_order(words, 600) == [
        Line("a", False), Line("b", False), Line("TITLE", True),
        Line("c", False), Line("e", False), Line("d", False), Line("f", False),
    ]


def test_gutter_off_centre_is_found():
    # Left column runs to x=330, right column starts at 340 on a 600pt page.
    words = [w("L1", 10, 10, width=320), w("R1", 340, 10), w("L2", 10, 20, width=320), w("R2", 340, 20)]
    assert [l.text for l in reading_order(words, 600)] == ["L1", "L2", "R1", "R2"]


def test_single_column_page_reads_rows_in_order():
    words = [w("one", 10, 10, width=550), w("two", 10, 20, width=550)]
    assert [l.text for l in reading_order(words, 600)] == ["one", "two"]
