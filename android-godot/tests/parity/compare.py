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
        "Matched canvas dimensions and specified conditions; different existing kits and poses are retained.",
        "The native build uses generated Web venue geometry if present; compare source_geometry and lighting_effective in metadata.",
        "No automated aesthetic score: inspect the paired images.","",
        "| Case | Web / Android head width (batter) | Web / Android head height (batter) | Web / Android head center Y (batter) |",
        "|---|---:|---:|---:|"]
thumbs=[]
for c in spec["cases"]:
    k=c["id"]
    w,n=(data[e][k] for e in ("web","native"))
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
    wb,nb=w["batter"],n["batter"]
    report.append(f'| {k} | {wb["head_size"][0]:.3f} / {nb["head_size"][0]:.3f} | {wb["head_size"][1]:.3f} / {nb["head_size"][1]:.3f} | {wb["head_center"][1]:.3f} / {nb["head_center"][1]:.3f} |')
sheet=Image.new("RGB",(3*520,((len(thumbs)+2)//3)*580),"#152339")
for i,im in enumerate(thumbs):
    sheet.paste(im,((i%3)*520,(i//3)*580))
sheet.save(root/"contactsheet.png")
(root/"comparison.md").write_text("\n".join(report)+"\n",encoding="utf-8")
print(f"Paired {len(thumbs)} real renderer comparisons.")
