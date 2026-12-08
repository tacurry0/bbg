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

static func slot_name(derived: bool,slot: int) -> String:
	if slot==0:
		return DERIVED_CURRENT if derived else CURRENT
	return ("nightball_derived_match_slot%d.json" if derived else "nightball_imported_match_slot%d.json") % (slot+1)

static func selection_name(derived: bool) -> String:
	return "nightball_derived_active_slot.json" if derived else "nightball_imported_active_slot.json"

static func selected_slot(derived: bool=false) -> int:
	for row in Disk.candidates(selection_name(derived)):
		# JSON numbers are floats in Godot. Array membership is type-sensitive.
		var value: Variant = row.get("slot")
		if (value is int or value is float) and is_finite(float(value)) and float(value)==floorf(float(value)) and float(value)>=0.0 and float(value)<=2.0:
			return int(value)
	return 0

static func select_slot(derived: bool,slot: int) -> bool:
	return slot in [0,1,2] and Disk.write(selection_name(derived),{"slot":slot})

static func has_any(derived: bool=false) -> bool:
	for slot in range(3):
		if Disk.exists(slot_name(derived,slot)):
			return true
	return false

static func save(game: State,slot: int=0,setup_venue: bool=false,record_history: bool=true,live_checkpoint: Dictionary={}) -> bool:
	if not slot in [0,1,2]:
		return false
	if game.imported_identity.is_empty() or game.imported_identity!=Clubs.session_identity(is_derived(game)) or not game.clubs.any(func(id): return id>=6) or not State.new().restore(game.snapshot()):
		return false
	var snapshot := game.snapshot()
	if not live_checkpoint.is_empty() and not game.finished:
		snapshot["live_checkpoint"] = live_checkpoint
	# Optional metadata keeps old slot-1 filenames and match snapshots intact.
	if setup_venue:
		snapshot["setup_venue"] = true
	if not Disk.write(slot_name(is_derived(game),slot),snapshot):
		return false
	if game.finished and record_history:
		record(game)
	return true

static func load_entry(derived: bool=false,slot: int=0) -> Dictionary:
	if not slot in [0,1,2]:
		return {}
	for raw in Disk.candidates(slot_name(derived,slot)):
		var game := State.new()
		if not str(raw.get("imported_identity","")).is_empty() and game.restore(raw) and game.clubs.any(func(id): return id>=6) and is_derived(game)==derived:
			return {"game":game,"setup_venue":raw.get("setup_venue",false)==true}
	return {}

static func load_current(derived: bool=false,slot: int=0) -> State:
	return load_entry(derived,slot).get("game")

static func preserve_finished(derived: bool,slot: int) -> bool:
	var old := load_current(derived,slot)
	return old==null or not old.finished or record(old)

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
