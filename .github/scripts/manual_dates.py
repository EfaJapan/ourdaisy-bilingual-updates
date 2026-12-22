"""制作マニュアルとスタートガイドの版が変わった日を manual_dates.json に記録する。

releases.json（GAS が書き込む）にはこの2つの更新日がないため、版が前回と
違うときだけ、releases.json の日付をその版の更新日として書きとめる。
"""
import json
import re
from pathlib import Path

OUT = Path("manual_dates.json")

releases = json.loads(Path("releases.json").read_text(encoding="utf-8"))
prod = releases["manuals"]["prod"]
guide = re.search(r"_v(\d+)_(\d+)", (prod.get("start_guide") or {}).get("filename") or "")
versions = {
    "manual": prod.get("version"),
    "start_guide": f"{guide[1]}.{guide[2]}" if guide else None,
}

dates = json.loads(OUT.read_text(encoding="utf-8")) if OUT.exists() else {}
for key, version in versions.items():
    if version and dates.get(key, {}).get("version") != version:
        dates[key] = {"version": version, "updated": releases["updated"][:10]}

OUT.write_text(json.dumps(dates, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
