"""Check each printed sheet against the HTML index, outline and simulator lessons.

Optional maintenance tool. Run with Python and PyMuPDF after build-pdf.ps1.
Use --refresh-pages to update the HTML page references, then rebuild and recheck.
"""

import argparse
import csv
import json
import re
from collections import defaultdict
from pathlib import Path
from urllib.parse import urlsplit

import pymupdf

ROOT = Path(__file__).resolve().parents[1]
HTML = ROOT / "DeltaV_Study_Guide.html"
PDF = HTML.with_suffix(".pdf")
LESSONS = ROOT / "src/assets/js/lab-lessons.js"
REFERENCE = re.compile(r'(href="#([^"]+)" data-page=")(\d+)"')


def normalize(text):
    """Ignore print wrapping, font ligatures and punctuation in lesson text."""
    return re.sub("[^a-z0-9]", "", text.lower())


def review(doc, html, report):
    issues = []
    destinations = {name: entry["page"] + 1 for name, entry in doc.resolve_names().items()}
    references = REFERENCE.findall(html)
    if not references:
        issues.append("No numbered index entries found")
    for _, target, printed in references:
        actual = destinations.get(target)
        if actual != int(printed):
            issues.append(f"#{target} is listed on {printed} but resolves to {actual}")

    # Read the canonical lesson strings in the same order as the HTML labs.
    source = LESSONS.read_text(encoding="utf-8")
    lessons = {key: json.loads("[" + items.rstrip().rstrip(",") + "]")
               for key, items in re.findall(r'^  "(\w+)": \[(.*?)^  \],', source, re.M | re.S)}
    order = re.findall(r'<li id="lab-(\w+)"', html)
    outline = doc.get_toc()
    bookmarks = [e for e in outline if e[1].startswith("Lab ")]
    if len(bookmarks) != 197 or len(order) != 197 or set(order) != lessons.keys():
        issues.append("Expected 197 lab questions, routes and bookmarks")
    if sum(len(v) - 1 for v in lessons.values()) != 830:
        issues.append("Expected 830 action observations")
    labs = defaultdict(list)
    for lab, (_, title, page) in zip(order, bookmarks):
        labs[page].append((lab, title))

    rows = []
    exercises = set()
    for n, page in enumerate(doc, 1):
        # Read the running matter separately so repeated headers cannot hide blank sheets.
        blocks = page.get_text("blocks")
        body = [b for b in blocks if b[1] >= 26 and b[3] < 767]
        content = " ".join(" ".join(b[4] for b in body).split())
        header = page.get_text(clip=pymupdf.Rect(0, 0, 612, 26)).strip()
        footer = page.get_text(clip=pymupdf.Rect(0, 767, 612, 792)).strip()
        if f"{n} / {len(doc)}" not in footer or "DeltaV Control Studio" not in header:
            issues.append(f"Page {n} has missing running matter")
        if len(content) < 250 or "\ufffd" in content:
            issues.append(f"Page {n} is nearly empty or has unrenderable text")
        if any(b[0] < 28 or b[2] > 584 for b in body):
            issues.append(f"Page {n} has text outside its side margins")
        for link in page.get_links():
            if link["kind"] in (pymupdf.LINK_GOTO, pymupdf.LINK_NAMED) and not 0 <= link.get("page", -1) < len(doc):
                issues.append(f"Page {n} has a broken internal link")
            if link["kind"] == pymupdf.LINK_LAUNCH:
                target = link.get("file", "")
                path = Path(urlsplit(target).path)
                if path.name != str(path) or not (ROOT / path).is_file():
                    issues.append(f"Page {n} needs a portable link to {target}")
                exercises.add(target)
        words = normalize(content)
        for lab, title in labs[n]:
            if normalize(lessons[lab][0]) not in normalize(title):
                issues.append(f"Page {n} has the wrong lab bookmark for {lab}")
            if any(normalize(note) not in words for note in lessons[lab]):
                issues.append(f"Page {n} is missing part of {title}")
        if content.count("Why it matters") < len(labs[n]):
            issues.append(f"Page {n} is missing a lab conclusion")
        if report:
            rows.append((n, header.splitlines()[0], len(content), round(max((b[3] for b in body), default=0)),
                         ", ".join(title.split(" · ")[0] for _, title in labs[n]), content[:100]))

    if not {"index.html?tour=waste", "index.html?tour=waste&practice=1"} <= exercises:
        issues.append("Expected links to the process waste walkthrough and practice")
    if destinations["ph-depth"] - destinations["ch11-advanced"] != 3 or destinations["ch12"] - destinations["ph-depth"] != 10:
        issues.append("Expected three pH lessons and ten tuning lessons on separate sheets")
    if report:
        with report.open("w", encoding="utf-8-sig", newline="") as stream:
            writer = csv.writer(stream)
            writer.writerow(("PDF page", "Section", "Characters", "Last text position (pt)", "Labs", "Opening text"))
            writer.writerows(rows)
    print(f"{len(doc)} pages, {len(outline)} bookmarks, {len(bookmarks)} labs, "
          f"{len(references)} printed references, {len(issues)} issues")
    if issues:
        raise SystemExit("\n".join(issues))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--refresh-pages", action="store_true", help="Only update the numbered HTML links")
    parser.add_argument("--report", type=Path, help="Write a CSV with one row per page")
    args = parser.parse_args()
    html = HTML.read_text(encoding="utf-8")
    with pymupdf.open(PDF) as doc:
        if args.refresh_pages:
            names = doc.resolve_names()
            updated = REFERENCE.sub(lambda m: f'{m[1]}{names[m[2]]["page"] + 1}"', html)
            if updated != html:
                HTML.write_text(updated, encoding="utf-8")
                print("Page numbers updated. Rebuild the PDF and recheck.")
            return
        review(doc, html, args.report)


if __name__ == "__main__":
    main()
