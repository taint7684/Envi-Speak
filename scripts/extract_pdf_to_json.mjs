import { spawnSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const sourceFile = "docs/references/1000 Cụm từ thông dụng.pdf";
const outputDir = new URL("../public/data/", import.meta.url);
const approvedBatch = new URL("batch1_from_pdf.json", outputDir);
const batchSize = 100;
const approvedCount = 20;

// This PDF marks Vietnamese in black and English in blue. Reading the
// spans preserves that distinction even when a line contains only ASCII.
const extractPairs = String.raw`
import json
import re
import sys

try:
    import pymupdf
except ImportError:
    raise SystemExit("Thiếu PyMuPDF. Cài bằng: python -m pip install pymupdf")


def pairs_from_pdf(filename):
    section = ""
    pairs = []
    with pymupdf.open(filename) as document:
        for page in list(document)[2:]:
            page_number = page.number + 1
            line_number = 0
            page_start = len(pairs)
            for block in page.get_text("dict")["blocks"]:
                vietnamese, english = [], []
                english_line = None
                for line in block.get("lines", []):
                    spans = [span for span in line["spans"] if span["text"].strip()]
                    if not spans:
                        continue
                    line_number += 1
                    value = "".join(span["text"] for span in line["spans"]).strip()
                    location = f"trang {page_number}, dòng {line_number}"
                    if re.match(r"^([IVX]+)\.\s", value) and all(
                        span["font"] == "TimesNewRomanPS-BoldMT" for span in spans
                    ):
                        if vietnamese or english:
                            raise ValueError(f"Tiêu đề chen giữa một cặp tại {location}")
                        section = value
                        continue
                    if value.startswith(("1000 CỤM TỪ", "TÀI LIỆU SƯU TẦM", "TRANG ")):
                        continue
                    colors = {span["color"] for span in spans}
                    if colors == {0}:
                        if english:
                            pairs.append(make_pair(vietnamese, english, page_number, english_line, section))
                            vietnamese, english = [], []
                        vietnamese.append(value)
                    elif colors == {255} and vietnamese:
                        if not english:
                            english_line = line_number
                        english.append(value)
                    else:
                        raise ValueError(f"Không xác định được cặp Anh–Việt tại {location}")
                if vietnamese or english:
                    pairs.append(make_pair(vietnamese, english, page_number, english_line, section))
            if len(pairs) == page_start:
                raise ValueError(f"Không tìm thấy cặp Anh–Việt tại trang {page_number}")
    return pairs


def make_pair(vietnamese, english, page, line, section):
    if not vietnamese or not english or not section:
        raise ValueError(f"Cặp Anh–Việt không đầy đủ tại trang {page}")
    return {
        "en": " ".join(english),
        "vi_hint": " ".join(vietnamese),
        "source": {"file": sys.argv[1], "page": page, "line": line, "section": section},
    }


print(json.dumps(pairs_from_pdf(sys.argv[1])))
`;

function readPdf() {
  const python = process.env.ENVI_PYTHON || "python";
  const result = spawnSync(python, ["-X", "utf8", "-c", extractPairs, sourceFile], {
    cwd: root,
    encoding: "utf8",
    maxBuffer: 4 * 1024 * 1024,
    windowsHide: true,
  });
  if (result.error) {
    throw new Error(`Không chạy được Python (${python}): ${result.error.message}`);
  }
  if (result.status !== 0) {
    throw new Error(result.stderr.trim() || "Trích xuất PDF thất bại.");
  }
  return JSON.parse(result.stdout);
}

async function main() {
  const approved = JSON.parse(await readFile(approvedBatch, "utf8"));
  const pairs = readPdf();
  if (approved.length !== approvedCount || pairs.length <= approvedCount) {
    throw new Error("Kiểm tra lại số mục PDF và Batch 1 trước khi xuất.");
  }
  for (const [index, pair] of approved.entries()) {
    if (pair.en !== pairs[index].en || pair.vi_hint !== pairs[index].vi_hint) {
      throw new Error(`Cặp số ${index + 1} không khớp Batch 1 đã duyệt. Dừng xuất.`);
    }
  }

  const remaining = pairs.slice(approvedCount);
  const pending = [];
  for (let offset = 0; offset < remaining.length; offset += batchSize) {
    const name = `batch${offset / batchSize + 2}_from_pdf.json`;
    const url = new URL(name, outputDir);
    const rows = remaining.slice(offset, offset + batchSize).map((pair, index) => ({
      id: `S-${String(approvedCount + offset + index + 1).padStart(4, "0")}`,
      ...pair,
      review_status: "draft",
    }));
    const content = `${JSON.stringify(rows, null, 2)}\n`;
    const existing = await readFile(url, "utf8").catch((error) => {
      if (error.code === "ENOENT") return null;
      throw error;
    });
    if (existing?.replaceAll("\r\n", "\n") === content) {
      console.log(`Giữ public/data/${name} (${rows.length} mục)`);
    } else if (existing !== null) {
      throw new Error(`public/data/${name} đã có nội dung khác. Dừng xuất để giữ dữ liệu hiện có.`);
    } else {
      pending.push({ name, url, content, count: rows.length });
    }
  }

  await mkdir(outputDir, { recursive: true });
  for (const { name, url, content, count } of pending) {
    await writeFile(url, content, { encoding: "utf8", flag: "wx" });
    console.log(`Đã tạo public/data/${name} (${count} mục)`);
  }
  console.log(`PDF: ${pairs.length} cặp. Batch 1: ${approvedCount}. Các lô tiếp theo: ${remaining.length}.`);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
