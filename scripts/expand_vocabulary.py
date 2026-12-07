import gzip
import html
import json
import re
import struct
import sys
from pathlib import Path
from zipfile import ZipFile

root = Path(__file__).resolve().parents[1]
original = json.loads((root / "data/ngsl_vocab.json").read_text(encoding="utf-8-sig"))
curated = {row["en"].casefold(): row for row in original[:300]}
ranked = json.loads((root / "data/vocabulary_3000.json").read_text(encoding="utf-8"))
with ZipFile(sys.argv[1]) as bundle:
    index = bundle.read("thichhoc-en-vi.idx")
    content = gzip.decompress(bundle.read("thichhoc-en-vi.dict.dz"))
    attribution = bundle.read("ATTRIBUTION.txt")

def plain(text):
    return html.unescape(re.sub(r"<[^>]+>", "", text)).strip()


wanted = {row[0].casefold() for row in ranked}
lookup = {}
parts = {"n.": "Danh từ", "v.": "Động từ", "adj.": "Tính từ", "adv.": "Trạng từ"}
position = 0
while position < len(index):
    end = index.index(0, position)
    word = index[position:end].decode().casefold()
    offset, size = struct.unpack_from(">II", index, end + 1)
    position = end + 9
    if word not in wanted:
        continue
    entry = content[offset:offset + size].decode()
    senses = [
        plain(re.split(r"<b>\s*2\.", sense)[0]).removeprefix("1.").strip().split(";")[0].strip()
        for sense in re.findall(r'<span class="sn">(.*?)</span>', entry, re.S)
    ]
    ipa = re.search(r'<span class="ipa">(.*?)</span>', entry)
    if senses and senses[0] and word not in lookup:
        labels = re.findall(r'<span class="pos">(.*?)</span>', entry)
        lookup[word] = {"vi": senses[0], "ipa": plain(ipa[1]) if ipa else "",
                        "part_of_speech": " / ".join(dict.fromkeys(parts[label] for label in labels if label in parts))}

overrides = {}
if len(sys.argv) > 2:
    overrides = json.loads(Path(sys.argv[2]).read_text(encoding="utf-8-sig"))
lookup.update({word: {**lookup.get(word, {"ipa": "", "part_of_speech": ""}), "vi": meaning}
               for word, meaning in overrides.items()})
missing = sorted(wanted - lookup.keys() - curated.keys())
if missing:
    raise SystemExit("Missing meanings: " + ", ".join(missing))

rows = []
parts_overrides = {}
for label, words in {
    "Mạo từ": "a an the",
    "Liên từ": "and but nor or unless whereas whilst if because whether although",
    "Liên từ / giới từ": "as since than",
    "Giới từ": "of to in for with on at from into by among beside onto per toward upon versus via during without against",
    "Đại từ": "i you he she it we they me him us them anybody anyone anything everybody everyone everything herself himself itself myself ourselves themselves yourself something",
    "Từ hạn định / đại từ": "this that these those each any some all which what",
    "Động từ khuyết thiếu": "can could may might must ought shall should will would",
    "Trạng từ": "not else how",
    "Trạng từ / liên từ": "when where whenever",
    "Giới từ / liên từ": "until",
    "Thán từ": "hey",
    "Danh từ": "criteria smartphone whiteboard",
}.items():
    parts_overrides.update(dict.fromkeys(words.split(), label))

# Existing EnVi Speak sentences provide additional English context where available.
examples = {}
shadowing = json.loads((root / "data/shadowing_P7.json").read_text(encoding="utf-8"))
reading = json.loads((root / "data/reading_passages.json").read_text(encoding="utf-8"))
sentences = [line for entry in shadowing for line in entry["lines"]]
sentences += [
    sentence.strip() for passage in reading for paragraph in passage["paragraphs"]
    for sentence in re.split(r"(?<=[.!?])\s+", paragraph)
]
for sentence in sentences:
    if not 4 <= len(sentence.split()) <= 22:
        continue
    for word in re.findall(r"[a-z]+(?:['’-][a-z]+)*", sentence.casefold()):
        if word in wanted:
            examples.setdefault(word, sentence)

for index, (word, *_) in enumerate(ranked, 1):
    key = word.casefold()
    row = curated.get(key)
    part = parts_overrides.get(key) or lookup.get(key, {}).get("part_of_speech", "")
    if row:
        rows.append({**row, "part_of_speech": part})
    else:
        rows.append({"id": f"V-{index:04}", "en": word, **lookup[key],
                     "part_of_speech": part, "example_en": examples.get(key, ""), "example_vi": ""})

assert len(rows) == 3000 and len({row["id"] for row in rows}) == 3000
payload = json.dumps(rows, ensure_ascii=False, indent=2) + "\n"
for path in ("data/ngsl_vocab.json", "public/data/ngsl_vocab.json"):
    (root / path).write_bytes(payload.encode("utf-8"))
(root / "data/THICHHOC_ATTRIBUTION.txt").write_bytes(attribution)
print(f"{len(rows)} words, {len(curated)} with existing curated examples")
