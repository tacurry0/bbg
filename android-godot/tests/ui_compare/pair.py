from pathlib import Path
from PIL import Image, ImageDraw
import json,sys
web,native,out=map(Path,sys.argv[1:])
out.mkdir(parents=True,exist_ok=True)
records=json.loads((web/"metadata.json").read_text())["cases"]
names=[r["name"] for r in records if r["ok"]]
if len(names)!=16: raise RuntimeError("Web UI capture incomplete")
sheet=Image.new("RGB",(5*244,((len(names)+4)//5)*2*520),"#e9eff5")
draw=ImageDraw.Draw(sheet)
for i,name in enumerate(names):
    for j,(label,folder) in enumerate((("WEB",web),("ANDROID",native))):
        im=Image.open(folder/(name+".png")).convert("RGB")
        if im.size!=(720,1472): raise RuntimeError(f"{label}/{name}: expected 720x1472, got {im.size}")
        im.thumbnail((238,488))
        x=(i%5)*244; y=(i//5*2+j)*520
        draw.text((x+4,y+4),label+" / "+name,fill="#132b45")
        sheet.paste(im,(x+(244-im.width)//2,y+24))
sheet.save(out/"ui-contactsheet.png")
for name in ["match-setup","match-setup-pitcher","normal-match-batting","normal-match-pitching","aligned-match-setup","aligned-match-batting","aligned-match-pitching"]:
    pair=Image.new("RGB",(1440,1512),"#132b45")
    title=ImageDraw.Draw(pair)
    for i,(label,folder) in enumerate((("WEB v323",web),("ANDROID",native))):
        title.text((i*720+14,14),label+" / "+name,fill="white")
        pair.paste(Image.open(folder/(name+".png")).convert("RGB"),(i*720,40))
    pair.save(out/(name+"-full.png"))
(out/"README.txt").write_text("Actual Web v323 full application (including gameplay HUD) and native GL, both 720x1472. Seven full-size pairs, including three aligned imported-club / source-stadium captures. Legacy pairs have different rosters and parks; aligned pairs pin own/opponent, park, lighting and first half, but exact player conditions, phase and renderer can still differ. Geometry and fixture metadata are provided; these are NOT proof of pixel equality or device acceptance. Review full-size pairs before milestone.\n")
