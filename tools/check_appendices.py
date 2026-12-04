#!/usr/bin/env python3
"""Compare the app's plant checklist with the official CITES Appendices PDF.

Usage: pip install pdfplumber; python tools/check_appendices.py <E-Appendices-YYYY-MM-DD.pdf>
The page range and column positions fit the edition valid from 5 March 2026.
Names that differ only by "ssp.", and species the export names separately
under a higher listing, are reported for a person to judge.
"""
import json, os, re, sys
import pdfplumber

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FLORA_PAGES = range(60, 80)          # zero-based
COLUMNS = (233, 415, 597)            # left edge of the Appendix I, II and III columns
NEW = r"([A-Z]+ACEAE spp\.|[A-Z][a-z]+ spp\.|[A-Z][a-z]+ [a-z-]{3,}(?: (?:var\.|ssp\.) [a-z]+)?)"


def pdf_entries(pdf):
    entries, current = [], {}
    for n in FLORA_PAGES:
        page, foot = pdf.pages[n], False
        for line in page.extract_text_lines():
            text = line["text"].strip()
            if line["top"] < 76:
                continue
            if line["x0"] < 62 and (re.match(r"(#\d+|P\d)\s", text) or text.startswith("Appendices I, II")):
                foot = True
            if foot:
                continue
            box = (0, max(0, line["top"] - 1), page.width, min(page.height, line["bottom"] + 1))
            cols = {}
            for w in page.crop(box, strict=False).extract_words(x_tolerance=1.5):
                if abs(w["top"] - line["top"]) <= 4:
                    cols.setdefault(sum(w["x0"] >= c for c in COLUMNS), []).append(w["text"])
            for k, words in cols.items():
                s = " ".join(words)
                if k == 0:                       # family heading column
                    current = {}
                    continue
                e = current.get(k)
                open_bracket = e and any(e["text"].count(a) > e["text"].count(b) for a, b in ("()", "{}", "<>"))
                if not open_bracket and re.match(NEW, s):
                    e = current[k] = {"app": ("I", "II", "III")[k - 1], "text": s}
                    entries.append(e)
                elif e:
                    e["text"] += " " + s
                else:
                    print("WARNING: unplaced text on page", n + 1, s)
    return entries


def main(path):
    with pdfplumber.open(path) as pdf:
        entries = pdf_entries(pdf)
        full = " ".join(p.extract_text() or "" for p in pdf.pages)
    official = {}
    for e in entries:
        name = re.match(NEW, e["text"]).group(1)
        m = re.search(r"#\s?(\d+)", e["text"])
        official.setdefault((name.lower(), e["app"]), set()).add("#" + m.group(1) if m else "none")
    c = json.load(open(os.path.join(ROOT, "docs", "checklist-flora.json"), encoding="utf-8"))
    S, A, T = c["S"], c["A"], c["T"]
    export = {}
    for row in T:
        codes = [re.match(r"\*\*(I+)\*\* (#\d+)", A[i]).groups() for i in row[9]]
        for i in row[7]:
            for app in row[5].split("/"):
                export.setdefault((S[i].lower(), app), set()).add(next((n for a, n in codes if a == app), "none"))
    print("Plant entries read from the PDF:", len(entries))
    print("In the PDF, not in the export:", sorted(set(official) - set(export)))
    print("In the export, not in the PDF:", sorted(set(export) - set(official)))
    print("Different annotation:", [(k, official[k], export[k]) for k in official if k in export and official[k] != export[k]])

    def squash(s):
        return re.sub(r"[\s.;\-]", "", s.replace("’", "'").replace("‘", "'")).lower()
    full = squash(re.sub(r"Appendices I, II & III \(\d\d/\d\d/\d{4}\) . p\. \d+", "", full))
    data = json.load(open(os.path.join(ROOT, "docs", "data", "timber.json"), encoding="utf-8"))
    print("Annotation wording not found in the PDF:",
          [k for k, v in data["annotations"].items() if v["official"] and squash(v["official"]) not in full])


if __name__ == "__main__":
    main(sys.argv[1])
