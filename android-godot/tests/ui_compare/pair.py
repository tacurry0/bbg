from pathlib import Path
from PIL import Image, ImageDraw
import json,sys
web,native,out=map(Path,sys.argv[1:])
out.mkdir(parents=True,exist_ok=True)
records=json.loads((web/"metadata.json").read_text())["cases"]
names=[r["name"] for r in records if r["ok"]]
if len(names)!=10: raise RuntimeError("Web UI capture incomplete")
sheet=Image.new("RGB",(5*244,4*520),"#e9eff5")
draw=ImageDraw.Draw(sheet)
for i,name in enumerate(names):
    for j,(label,folder) in enumerate((("WEB",web),("ANDROID",native))):
        im=Image.open(folder/(name+".png")).convert("RGB")
        im.thumbnail((238,488))
        x=(i%5)*244; y=(i//5*2+j)*520
        draw.text((x+4,y+4),label+" / "+name,fill="#132b45")
        sheet.paste(im,(x+(244-im.width)//2,y+24))
sheet.save(out/"ui-contactsheet.png")
(out/"README.txt").write_text("Actual Web v323 and native captures; same portrait ratio, different roster data and implementation state. Settings pair is Web full settings vs native controls subsection. Directory pairs use the first CPBL club and representative batter/pitcher; player order may differ. Visual assessment is manual, not pixel equality.\n")
