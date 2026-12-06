"""Live-match baseline. Gate completeness; report, never hide, parity differences."""
import json
import math
import sys

def read(path):
    rows = {}
    ends = []
    for line in open(path, encoding="utf-8"):
        if line.startswith("LIVE_MATCH "):
            row = json.loads(line.split(" ", 1)[1])
            assert row["id"] not in rows, (path, row["id"])
            rows[row["id"]] = row
        elif line.startswith("LIVE_MATCH_END "):
            ends.append(json.loads(line.split(" ", 1)[1]))
    assert len(ends) == 1 and ends[0]["finished"] and ends[0]["pitches"] == len(rows), (path, ends, len(rows))
    assert ends[0]["contacts"] >= 2 and ends[0]["with_runners"] >= 1
    assert len({r["before"]["half"] for r in rows.values()}) == 2
    assert any(r["samples"] for r in rows.values())
    for row in rows.values():
        assert math.isfinite(row["pitch_ms"]) and row["pitch_ms"] > 0
        assert math.isfinite(row["elapsed"]) and row["elapsed"] >= 0
        assert bool(row["hit"]) == bool(row["samples"]), row["id"]
        for sample in row["samples"]:
            assert math.isfinite(sample["t"])
            assert all(math.isfinite(v) for v in sample["ball"]), row["id"]
    return rows, ends[0]

def canonical_event(value, after):
    value = str(value).lower()
    if value in ("miss", "strike", "take"):
        return "strikeout" if after["strikes"] == 0 else "strike"
    if value == "ball" and after["balls"] == 0:
        return "walk"
    return {"flyout":"out","groundout":"out","buntout":"out","forceout":"force_out","doubleplay":"double_play","sacrifice":"sac","sacrificefly":"sf"}.get(value,value)

def main(native_path, web_path):
    native, ne = read(native_path)
    web, we = read(web_path)
    common = sorted(native.keys() & web.keys(), key=lambda x: tuple(map(int,x.split(":"))))
    assert common and all(native[k]["input"] == web[k]["input"] for k in common)
    diffs = []
    samples = 0
    max_ball = 0.0
    max_runner = 0.0
    raw_contact_max = {k: 0.0 for k in ("kmh","launch","spray")}
    raw_contact_count = 0
    for key in common:
        n,w = native[key],web[key]
        stages = []
        if n["before"] != w["before"]:
            stages.append("input_state")
        if abs(n["pitch_ms"]-w["pitch_ms"]) > .01:
            stages.append("pitch_duration")
        if bool(n["hit"]) != bool(w["hit"]):
            stages.append("contact")
        elif n["hit"]:
            # Web stores rounded launch/exit/spray; allow its display quantization.
            if any(abs(n["hit"][k]-w["hit"][k]) > tol for k,tol in (("kmh",.51),("launch",.51),("spray",.51),("back",1.0),("side",1.0))):
                stages.append("contact_parameters")
            if "raw" in n["hit"] and "raw" in w["hit"]:
                raw_contact_count += 1
                for k in raw_contact_max:
                    raw_contact_max[k] = max(raw_contact_max[k], abs(n["hit"]["raw"][k]-w["hit"]["raw"][k]))
            field_diff = False
            runner_diff = False
            for a,b in zip(n["samples"],w["samples"]):
                if abs(a["t"]-b["t"]) > .018:
                    continue
                samples += 1
                ball = math.dist(a["ball"],b["ball"])
                max_ball = max(max_ball,ball)
                if ball > .25 or a["secured"] != b["secured"] or a["throwing"] != b["throwing"]:
                    field_diff = True
                for x,y in zip(a["runners"],b["runners"]):
                    if x is None or y is None:
                        continue
                    gap=abs(x-y)
                    max_runner=max(max_runner,gap)
                    runner_diff |= gap > .025
            if field_diff or abs(n["field"]["t"]-w["field"]["t"]) > .05:
                stages.append("field")
            if runner_diff:
                stages.append("running")
        if canonical_event(n["event"],n["after"]) != canonical_event(w["event"],w["after"]):
            stages.append("result")
        if n["after"] != w["after"]:
            stages.append("match_state")
        if abs(n["elapsed"]-w["elapsed"]) > .05:
            stages.append("resolution_tempo")
        if stages:
            diffs.append({"id":key,"stages":stages,"native_event":n["event"],"web_event":w["event"],"native_after":n["after"],"web_after":w["after"]})
    print("LIVE_MATCH_BASELINE "+json.dumps({"native":ne,"web":we,"common_pitches":len(common),"unpaired_native":len(native.keys()-web.keys()),"unpaired_web":len(web.keys()-native.keys()),"different_pitches":len(diffs),"paired_samples":samples,"max_ball_delta_m":max_ball,"max_runner_delta_bases":max_runner,"raw_contact_count":raw_contact_count,"raw_contact_max":raw_contact_max,"first_difference":diffs[0] if diffs else None},ensure_ascii=False))
    for diff in diffs:
        print("LIVE_MATCH_DIFF "+json.dumps(diff,ensure_ascii=False))
    print("LIVE_MATCH_DIAGNOSTIC_COMPLETE (not a physical parity pass)")

if __name__ == "__main__":
    main(*sys.argv[1:])
