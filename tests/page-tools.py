"""Generate a fillable review packet and inspect exports from an installed n8n package."""
import sys
from pathlib import Path

import pymupdf as pdf


def fixture(directory):
    with pdf.open() as doc:
        for index in range(4):
            page = doc.new_page(width=432, height=576)
            page.insert_text((44, 70), f"Review packet / sheet {index + 1}", fontsize=19)
            page.insert_text((44, 135), "Site visit recorded", fontsize=14)
            if index == 0:
                field = pdf.Widget()
                field.field_type = pdf.PDF_WIDGET_TYPE_TEXT
                field.field_name = "Inspector"
                field.field_value = "River team"
                field.text_fontsize = 14
                field.rect = pdf.Rect(44, 160, 220, 187)
                field.fill_color = (0.9, 0.94, 1)
                page.add_widget(field)
                page.insert_link({"kind": pdf.LINK_URI, "from": pdf.Rect(44, 240, 188, 259),
                                  "uri": "https://example.org/review"})
                page.insert_text((44, 256), "Open site record")
            if index == 1:
                page.add_highlight_annot(page.search_for("Site visit recorded"))
        doc.save(directory / "packet.pdf")


def check_pages(doc, *, fields, markup, numbers):
    assert len(doc) == 4
    assert sum(len(list(p.widgets())) for p in doc) == int(fields)
    assert sum(len(list(p.annots())) for p in doc) == int(markup)
    assert doc[0].get_links()[0]["uri"] == "https://example.org/review"
    if fields:
        page = doc[0]
        assert next(page.widgets()).field_value == "River team"
    else:
        assert "River team" in doc[0].get_text()
    for i, page in enumerate(doc):
        assert page.rect == pdf.Rect(0, 0, 432, 576)
        text = page.get_text()
        assert f"Review packet / sheet {i + 1}" in text and "Site visit recorded" in text
        if not numbers or i not in (1, 2):
            assert "Page " not in text
            continue
        label = f"Page {6 + i} of 8"
        hits = page.search_for(label)
        assert text.count("Page ") == 1 and len(hits) == 1, label
        box = hits[0]
        assert box.y0 > 500
        assert box.x1 < 216 if i == 1 else box.x0 > 216, "Mirrored footer on the wrong side"


def check(directory):
    with pdf.open(directory / "packet.pdf") as source, pdf.open(directory / "numbered.pdf") as numbered, \
            pdf.open(directory / "combined.pdf") as combined, pdf.open(directory / "fields.pdf") as fields, \
            pdf.open(directory / "markup.pdf") as markup:
        check_pages(source, fields=True, markup=True, numbers=False)
        check_pages(numbered, fields=True, markup=True, numbers=True)
        check_pages(combined, fields=False, markup=False, numbers=True)
        check_pages(fields, fields=False, markup=True, numbers=False)
        check_pages(markup, fields=True, markup=False, numbers=False)
        for original, result in [(numbered, combined), (source, fields), (source, markup)]:
            for before, after in zip(original, result):
                a = before.get_pixmap()
                b = after.get_pixmap()
                if a.digest != b.digest:
                    assert max(abs(x - y) for x, y in zip(a.samples, b.samples)) <= 16
        assert numbered[0].get_pixmap().digest == source[0].get_pixmap().digest
        assert numbered[3].get_pixmap().digest == source[3].get_pixmap().digest
        combined[1].get_pixmap().save(directory / "combined.png")
    print("PASS cover, mirrored page labels, excluded page, all three flatten modes, links and rendered pages")


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Enable assertions for verification.")
    action, folder = sys.argv[1:]
    {"fixture": fixture, "check": check}[action](Path(folder))
