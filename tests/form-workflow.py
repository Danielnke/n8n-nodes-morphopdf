"""Independent verification for the packaged --live --forms n8n workflow."""
from pathlib import Path
import sys

import pymupdf as pdf


def fixture(folder):
    with pdf.open() as source:
        source.new_page(width=612, height=792).insert_text((55, 44), "Source document")
        source.new_page(width=612, height=792)
        source.save(folder / "source.pdf")


def check(folder):
    for filename, heading, size in (
        ("registration.pdf", "Registration", (792, 612)),
        ("existing.pdf", "Source document", (612, 792)),
    ):
        with pdf.open(folder / filename) as doc:
            assert len(doc) == 2
            first, second = doc[0], doc[1]
            assert first.rect == second.rect == pdf.Rect(0, 0, *size)
            assert heading in first.get_text() and "Select size" in second.get_text()
            widgets = [*first.widgets(), *second.widgets()]
            assert sorted(w.field_name for w in widgets) == ["Lunch", "Name", "Size", "Time", "Time"]
            answers = {w.field_name: w for w in widgets}
            name = answers["Name"]
            assert name.field_value == "River" and name.text_maxlen == 35
            assert name.field_flags & pdf.PDF_FIELD_IS_REQUIRED
            assert answers["Lunch"].field_value != "Off"
            assert answers["Size"].field_value == "Large"
            assert any(w.field_value == "PM" for w in widgets if w.field_name == "Time")
            name.field_value = "Example attendee"
            name.update()
            edited = doc.tobytes()
        with pdf.open(stream=edited, filetype="pdf") as updated:
            page = updated[0]
            assert next(w for w in page.widgets() if w.field_name == "Name").field_value == "Example attendee"
        print("PASS", filename, "two pages, linked text, four fields, five widgets, defaults and fill/save/reopen")


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Enable assertions for verification.")
    mode, path = sys.argv[1:]
    {"fixture": fixture, "check": check}[mode](Path(path))
