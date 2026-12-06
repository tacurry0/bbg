extends RefCounted
const Database = preload("res://engine/roster_data.gd")
const Sim = preload("res://engine/ball_sim.gd")
const Clubs = preload("res://engine/clubs.gd")
const Imported = preload("res://engine/imported_roster_catalog.gd")
const DEFAULT_BATTING := [0,1,2,3,4,5,6,7,8]
const DEFAULT_PITCHING := [0,1,2]
const NEUTRAL_BATTER := {"contact":65,"power":65,"run":65,"field":65,"arm":65,"hand":"R"}
const NEUTRAL_PITCHER := {"control":65,"stamina":65,"movement":65,"hand":"R","pitches":{}}

static func players(club: int,pitching: bool = false) -> Array:
	if club>=Clubs.CLUBS.size():
		return Imported.engine_players(Clubs.imported_club(club),pitching)
	return Database.DATA[clampi(club,0,5)]["pitchers" if pitching else "batters"]

static func profile_id(club: int,profile: Dictionary,pitching: bool = false) -> int:
	var list := players(club,pitching)
	for i in range(list.size()):
		if list[i]==profile:
			return i
	return -1

static func player(club: int,index: int,pitching: bool = false) -> Dictionary:
	var list := players(club,pitching)
	if list.is_empty():
		return {}
	return list[clampi(index,0,list.size()-1)]

static func valid_order(order: Variant,club: int,pitching: bool = false) -> bool:
	if not order is Array or order.size() != (3 if pitching else 9):
		return false
	var seen: Dictionary = {}
	var limit := players(club,pitching).size()
	for id in order:
		if not (id is int or id is float) or not is_finite(float(id)) or float(id) != floorf(float(id)) or int(id) < 0 or int(id) >= limit or seen.has(int(id)):
			return false
		seen[int(id)] = true
	return true

static func pitches(profile: Dictionary) -> Array[String]:
	var result: Array[String] = []
	var specs: Dictionary = profile.get("pitches",{})
	for kind in Sim.PITCHES:
		if (specs.is_empty() and kind in ["FAST","SLIDER","FORK","CURVE","CHANGE","CUTTER"]) or specs.has(kind):
			result.append(str(kind))
	return result

static func pitch_spec(profile: Dictionary,kind: String) -> Dictionary:
	var specs: Dictionary = profile.get("pitches",{})
	return specs.get(kind,{})

static func grade(value: int) -> String:
	return "S" if value >= 90 else ("A" if value >= 80 else ("B" if value >= 70 else ("C" if value >= 60 else ("D" if value >= 50 else ("E" if value >= 40 else ("F" if value >= 30 else "G"))))))

static func contact_scale(profile: Dictionary) -> float:
	return clampf(1.0+(float(profile.get("contact",65))-65.0)*0.006,0.78,1.21)
static func power_scale(profile: Dictionary) -> float:
	return clampf(1.0+(float(profile.get("power",65))-65.0)*0.0045,0.80,1.16)
static func control_scale(profile: Dictionary) -> float:
	return clampf(1.0-(float(profile.get("control",65))-65.0)*0.012,0.58,1.60)
static func stamina_scale(profile: Dictionary) -> float:
	return clampf(1.0+(float(profile.get("stamina",65))-65.0)*0.010,0.60,1.35)
static func run_speed(profile: Dictionary) -> float:
	return clampf(7.3+(float(profile.get("run",65))-65.0)*0.044,5.4,8.85)

static func defense_order(club: int,order: Array) -> Array[Dictionary]:
	var remaining: Array[Dictionary] = []
	for id in order:
		remaining.append(player(club,int(id)))
	var assigned: Array[Dictionary] = []
	for i in range(8):
		assigned.append({})
	var positions := ["C","1B","3B","2B","SS","RF","CF","LF"]
	for i in range(positions.size()):
		var position: String = positions[i]
		var best := -1
		var score := -INF
		for j in range(remaining.size()):
			var p := remaining[j]
			var value := float(p["field"])
			if p["pos"] == position:
				value += 200
			elif position in p["positions"]:
				value += 100
			else:
				continue
			if value > score:
				best = j
				score = value
		if best >= 0:
			assigned[i] = remaining.pop_at(best)
	for i in range(assigned.size()):
		if not assigned[i].is_empty():
			continue
		var best := 0
		for j in range(1,remaining.size()):
			if int(remaining[j]["field"]) > int(remaining[best]["field"]):
				best = j
		assigned[i] = remaining.pop_at(best)
	return assigned

static func summary(profile: Dictionary,pitching: bool) -> String:
	if pitching:
		return "%.0fkm/h  制%s%d  ス%s%d  変%s%d" % [profile["velocity"],grade(profile["control"]),profile["control"],grade(profile["stamina"]),profile["stamina"],grade(profile["movement"]),profile["movement"]]
	return "ミ%s%d パ%s%d 走%s%d 守%s%d 肩%s%d" % [grade(profile["contact"]),profile["contact"],grade(profile["power"]),profile["power"],grade(profile["run"]),profile["run"],grade(profile["field"]),profile["field"],grade(profile["arm"]),profile["arm"]]
