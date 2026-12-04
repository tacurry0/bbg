extends RefCounted
## Independent pennant. Actual played fixtures are the source of truth.
const State = preload("res://engine/match_state.gd")
const Save = preload("res://engine/match_save.gd")
const Archive = preload("res://engine/match_archive.gd")
const Disk = preload("res://engine/disk_store.gd")
const League = preload("res://engine/league.gd")
const Rosters = preload("res://engine/rosters.gd")
const PATH := "nightball_seasons_v1.json"
const LENGTHS := [10,30,60]

static func valid_year(s: Dictionary) -> bool:
	if not League.valid(s):
		return false
	var rounds: Variant = s.get("rounds")
	if not (rounds is int or rounds is float) or not is_finite(float(rounds)) or float(rounds)!=floorf(float(rounds)) or not int(rounds) in LENGTHS or not (s.get("year") is int or s.get("year") is float) or s["year"]<1 or float(s["year"])!=floorf(float(s["year"])):
		return false
	var club := int(s["club"])
	return State.valid_modifiers([s.get("growth_bat"),{}],[Rosters.players(club).size(),0],-8,8) and State.valid_modifiers([s.get("growth_arm"),{}],[Rosters.players(club,true).size(),0],-8,8)

static func load_all() -> Dictionary:
	for data in Disk.candidates(PATH):
		if data.get("version")!=1 or not data.get("years") is Array:
			continue
		var ok := true
		var ids := {}
		for i in range(data["years"].size()):
			var s: Variant = data["years"][i]
			if not s is Dictionary or not valid_year(s) or int(s["year"])!=i+1 or ids.has(s["id"]):
				ok = false
				break
			ids[s["id"]] = true
			for key in ["version","club","length","difficulty","year","rounds"]:
				s[key] = int(s[key])
			for key in ["batting","pitching"]:
				s[key] = s[key].map(func(n): return int(n))
			for key in ["growth_bat","growth_arm"]:
				for id in s[key]:
					s[key][id] = int(s[key][id])
		if ok:
			data["version"] = 1
			return data
	return {} if Disk.exists(PATH) else {"version":1,"years":[]}

static func schedule(s: Dictionary,round_index: int) -> Array:
	var pairs: Array = League.fixtures(int(s["club"]))[round_index%5].duplicate(true)
	# Alternate home/away in CPU games. User remains away for native controls.
	if int(round_index/5.0)%2==1:
		for i in [1,2]:
			pairs[i].reverse()
	return pairs

static func fixture_id(s: Dictionary,round_index: int) -> String:
	return ("season:%s:%d" % [s["id"],round_index]).sha256_text().substr(0,32)

static func played(s: Dictionary,games: Array) -> Array:
	var index := {}
	for row in games:
		index[row["id"]] = row
	var result: Array = []
	for i in range(int(s["rounds"])):
		var row: Dictionary = index.get(fixture_id(s,i),{})
		var pair: Array = schedule(s,i)[0]
		if row.is_empty() or int(row["clubs"][0])!=pair[0] or int(row["clubs"][1])!=pair[1]:
			break
		result.append(row)
	return result

static func create(club: int,rounds: int,length: int,difficulty: int,batting: Array,pitching: Array,years: Array,games: Array) -> Dictionary:
	if not rounds in LENGTHS:
		return {}
	var s := League.create(club,length,difficulty,batting,pitching)
	if s.is_empty():
		return {}
	s["rounds"] = rounds
	s["year"] = years.size()+1
	s["growth_bat"] = {}
	s["growth_arm"] = {}
	if not years.is_empty():
		var prev: Dictionary = years.back()
		var previous := played(prev,games)
		if previous.size()!=int(prev["rounds"]) or int(prev["club"])!=club:
			return {}
		s["growth_bat"] = develop(prev,previous,false)
		s["growth_arm"] = develop(prev,previous,true)
	return s if valid_year(s) else {}

static func develop(s: Dictionary,games: Array,pitching: bool) -> Dictionary:
	var club := int(s["club"])
	var stats := Archive.totals(games,club,pitching)
	var growth: Dictionary = s["growth_arm" if pitching else "growth_bat"].duplicate()
	for id in range(Rosters.players(club,pitching).size()):
		var key := str(id)
		var row: Dictionary = stats.get(key,{})
		var delta := -1
		if pitching and int(row.get("outs",0))>=int(s["rounds"]):
			delta = 1 if int(row.get("k",0))>=int(row.get("bb",0)) else 0
		elif not pitching and int(row.get("ab",0))>=int(s["rounds"]):
			var rate := float(row.get("h",0))/maxf(1.0,float(row.get("ab",0)))
			delta = 2 if rate>=0.30 else (1 if rate>=0.23 else 0)
		growth[key] = clampi(int(growth.get(key,0))+delta,-8,8)
	return growth

static func fatigue(games: Array,club: int) -> Dictionary:
	var values := {}
	# Previous three rounds. More recent pitches carry greater workload.
	for offset in range(1,mini(3,games.size())+1):
		var row: Dictionary = games[games.size()-offset]
		var side: int = row["clubs"].find(club)
		if side<0:
			continue
		for id in row["arm"][side]:
			var pitches := int(row["arm"][side][id]["pitches"])
			values[id] = clampi(int(values.get(id,0))+roundi(float(pitches)*float([0.85,0.42,0.18][offset-1])),0,65)
	return values

static func condition(s: Dictionary,round_index: int,club: int,id: int,pitching: bool) -> int:
	var rng := RandomNumberGenerator.new()
	rng.seed = ("%s:%d:%d:%d:%s" % [s["id"],round_index,club,id,str(pitching)]).hash()
	var growth: Dictionary = s["growth_arm" if pitching else "growth_bat"] if club==int(s["club"]) else {}
	return clampi(int(growth.get(str(id),0))+rng.randi_range(-5,5),-16,16)

static func cpu_order(s: Dictionary,round_index: int,club: int,pitching: bool,workload: Dictionary) -> Array:
	var players := Rosters.players(club,pitching)
	var ids: Array = range(players.size())
	ids.sort_custom(func(a: int,b: int):
		var pa: Dictionary = players[a]
		var pb: Dictionary = players[b]
		var va := (float(pa.get("control",65))+float(pa.get("stamina",65))*0.6-float(workload.get(str(a),0))*1.2 if pitching else float(pa.get("contact",65))+float(pa.get("power",65))*0.55+float(pa.get("field",65))*0.30)+float(condition(s,round_index,club,a,pitching))*1.7
		var vb := (float(pb.get("control",65))+float(pb.get("stamina",65))*0.6-float(workload.get(str(b),0))*1.2 if pitching else float(pb.get("contact",65))+float(pb.get("power",65))*0.55+float(pb.get("field",65))*0.30)+float(condition(s,round_index,club,b,pitching))*1.7
		return a<b if is_equal_approx(va,vb) else va>vb)
	return ids.slice(0,3 if pitching else 9)

static func make_game(s: Dictionary,games: Array,batting: Array,pitching: Array) -> State:
	var history := played(s,games)
	var r := history.size()
	if r>=int(s["rounds"]):
		return null
	var club := int(s["club"])
	if not Rosters.valid_order(batting,club) or not Rosters.valid_order(pitching,club,true):
		return null
	var game := State.new(int(s["length"]),3)
	game.match_id = fixture_id(s,r)
	game.clubs.assign(schedule(s,r)[0])
	game.roster_mode = true
	game.difficulty = int(s["difficulty"])
	game.batting_order[0] = batting.duplicate()
	game.pitching_order[0] = pitching.duplicate()
	for side in range(2):
		var team := game.clubs[side]
		game.season_fatigue[side] = fatigue(history,team)
		for id in range(Rosters.players(team).size()):
			game.season_bat[side][str(id)] = condition(s,r,team,id,false)
		for id in range(Rosters.players(team,true).size()):
			game.season_arm[side][str(id)] = condition(s,r,team,id,true)
		if side==1:
			game.batting_order[side] = cpu_order(s,r,team,false,{})
			game.pitching_order[side] = cpu_order(s,r,team,true,game.season_fatigue[side])
	return game

static func standings(s: Dictionary,games: Array) -> Array:
	var history := played(s,games)
	var rows: Array = []
	for club in range(6):
		rows.append({"club":club,"w":0,"l":0,"d":0,"rf":0,"ra":0,"pts":0})
	for r in range(history.size()):
		var pairs := schedule(s,r)
		for i in range(3):
			var pair: Array = pairs[i]
			var score: Array = history[r]["scores"] if i==0 else League.cpu_score(s,r,pair)
			for side in range(2):
				var row: Dictionary = rows[int(pair[side])]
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
	rows.sort_custom(func(a: Dictionary,b: Dictionary):
		if a["pts"]!=b["pts"]: return a["pts"]>b["pts"]
		if a["rf"]-a["ra"]!=b["rf"]-b["ra"]: return a["rf"]-a["ra"]>b["rf"]-b["ra"]
		if a["rf"]!=b["rf"]: return a["rf"]>b["rf"]
		return a["club"]<b["club"])
	return rows

static func leaders(s: Dictionary,games: Array,key: String,pitching: bool) -> Array:
	var stats := Archive.totals(played(s,games),int(s["club"]),pitching)
	var rows: Array = []
	for id in stats:
		var row: Dictionary = stats[id]
		if key=="avg" and int(row["ab"])<maxi(3,played(s,games).size()):
			continue
		var value := float(row["h"])/maxf(1.0,float(row["ab"])) if key=="avg" else float(row.get(key,0))
		if value>0:
			rows.append({"id":int(id),"value":value})
	rows.sort_custom(func(a: Dictionary,b: Dictionary): return a["id"]<b["id"] if a["value"]==b["value"] else a["value"]>b["value"])
	return rows
