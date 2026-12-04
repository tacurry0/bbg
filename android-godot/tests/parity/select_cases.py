"""Generate the manifest consumed by all three existing parity runners."""
import json
import sys
from pathlib import Path

here=Path(__file__).parent
scope,out=sys.argv[1:]
spec=json.loads((here/"cases.json").read_text(encoding="utf-8"))
extra=json.loads((here/"extended_cases.json").read_text(encoding="utf-8"))
if len(spec["cases"])!=9 or len(extra)!=18:
    raise RuntimeError("Unexpected core/extended case count")
if scope=="extended":
    spec["cases"]=extra
elif scope=="quick":
    wanted={"01-intercontinental-night-bat-r","07-intercontinental-tall-bat-l","08-intercontinental-model-batter","19-model-mochi"}
    spec["cases"]=[c for c in spec["cases"]+extra if c["id"] in wanted]
    if {c["id"] for c in spec["cases"]}!=wanted:
        raise RuntimeError("Incomplete focused case set")
elif scope!="core":
    raise ValueError("Unknown parity scope: "+scope)
Path(out).write_text(json.dumps(spec,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
print(scope, len(spec["cases"]), "cases")
