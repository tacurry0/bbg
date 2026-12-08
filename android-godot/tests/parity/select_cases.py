"""Generate the manifest consumed by all three existing parity runners."""
import json
import sys
from pathlib import Path

here=Path(__file__).parent
scope,out=sys.argv[1:]
spec=json.loads((here/"cases.json").read_text(encoding="utf-8"))
extra=json.loads((here/"extended_cases.json").read_text(encoding="utf-8"))
# Core keeps the 9 baseline cases and adds 10 measured mascot captures.
if len(spec["cases"])!=19 or len(extra)!=18:
    raise RuntimeError("Unexpected 19-case core / 18-case extended manifest")
if scope=="extended":
    spec["cases"]=extra
elif scope=="motion":
    base=spec["cases"][7]
    rows=[]
    for form in ("overhand","threequarter","sidearm","submarine"):
        for hand in ("R","L"):
            rows.append(dict(base,id=f"motion-pitch-{form}-{hand}",role="pitching",view="pitcher",pitch_form=form,pitch_hand=hand,motion_phase=1.0))
    for form in ("standard","open","closed","legkick","nostride","upright"):
        for hand in ("R","L"):
            rows.append(dict(base,id=f"motion-bat-{form}-{hand}",hand=hand,bat_form=form,motion_phase=0.75))
    spec["cases"]=rows
elif scope=="quick":
    wanted={"01-intercontinental-night-bat-r","07-intercontinental-tall-bat-l","08-intercontinental-model-batter","19-model-mochi"}
    spec["cases"]=[c for c in spec["cases"]+extra if c["id"] in wanted]
    if {c["id"] for c in spec["cases"]}!=wanted:
        raise RuntimeError("Incomplete focused case set")
elif scope!="core":
    raise ValueError("Unknown parity scope: "+scope)
Path(out).write_text(json.dumps(spec,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
print(scope, len(spec["cases"]), "cases")
