"""Generate an asymmetric pair and inspect a report from the installed community node."""
from pathlib import Path
import sys

import pymupdf as pdf


def fixture(folder):
    for name, pages in (
        ("original", ("Delivery on June 18", "Approval")),
        ("revised", ("Delivery on June 24", "Travel allowance", "Approval")),
    ):
        with pdf.open() as doc:
            for label in pages:
                page = doc.new_page(width=612, height=792)
                page.insert_text((58, 160), label, fontsize=25)
                page.insert_text((58, 200), "Release verification sample", fontsize=14)
            doc.save(folder / (name + ".pdf"))


def check(folder):
    with pdf.open(folder / "comparison.pdf") as doc:
        assert doc.is_pdf and not doc.is_repaired and len(doc) == 3
        for index, status in enumerate(("Changed", "Added", "Unchanged")):
            page = doc[index]
            text = page.get_text()
            header = page.get_text(clip=pdf.Rect(0, 0, page.rect.width, 82))
            assert "PDF comparison" in header and status in header.splitlines()
            assert "Original pages   2" in text and "Revised pages   3" in text
            assert len(page.get_image_info()) == (1 if index == 1 else 2)
            assert not page.first_annot and not page.first_widget
            if index == 1:
                assert "New in the revision" in text
            if index == 0:
                # Detect the actual amber outlines on each page image, away from the legend.
                for x in (32, 610):
                    clip = pdf.Rect(x, 130, x + 558, 400)
                    pixels = page.get_pixmap(clip=clip, alpha=False).samples
                    assert sum(r > g + 30 and g > b + 25
                               for r, g, b in zip(pixels[::3], pixels[1::3], pixels[2::3])) > 10
    print("PASS two originals, three revisions, paired change highlights, inserted and unchanged sheets")


if __name__ == "__main__":
    {"fixture": fixture, "check": check}[sys.argv[1]](Path(sys.argv[2]))
