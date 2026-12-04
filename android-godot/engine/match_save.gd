extends RefCounted
const PATH := "user://nightball_match_v1.json"
const TEMP := "user://nightball_match_v1.tmp"
const BACKUP := "user://nightball_match_v1.bak"
const MatchState = preload("res://engine/match_state.gd")

static func save(state) -> bool:
	var file := FileAccess.open(TEMP, FileAccess.WRITE)
	if file == null:
		return false
	file.store_string(JSON.stringify(state.snapshot()))
	file.flush()
	file.close()
	var directory := DirAccess.open("user://")
	if directory == null:
		return false
	# Keep a recovery copy until the new write has been installed.
	if directory.file_exists(PATH.get_file()):
		if directory.file_exists(BACKUP.get_file()):
			directory.remove(BACKUP.get_file())
		if directory.rename(PATH.get_file(), BACKUP.get_file()) != OK:
			return false
	if directory.rename(TEMP.get_file(), PATH.get_file()) != OK:
		if directory.file_exists(BACKUP.get_file()):
			directory.rename(BACKUP.get_file(), PATH.get_file())
		return false
	return true

static func load_match():
	for path in [PATH, BACKUP]:
		if not FileAccess.file_exists(path):
			continue
		var data: Variant = JSON.parse_string(FileAccess.get_file_as_string(path))
		if data is Dictionary:
			var state := MatchState.new()
			if state.restore(data):
				return state
	return null

static func clear() -> void:
	var directory := DirAccess.open("user://")
	if directory != null:
		for path in [PATH, TEMP, BACKUP]:
			if directory.file_exists(path.get_file()):
				directory.remove(path.get_file())
