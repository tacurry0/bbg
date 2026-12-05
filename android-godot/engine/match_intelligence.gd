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
