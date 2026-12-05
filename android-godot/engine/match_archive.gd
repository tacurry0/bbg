extends RefCounted
const State = preload("res://engine/match_state.gd")
const Disk = preload("res://engine/disk_store.gd")
const Box = preload("res://engine/box_score.gd")
const PitchLog = preload("res://engine/pitch_log.gd")
const Clubs = preload("res://engine/clubs.gd")
const Rosters = preload("res://engine/rosters.gd")
const INDEX := "nightball_history_v1.json"

static func filename(id: String) -> String:
	return "nightball_game_"+id+".json"

static func valid_index(data: Dictionary) -> bool:
	if data.get("version")!=1 or not data.get("games") is Array:
		return false
	var seen := {}
	for row in data["games"]:
		if not row is Dictionary or not row.get("id") is String or not State.valid_match_id(row["id"]) or seen.has(row["id"]):
			return false
		for key in ["clubs","scores","hits"]:
			if not row.get(key) is Array or row[key].size()!=2:
				return false
			for n in row[key]:
				if not (n is int or n is float) or n<0 or float(n)!=floorf(float(n)):
					return false
		if row["clubs"][0]>=Clubs.CLUBS.size() or row["clubs"][1]>=Clubs.CLUBS.size() or row["clubs"][0]==row["clubs"][1]:
			return false
		for key in ["pitches","stats_from_pitch","ended"]:
			if not (row.get(key) is int or row.get(key) is float) or row[key]<0:
				return false
		if row["stats_from_pitch"]>row["pitches"] or not row.get("roster") is bool:
			return false
		var bat_limits: Array = [Rosters.players(int(row["clubs"][0])).size(),Rosters.players(int(row["clubs"][1])).size()] if row["roster"] else [9,9]
		var arm_limits: Array = [Rosters.players(int(row["clubs"][0]),true).size(),Rosters.players(int(row["clubs"][1]),true).size()] if row["roster"] else [3,3]
		var ibb: Variant = row.get("intentional_walks",0)
		if not PitchLog.whole(ibb,0,1000000) or not Box.validate(row.get("bat"),bat_limits,false,int(row["pitches"]),int(ibb)) or not Box.validate(row.get("arm"),arm_limits,true,int(row["pitches"]),int(ibb)):
			return false
		if row.has("defense") and not PitchLog.valid_defense_book(row["defense"],int(row["pitches"])):
			return false
		for key in ["earned_runs","unknown_earned_runs"]:
			if row.has(key) and not State.valid_modifiers(row[key],arm_limits,0,int(row["scores"][0])+int(row["scores"][1])):
				return false
		seen[row["id"]] = true
	return true

static func index() -> Dictionary:
	for data in Disk.candidates(INDEX):
		if valid_index(data):
			data["version"] = 1
			for row in data["games"]:
				for key in ["clubs","scores","hits"]:
					row[key] = row[key].map(func(n): return int(n))
				for key in ["pitches","stats_from_pitch","ended"]:
					row[key] = int(row[key])
				row["bat"] = Box.normalize(row["bat"])
				row["arm"] = Box.normalize(row["arm"])
			return data
	return {} if Disk.exists(INDEX) else {"version":1,"games":[]}

static func entries() -> Array:
	return index().get("games",[])

static func find(id: String, games: Array) -> Dictionary:
	for row in games:
		if row["id"]==id:
			return row
	return {}

static func load_game(id: String):
	if not State.valid_match_id(id):
		return null
	for data in Disk.candidates(filename(id)):
		var game := State.new()
		if game.restore(data) and game.finished and game.match_id==id:
			return game
	return null

static func record(game: State) -> bool:
	if not game.finished or not State.valid_match_id(game.match_id):
		return false
	var data := index()
	if data.is_empty():
		return false
	var recorded := find(game.match_id,data["games"])
	if not recorded.is_empty():
		if load_game(game.match_id)!=null:
			return true
		# Recover a missing snapshot only when it matches the indexed game.
		if recorded["clubs"]!=game.clubs or recorded["scores"]!=game.scores or int(recorded["pitches"])!=game.pitches:
			return false
		return Disk.write(filename(game.match_id),game.snapshot())
	# Snapshot first, index second; re-saving after interruption is idempotent.
	if not Disk.write(filename(game.match_id),game.snapshot()):
		return false
	data["games"].append({"id":game.match_id,"clubs":game.clubs.duplicate(),"scores":game.scores.duplicate(),"hits":game.hits.duplicate(),"pitches":game.pitches,"intentional_walks":game.intentional_walks,"stats_from_pitch":game.stats_from_pitch,"roster":game.roster_mode,"bat":game.batting_book.duplicate(true),"arm":game.pitching_book.duplicate(true),"defense":game.defense_book.duplicate(true),"earned_runs":game.earned_runs.duplicate(true),"unknown_earned_runs":game.unknown_earned_runs.duplicate(true),"ended":int(Time.get_unix_time_from_system())})
	return Disk.write(INDEX,data)

static func totals(games: Array,club: int,pitching: bool) -> Dictionary:
	var totals_by_id := {}
	for row in games:
		if not row["roster"]:
			continue
		for side in range(2):
			if int(row["clubs"][side])!=club:
				continue
			var book: Dictionary = row["arm" if pitching else "bat"][side]
			for id in book:
				if not totals_by_id.has(id):
					totals_by_id[id] = Box.blank(pitching)
				for key in book[id]:
					totals_by_id[id][key] += int(book[id][key])
	return totals_by_id

static func defense_totals(games: Array,club: int) -> Dictionary:
	var totals := PitchLog.empty_defense_totals()
	var seen := {}
	for row in games:
		if not row.get("roster",false) or seen.has(row["id"]):
			continue
		seen[row["id"]] = true
		var book: Array = row.get("defense",[])
		if book.is_empty():
			var game = load_game(row["id"])
			if game==null:
				continue
			book = game.defense_book
		book = PitchLog.normalize_defense_book(book)
		for side in range(2):
			if int(row["clubs"][side])!=club:
				continue
			for key in totals:
				for id in book[side][key]:
					totals[key][id] = int(totals[key].get(id,0))+int(book[side][key][id])
	return totals

static func earned_run_totals(games: Array,club: int) -> Dictionary:
	var totals := {}
	var seen := {}
	for row in games:
		if not row.get("roster",false) or seen.has(row["id"]):
			continue
		seen[row["id"]] = true
		for side in range(2):
			if int(row["clubs"][side])!=club:
				continue
			for id in row["arm"][side]:
				if not totals.has(id):
					totals[id] = {"r":0,"er":0,"er_unknown":0}
				var runs := int(row["arm"][side][id]["r"])
				totals[id]["r"] += runs
				if row.has("earned_runs") and row.has("unknown_earned_runs"):
					totals[id]["er"] += int(row["earned_runs"][side].get(id,0))
					totals[id]["er_unknown"] += int(row["unknown_earned_runs"][side].get(id,0))
				else:
					totals[id]["er_unknown"] += runs
	return totals

static func era_text(outs: int,earned: int,unknown: int) -> String:
	if outs<=0 or unknown>0:
		return "—"
	return "%.2f" % (float(earned)*27.0/float(outs))
