"""Inspect actual exported Android ZIP assets, not just build directory."""
import hashlib
import json
import pathlib
import sys
import zipfile

apk, generated = map(pathlib.Path, sys.argv[1:])
def require(condition, message):
    if not condition:
        raise RuntimeError(message)

def digest(data):
    return hashlib.sha256(data).hexdigest()

with zipfile.ZipFile(apk) as z:
    names = set(z.namelist())
    require(z.testzip() is None, "APK ZIP CRC failure")
    prefix = "assets/assets/generated/"
    def raw(rel):
        key = prefix + rel
        require(key in names, "Missing raw APK entry: " + key)
        data = z.read(key)
        require(data == (generated / rel).read_bytes(), "APK bytes differ: " + rel)
        return data

    def resource(rel):
        # Imported resources use .import, whereas converted resources may use
        # .remap. Resolve the actual exported sidecar, never accept a filename
        # search or an unrelated compiled payload as proof of inclusion.
        import re
        key = prefix + rel
        sidecars = [key + suffix for suffix in (".import", ".remap") if key + suffix in names]
        if not sidecars:
            require(key in names and z.getinfo(key).file_size > 0,
                    "Missing source and both import/remap sidecars: " + rel)
            print("Resource raw:", rel)
            return
        for sidecar in sidecars:
            text = z.read(sidecar).decode("utf-8")
            section = re.search(r"(?ms)^\[remap\]\s*\n(.*?)(?=^\[|\Z)", text)
            require(section is not None, "Missing remap section: " + sidecar)
            paths = re.findall(r'^path(?:\.[^=\s]+)?\s*=\s*"res://([^"]+)"', section.group(1), re.M)
            require(paths, "Missing remap paths: " + sidecar)
            for target in paths:
                require("assets/" + target in names and z.getinfo("assets/" + target).file_size > 0,
                        "Missing remapped payload: " + rel + " -> " + target)
            print("Resource", sidecar.rsplit(".", 1)[1] + ":", rel, "->", paths)

    base = json.loads(raw("roster_catalog.json"))
    derived = json.loads(raw("derived_roster_staging.json"))
    parks = json.loads(raw("special_park_staging.json"))
    require(len(base["clubs"]) == 34 and len(derived["clubs"]) == 8, "club count")
    require([c["engine_id"] for c in derived["clubs"]] == list(range(40,48)), "derived IDs")
    require(sum(len(rows) for c in derived["clubs"] for rows in c["roles"].values()) == 362, "derived members")
    require(len(parks["parks"]) == 8, "special park count")
    logos = 0
    for c in derived["clubs"]:
        logo = c["meta"].get("native_logo")
        if logo:
            resource(logo.removeprefix("res://assets/generated/"))
            logos += 1
    require(logos == 4, "custom logo count")
    kinds = ["momonga","mochi","mochi-lion","mie","yosi-rabbit","yosi-bear","yosi-cat","yosi-pig","yosi-dog","yosi-chick","mochi-helmet","mochi-lion-helmet","mie-helmet"]
    for kind in kinds:
        resource("mascots/"+kind+".glb")
    art_count = 0
    for park in parks["parks"]:
        require(len(park["radii"]) == 97 and len(park["heights"]) == 97 and len(park["boundary"]) == 361, "park samples")
        for decal in park["art"]["decals"]:
            filename = pathlib.PurePosixPath(decal["native_asset"]).name
            require(digest(raw("park_raw/"+filename+".bin")) == decal["sha256"], "art SHA256")
            art_count += 1
    require(art_count >= 8, "art count")
    # Exact manifest bytes comparison above includes all 16 kit descriptions.
    print("NIGHTBALL derived APK assets: PASS", "clubs=8 memberships=362 models=13 parks=8 logos=4", f"decals={art_count}")
    # Handcrafted assets are independent of the generated Web assets.
    # Check actual packaged resource remaps and exact raw metadata/licenses.
    generated = generated.parent / "handcrafted" / "parks"
    prefix = "assets/assets/handcrafted/parks/"
    handcrafted_hashes = {
        "standard_park.glb": "1740c8ecee53d0ca1bd5abbf55f4043bb7a26cd4825b2dfd8ba4e4e0bb2d831c",
        "standard_park_medium.glb": "27392e531a75ca408eb76feab2255192d3ba8a6de007151cab1606dda95acc5b",
        "standard_park_low.glb": "372390beb3895872764d660e5b0a8efb97210f111d0ddd33da8fc68494afeab0",
        "standard_park.json": "e297e47ef1221c389620a4abebc5e806dd0e435749f261d65819fc08268f8773",
        "ASSET_LICENSES.md": "782f60d1696a5a9899d4abd13b3b3905f561c34fbcc592384c9160bc323ded9b",
        "notices/Open-Sans-copyright.txt": "94d4b78643f99d7cfa872145b38da578299f401405ca5cba66a5c95bf13933b0",
        "notices/Apache-2.0.txt": "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30",
    }
    for rel, expected in handcrafted_hashes.items():
        require(digest((generated / rel).read_bytes()) == expected, "Original Standard Park SHA256 differs: " + rel)
        if rel.endswith(".glb"):
            resource(rel)
        else:
            raw(rel)
    print("NIGHTBALL handcrafted APK assets: PASS (3 LODs, exact metadata and license notices)")
