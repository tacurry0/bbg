extends RefCounted
## Count-aware CPU and pitcher workload, independent of the renderer.
const PITCHES: Array[String] = ["FAST", "SLIDER", "FORK", "CURVE", "CHANGE", "CUTTER"]
const DIFFICULTY: Array[String] = ["ルーキー", "スタンダード", "エキスパート", "最強", "超最強"]
const NUMBERS: Array[int] = [18, 21, 47]

static func fatigue(pitches: int, innings: int, stamina: float = 1.0) -> float:
	# Short games have a proportionately shorter starter workload.
	var fresh := (float(innings)*5.0+5.0)*clampf(stamina,0.6,1.35)
	var span := (float(innings)*5.0+12.0)*clampf(stamina,0.6,1.35)
	return clampf((float(pitches) - fresh) / span, 0.0, 1.0)

static func speed_scale(tired: float) -> float:
	return 1.0 - clampf(tired, 0.0, 1.0) * 0.12

static func control_spread(tired: float) -> float:
	return 0.042 + clampf(tired, 0.0, 1.0) * 0.105

static func cpu_pitch(rng: RandomNumberGenerator, balls: int, strikes: int, level: int, tired: float, last_kind: String = "", allowed: Array[String] = [], accuracy: float = 1.0) -> Dictionary:
	level = clampi(level, 0, 4)
	var breaking := 0.44 + float(level) * 0.11
	if strikes == 2:
		breaking += 0.16
	if balls == 3:
		breaking -= 0.30
	var kind := "FAST"
	if rng.randf() < breaking:
		kind = PITCHES[rng.randi_range(1, PITCHES.size() - 1)]
	if kind == last_kind and balls < 3 and rng.randf() < 0.60:
		kind = PITCHES[(PITCHES.find(kind) + rng.randi_range(1, PITCHES.size() - 1)) % PITCHES.size()]
	if not allowed.is_empty() and not kind in allowed:
		kind = allowed[rng.randi_range(0,allowed.size()-1)]
	var chase_chance := 0.20 + float(level) * 0.045
	if strikes == 2:
		chase_chance += 0.20
	if balls == 3:
		chase_chance = 0.04
	var sign_x := -1.0 if rng.randf() < 0.5 else 1.0
	var target := Vector2.ZERO
	if rng.randf() < chase_chance:
		if rng.randf() < 0.55:
			target = Vector2(sign_x * rng.randf_range(0.29, 0.43), rng.randf_range(0.62, 1.28))
		else:
			target = Vector2(rng.randf_range(-0.19, 0.19), 0.32 if rng.randf() < 0.65 else 1.57)
	else:
		var edge := rng.randf() < (0.30 + 0.25 * float(level))
		target = Vector2(sign_x * rng.randf_range(0.13, 0.21) if edge else rng.randf_range(-0.12, 0.12), rng.randf_range(0.59, 1.29))
	var spread: float = control_spread(tired) * [1.45, 1.0, 0.70, 0.51, 0.36][level]*clampf(accuracy,0.58,1.60)
	target += Vector2(rng.randfn(0.0, spread), rng.randfn(0.0, spread))
	return {"kind": kind, "target": target}

static func cpu_batter(rng: RandomNumberGenerator, estimate: Vector2, strikes: int, level: int, contact: float = 1.0, power: float = 1.0) -> Dictionary:
	level = clampi(level, 0, 4)
	var spread: float = [0.20, 0.13, 0.075, 0.052, 0.033][level]/clampf(contact,0.78,1.21)
	var aim := estimate + Vector2(rng.randfn(0.0, spread), rng.randfn(0.0, spread * 1.08))
	var in_zone := absf(aim.x) <= 0.25 and aim.y >= 0.48 and aim.y <= 1.41
	var swing_chance: float = [0.72, 0.83, 0.92, 0.95, 0.97][level] if in_zone else ([0.28,0.28,0.28,0.18,0.13][level] if strikes == 2 else [0.26, 0.15, 0.08, 0.055, 0.035][level])
	var timing: float = [0.67, 0.37, 0.19, 0.13, 0.085][level]
	return {"aim": aim, "swing": rng.randf() < swing_chance, "z": clampf(rng.randfn(0.0, timing), -0.82, 0.95), "power": rng.randf() < (0.22 + float(level)*0.035)*clampf(power,0.80,1.16)}

# Native five-level adapter to the Web opponent levels. The Web has a separate
# gameplay difficulty and six CPU skill selections; this is an explicit map,
# not a migration of the saved five-level enum or custom difficulty settings.
static func web_cpu_skill(level: int) -> float:
	return float([-0.42,0.55,0.80,1.0,1.50][clampi(level,0,4)])

static func web_cpu_strikeout_rate(batter: Dictionary) -> float:
	var stats: Dictionary = batter.get("stats",{})
	var raw_pa: Variant = stats.get("pa",0)
	var pa := float(raw_pa) if raw_pa is int or raw_pa is float else 0.0
	var k: Variant = stats.get("so",stats.get("k"))
	var rate := float(k)/pa if pa>0.0 and (k is int or k is float) else 0.18
	return clampf(0.18+(rate-0.18)*pa/(pa+80.0),0.06,0.38)

static func web_cpu_timing_spread(k_rate: float,break_amount: float,kmh: float,repeat: int,skill: float) -> float:
	return maxf(0.05,0.11+maxf(0.0,k_rate-0.14)*0.3+break_amount*0.04+maxf(0.0,kmh-145.0)*0.002-minf(0.025,float(repeat)*0.008))*clampf(1.0-skill*0.42,0.45,1.25)

static func web_cpu_time(rng: RandomNumberGenerator,k_rate: float,break_amount: float,kmh: float,repeat: int,skill: float) -> float:
	var spread := web_cpu_timing_spread(k_rate,break_amount,kmh,repeat,skill)
	var progress := 1.0+rng.randf_range(-spread,spread)
	if rng.randf()<clampf(0.22*(1.0-skill*0.65),0.035,0.33):
		progress += rng.randf_range(-0.17,0.17)
	return progress

# Recent 24 pitches for this batting-side/player ID; no knowledge of future input.
static func scouting(log: Array,side: int,id: int) -> Dictionary:
	var result := {}
	var seen := 0
	for i in range(log.size()-1,-1,-1):
		var row: Dictionary = log[i]
		if int(row.get("side",-1))!=side or int(row.get("batter_id",row.get("batter",-1)))!=id:
			continue
		var kind := str(row.get("kind",""))
		if not kind.to_lower() in preload("res://engine/web_pitch_model.gd").TYPES:
			continue
		if not result.has(kind):
			result[kind] = {"n":0,"weak":0,"contact":0}
		var entry: Dictionary = result[kind]
		entry["n"] += 1
		if row.get("swing",false):
			if row.get("event","") in ["STRIKE","STRIKEOUT"]:
				entry["weak"] += 1
			elif row.get("event","") in ["SINGLE","DOUBLE","TRIPLE","HR"]:
				entry["contact"] += 1
		seen += 1
		if seen>=24:
			break
	return result

static func weakness(book: Dictionary,kind: String) -> float:
	var row: Dictionary = book.get(kind,{})
	return clampf(1.0+(float(row.get("weak",0))*0.8-float(row.get("contact",0))*0.9)/(float(row.get("n",0))+3.0),0.55,1.8)

static func adaptive_kind(rng: RandomNumberGenerator,book: Dictionary,allowed: Array[String],fallback: String,level: int,last: String,balls: int) -> String:
	if level<3 or book.is_empty() or allowed.is_empty() or balls==3:
		return fallback
	var weights: Array[float] = []
	var total := 0.0
	for kind in allowed:
		var weight := pow(weakness(book,kind),2.0 if level==4 else 1.4)*(0.70 if kind==last else 1.0)
		weights.append(weight)
		total += weight
	var draw := rng.randf()*total
	for i in range(allowed.size()):
		draw -= weights[i]
		if draw<=0.0:
			return allowed[i]
	return fallback

static func alignment(bases: Array,outs: int,inning: int,length: int,defense_lead: int,power: float,level: int) -> int:
	if level<2:
		return 0
	if bases[2]>=0 and outs<2 and inning>=length-1 and absi(defense_lead)<=1:
		return 1
	if bases[0]>=0 and outs<2:
		return 4
	if power>=1.10:
		return 2
	return 0

static func should_steal(chance: float,outs: int,lead: int,inning: int,length: int,level: int,draw: float) -> bool:
	if level<2 or outs>=2 or (inning>=length and lead < -1):
		return false
	var threshold := 0.72 if level<4 else 0.64
	return chance>=threshold and draw<clampf((chance-threshold)*1.4+0.10,0.0,0.45)

static func should_relieve(tired: float,runs: int,matchup: float,pressure: bool,level: int) -> bool:
	var threshold := 0.62 if level<3 else 0.58
	if level>=3 and pressure:
		threshold -= 0.10
	if level>=3 and runs>=3:
		threshold -= 0.08
	if level>=3 and matchup<0.8:
		threshold -= 0.05
	return tired>=threshold

# Nine-zone scouting, shrunk toward neutral for small samples.
static func zone_index(x: float,y: float) -> int:
	return (0 if y>=1.08 else (1 if y>=0.80 else 2))*3+(0 if x< -0.075 else (2 if x>0.075 else 1))

static func course_scouting(log: Array,side: int,id: int,balls: int,strikes: int,kind: String) -> Array[float]:
	var wins: Array[float] = [0,0,0,0,0,0,0,0,0]
	var counts: Array[float] = [3,3,3,3,3,3,3,3,3]
	var seen := 0
	for i in range(log.size()-1,-1,-1):
		var row: Dictionary = log[i]
		if int(row.get("side",-1))!=side or int(row.get("batter_id",-1))!=id or row.get("projected",false):
			continue
		if not row.has("x") or not row.has("y"):
			continue
		var w := 1.0
		if int(row.get("balls",-1))==balls and int(row.get("strikes",-1))==strikes:
			w *= 1.7
		if row.get("kind","")==kind:
			w *= 1.4
		var z := zone_index(float(row["x"]),float(row["y"]))
		counts[z] += w
		if row.get("swing",false) and row.get("event","") in ["STRIKE","STRIKEOUT"]:
			wins[z] += w
		elif row.get("event","") in ["SINGLE","DOUBLE","TRIPLE","HR"]:
			wins[z] -= w
		seen += 1
		if seen>=24:
			break
	for i in range(9):
		wins[i] = clampf(wins[i]/counts[i],-0.75,0.75)
	return wins

static func adaptive_target(rng: RandomNumberGenerator,base: Vector2,weights: Array[float],level: int,balls: int) -> Vector2:
	if level<3 or balls==3 or absf(base.x)>0.25 or base.y<0.50 or base.y>1.38:
		return base
	var best := -1
	var score := 0.12
	for i in range(weights.size()):
		if weights[i]>score:
			score = weights[i]
			best = i
	if best<0 or rng.randf()>(0.48 if level==3 else 0.70):
		return base
	var target := Vector2([-0.17,0.0,0.17][best%3],[1.22,0.94,0.66][int(best/3)])
	return base.lerp(target,0.72)

static func substitute_value(profile: Dictionary,kind: String) -> float:
	match kind:
		"PH":
			return float(profile.get("contact",65))*0.65+float(profile.get("power",65))*0.35
		"PR":
			return float(profile.get("run",65))
		"DEF":
			return float(profile.get("field",65))*0.65+float(profile.get("arm",65))*0.35
	return 0.0

static func substitution_gain(old: Dictionary,new_player: Dictionary,kind: String) -> float:
	if kind=="DEF" and not old.get("pos","") in new_player.get("positions",[new_player.get("pos","")]):
		return -100.0
	return substitute_value(new_player,kind)-substitute_value(old,kind)

# Runner-specific legal destination planning from observed travel/throw time.
static func runner_destinations(bases: Array,speeds: Array,batter_base: int,available: float,outs: int,level: int) -> Array[int]:
	var result: Array[int] = [-1,-1,-1]
	var previous := batter_base
	for i in range(3):
		if bases[i]<0:
			continue
		var minimum := mini(4,maxi(i+1,previous+1))
		var speed := clampf(float(speeds[i]),5.4,8.85)
		var delay := 0.20 if outs==2 else 0.45
		var reachable := mini(4,i+1+maxi(0,floori((available-delay)*speed/27.44)))
		var preferred := mini(4,i+1+batter_base)
		if level>=3:
			preferred = mini(4,maxi(minimum,reachable))
		result[i] = maxi(minimum,preferred)
		previous = result[i]
	return result

static func return_decision(progress: float,origin: int,throw_eta: float,speed: float,forced: bool) -> bool:
	if forced or progress<=float(origin) or progress>=float(origin+1):
		return false
	var forward := (float(origin+1)-progress)*27.44/maxf(speed,0.1)
	var back := (progress-float(origin))*27.44/maxf(speed,0.1)
	return back+0.15<throw_eta and forward+0.15>throw_eta

# Lightweight full-game rules simulation: not a substitute for rendered physics.
static func simulate_event(rng: RandomNumberGenerator,balls: int,strikes: int,bat_level: int,arm_level: int) -> String:
	var plan := cpu_pitch(rng,balls,strikes,arm_level,0.0)
	var target: Vector2 = plan["target"]
	var bat := cpu_batter(rng,target,strikes,bat_level)
	var zone := absf(target.x)<=0.25 and target.y>=0.48 and target.y<=1.41
	if not bat["swing"]:
		return "STRIKE" if zone else "BALL"
	var error := Vector2(bat["aim"]).distance_to(target)+absf(float(bat["z"]))*0.20
	if error>0.26:
		return "STRIKE"
	var draw := rng.randf()
	if draw<0.24:
		return "FOUL"
	if draw<0.64+error:
		return "OUT"
	if draw>0.975 and error<0.10:
		return "HR"
	if draw>0.92:
		return "DOUBLE"
	return "SINGLE"
