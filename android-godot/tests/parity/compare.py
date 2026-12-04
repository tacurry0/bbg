"""Pair actual renderer captures; no image-based scoring or invented missing images."""
import json
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageOps, ImageStat

root=Path(sys.argv[1])
spec=json.loads(Path(__file__).with_name("cases.json").read_text(encoding="utf-8"))
data={}
for engine in ("web","native"):
    m=json.loads((root/engine/"metadata.json").read_text(encoding="utf-8"))
    data[engine]={r["id"]:r for r in m["cases"]}
    if set(data[engine])!={c["id"] for c in spec["cases"]}:
        raise RuntimeError(f"{engine}: incomplete case set")
pairs=root/"pairs"
pairs.mkdir(exist_ok=True)
report=["# 1-01 actual renderer comparison","",
        "Matched dimensions, selected players and resolved Web uniform colors on the human rig; mascot cases separately verify the actual active sculpt. Native lettering, pose and shading still differ.",
        "The native build uses generated Web venue geometry if present; compare source_geometry and lighting_effective in metadata.",
        "No automated aesthetic score: inspect the paired images.","",
        "| Case | Web / Android head width (batter) | Web / Android head height (batter) | Web / Android world Y | Web / Android screen X | Native head fits |",
        "|---|---:|---:|---:|---:|---|"]
thumbs=[]
# Fixed patches in three matched play views. These are diagnostic RGB
# medians, not an automatic aesthetic score or pixel-perfect requirement.
patches={"grass":(.52,.55,.70,.62),"dirt":(.30,.87,.47,.94)}
patch_cases={"01-intercontinental-night-bat-r","04-intercontinental-day-bat-r","05-tokyo-dome-night-bat-r"}
patch_rows=[]
mascot_rows=[]
for c in spec["cases"]:
    k=c["id"]
    w,n=(data[e][k] for e in ("web","native"))
    for role in ("batter","pitcher"):
        wb,nb=w[role],n[role]
        for field in ("kit","materials"):
            if wb.get(field)!=nb.get(field) or not wb.get(field):
                raise RuntimeError(f"{k}: {role} {field} differs: {wb.get(field)} / {nb.get(field)}")
        if not nb.get("jersey_texture") or not nb.get("pants_texture"):
            raise RuntimeError(f"{k}: {role} missing native texture")
    kind=c.get("mascot","normal")
    if w.get("mascot")!=kind or n.get("mascot")!=kind:
        raise RuntimeError(f"{k}: mascot not active on both renderers")
    if kind!="normal":
        wb,nb=w.get("mascot_bounds"),n.get("mascot_bounds")
        if not wb or not nb or min(w.get("mascot_meshes",0),n.get("mascot_meshes",0))<2:
            raise RuntimeError(f"{k}: actual mascot geometry missing")
        mascot_rows.append(f"| {kind} | {wb[0]:.3f} / {nb[0]:.3f} | {wb[1]:.3f} / {nb[1]:.3f} | {w['mascot_uv'][0]:.3f} / {n['mascot_uv'][0]:.3f} |")
    if w.get("park")!=c["web_park"] or n.get("park")!=c["native_park"] or not n.get("source_geometry"):
        raise RuntimeError(f"{k}: venue mismatch")
    imgs=[]
    for e in ("web","native"):
        im=Image.open(root/e/(k+".png")).convert("RGB")
        if im.size!=(c["width"],c["height"]) or max(ImageStat.Stat(im).stddev)<8:
            raise RuntimeError(f"{e} {k}: invalid dimensions or blank render")
        imgs.append(im)
    pair=Image.new("RGB",(2*c["width"],c["height"]+48),"#152339")
    draw=ImageDraw.Draw(pair)
    draw.text((12,14),"WEB v323 | "+k,fill="white")
    draw.text((c["width"]+12,14),"ANDROID | "+k,fill="white")
    for i,im in enumerate(imgs):
        pair.paste(im,(i*c["width"],48))
    pair.save(pairs/(k+".png"))
    thumbs.append(ImageOps.contain(pair,(510,560)))
    if k in patch_cases:
        for name,(x1,y1,x2,y2) in patches.items():
            values=[]
            for im in imgs:
                crop=im.crop((int(x1*im.width),int(y1*im.height),int(x2*im.width),int(y2*im.height)))
                values.append(tuple(int(v) for v in ImageStat.Stat(crop).median))
            patch_rows.append(f"| {k} | {name} | {values[0]} | {values[1]} |")
    wb,nb=w["batter"],n["batter"]
    fit=n.get("batter_head_in_frame")
    fit_label="yes" if fit is True else ("review" if fit is False else "n/a")
    report.append(f'| {k} | {wb["head_size"][0]:.3f} / {nb["head_size"][0]:.3f} | {wb["head_size"][1]:.3f} / {nb["head_size"][1]:.3f} | {wb["head_center"][1]:.3f} / {nb["head_center"][1]:.3f} | {wb["head_uv"][0]:.3f} / {nb["head_uv"][0]:.3f} | {fit_label} |')
sheet=Image.new("RGB",(3*520,((len(thumbs)+2)//3)*580),"#152339")
for i,im in enumerate(thumbs):
    sheet.paste(im,((i%3)*520,(i//3)*580))
sheet.save(root/"contactsheet.png")
report.extend(["","All paired cases require exact matching resolved kit and focal human rig colors, as well as nonempty native jersey and pants textures. The head table above describes the human rig, even when hidden for mascot cases.","","## Actual mascot sculpt dimensions (diagnostic only)","","| Mascot | World AABB width Web / Android | Height Web / Android | Screen center X Web / Android |","|---|---:|---:|---:|",*mascot_rows,"","## Fixed patch RGB medians (diagnostic only)","","| Case | Patch | Web | Android |","|---|---|---|---|",*patch_rows])
(root/"comparison.md").write_text("\n".join(report)+"\n",encoding="utf-8")
print(f"Paired {len(thumbs)} real renderer comparisons.")
