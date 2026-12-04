"""Consolidate the stage-1 milestone archives; never auto-accept visual quality.

Usage:
  python3 android-godot/docs/device-check/review_milestone.py \
    --core core.zip --extended extended.zip --previews previews.zip \
    --apk android.zip --commit <implementation SHA> > review.md
Use artifacts from the same successful Actions runs, not mixed versions.
Only Python standard library; no render or rebuild.
"""
import argparse
import json
import struct
from pathlib import Path, PurePosixPath
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[2]
PARITY = ROOT / "tests" / "parity"


def unique_member(archive, suffix):
    parts = PurePosixPath(suffix).parts
    matches = [n for n in archive.namelist()
               if PurePosixPath(n).parts[-len(parts):] == parts]
    if len(matches) != 1:
        raise ValueError(f"{archive.filename}: expected one {suffix}, got {matches}")
    return matches[0]


def read_json(archive, suffix):
    return json.loads(archive.read(unique_member(archive, suffix)))


def check_png(archive, suffix, expected=None):
    path = unique_member(archive, suffix)
    with archive.open(path) as handle:
        header = handle.read(24)
    if len(header) != 24 or header[:8] != b"\x89PNG\r\n\x1a\n" or header[12:16] != b"IHDR":
        raise ValueError(f"Invalid PNG header: {path}")
    size = struct.unpack(">II", header[16:24])
    if min(size) <= 0 or (expected and size != expected):
        raise ValueError(f"{path}: expected {expected}, got {size}")
    return size


def parity_report(path, cases, web_commit, native_commit):
    with ZipFile(path) as archive:
        rows = {}
        for engine, commit in (("web", web_commit), ("native", native_commit)):
            metadata = read_json(archive, f"{engine}/metadata.json")
            if metadata.get("commit") != commit:
                raise ValueError(f"{engine} provenance mismatch: {metadata.get('commit')}")
            records = metadata["cases"]
            ids = {r["id"] for r in records}
            if len(ids) != len(records) or ids != {c["id"] for c in cases}:
                raise ValueError(f"{engine}: incomplete or duplicate cases")
            rows[engine] = {r["id"]: r for r in records}
        unique_member(archive, "contactsheet.png")
        unique_member(archive, "comparison.md")
        for case in cases:
            key = case["id"]
            expected = (case["width"], case["height"])
            for engine in rows:
                check_png(archive, f"{engine}/{key}.png", expected)
            web, native = (rows[engine][key] for engine in ("web", "native"))
            if web.get("park") != case["web_park"] or native.get("park") != case["native_park"] or not native.get("source_geometry"):
                raise ValueError(f"{key}: venue mismatch")
            kind = case.get("mascot", "normal")
            if web.get("mascot") != kind or native.get("mascot") != kind:
                raise ValueError(f"{key}: active mascot mismatch")
            for role in ("batter", "pitcher"):
                for field in ("kit", "materials"):
                    if not web[role].get(field) or web[role][field] != native[role].get(field):
                        raise ValueError(f"{key}: {role} {field} mismatch")
                if not all(native[role].get(k) for k in ("jersey_texture", "pants_texture")):
                    raise ValueError(f"{key}: missing texture")
            fit = native.get("batter_head_in_frame")
            if kind == "normal":
                a, b = web["batter"], native["batter"]
                detail = f"head X {a['head_uv'][0]:.3f} / {b['head_uv'][0]:.3f}"
            else:
                if min(web.get("mascot_meshes", 0), native.get("mascot_meshes", 0)) < 2:
                    raise ValueError(f"{key}: mascot mesh missing")
                a, b = web["mascot_bounds"], native["mascot_bounds"]
                detail = f"width {a[0]:.3f} / {b[0]:.3f}; height {a[1]:.3f} / {b[1]:.3f}"
            status = "要目視" if fit is False else ("余白判定内" if fit is True else "目視対象")
            print(f"| {key} | {detail} | {status} |")


def preview_report(path, extended):
    with ZipFile(path) as archive:
        data = read_json(archive, "render-stats.json")
        cases = data["cases"]
        rows = {r["file"]: r for r in cases}
        if len(rows) != len(cases):
            raise ValueError("Duplicate preview records")
        required = ["stage1-intercontinental-cloudy.png", "stage1-intercontinental-rain.png",
                    "stage1-tokyo-day.png"]
        required += [f"stage1-quality-{q}-{park}.png" for q in range(3) for park in ("open", "dome")]
        required += [f"stage1-park-{c['web_park']}.png" for c in extended if c.get("mascot") is None]
        for filename in required:
            check_png(archive, filename)
            if filename not in rows:
                raise ValueError(f"Missing preview statistics: {filename}")
        print("\n## 画質別描画統計（PC、実機FPSではない）\n")
        print("| 球場 | 画質 | Draw calls | Primitives | 観客三角形 |")
        print("|---|---:|---:|---:|---:|")
        for park in ("open", "dome"):
            for q in range(3):
                row = rows[f"stage1-quality-{q}-{park}.png"]
                crowd = row["crowd_geometry"]
                budget = crowd["bodies"] * (12 if q == 0 else 24)
                if crowd["triangles"] != budget or crowd["heads"] != (crowd["bodies"] if q else 0):
                    raise ValueError(f"Unexpected crowd geometry: {park}/{q}")
                print(f"| {park} | {q} | {row['draw_calls']} | {row['primitives']} | {crowd['triangles']} |")
        print(f"\n必須プレビュー{len(required)}枚のPNGヘッダーと描画統計の存在を確認。全画像の目視は別途必要。")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("core", "extended", "previews", "apk"):
        parser.add_argument("--" + name, type=Path, required=True)
    parser.add_argument("--commit", required=True)
    args = parser.parse_args()
    core = json.loads((PARITY / "cases.json").read_text(encoding="utf-8"))
    extended = json.loads((PARITY / "extended_cases.json").read_text(encoding="utf-8"))
    if len(core["cases"]) != 9 or len(extended) != 18:
        raise ValueError("Expected 9 core and 18 extended cases")
    print("# 工程1 節目アーティファクト確認")
    print(f"\nAndroid: `{args.commit}` / Web: `{core['web_commit']}`")
    print("\n| ケース | Web / Android 計測 | 判定メモ |\n|---|---|---|")
    parity_report(args.core, core["cases"], core["web_commit"], args.commit)
    parity_report(args.extended, extended, core["web_commit"], args.commit)
    preview_report(args.previews, extended)
    with ZipFile(args.apk) as archive:
        name = unique_member(archive, "NIGHTBALL-2.0-dev.apk")
        if archive.getinfo(name).file_size <= 0:
            raise ValueError("Empty APK")
        print(f"\nAPK: {name} ({archive.getinfo(name).file_size:,} bytes)")
    print("\n**構造・計測チェック完了。** APK署名/版はActionsログ、画像品質は目視、Android性能は実機で確認する。工程完了の自動認定はしない。")


if __name__ == "__main__":
    main()
