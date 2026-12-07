extends RefCounted
const Database = preload("res://engine/roster_data.gd")
const Sim = preload("res://engine/ball_sim.gd")
const Clubs = preload("res://engine/clubs.gd")
const Imported = preload("res://engine/imported_roster_catalog.gd")
const WebLegacy = preload("res://engine/web_cpu_legacy_stats.gd")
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

# The lineup editor still stores the three preferred pitchers. The actual
# match staff may contain every registered pitcher, with a stable used prefix.
static func valid_pitching_staff(order: Variant,club: int) -> bool:
	if not order is Array or order.size()<3 or order.size()>mini(256,players(club,true).size()):
		return false
	var seen := {}
	for id in order:
		if not (id is int or id is float) or not is_finite(float(id)) or float(id)!=floorf(float(id)) or int(id)<0 or int(id)>=players(club,true).size() or seen.has(int(id)):
			return false
		seen[int(id)] = true
	return true

static func expanded_pitching_staff(club: int,preferred: Array) -> Array:
	if not valid_pitching_staff(preferred,club):
		return []
	var staff := preferred.duplicate()
	for id in range(mini(256,players(club,true).size())):
		if not id in staff:
			staff.append(id)
	return staff

# Preserve all existing roster IDs, indices and old pitch details; restore
# source-supported repertoire entries omitted by the old six-pitch adapter.
static func web_pitcher_profile(profile: Dictionary) -> Dictionary:
	if profile.has("membership_key"):
		return profile
	var evidence: Dictionary = WebLegacy.PITCHERS.get(str(profile.get("id","")),{})
	if evidence.is_empty():
		return profile
	var result := profile.duplicate(true)
	var specs: Dictionary = result.get("pitches",{}).duplicate(true)
	var source_specs: Dictionary = evidence["pitches"]
	for id in source_specs:
		if not Sim.PITCHES.has(id):
			continue
		var detail: Dictionary = specs.get(id,{}).duplicate(true)
		detail.merge(source_specs[id],true)
		if detail.has("breakScale"):
			detail["break_scale"] = detail["breakScale"]
		if detail.has("speedBasis"):
			detail["basis"] = detail["speedBasis"]
		specs[id] = detail
	result["pitches"] = specs
	result["source_pitches"] = evidence["source_pitches"].duplicate()
	if evidence.has("fast_max"):
		var velocity_evidence: Dictionary = result.get("velocityEvidence",{}).duplicate(true)
		velocity_evidence["fastMax"] = evidence["fast_max"]
		result["velocityEvidence"] = velocity_evidence
	return result

static func pitches(profile: Dictionary) -> Array[String]:
	var result: Array[String] = []
	var specs: Dictionary = web_pitcher_profile(profile).get("pitches",{})
	for kind in Sim.PITCHES:
		if (specs.is_empty() and kind in ["FAST","SLIDER","FORK","CURVE","CHANGE","CUTTER"]) or specs.has(kind):
			result.append(str(kind))
	return result

static func pitch_spec(profile: Dictionary,kind: String) -> Dictionary:
	var specs: Dictionary = web_pitcher_profile(profile).get("pitches",{})
	return specs.get(kind,{})

# Pinned Web NightSquad.overall; a derived game rating, never a measurement.
static func overall(profile: Dictionary,pitching: bool) -> int:
	if pitching:
		return floori(float(profile.get("control",65))*0.35+float(profile.get("stamina",65))*0.2+float(profile.get("movement",65))*0.35+(float(profile.get("velocity",130))-100.0)*0.2+0.5)
	return floori(float(profile.get("contact",65))*0.28+float(profile.get("power",65))*0.22+float(profile.get("run",65))*0.16+float(profile.get("field",65))*0.18+float(profile.get("arm",65))*0.16+0.5)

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
	return 5.5+float(profile.get("run",65))*0.028

# Temporary game profile; never change identity or the registered ratings.
# Report the actual assigned fielding position, not the player's usual
# position. The ninth lineup member is the DH. No roster mutation.
static func assigned_position(club: int,order: Array,player_index: int) -> String:
	if not valid_order(order,club) or not player_index in order:
		return str(player(club,player_index).get("pos","DH"))
	var assigned := defense_order(club,order)
	var positions: Array[String] = ["C","1B","3B","2B","SS","RF","CF","LF"]
	var profile := player(club,player_index)
	for i in range(assigned.size()):
		if assigned[i]==profile:
			return positions[i]
	return "DH"

static func defense_at(profile: Dictionary,position: String) -> Dictionary:
	if not profile.has("membership_key"):
		return profile
	if profile.get("pos")==position or position in profile.get("positions",[]):
		return profile
	var adjusted := profile.duplicate(true)
	adjusted["field"] = floorf(float(profile.get("field",65))*(0.55 if position=="C" else 0.74)+0.5)
	adjusted["arm"] = floorf(float(profile.get("arm",65))*0.85+0.5)
	return adjusted

# Web batSize adds .08 to its scale for a clutch trait or positive RBI/PA
# proxy with RISP. Convert to a relative multiplier for the native aim scale.
static func clutch_aim_scale(profile: Dictionary,risp: bool) -> float:
	if not profile.has("membership_key") or not risp:
		return 1.0
	var stats: Dictionary = profile.get("stats",{})
	var pa: Variant = stats.get("pa")
	var rbi: Variant = stats.get("rbi")
	var positive := false
	if (pa is int or pa is float) and (rbi is int or rbi is float):
		positive = float(pa)>=150.0 and float(rbi)/maxf(1.0,float(pa))>=0.155
	if str(profile.get("trait",""))!="勝負強い" and not positive:
		return 1.0
	var scale := 0.62+float(profile.get("contact",65))/150.0
	return (scale+0.08)/scale

static func clutch_contact(profile: Dictionary,risp: bool) -> bool:
	return profile.has("membership_key") and risp and str(profile.get("trait",""))=="勝負強い"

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

## Web v323 matchup rating conversion for imported players only.
## The returned profile is transient; source observations and base ratings never change.
static func condition_for(profile: Dictionary,seed: String = "") -> float:
	if not profile.has("membership_key"):
		return 0.0
	var explicit: Variant = profile.get("gameCondition")
	if (explicit is int or explicit is float) and is_finite(float(explicit)):
		return float(explicit)
	var source_id := str(profile.get("source_id",profile.get("id","")))
	if seed.is_empty() or source_id.is_empty():
		return 0.0
	var hash_value: int = 2166136261
	# UTF-16 code units reproduce JS charCodeAt, including surrogate pairs.
	var bytes := (seed+"/"+source_id).to_utf16_buffer()
	for i in range(0,bytes.size(),2):
		var unit := int(bytes[i]) | (int(bytes[i+1]) << 8)
		hash_value = ((hash_value ^ unit)*16777619) & 0xffffffff
	var roll := hash_value%100
	return -2.0 if roll<7 else (-1.0 if roll<25 else (0.0 if roll<75 else (1.0 if roll<93 else 2.0)))

# Transient pitcher control follows Web's condition*3; the source rating
# and the season modifier remain untouched.
static func pitcher_condition_profile(profile: Dictionary,seed: String = "") -> Dictionary:
	if not profile.has("membership_key"):
		return profile
	var adjusted := profile.duplicate(true)
	adjusted["control"] = clampf(float(profile.get("control",65))+condition_for(profile,seed)*3.0,0.0,99.0)
	return adjusted

# Web v323 fielder("P") has distinct defensive ratings, independent of
# the pitcher's pitching attributes. Never mutate a registered roster.
static func pitcher_fielding_profile(profile: Dictionary,seed: String = "") -> Dictionary:
	var fielding := fielder_condition_profile(profile,seed).duplicate(true)
	fielding["run"] = 58
	fielding["field"] = 74
	fielding["arm"] = float(profile.get("velocity",148.0))-65.0
	return fielding

static func fielder_condition_profile(profile: Dictionary,seed: String = "") -> Dictionary:
	if not profile.has("membership_key"):
		return profile
	var adjusted := profile.duplicate(true)
	adjusted["gameCondition"] = condition_for(profile,seed)
	return adjusted

static func adaptation_bonus(log: Array,side: int,batter_id: int,kind: String,cpu: bool) -> float:
	if not cpu or kind.is_empty():
		return 0.0
	var seen := 0
	var same := 0
	for i in range(log.size()-1,-1,-1):
		var row: Dictionary = log[i]
		if int(row.get("side",-1))!=side or int(row.get("batter_id",-1))!=batter_id:
			continue
		seen += 1
		if str(row.get("kind",""))==kind:
			same += 1
		if seen>=6:
			break
	return clampf(float((same-1)*2),0.0,6.0)

static func matchup_profile(batter: Dictionary,pitcher: Dictionary,inning: int,risp: bool,condition: float = 0.0,adaptation: float = 0.0) -> Dictionary:
	if not batter.has("membership_key"):
		return batter
	var result := batter.duplicate(true)
	var evidence := Imported.evidence(batter)
	var splits: Variant = evidence["observed_splits"]
	var hand := str(pitcher.get("hand","R"))
	var split: Variant = splits.get("L" if hand=="L" else "R") if splits is Dictionary else null
	var stats: Dictionary = batter.get("stats",{})
	var pa: Variant = stats.get("pa")
	var rbi: Variant = stats.get("rbi")
	var clutch := 0
	if pa is float or pa is int:
		if float(pa)>=150.0 and (rbi is float or rbi is int):
			var rate := float(rbi)/float(pa)
			clutch = 1 if rate>=0.155 else (-1 if rate<=0.085 else 0)
	var late_bonus := float(clutch*4) if inning>=7 and risp else 0.0
	var sample: Variant = null
	if split is Dictionary:
		sample = split.get("pa")
		if sample==null:
			sample = split.get("ab")
	var contact := float(batter.get("contact",65))
	var power := float(batter.get("power",65))
	if (sample is float or sample is int) and float(sample)>=20.0 and (split.get("avg") is float or split.get("avg") is int):
		var weight := float(sample)/(float(sample)+120.0)
		var avg := float(stats["avg"]) if stats.get("avg") is float or stats.get("avg") is int else float(split["avg"])
		var slg := float(stats["slg"]) if stats.get("slg") is float or stats.get("slg") is int else avg
		var iso := slg-avg
		contact = clampf(contact+(float(split["avg"])-avg)*140.0*weight+late_bonus+condition*3.0+adaptation,20.0,99.0)
		var delta := (float(split["slg"])-float(split["avg"])-iso)*100.0*weight if split.get("slg") is float or split.get("slg") is int else 0.0
		power = clampf(power+delta+condition*3.0,20.0,99.0)
		result["matchup_basis"] = "source_split_derived_rating"
		result["matchup_source"] = split.get("source")
	else:
		var bat_hand := str(batter.get("hand","R"))
		var platoon := 3 if bat_hand=="S" or hand!=bat_hand else -4
		contact = clampf(contact+float(platoon)+late_bonus+condition*3.0+adaptation,10.0,99.0)
		power = clampf(power+floorf(float(platoon)/2.0+0.5)+condition*3.0,10.0,99.0)
		result["matchup_basis"] = "game_platoon_estimate"
		result["matchup_source"] = null
	result["contact"] = contact
	result["power"] = power
	return result
