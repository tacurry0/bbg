extends RefCounted
## Count-aware CPU and pitcher workload, independent of the renderer.
const PITCHES: Array[String] = ["FAST", "SLIDER", "FORK", "CURVE", "CHANGE", "CUTTER"]
# IDs 0-4 are frozen for existing saves. Web normal is appended as ID 5.
const DIFFICULTY: Array[String] = ["ルーキー", "スタンダード", "エキスパート", "最強", "超最強", "ノーマル"]
const CPU_LEVEL_ORDER := [0,5,1,2,3,4]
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
	level = legacy_tier(level)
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
	level = legacy_tier(level)
	var spread: float = [0.20, 0.13, 0.075, 0.052, 0.033][level]/clampf(contact,0.78,1.21)
	var aim := estimate + Vector2(rng.randfn(0.0, spread), rng.randfn(0.0, spread * 1.08))
	var in_zone := absf(aim.x) <= 0.25 and aim.y >= 0.48 and aim.y <= 1.41
	var swing_chance: float = [0.72, 0.83, 0.92, 0.95, 0.97][level] if in_zone else ([0.28,0.28,0.28,0.18,0.13][level] if strikes == 2 else [0.26, 0.15, 0.08, 0.055, 0.035][level])
	var timing: float = [0.67, 0.37, 0.19, 0.13, 0.085][level]
	return {"aim": aim, "swing": rng.randf() < swing_chance, "z": clampf(rng.randfn(0.0, timing), -0.82, 0.95), "power": rng.randf() < (0.22 + float(level)*0.035)*clampf(power,0.80,1.16)}

# The six source skills in stable native save-ID order.
static func web_cpu_skill(level: int,adjustment: int=0) -> float:
	var base := float([-0.42,0.55,0.80,1.0,1.50,0.18][clampi(level,0,5)])
	return clampf(base+float(clampi(adjustment,-10,10))*.04,-.60,1.75 if level==4 else 1.25)

# Non-ported native tactics and the separate gameplay timing retain the
# previous three/five-tier semantics. Never treat new ID 5 as ultimate.
static func legacy_tier(level: int) -> int:
	return 1 if level==5 else clampi(level,0,4)

static func web_gameplay_base_ms(level: int) -> float:
	var tier := legacy_tier(level)
	return 1150.0 if tier==0 else (760.0 if tier>=2 else 900.0)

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


# Direct Web v323 CPU batting decision model. The five native levels map to
# the pinned Web opponent skill values in web_cpu_skill().
const WEB_MANAGERS: Array[Dictionary] = [
	{"id":"balanced","hook":1.0,"steal_mul":1.0,"steal_run":72.0,"bunt":0.50,"power_mul":1.0},
	{"id":"quick","hook":0.72,"steal_mul":1.0,"steal_run":72.0,"bunt":0.50,"power_mul":1.0},
	{"id":"runner","hook":1.0,"steal_mul":1.8,"steal_run":64.0,"bunt":0.55,"power_mul":0.95},
	{"id":"slugger","hook":1.0,"steal_mul":0.9,"steal_run":72.0,"bunt":0.12,"power_mul":1.35},
	{"id":"steady","hook":0.9,"steal_mul":0.7,"steal_run":74.0,"bunt":0.78,"power_mul":0.9}
]

static func web_cpu_discipline(batter: Dictionary) -> Dictionary:
	var stats: Dictionary = batter.get("stats",{})
	var raw_pa: Variant = stats.get("pa",0)
	var pa := float(raw_pa) if raw_pa is int or raw_pa is float else 0.0
	var raw_bb: Variant = stats.get("bb")
	var walk_rate := float(raw_bb)/pa if pa>0.0 and (raw_bb is int or raw_bb is float) else 0.085
	var raw_k: Variant = stats.get("so")
	if raw_k==null:
		raw_k = stats.get("k")
	var strikeout_rate := float(raw_k)/pa if pa>0.0 and (raw_k is int or raw_k is float) else 0.18
	var weight := pa/(pa+80.0)
	return {
		"walk":clampf(0.085+(walk_rate-0.085)*weight,0.025,0.22),
		"strikeout":clampf(0.18+(strikeout_rate-0.18)*weight,0.06,0.38)
	}

static func web_cpu_aim_error(contact: float,k_rate: float,break_amount: float,kmh: float,repeat: int,location_repeat: int,skill: float) -> float:
	# Web's skill-aware path sets the additive difficulty adjustment to zero,
	# then applies only the final opponent-skill multiplier.
	var base := clampf(0.35+(80.0-contact)*0.004+(k_rate-0.16)*0.75+0.17*break_amount+maxf(0.0,kmh-145.0)*0.004-0.05*float(repeat)-0.025*float(location_repeat),0.17,0.88)
	return clampf(base*(1.0-skill*0.47),0.075,0.95)

static func web_cpu_swing_odds(ctx: Dictionary) -> float:
	var balls := int(ctx.get("balls",0))
	var strikes := int(ctx.get("strikes",0))
	var edge := float(ctx.get("edge",0.0))
	var is_strike := bool(ctx.get("is_strike",true))
	var walk := float(ctx.get("walk",0.085))
	var contact := float(ctx.get("contact",65.0))
	var repeat := int(ctx.get("repeat",0))
	var location_repeat := int(ctx.get("location_repeat",0))
	var break_amount := float(ctx.get("break_amount",0.0))
	var raw_skill: Variant = ctx.get("skill",0.0)
	var skill := float(raw_skill) if raw_skill is int or raw_skill is float else 0.0
	var aggression := 0.86 if strikes==2 else (0.61 if strikes==1 else 0.40)
	var anticipation := minf(0.12,float(repeat)*0.027+float(location_repeat)*0.018)
	var count_adjust := 0.04 if balls==3 and strikes==2 else (-0.15 if balls==3 else (-0.07 if balls==2 and strikes==0 else 0.0))
	var strike_odds := clampf(aggression+anticipation-(0.09 if edge>0.78 else 0.0)+count_adjust-walk*0.38,0.18,0.95)
	var chase_odds := clampf((0.32 if strikes==2 else 0.17)-maxf(0.0,edge-1.06)*0.43+(80.0-contact)*0.0015-walk*0.70+minf(0.045,break_amount*0.025)+anticipation*0.30-(0.07 if balls==3 else 0.0),0.015,0.40)
	return clampf(strike_odds+skill*(0.11 if strikes==2 else 0.16),0.13,0.98) if is_strike else clampf(chase_odds*(1.0-skill*0.48),0.012,0.48)

static func web_manager_for(club_id: String) -> Dictionary:
	if club_id.is_empty():
		return WEB_MANAGERS[0].duplicate(true)
	var hash_value: int = 5381
	var units := club_id.to_utf16_buffer()
	for i in range(0,units.size(),2):
		var unit := int(units[i]) | (int(units[i+1]) << 8)
		hash_value = (hash_value*33+unit) & 0xffffffff
	return WEB_MANAGERS[hash_value%WEB_MANAGERS.size()].duplicate(true)

static func web_manager_tactics(manager: Dictionary,ctx: Dictionary) -> Dictionary:
	var m := manager if not manager.is_empty() else WEB_MANAGERS[0]
	var balls := int(ctx.get("balls",0))
	var strikes := int(ctx.get("strikes",0))
	var outs := int(ctx.get("outs",0))
	var outs_needed := int(ctx.get("outs_needed",3))
	var inning := int(ctx.get("inning",1))
	var total := int(ctx.get("total",9))
	var lead := int(ctx.get("lead",0))
	var bases: Array = ctx.get("bases",[])
	var run := float(ctx.get("run",65.0))
	var contact := float(ctx.get("contact",65.0))
	var power := float(ctx.get("power",65.0))
	var catcher_arm := float(ctx.get("catcher_arm",65.0))
	var pitcher_fatigue := float(ctx.get("pitcher_fatigue",0.0))
	var threat := float(ctx.get("threat",130.0))
	var next_threat := float(ctx.get("next_threat",130.0))
	var first_open := bases.is_empty() or int(bases[0])<0
	var second_occupied := bases.size()>1 and int(bases[1])>=0
	var third_occupied := bases.size()>2 and int(bases[2])>=0
	var late := inning>=maxi(2,total-2)
	var close := absi(lead)<=1
	var scoring := second_occupied or third_occupied
	var room := outs<outs_needed-1
	var first_occupied := not first_open
	var can_bunt := room and strikes<2 and not third_occupied and (first_occupied or second_occupied) and late and close and lead<=0 and power<70.0 and contact<76.0
	var bunt := clampf(float(m.get("bunt",0.5))*(0.50 if outs==0 else 0.26)*(1.25 if power<55.0 else 1.0),0.0,0.65) if can_bunt else 0.0
	var steal_run := float(m.get("steal_run",72.0))
	var steal_mul := float(m.get("steal_mul",1.0))
	var steal := 0.0
	if run>=steal_run and lead>=-2 and not (late and lead>=4) and balls!=3:
		steal = clampf(0.045*steal_mul*(1.0+(run-72.0)*0.045+(70.0-catcher_arm)*0.025+pitcher_fatigue*0.45)*(1.15 if outs==2 else 1.0)*(0.72 if strikes==2 else 1.0)*(1.2 if late and close else 1.0),0.0,0.24)
	var ibb := 0.0
	if first_open and scoring and late and close and lead<=1 and balls==0 and strikes==0 and threat>=140.0 and threat-next_threat>=13.0:
		var manager_id := str(m.get("id","balanced"))
		ibb = clampf((0.55 if manager_id=="steady" else (0.40 if manager_id=="quick" else 0.30))*(1.1 if outs==outs_needed-1 else 1.0),0.0,0.72)
	var shift := clampf((power-66.0)*0.021*(1.20 if str(m.get("id",""))=="steady" else (0.85 if str(m.get("id",""))=="slugger" else 1.0)),0.0,0.65)
	return {"bunt":bunt,"steal":steal,"ibb":ibb,"shift":shift}

static func web_bunt_result(rng: RandomNumberGenerator) -> String:
	var roll := rng.randf()
	return "sacrifice" if roll<0.90 else ("buntout" if roll<0.95 else "buntsingle")


# Web v323 ordinary-match CPU pitch planning (logical zone coordinates).
# Keep the legacy lightweight simulator independent; the actual match scene uses this.
const WEB_LEGACY_STATS = preload("res://engine/web_cpu_legacy_stats.gd")
const WEB_PITCH_COSTS := {"fast":1.2,"slider":1.8,"curve":1.7,"fork":2.2,"sinker":1.8,"change":1.4,"cutter":1.6,"shoot":1.7,"split":2.0,"vslider":2.0,"slowcurve":1.5,"knuckle":1.6,"twoseam":1.5,"sweeper":1.8,"knucklecurve":1.8,"slurve":1.8,"powercurve":1.8,"screw":1.8,"oneseam":1.6,"palm":1.5,"slowball":1.4}
const WEB_DROP := ["fork","split","change","vslider","curve","slowcurve","knucklecurve","powercurve","sinker","screw"]
const WEB_FAST := ["fast","twoseam","cutter","shoot","oneseam"]
const WEB_CHASE_DROP := ["fork","split","change","vslider","curve"]

static func web_cpu_profile(profile: Dictionary) -> Dictionary:
	if profile.has("stats") or profile.has("membership_key"):
		return profile
	var stats: Dictionary = WEB_LEGACY_STATS.DATA.get(str(profile.get("id","")),{})
	return profile.merged({"stats":stats},true) if not stats.is_empty() else profile

static func web_pitch_weight(id: String,ctx: Dictionary,history: Array) -> float:
	var balls := int(ctx.get("balls",0))
	var strikes := int(ctx.get("strikes",0))
	var last_id := str(history.back().get("id","")) if not history.is_empty() else ""
	var repeat := 0
	for row in history:
		if str(row.get("id",""))==id:
			repeat += 1
	var w := 1.0
	if strikes==2 and balls<3 and id in WEB_DROP:
		w *= 1.30
	if balls==3 and id in WEB_FAST:
		w *= 1.30
	if last_id==id:
		w *= 0.50 if repeat>=2 else 0.78
	if last_id=="fast" and id in WEB_DROP:
		w *= 1.22
	if last_id in ["fork","split","change","curve","slowcurve"] and id in WEB_FAST:
		w *= 1.22
	if float(ctx.get("power",65))>=80.0 and bool(ctx.get("risp",false)) and id in WEB_FAST:
		w *= 0.86
	if bool(ctx.get("late_close",false)) and float(ctx.get("control",70))<60.0 and balls>=2 and id in WEB_DROP:
		w *= 0.78
	if float(ctx.get("discipline",0.085))>=0.13 and strikes<2 and id in WEB_FAST:
		w *= 1.10
	return w

static func web_pitch_weakness(scout: Array,id: String) -> float:
	var n := 0
	var bad := 0
	for row in scout:
		if str(row.get("id",""))!=id or str(row.get("result","")) in ["ball","hbp"]:
			continue
		n += 1
		if str(row.get("result","")) in ["miss","foul","strike","take"]:
			bad += 1
	return clampf(1.0+(float(bad)-float(n)*0.45)/(float(n)+5.0),0.67,1.55)

static func web_pitch_workload(log: Array,bat_side: int,pitcher_id: int,pitches: int) -> float:
	var total := 0.0
	var found := 0
	for i in range(log.size()-1,-1,-1):
		if found>=pitches:
			break
		var row: Dictionary = log[i]
		if int(row.get("side",-1))!=bat_side or int(row.get("pitcher_id",row.get("pitcher",-1)))!=pitcher_id:
			continue
		total += float(WEB_PITCH_COSTS.get(str(row.get("kind","")).to_lower(),1.65))
		found += 1
	# Old saves can lack a complete pitch log; Web uses 1.65 for unknown costs.
	return total+float(maxi(0,pitches-found))*1.65

static func web_pitch_fatigue(workload: float,stamina: float,defending: bool,carried: float=0.0) -> float:
	var fatigue := workload*0.90/maxf(1.0,stamina) if defending else workload*0.84/maxf(35.0,stamina)
	return clampf(fatigue+carried,0.0,1.0)

static func web_draw(draw: Callable,low: float,high: float) -> float:
	return low+float(draw.call())*(high-low)

static func web_cpu_pitch_plan(draw: Callable,ctx: Dictionary) -> Dictionary:
	var balls := int(ctx.get("balls",0))
	var strikes := int(ctx.get("strikes",0))
	var skill := float(ctx.get("skill",0.0))
	var control := clampf(float(ctx.get("control",70))+float(ctx.get("condition",0.0))*3.0,10.0,99.0)
	var batter: Dictionary = ctx.get("batter",{})
	var power := float(batter.get("power",65))
	var discipline := float(web_cpu_discipline(batter)["walk"])
	var bases: Array = ctx.get("bases",[-1,-1,-1])
	var risp := int(bases[1])>=0 or int(bases[2])>=0
	var loaded := int(bases[0])>=0 and int(bases[1])>=0 and int(bases[2])>=0
	var late_close := int(ctx.get("inning",1))>=maxi(3,int(ctx.get("total",9))-2) and absi(int(ctx.get("lead",0)))<=2
	var advanced := bool(ctx.get("advanced",false))
	var scout: Array = ctx.get("scout",[])
	var plate: Array = ctx.get("plate",[])
	var history: Array = plate if not plate.is_empty() else ctx.get("recent",[])
	var last: Dictionary = history.back() if not history.is_empty() else {}
	var two := strikes==2
	var behind := balls>strikes
	var kinds: Array = ctx.get("kinds",["fast"])
	var usage: Dictionary = ctx.get("usage",{})
	var tactics := {"balls":balls,"strikes":strikes,"power":power,"discipline":discipline,"risp":risp,"late_close":late_close,"control":control}
	var ids: Array[String] = []
	var weights: Array[float] = []
	var total := 0.0
	for raw_id in kinds:
		var id := str(raw_id).to_lower()
		if not WEB_PITCH_COSTS.has(id):
			continue
		var observed: Variant = usage.get(id)
		var w := maxf(0.1,float(observed)) if (observed is float or observed is int) else (3.0 if id=="fast" else 1.4)
		if two and id in ["fork","split","slider","vslider","curve","change"]:
			w *= 1.6
		if behind and id=="fast":
			w *= 1.6
		w *= web_pitch_weight(id,tactics,history)
		if advanced:
			w *= web_pitch_weakness(scout,id)
		if str(last.get("id",""))==id:
			w *= clampf(1.0-skill*0.28,0.6,1.2)
		if power>=85.0 and id=="fast":
			w *= 0.85
		ids.append(id)
		weights.append(w)
		total += w
	if ids.is_empty():
		ids.append("fast")
		weights.append(1.0)
		total = 1.0
	var remaining := float(draw.call())*total
	var choice: String = ids[ids.size()-1]
	for i in range(ids.size()):
		remaining -= weights[i]
		if remaining<=0.0:
			choice = ids[i]
			break
	var waste := two and balls<3 and float(draw.call())<clampf(0.42-(discipline-0.085)*1.5-(0.12 if late_close and loaded else 0.0),0.16,0.50)
	var lost := pow(clampf(float(ctx.get("fatigue",0.0)),0.0,1.0),2.0)
	var baseline := 0.86 if balls==3 else (0.78 if behind else (0.58 if two else 0.70))
	var attack := clampf(baseline+(control-70.0)*0.004-lost*0.19,0.33,0.95)
	var strike := not waste and float(draw.call())<attack
	var outside := -1.0 if str(ctx.get("hand","R"))=="L" else 1.0
	var x := (outside if float(draw.call())<0.68 else -outside)*web_draw(draw,0.48,0.9)
	var y := web_draw(draw,-0.85,0.85)
	if not last.is_empty() and float(draw.call())<clampf(0.56+skill*0.25,0.35,0.88):
		if absf(float(last.get("x",0)))>0.42 and signf(x)==signf(float(last.get("x",0))):
			x = -x
		if absf(float(last.get("y",0)))>0.40 and signf(y)==signf(float(last.get("y",0))):
			y = -y
	if skill>0.0 and strike and float(draw.call())<skill*0.45:
		x = signf(x)*web_draw(draw,0.74,0.99)
		y = (-1.0 if y<0.0 else 1.0)*web_draw(draw,0.40,0.85)
	if two and choice in WEB_CHASE_DROP:
		y = web_draw(draw,0.5,0.93)
	if advanced and strike and float(draw.call())<0.42:
		var weak: Array = []
		for row in scout:
			if str(row.get("id",""))==choice and str(row.get("result","")) in ["miss","foul","strike"] and maxf(absf(float(row.get("x",0))),absf(float(row.get("y",0))))<=1.06:
				weak.append(row)
		if weak.size()>=2:
			var selected: Dictionary = weak[mini(weak.size()-1,floori(float(draw.call())*weak.size()))]
			x = clampf(float(selected["x"])+web_draw(draw,-0.16,0.16),-0.99,0.99)
			y = clampf(float(selected["y"])+web_draw(draw,-0.16,0.16),-0.99,0.99)
	if not strike:
		if choice in WEB_CHASE_DROP:
			y = web_draw(draw,1.14,1.51)+lost*0.16
		else:
			x = outside*(web_draw(draw,1.14,1.53)+lost*0.16)
	var error := (0.025+(100.0-control)*0.0045+maxf(0.0,70.0-control)*0.004+lost*0.25)*clampf(1.0-skill*0.30,0.60,1.20)
	x += web_draw(draw,-error,error)
	y += web_draw(draw,-error,error)
	var wild_chance := (clampf((65.0-control)*0.0035,0.0,0.12)+lost*0.08)*clampf(1.0-skill*0.24,0.65,1.2)
	if float(draw.call())<wild_chance:
		if absf(x)>absf(y):
			var direction := signf(x)
			if direction==0.0:
				direction = -1.0 if float(draw.call())<0.5 else 1.0
			x = direction*web_draw(draw,1.19,1.52)
		else:
			var direction := signf(y)
			if direction==0.0:
				direction = -1.0 if float(draw.call())<0.5 else 1.0
			y = direction*web_draw(draw,1.19,1.52)
	return {"kind":choice.to_upper(),"target":Vector2(x,y)}

static func web_relief_decision(manager: Dictionary,ctx: Dictionary) -> Dictionary:
	var role := str(ctx.get("role","SP"))
	var pitches := int(ctx.get("pitches",0))
	var runs := int(ctx.get("runs",0))
	var stamina := float(ctx.get("stamina",65))
	var inning := int(ctx.get("inning",1))
	var total := int(ctx.get("total",9))
	var lead := int(ctx.get("lead",0))
	var hook := float(manager.get("hook",1.0))
	var late := total>1 and inning>=total
	var save := late and lead>=1 and lead<=3
	var close := absi(lead)<=2
	var base := 45 if role=="SP" else 18
	var limit := roundi(float(base)*hook*clampf(stamina/70.0,0.72,1.30))
	var shelled := runs>=4 and pitches>=roundi(20.0*hook)
	var short_hook := role=="SP" and total>1 and inning>=maxi(3,ceili(total*0.65)) and pitches>=roundi(limit*0.73) and close
	var change := pitches>=limit or shelled or short_hook or (save and bool(ctx.get("has_closer",false)) and role!="CP")
	return {"change":change,"prefer":"CP" if save else "RP","protect_closer":not save}
