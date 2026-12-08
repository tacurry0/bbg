extends RefCounted
const PATH := "user://nightball_match_v1.json"
const TEMP := "user://nightball_match_v1.tmp"
const BACKUP := "user://nightball_match_v1.bak"
const MatchState = preload("res://engine/match_state.gd")
const Disk = preload("res://engine/disk_store.gd")
const Archive = preload("res://engine/match_archive.gd")
const CUP_SLOT := 3
const SEASON_SLOT := 4
const SELECTION := "nightball_active_slot.json"
static var active_slot: int = 0
static var exhibition_slot: int = 0

static func restore_exhibition_slot() -> void:
	for config in Disk.candidates(SELECTION):
		var value: Variant = config.get("slot")
		if (value is int or value is float) and is_finite(float(value)) and float(value)==floorf(float(value)) and float(value)>=0.0 and float(value)<=2.0:
			exhibition_slot = int(value)
			break
	active_slot = exhibition_slot

static func select_exhibition_slot(slot: int) -> bool:
	if slot<0 or slot>2 or not Disk.write(SELECTION,{"slot":slot}):
		return false
	exhibition_slot = slot
	active_slot = slot
	return true

static func name_for(slot: int) -> String:
	if slot==SEASON_SLOT:
		return "nightball_season_match.json"
	return PATH.get_file() if slot==0 else ("nightball_cup_match.json" if slot==CUP_SLOT else "nightball_match_slot%d.json" % (slot+1))

static func new_id() -> String:
	return Crypto.new().generate_random_bytes(16).hex_encode()

static func save(state,record_history: bool=true,live_checkpoint: Dictionary={}) -> bool:
	for id in state.clubs:
		if not MatchState.Clubs.valid(id):
			return false
	if state.match_id.is_empty():
		state.match_id = new_id()
	var snapshot: Dictionary = state.snapshot()
	if not live_checkpoint.is_empty() and not state.finished:
		snapshot["live_checkpoint"] = live_checkpoint
	if not Disk.write(name_for(active_slot),snapshot):
		return false
	# Primary save success is independent of archive failure: no false rollback.
	if state.finished and record_history:
		Archive.record(state)
	return true

static func load_slot(slot: int):
	var name := name_for(slot)
	var sources := Disk.candidates(name)
	# Preserve the old backup filename used in <=0.15.
	if slot==0 and FileAccess.file_exists(BACKUP):
		var legacy: Variant = JSON.parse_string(FileAccess.get_file_as_string(BACKUP))
		if legacy is Dictionary:
			sources.append(legacy)
	for data in sources:
		# Legacy slots never accept imported saves, even with the catalog enabled.
		if not str(data.get("imported_identity","")).is_empty():
			continue
		var state := MatchState.new()
		if state.restore(data):
			# Stable ID for a legacy file, until its next primary write.
			if state.match_id.is_empty():
				state.match_id = JSON.stringify(data).sha256_text().substr(0,32)
			return state
	return null

static func load_match():
	return load_slot(active_slot)

static func preserve_finished(slot: int) -> bool:
	var old = load_slot(slot)
	return old==null or not old.finished or Archive.record(old)

static func clear() -> void:
	var dir := DirAccess.open("user://")
	if dir!=null:
		var name := name_for(active_slot)
		var names: Array[String] = [name,name+".tmp",name+".bak"]
		if active_slot==0:
			names.append_array([TEMP.get_file(),BACKUP.get_file()])
		for path in names:
			if dir.file_exists(path):
				dir.remove(path)
