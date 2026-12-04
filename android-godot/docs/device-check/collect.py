#!/usr/bin/env python3
"""Read-only, local Android rendering QA capture. Does not change game saves."""
import argparse
import json
import re
import statistics
import subprocess
import time
from datetime import datetime, timezone
from pathlib import Path

PACKAGE = "com.nightball.android.dev"
MAX_TS = (1 << 63) - 1

def run(adb, *args, binary=False, required=False):
    p = subprocess.run([*adb, *args], capture_output=True, timeout=30)
    if p.returncode and required:
        raise RuntimeError(p.stderr.decode("utf-8", "replace").strip() or str(args))
    if p.returncode:
        return b"" if binary else ""
    return p.stdout if binary else p.stdout.decode("utf-8", "replace")

def presented_times(raw):
    result = set()
    for line in raw.splitlines():
        parts = line.split()
        if len(parts) != 3:
            continue
        try:
            _, actual, _ = map(int, parts)
        except ValueError:
            continue
        if 0 < actual < MAX_TS:
            result.add(actual)
    return result

def summarize(samples):
    stamps = sorted(set().union(*samples)) if samples else []
    if len(stamps) < 2:
        return {"status": "unavailable", "reason": "No usable SurfaceFlinger presentation timestamps"}
    # Ring-buffer history can include idle periods. Restrict to the last 2 seconds.
    stamps = [s for s in stamps if s >= stamps[-1] - 2_000_000_000]
    if len(stamps) < 2:
        return {"status": "unavailable", "reason": "Insufficient recent frames"}
    gaps = [(b-a)/1e6 for a,b in zip(stamps, stamps[1:])]
    duration = (stamps[-1]-stamps[0])/1e9
    return {"status": "sampled", "frames": len(stamps), "duration_s": round(duration,3),
            "presented_fps": round((len(stamps)-1)/duration,2),
            "median_frame_ms": round(statistics.median(gaps),2),
            "max_frame_ms": round(max(gaps),2),
            "scope": "short SurfaceFlinger presentation sample; not app simulation FPS"}

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--serial")
    p.add_argument("--quality", required=True, choices=["economy","standard","high"])
    p.add_argument("--park", required=True)
    p.add_argument("--lighting", required=True, choices=["day","night"])
    p.add_argument("--case", required=True)
    p.add_argument("--weather", default="clear", choices=["clear","cloudy","rain"])
    p.add_argument("--layer", help="Override detected SurfaceFlinger layer (inspect layers.txt)")
    p.add_argument("--output", type=Path, default=Path("nightball-device-qa"))
    args = p.parse_args()
    adb = ["adb"] + (["-s",args.serial] if args.serial else [])
    if run(adb,"get-state",required=True).strip() != "device":
        raise SystemExit("No authorized Android device")
    if not run(adb,"shell","pidof",PACKAGE).strip():
        raise SystemExit("Open NIGHTBALL 2.0 and enter the test scene first.")
    safe = re.sub(r"[^a-zA-Z0-9_-]+","_",f"{args.quality}-{args.park}-{args.lighting}-{args.case}")
    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S_%fZ")
    out = args.output / (stamp+"-"+safe)
    out.mkdir(parents=True,exist_ok=False)
    capture = run(adb,"exec-out","screencap","-p",binary=True,required=True)
    if not capture.startswith(b"\x89PNG\r\n\x1a\n"):
        raise RuntimeError("Device returned no valid PNG")
    (out/"screenshot.png").write_bytes(capture)
    fields = ["ro.product.manufacturer","ro.product.model","ro.build.version.release","ro.build.version.sdk"]
    meta = {k:run(adb,"shell","getprop",k).strip() for k in fields}
    meta.update({"package":PACKAGE,"quality":args.quality,"park":args.park,
                 "lighting":args.lighting,"case":args.case,"weather":args.weather,
                 "timestamp_utc":stamp,"note":"Settings are operator-supplied; not inferred."})
    pkg = run(adb,"shell","dumpsys","package",PACKAGE)
    for key in ("versionName","versionCode"):
        match = re.search(r"\b"+key+r"=([^\s]+)",pkg)
        meta[key] = match.group(1) if match else None
    layers = run(adb,"shell","dumpsys","SurfaceFlinger","--list")
    (out/"layers.txt").write_text(layers,encoding="utf-8")
    candidates = [s.strip() for s in layers.splitlines() if PACKAGE in s and "SurfaceView" in s and "Background" not in s]
    # If ambiguous, don't silently claim a measurement of the wrong surface.
    layer = args.layer or (candidates[0] if len(candidates)==1 else None)
    samples = []
    if layer:
        import shlex
        for i in range(3):
            # Quote layer for the remote Android shell, not the local shell.
            raw = run(adb,"shell","dumpsys SurfaceFlinger --latency "+shlex.quote(layer))
            (out/f"latency-{i}.txt").write_text(raw,encoding="utf-8")
            samples.append(presented_times(raw))
            if i<2:
                time.sleep(.6)
        # Reject stale history when presentation timestamps did not advance.
        if len(samples)>=2 and samples[0] and samples[-1] and max(samples[-1])<=max(samples[0]):
            meta["frame_stats"]={"status":"unavailable","reason":"No new presentations during sample"}
        else:
            meta["frame_stats"]=summarize(samples)
        meta["layer"]=layer
    else:
        meta["frame_stats"]={"status":"unavailable","reason":"No unique game SurfaceView; optionally specify --layer from layers.txt"}
    for name,command in [
        ("memory.txt",["shell","dumpsys","meminfo",PACKAGE]),
        ("display.txt",["shell","wm","size"]),
        ("density.txt",["shell","wm","density"]),
        ("logcat.txt",["logcat","-d","-t","300","-s","godot","Godot","AndroidRuntime"])]:
        (out/name).write_text(run(adb,*command),encoding="utf-8")
    (out/"metadata.json").write_text(json.dumps(meta,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(out)
    print(json.dumps(meta["frame_stats"],ensure_ascii=False))

if __name__=="__main__":
    main()
