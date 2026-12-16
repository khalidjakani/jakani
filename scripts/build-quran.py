#!/usr/bin/env python3
"""Builds public/quran/quran.json (Warsh 'an Nafi, plain script) from the source dataset.

Source: fawazahmed0/quran-api, edition `ara-quranwarsh` (riwayat Warsh 'an Nafi').
The Quran text itself is the religious scripture (public domain).
Annotation marks are stripped to produce the plain (non-Uthmani) printed look;
the Warsh rasm (word shapes and pronunciation marks of the Maghrebi mushaf) is kept.
"""
import json
import re
import sys
import os

src_path = sys.argv[1] if len(sys.argv) > 1 else "/tmp/qdata/warsh.json"
out_path = sys.argv[2] if len(sys.argv) > 2 else "public/quran/quran.json"

# strip Quranic annotation signs (small marks, waqf signs, Warsh stop marks)
# keep: letters + regular harakat (064B-0652) + superscript alef (0670) + hamza/maddah marks
STRIP = re.compile(
    "[\u06D6-\u06ED"   # Quranic annotation signs (incl. U+06EC Warsh marks)
    "\u08D3-\u08FF"    # Arabic Extended-A marks
    "\u06E0-\u06E4"
    "\u0653\u0655"     # maddah / hamza above variants
    "]"
)

data = json.load(open(src_path))
rows = data["quran"] if isinstance(data, dict) else data

grouped = {}
for row in rows:
    ch = row["chapter"]
    vs = row["verse"]
    text = STRIP.sub("", row["text"])
    text = re.sub(r"[ \t]+", " ", text).strip()
    grouped.setdefault(ch, {})[vs] = text

out = {}
for ch in sorted(grouped):
    ayahs = grouped[ch]
    out[str(ch)] = [ayahs[i] for i in sorted(ayahs)]

total = sum(len(v) for v in out.values())
assert len(out) == 114, f"expected 114 surahs, got {len(out)}"

os.makedirs(os.path.dirname(out_path), exist_ok=True)
with open(out_path, "w", encoding="utf-8") as f:
    json.dump(out, f, ensure_ascii=False, separators=(",", ":"))

print(f"surahs: {len(out)}, ayahs: {total}")
print(f"size: {os.path.getsize(out_path)} bytes")
print("first ayah:", out["1"][0])
print("baqarah:", len(out["2"]), "tawbah:", len(out["9"]))
print("last ayah:", out["114"][-1])
