extends RefCounted
const State = preload("res://engine/match_state.gd")
const Clubs = preload("res://engine/clubs.gd")
const Disk = preload("res://engine/disk_store.gd")
const Archive = preload("res://engine/match_archive.gd")
const CURRENT := "nightball_imported_match_v1.json"
const HISTORY := "nightball_imported_history_v1.json"

static func save(game: State) -> bool:
	if game.imported_identity.is_empty() or game.imported_identity!=Clubs.Imported.identity_key(Clubs.preview_catalog) or not game.clubs.any(func(id): return id>=6) or not State.new().restore(game.snapshot()):
		return false
	if not Disk.write(CURRENT,game.snapshot()):
		return false
	if game.finished:
		record(game)
	return true

static func load_current() -> State:
	for raw in Disk.candidates(CURRENT):
		var game := State.new()
		if not str(raw.get("imported_identity","")).is_empty() and game.restore(raw) and game.clubs.any(func(id): return id>=6):
			return game
	return null

static func entries() -> Array:
	for raw in Disk.candidates(HISTORY):
		if raw.get("identity")!=Clubs.Imported.identity_key(Clubs.preview_catalog) or not raw.get("games") is Array:
			continue
		var seen := {}
		var valid := true
		for row in raw["games"]:
			if not row is Dictionary or not State.valid_match_id(str(row.get("id",""))) or seen.has(row.get("id","")):
				valid = false
				break
			var game := State.new()
			if not row.get("snapshot") is Dictionary or not game.restore(row["snapshot"]) or not game.finished or game.match_id!=row["id"] or not game.clubs.any(func(id): return id>=6):
				valid = false
				break
			seen[row["id"]] = true
		if valid:
			return raw["games"]
	return []

static func record(game: State) -> bool:
	if not game.finished or not State.valid_match_id(game.match_id) or not game.clubs.any(func(id): return id>=6) or game.imported_identity!=Clubs.Imported.identity_key(Clubs.preview_catalog) or not State.new().restore(game.snapshot()):
		return false
	var rows := entries()
	if rows.is_empty() and Disk.exists(HISTORY):
		return false
	for row in rows:
		if row["id"]==game.match_id:
			return true
	rows.append({"id":game.match_id,"snapshot":game.snapshot()})
	return Disk.write(HISTORY,{"identity":game.imported_identity,"games":rows})

static func totals(club: int,pitching: bool) -> Dictionary:
	var rows: Array = []
	for entry in entries():
		var snap: Dictionary = entry["snapshot"]
		rows.append({"clubs":snap["clubs"],"roster":snap["roster_mode"],"bat":snap["batting_book"],"arm":snap["pitching_book"]})
	return Archive.totals(rows,club,pitching)
