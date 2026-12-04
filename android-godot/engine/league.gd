extends RefCounted
## Six clubs, five rounds. User plays all own fixtures; other games are simulated.
const State = preload("res://engine/match_state.gd")
const Disk = preload("res://engine/disk_store.gd")
const Archive = preload("res://engine/match_archive.gd")
const Save = preload("res://engine/match_save.gd")
const Rosters = preload("res://engine/rosters.gd")
const PATH := "nightball_league_v1.json"

static func fixtures(user: int) -> Array:
	var rotation: Array[int] = [user]
	for i in range(6):
		if i!=user:
			rotation.append(i)
	var rounds: Array = []
	for round_index in range(5):
		var pairs: Array = []
		for i in range(3):
			var a: int = rotation[i]
			var b: int = rotation[5-i]
			pairs.append([a,b] if i!=0 or a==user else [b,a])
		rounds.append(pairs)
		var tail: int = rotation.pop_back()
		rotation.insert(1,tail)
	return rounds

static func fixture_id(cup: Dictionary,round_index: int) -> String:
	return ("%s:%d" % [cup["id"],round_index]).sha256_text().substr(0,32)

static func valid(cup: Dictionary) -> bool:
	if cup.get("version")!=1 or not cup.get("id") is String or not State.valid_match_id(cup["id"]):
		return false
	for key in ["club","length","difficulty"]:
		if not (cup.get(key) is float or cup.get(key) is int) or float(cup[key])!=floorf(float(cup[key])):
			return false
	return int(cup["club"]) in range(6) and int(cup["length"]) in [3,5,9] and int(cup["difficulty"]) in range(3) and Rosters.valid_order(cup.get("batting"),int(cup["club"])) and Rosters.valid_order(cup.get("pitching"),int(cup["club"]),true)

static func load_cup() -> Dictionary:
	for data in Disk.candidates(PATH):
		if valid(data):
			for key in ["version","club","length","difficulty"]:
				data[key] = int(data[key])
			for key in ["batting","pitching"]:
				data[key] = data[key].map(func(n): return int(n))
			return data
	return {}

static func create(club: int,length: int,difficulty: int,batting: Array,pitching: Array) -> Dictionary:
	var cup := {"version":1,"id":Save.new_id(),"club":club,"length":length,"difficulty":difficulty,"batting":batting.duplicate(),"pitching":pitching.duplicate()}
	return cup if valid(cup) else {}

static func completed(cup: Dictionary,games: Array) -> int:
	if not valid(cup):
		return 0
	var rounds := fixtures(int(cup["club"]))
	for i in range(5):
		var row := Archive.find(fixture_id(cup,i),games)
		var pair: Array = rounds[i][0]
		if row.is_empty() or row["clubs"]!=pair:
			return i
	return 5

static func make_game(cup: Dictionary,round_index: int) -> State:
	var match_state := State.new(int(cup["length"]),3)
	var pair: Array = fixtures(int(cup["club"]))[round_index][0]
	match_state.match_id = fixture_id(cup,round_index)
	match_state.clubs.assign(pair)
	match_state.roster_mode = true
	match_state.difficulty = int(cup["difficulty"])
	match_state.batting_order[0] = cup["batting"].duplicate()
	match_state.pitching_order[0] = cup["pitching"].duplicate()
	return match_state

static func strength(club: int) -> float:
	var sum := 0.0
	for i in range(9):
		var p := Rosters.player(club,i)
		sum += float(p["contact"])*0.58+float(p["power"])*0.42
	return sum/9.0

static func cpu_score(cup: Dictionary,round_index: int,pair: Array) -> Array[int]:
	# Reproducible illustrative CPU-only result; not a pitch simulation.
	var rng := RandomNumberGenerator.new()
	rng.seed = ("%s:%d:%s" % [cup["id"],round_index,str(pair)]).hash()
	var score: Array[int] = []
	for club in pair:
		var runs := 0
		var chance := clampf(0.18+(strength(int(club))-65.0)*0.005,0.09,0.34)
		for i in range(int(cup["length"])*3):
			if rng.randf()<chance:
				runs += 1
		score.append(runs)
	return score

static func standings(cup: Dictionary,games: Array) -> Array:
	var result: Array = []
	for club in range(6):
		result.append({"club":club,"w":0,"l":0,"d":0,"rf":0,"ra":0,"pts":0})
	var rounds := fixtures(int(cup["club"]))
	for i in range(completed(cup,games)):
		for j in range(3):
			var pair: Array = rounds[i][j]
			var score: Array = Archive.find(fixture_id(cup,i),games)["scores"] if j==0 else cpu_score(cup,i,pair)
			for side in range(2):
				var row: Dictionary = result[int(pair[side])]
				row["rf"] += int(score[side])
				row["ra"] += int(score[1-side])
				if score[side]>score[1-side]:
					row["w"] += 1
					row["pts"] += 3
				elif score[side]==score[1-side]:
					row["d"] += 1
					row["pts"] += 1
				else:
					row["l"] += 1
	result.sort_custom(func(a: Dictionary,b: Dictionary):
		if a["pts"]!=b["pts"]: return a["pts"]>b["pts"]
		if a["rf"]-a["ra"]!=b["rf"]-b["ra"]: return a["rf"]-a["ra"]>b["rf"]-b["ra"]
		if a["rf"]!=b["rf"]: return a["rf"]>b["rf"]
		return a["club"]<b["club"])
	return result
