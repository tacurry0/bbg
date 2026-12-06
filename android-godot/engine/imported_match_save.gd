extends RefCounted
const State = preload("res://engine/match_state.gd")
const Clubs = preload("res://engine/clubs.gd")
const Disk = preload("res://engine/disk_store.gd")
const Archive = preload("res://engine/match_archive.gd")
const CURRENT := "nightball_imported_match_v1.json"
const HISTORY := "nightball_imported_history_v1.json"
const DERIVED_CURRENT := "nightball_derived_match_v1.json"
const DERIVED_HISTORY := "nightball_derived_history_v1.json"

static func is_derived(game: State) -> bool:
	return game.clubs.any(func(id): return id>=40)

static func save(game: State) -> bool:
	if game.imported_identity.is_empty() or game.imported_identity!=Clubs.session_identity(is_derived(game)) or not game.clubs.any(func(id): return id>=6) or not State.new().restore(game.snapshot()):
		return false
	if not Disk.write(DERIVED_CURRENT if is_derived(game) else CURRENT,game.snapshot()):
		return false
	if game.finished:
		return record(game)
	return true

static func load_current(derived: bool=false) -> State:
	for raw in Disk.candidates(DERIVED_CURRENT if derived else CURRENT):
		var game := State.new()
		if not str(raw.get("imported_identity","")).is_empty() and game.restore(raw) and game.clubs.any(func(id): return id>=6) and is_derived(game)==derived:
			return game
	return null

static func entries(derived: bool=false) -> Array:
	for raw in Disk.candidates(DERIVED_HISTORY if derived else HISTORY):
		if raw.get("identity")!=Clubs.session_identity(derived) or not raw.get("games") is Array:
			continue
		var seen := {}
		var valid := true
		for row in raw["games"]:
			if not row is Dictionary or not State.valid_match_id(str(row.get("id",""))) or seen.has(row.get("id","")):
				valid = false
				break
			var game := State.new()
			if not row.get("snapshot") is Dictionary or not game.restore(row["snapshot"]) or not game.finished or game.match_id!=row["id"] or not game.clubs.any(func(id): return id>=6) or is_derived(game)!=derived:
				valid = false
				break
			seen[row["id"]] = true
		if valid:
			return raw["games"]
	return []

static func record(game: State) -> bool:
	if not game.finished or not State.valid_match_id(game.match_id) or not game.clubs.any(func(id): return id>=6) or game.imported_identity!=Clubs.session_identity(is_derived(game)) or not State.new().restore(game.snapshot()):
		return false
	var derived := is_derived(game)
	var history := DERIVED_HISTORY if derived else HISTORY
	var rows := entries(derived)
	if rows.is_empty() and Disk.exists(history):
		return false
	for row in rows:
		if row["id"]==game.match_id:
			return true
	rows.append({"id":game.match_id,"snapshot":game.snapshot()})
	return Disk.write(history,{"identity":game.imported_identity,"games":rows})

static func totals(club: int,pitching: bool,derived: bool=false) -> Dictionary:
	var rows: Array = []
	for entry in entries(derived):
		var snap: Dictionary = entry["snapshot"]
		rows.append({"clubs":snap["clubs"],"roster":snap["roster_mode"],"bat":snap["batting_book"],"arm":snap["pitching_book"]})
	return Archive.totals(rows,club,pitching)
