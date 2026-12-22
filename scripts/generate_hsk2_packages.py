#!/usr/bin/env python3
"""Build the five official HSK 2 simulation data files from their answer keys.

The question pages are rendered from the supplied official PDFs into
``assets/hsk2/``.  Each record points to the matching page, so no question
text, image, or answer choice is invented by this importer.
"""
from __future__ import annotations

import json
import re
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
CATALOG_PATH = ROOT / "data/exam-catalog.js"
EXAMS_DIR = ROOT / "data/exams"

PACKAGE_KEYS = {
    "H21329": {
        "listening_1": "√√×√×√×√××",
        "listening_2": "ABFCEADBEC",
        "listening_3": "CBAABCBCBA",
        "listening_4": "CCBAA",
        "reading_1": "AFECB",
        "reading_2": "ABFCD",
        "reading_3": "×√×√×",
        "reading_4": "DCFABEADCB",
    },
    "H21330": {
        "listening_1": "√√×√××√×√×",
        "listening_2": "FACBEADCEB",
        "listening_3": "ACBBCBBACA",
        "listening_4": "CABCA",
        "reading_1": "CAEFB",
        "reading_2": "FABDC",
        "reading_3": "×√××√",
        "reading_4": "DABFCACDBE",
    },
    "H21331": {
        "listening_1": "××√√×××√√√",
        "listening_2": "CBEAFDBACE",
        "listening_3": "BCBBAABCAC",
        "listening_4": "CCABA",
        "reading_1": "ABECF",
        "reading_2": "BCDFA",
        "reading_3": "×√×√×",
        "reading_4": "DCBAFDBEAC",
    },
    "H21332": {
        "listening_1": "√××√××√√×√",
        "listening_2": "FEBCABE CDA".replace(" ", ""),
        "listening_3": "ACAABABBBC",
        "listening_4": "CCBAC",
        "reading_1": "BAFCE",
        "reading_2": "CADBF",
        "reading_3": "×√√√×",
        "reading_4": "ADCBFBAD EC".replace(" ", ""),
    },
    "H21334": {
        "listening_1": "××√×√√√××√",
        "listening_2": "BCFAEEABDC",
        "listening_3": "ACBCAABCBA",
        "listening_4": "BCABC",
        "reading_1": "CEFBA",
        "reading_2": "DCAFB",
        "reading_3": "×√×√×",
        "reading_4": "CABFDCBDEA",
    },
}

PARTS = {
    "listening_1": "第一部分 · Bagian 1",
    "listening_2": "第二部分 · Bagian 2",
    "listening_3": "第三部分 · Bagian 3",
    "listening_4": "第四部分 · Bagian 4",
    "reading_1": "第一部分 · Bagian 1",
    "reading_2": "第二部分 · Bagian 2",
    "reading_3": "第三部分 · Bagian 3",
    "reading_4": "第四部分 · Bagian 4",
}


def image_for(number: int) -> str:
    """Return the PDF page that visibly contains the given question."""
    if 1 <= number <= 5:
        return "02"
    if 6 <= number <= 10:
        return "03"
    if 11 <= number <= 15:
        return "04"
    if 16 <= number <= 20:
        return "05"
    if 21 <= number <= 30:
        return "06"
    if 31 <= number <= 35:
        return "07"
    if 36 <= number <= 40:
        return "09"
    if 41 <= number <= 45:
        return "10"
    if 46 <= number <= 48:
        return "11"
    if 49 <= number <= 50:
        return "12"
    if 51 <= number <= 55:
        return "13"
    return "14"


def spec_for(number: int) -> tuple[str, str, list[str], list[str], str]:
    """Section, key group, buttons, labels, and concise user instruction."""
    if number <= 10:
        return (
            "listening", "listening_1", ["Sesuai gambar", "Tidak sesuai gambar"], ["√", "×"],
            "Putar rekaman dari awal. Cocokkan isi rekaman dengan gambar pada lembar asli, lalu pilih √ atau ×.",
        )
    if number <= 20:
        return (
            "listening", "listening_2", [f"Gambar {x}" for x in "ABCDEF"], list("ABCDEF"),
            "Putar rekaman dari awal, lalu pilih gambar A–F yang sesuai pada lembar asli.",
        )
    if number <= 30:
        return (
            "listening", "listening_3", [f"Pilihan {x}" for x in "ABC"], list("ABC"),
            "Dengarkan dialog, baca pilihan pada lembar asli, lalu pilih A, B, atau C.",
        )
    if number <= 35:
        return (
            "listening", "listening_4", [f"Pilihan {x}" for x in "ABC"], list("ABC"),
            "Dengarkan dialog, baca pilihan pada lembar asli, lalu pilih A, B, atau C.",
        )
    if number <= 40:
        return (
            "reading", "reading_1", [f"Gambar {x}" for x in "ABCDEF"], list("ABCDEF"),
            "Baca kalimat pada lembar asli, lalu pilih gambar A–F yang sesuai.",
        )
    if number <= 45:
        return (
            "reading", "reading_2", [f"Kata {x}" for x in "ABCDEF"], list("ABCDEF"),
            "Baca soal pada lembar asli, lalu pilih kata A–F yang tepat.",
        )
    if number <= 50:
        return (
            "reading", "reading_3", ["Benar", "Salah"], ["√", "×"],
            "Baca pernyataan pada lembar asli, lalu pilih √ untuk benar atau × untuk salah.",
        )
    return (
        "reading", "reading_4", [f"Kalimat {x}" for x in "ABCDEF"], list("ABCDEF"),
        "Baca pertanyaan pada lembar asli, lalu pilih jawaban A–F yang tepat.",
    )


def build_package(code: str, keys: dict[str, str]) -> dict:
    questions = []
    counters = {name: 0 for name in keys}
    for number in range(1, 61):
        section, key_group, options, labels, prompt = spec_for(number)
        answer_label = keys[key_group][counters[key_group]]
        counters[key_group] += 1
        questions.append({
            "number": number,
            "section": section,
            "part": PARTS[key_group],
            "type": "choice",
            "prompt": prompt,
            "image": f"assets/hsk2/{code}-page-{image_for(number)}.png",
            "imageAlt": f"Halaman soal resmi {code}, nomor {number}",
            "options": options,
            "optionLabels": labels,
            "answer": labels.index(answer_label),
            "answerLabel": answer_label,
        })
    assert all(counters[name] == len(values) for name, values in keys.items())
    return {
        "code": code,
        "level": "HSK2",
        "title": f"HSK 2 二级 · {code}",
        "audioFile": f"{code}.mp3",
        "audioPath": f"audio/{code}.mp3",
        "pdfFile": f"mock-test-HSK2-{code}-exam.pdf",
        "pdfPath": f"pdf/mock-test-HSK2-{code}-exam.pdf",
        "answerFile": f"mock-test-HSK2-{code}-answer.pdf",
        "answerPath": f"pdf/mock-test-HSK2-{code}-answer.pdf",
        "sourceNote": "Soal ditampilkan dari halaman PDF resmi yang disediakan. Ketuk gambar untuk memperbesar.",
        "durationHint": "±55 menit · 35 soal Menyimak + 25 soal Membaca",
        "questions": questions,
    }


def catalog_entry(code: str) -> dict:
    return {
        "code": code,
        "title": f"HSK 2 二级 · {code}",
        "audioFile": f"{code}.mp3",
        "pdfFile": f"mock-test-HSK2-{code}-exam.pdf",
        "answerFile": f"mock-test-HSK2-{code}-answer.pdf",
        "level": "HSK2",
        "audioPath": f"audio/{code}.mp3",
        "pdfPath": f"pdf/mock-test-HSK2-{code}-exam.pdf",
        "answerPath": f"pdf/mock-test-HSK2-{code}-answer.pdf",
        "audioMode": "local",
        "audioAvailability": "lokal",
        "durationHint": "±55 menit · 35 soal Menyimak + 25 soal Membaca",
        "sectionStats": {
            "listening": {"count": 35, "min": 1, "max": 35, "parts": [PARTS[f"listening_{n}"] for n in range(1, 5)]},
            "reading": {"count": 25, "min": 36, "max": 60, "parts": [PARTS[f"reading_{n}"] for n in range(1, 5)]},
            "writing": {"count": 0, "min": "-", "max": "-", "parts": []},
        },
        "dataFile": f"data/exams/{code}.js",
    }


def read_catalog() -> dict:
    text = CATALOG_PATH.read_text(encoding="utf-8")
    match = re.search(r"=(\{.*\});\s*$", text, re.S)
    if not match:
        raise ValueError("Format data/exam-catalog.js tidak valid")
    return json.loads(match.group(1))


def main() -> None:
    EXAMS_DIR.mkdir(parents=True, exist_ok=True)
    for code, keys in PACKAGE_KEYS.items():
        package = build_package(code, keys)
        target = EXAMS_DIR / f"{code}.js"
        target.write_text(
            "window.TSINGSHAN_EXAM_PACKAGES=window.TSINGSHAN_EXAM_PACKAGES||{};"
            f"window.TSINGSHAN_EXAM_PACKAGES[{json.dumps(code)}]="
            f"{json.dumps(package, ensure_ascii=False, separators=(',', ':'))};\n",
            encoding="utf-8",
        )
    catalog = read_catalog()
    old = [item for item in catalog.get("packages", []) if item.get("code") not in PACKAGE_KEYS]
    catalog["version"] = "11.0.0-hsk2-simulations-guide"
    catalog["packages"] = [catalog_entry(code) for code in PACKAGE_KEYS] + old
    CATALOG_PATH.write_text(
        "window.TSINGSHAN_EXAM_CATALOG="
        + json.dumps(catalog, ensure_ascii=False, separators=(",", ":"))
        + ";\n",
        encoding="utf-8",
    )
    print(f"Generated {len(PACKAGE_KEYS)} HSK 2 package files and updated the catalog.")


if __name__ == "__main__":
    main()
