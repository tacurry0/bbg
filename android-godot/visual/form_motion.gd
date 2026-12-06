extends RefCounted
# Web v323 game.js v200/v202 presets, adapted to native rig coordinates.
const PITCH := {"overhand":[0.76,2.10,0.48,0.38,1.35,0.03],"threequarter":[0.96,1.86,0.42,0.48,1.18,0.10],"sidearm":[1.34,1.45,0.34,0.67,0.90,0.22],"submarine":[1.16,0.62,0.30,0.58,0.50,0.34]}
const BAT := {"standard":[0.0,1.0,0.09,0.45,0.28,-0.18,0.87,0.0,0.65,1.45],"open":[-0.34,1.18,0.13,0.39,0.32,-0.30,0.91,0.015,0.87,1.52],"closed":[0.27,1.05,0.08,0.42,0.23,0.06,0.91,0.025,0.74,1.36],"legkick":[0.0,0.90,0.31,0.24,0.39,-0.08,1.0,0.0,0.82,1.58],"nostride":[-0.08,1.38,0.018,0.58,0.065,-0.45,0.79,0.085,0.58,1.28],"upright":[0.08,0.87,0.12,0.37,0.25,0.14,1.03,0.0,0.70,1.40]}
static func stable_hash(value: String) -> int:
	var h: int = 2166136261
	for i in range(value.length()):
		h = ((h ^ value.unicode_at(i))*16777619)&0xffffffff
	return h
static func pitching(profile: Dictionary) -> String:
	var supplied := str(profile.get("pitchingForm",""))
	if PITCH.has(supplied):
		return supplied
	var id := str(profile.get("source_id",profile.get("id","")))
	if id.is_empty():
		return "overhand"
	var n := stable_hash(id)%100
	return "overhand" if n<62 else ("threequarter" if n<87 else ("sidearm" if n<98 else "submarine"))
static func batting(profile: Dictionary) -> String:
	var supplied := str(profile.get("battingForm",""))
	if BAT.has(supplied):
		return supplied
	var id := str(profile.get("source_id",profile.get("id","")))
	if id.is_empty():
		return "standard"
	var n := stable_hash("bat/"+id)%100
	return "standard" if n<34 else ("open" if n<52 else ("closed" if n<63 else ("legkick" if n<80 else ("nostride" if n<92 else "upright"))))
static func windup_seconds(from_set: bool) -> float:
	return 0.49 if from_set else 0.70
static func batting_load(form: String,progress: float) -> float:
	var f: Array = BAT.get(form,BAT["standard"])
	return clampf((progress-float(f[3]))/maxf(0.1,0.89-float(f[3])),0.0,1.0)

static func movement(profile: Dictionary) -> Dictionary:
	var n := stable_hash(str(profile.get("source_id",profile.get("id",profile.get("name",profile.get("no","default"))))))
	var kind := n%3
	var run := clampf(float(profile.get("run",65)),0.0,100.0)
	var field := clampf(float(profile.get("field",65)),0.0,100.0)
	return {"cadence":[1.15,1.0,0.89][kind],"stride":[0.86,1.0,1.14][kind],"arm":[1.16,1.0,0.87][kind],"lean":0.12+run*0.001,"ready":0.035+field*0.001,"phase":float(n%97)/97.0*TAU,"slide":"head" if ((n>>5)%2)==1 else "feet"}


# Web v323 animatePlayer and actionEnvelope use milliseconds in JS; native
# presentation receives seconds. These values never change physics speed.
static func source_cycle(time: float,style: Dictionary,pace: float,mascot: bool = false) -> float:
	return time*12.0*(1.6 if mascot else 1.0)*(0.74+0.26*pace)*float(style["cadence"])+float(style["phase"])

static func action_envelope(age: float,duration: float) -> float:
	if not is_finite(age) or age<0.0 or age>=duration or duration<=0.0:
		return 0.0
	return sin(PI*age/duration)
