"""Build the CC BY-SA 4.0 course vocabulary from official NGSL 1.2 files."""

import csv
from collections import defaultdict
import json
from pathlib import Path
import re
import sys
import unicodedata

from openpyxl import load_workbook


def normalize(text):
    return "".join(
        character for character in unicodedata.normalize("NFKD", text.strip().lower())
        if not unicodedata.combining(character)
    )


def read_csv(path):
    with path.open(encoding="utf-8-sig", newline="") as source:
        return list(csv.reader(line for line in source if line.strip() and not line.startswith("#")))


def build(source):
    core = read_csv(source / "NGSL_12_stats.csv")[1:]
    supplementary = read_csv(source / "SUP_lemmatized.csv")
    teaching = read_csv(source / "NGSL_12_lemmatized_for_teaching.csv")
    forms = defaultdict(set)
    for head, *variants in teaching + supplementary:
        forms[normalize(head)].update(normalize(value) for value in variants if value.strip())

    workbook = load_workbook(source / "NGSLwithSFI-31K.xlsx", read_only=True)
    extended = [
        normalize(row[0]) for row in workbook.active.iter_rows(min_row=2, values_only=True)
        if isinstance(row[0], str) and re.fullmatch(r"[a-z]+", normalize(row[0]))
    ]
    workbook.close()

    # Prefer everyday objects and situations used in the project's 13 topics
    # when selecting entries from the extended list. Fill the rest by rank.
    themes = """
    acoustic apple avocado bedside cafe candle cardboard charger crate croissant cushion doorway flavor
    fry handrail headphone hobby indoor juice lamp lampshade laptop luggage marker mug notebook outdoor
    overhead pan patch pizza salad shopper smartphone sofa staircase stall stove suitcase sunlight sunlit
    sunny sweater toast traveler tray unpack whiteboard disagreement noon oven unexpected safely seller
    soup teammate upstairs sandwich sender
    """.split()
    if missing := set(themes) - set(extended):
        raise ValueError(f"Topic terms absent in official extended list: {sorted(missing)}")
    headwords = list(dict.fromkeys(
        [normalize(row[0]) for row in core + supplementary] + themes + extended
    ))[:3000]

    variants = {
        "apple": ["apples"], "croissant": ["croissants"], "cushion": ["cushions"],
        "fry": ["fried"], "headphone": ["headphones"], "indoor": ["indoors"],
        "outdoor": ["outdoors"], "traveler": ["travellers", "traveller", "travelers"],
        "shopper": ["shoppers"], "unpack": ["unpacking"],
    }
    for head, additions in variants.items():
        forms[head].update(additions)

    if len(headwords) != 3000 or not set(themes).issubset(headwords):
        raise ValueError("Unexpected vocabulary size or missing topic headword")
    return [[head, *sorted(forms[head] - {head})] for head in headwords]


if __name__ == "__main__":
    source = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(".next/content-sources")
    output = Path(__file__).resolve().parents[1] / "data/vocabulary_3000.json"
    entries = build(source)
    output.write_text("[\n" + ",\n".join("  " + json.dumps(entry) for entry in entries) + "\n]\n", encoding="utf-8")
