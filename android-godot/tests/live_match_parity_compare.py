"""Live-match baseline. Gate completeness; report, never hide, parity differences."""
import json
import math
import sys

def read(path):
    rows = {}
    ends = []
    parks = []
    for line in open(path, encoding="utf-8"):
        if line.startswith("LIVE_MATCH "):
            row = json.loads(line.split(" ", 1)[1])
            assert row["id"] not in rows, (path, row["id"])
            rows[row["id"]] = row
        elif line.startswith("LIVE_MATCH_PARK "):
            parks.append(json.loads(line.split(" ", 1)[1]))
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
            assert len(sample["fielders"]) == 9 and all(len(p)==3 and all(math.isfinite(v) for v in p) for p in sample["fielders"]), row["id"]
    assert len(parks)==1, (path,parks)
    return rows, ends[0], parks[0]

def canonical_event(value, after):
    value = str(value).lower()
    if value in ("miss", "strike", "take"):
        return "strikeout" if after["strikes"] == 0 else "strike"
    if value == "ball" and after["balls"] == 0:
        return "walk"
    return {"flyout":"out","groundout":"out","buntout":"out","forceout":"force_out","doubleplay":"double_play","sacrifice":"sac","sacrificefly":"sf"}.get(value,value)

def main(native_path, web_path):
    native, ne, npk = read(native_path)
    web, we, wpk = read(web_path)
    for k in ("id","surface","roll","bounce","field_skill","rating"):
        assert npk[k]==wpk[k], (k,npk,wpk)
    print("LIVE_MATCH_CONDITIONS "+json.dumps({"native":npk,"web":wpk}))
    common = sorted(native.keys() & web.keys(), key=lambda x: tuple(map(int,x.split(":"))))
    assert common and all(native[k]["input"] == web[k]["input"] for k in common)
    diffs = []
    samples = 0
    max_ball = 0.0
    max_runner = 0.0
    raw_contact_max = {k: 0.0 for k in ("kmh","launch","spray")}
    raw_contact_count = 0
    max_fielder_delta = 0.0
    max_fielder_speed_delta = 0.0
    max_free_ball_delta = 0.0
    max_pickup_delta = 0.0
    max_throw_arrival_delta = 0.0
    throw_arrival_count = 0
    sound_event_count = 0
    sound_event_mismatches = 0
    max_sound_time_delta = 0.0
    field_phase_mismatches = 0
    fielder_sample_count = 0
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
                if any(abs(n["hit"]["raw"][k]-w["hit"]["raw"][k]) > 0.0001 for k in raw_contact_max):
                    stages.append("raw_contact_parameters")
            # All nine fielders must share the actual defensive profile.
            nc,wc = n["hit"]["field_conditions"],w["hit"]["field_conditions"]
            assert len(nc)==len(wc)==9, key
            for i,(np,wp) in enumerate(zip(nc,wc)):
                assert len(np)==len(wp)==8 and all(abs(x-y)<1e-5 for x,y in zip(np,wp)), (key,i,np,wp)
            field_diff = False
            runner_diff = False
            # Compare the actual fixed-step tick, not differing list offsets.
            # Final samples at different times are compared via field.t below.
            web_by_tick = {round(s["t"]*120):s for s in w["samples"]}
            for a in {round(s["t"]*120):s for s in n["samples"]}.values():
                b = web_by_tick.get(round(a["t"]*120))
                if b is None:
                    continue
                samples += 1
                ball = math.dist(a["ball"],b["ball"])
                max_ball = max(max_ball,ball)
                if not a["secured"] and not b["secured"]:
                    max_free_ball_delta = max(max_free_ball_delta,ball)
                if a["secured"] != b["secured"] or a["throwing"] != b["throwing"] or a["holder"] != b["holder"] or a["receiver"] != b["receiver"]:
                    field_phase_mismatches += 1
                    field_diff = True
                for np,wp in zip(a["fielders"],b["fielders"]):
                    fielder_sample_count += 1
                    gap = math.dist(np[:2],wp[:2])
                    max_fielder_delta = max(max_fielder_delta,gap)
                    max_fielder_speed_delta = max(max_fielder_speed_delta,abs(np[2]-wp[2]))
                    field_diff |= gap > .25
                if ball > .25 or a["secured"] != b["secured"] or a["throwing"] != b["throwing"]:
                    field_diff = True
                for x,y in zip(a["runners"],b["runners"]):
                    if x is None or y is None:
                        continue
                    gap=abs(x-y)
                    max_runner=max(max_runner,gap)
                    runner_diff |= gap > .025
            max_pickup_delta = max(max_pickup_delta,abs(n["field"]["pickup_t"]-w["field"]["pickup_t"]))
            na,wa=n["field"]["throw_arrivals"],w["field"]["throw_arrivals"]
            if [e["base"] for e in na]!=[e["base"] for e in wa]:
                field_diff=True
            for nevent,wevent in zip(na,wa):
                if nevent["base"]==wevent["base"]:
                    throw_arrival_count+=1
                    max_throw_arrival_delta=max(max_throw_arrival_delta,abs(nevent["time"]-wevent["time"]))
            ns,ws=n["field"]["sound_events"],w["field"]["sound_events"]
            if [e["kind"] for e in ns]!=[e["kind"] for e in ws]:
                sound_event_mismatches+=1
                print("LIVE_SOUND_DIFF "+json.dumps({"id":key,"native":ns,"web":ws}))
            else:
                sound_event_count+=len(ns)
                for ae,be in zip(ns,ws):
                    max_sound_time_delta=max(max_sound_time_delta,abs(ae["time"]-be["time"]))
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
    print("LIVE_MATCH_BASELINE "+json.dumps({"native":ne,"web":we,"common_pitches":len(common),"unpaired_native":len(native.keys()-web.keys()),"unpaired_web":len(web.keys()-native.keys()),"different_pitches":len(diffs),"paired_samples":samples,"max_ball_delta_m":max_ball,"max_runner_delta_bases":max_runner,"raw_contact_count":raw_contact_count,"raw_contact_max":raw_contact_max,"max_free_ball_delta_m":max_free_ball_delta,"max_fielder_delta_m":max_fielder_delta,"max_fielder_speed_delta_mps":max_fielder_speed_delta,"max_pickup_delta_s":max_pickup_delta,"max_throw_arrival_delta_s":max_throw_arrival_delta,"throw_arrival_count":throw_arrival_count,"sound_event_count":sound_event_count,"sound_event_mismatches":sound_event_mismatches,"max_sound_time_delta_s":max_sound_time_delta,"field_phase_mismatches":field_phase_mismatches,"fielder_sample_count":fielder_sample_count,"first_difference":diffs[0] if diffs else None},ensure_ascii=False))
    for diff in diffs:
        print("LIVE_MATCH_DIFF "+json.dumps(diff,ensure_ascii=False))
    print("LIVE_MATCH_DIAGNOSTIC_COMPLETE (not a physical parity pass)")

if __name__ == "__main__":
    main(*sys.argv[1:])
