#!/usr/bin/env python3
"""Builds public/quran/uthmani.json (grouped by surah) from the source dataset.

Source: fawazahmed0/quran-api, edition `ara-quranuthmanihaf` (Uthmani, Hafs).
The Quran text itself is the religious scripture (public domain).
"""
import json
import sys

src_path = sys.argv[1] if len(sys.argv) > 1 else "/tmp/qdata/uthmani.json"
out_path = sys.argv[2] if len(sys.argv) > 2 else "public/quran/uthmani.json"

data = json.load(open(src_path))
rows = data["quran"] if isinstance(data, dict) else data

grouped = {}
for row in rows:
    ch = row["chapter"]
    vs = row["verse"]
    d = grouped.setdefault(ch, {})
    d[vs] = row["text"]

out = {}
for ch in sorted(grouped):
    ayahs = grouped[ch]
    out[str(ch)] = [ayahs[i] for i in sorted(ayahs)]

total = sum(len(v) for v in out.values())
assert total == 6236, f"expected 6236 ayahs, got {total}"
assert len(out) == 114, f"expected 114 surahs, got {len(out)}"

with open(out_path, "w", encoding="utf-8") as f:
    json.dump(out, f, ensure_ascii=False, separators=(",", ":"))

print(f"surahs: {len(out)}, ayahs: {total}")
import os
print(f"size: {os.path.getsize(out_path)} bytes")
print("first ayah:", out["1"][0])
print("last ayah:", out["114"][-1])
