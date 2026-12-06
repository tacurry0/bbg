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
        # Godot Android export stores source-path remap metadata plus compiled
        # scene/texture data; imported source GLB itself need not be present.
        key = prefix + rel
        if key in names:
            require(z.getinfo(key).file_size > 0, "Empty resource: " + rel)
            return
        remap = key + ".remap"
        require(remap in names, "Missing resource remap: " + rel)
        import re
        text = z.read(remap).decode("utf-8")
        paths = re.findall(r'path(?:\.[^=\s]+)?\s*=\s*"res://([^"]+)"', text)
        require(paths and all("assets/"+p in names and z.getinfo("assets/"+p).file_size > 0 for p in paths), "Missing remapped payload: " + rel)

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
