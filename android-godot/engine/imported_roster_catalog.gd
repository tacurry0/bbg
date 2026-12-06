extends RefCounted
## Separate import catalog. Legacy Rosters remains authoritative until save migration.
const PATH := "res://assets/generated/roster_catalog.json"

static func load_catalog(path: String = PATH) -> Dictionary:
	if not FileAccess.file_exists(path):
		return {}
	var parsed: Variant = JSON.parse_string(FileAccess.get_file_as_string(path))
	if not parsed is Dictionary or parsed.get("schema")!=1 or not parsed.get("clubs") is Array:
		return {}
	var clubs: Array = parsed["clubs"]
	var seen: Dictionary = {}
	for i in range(clubs.size()):
		var club: Variant = clubs[i]
		if not club is Dictionary or club.get("slot")!=i or not club.get("id") is String or seen.has(club["id"]):
			return {}
		seen[club["id"]] = true
	return parsed

static func club_by_id(catalog: Dictionary,id: String) -> Dictionary:
	for club in catalog.get("clubs",[]):
		if club["id"]==id:
			return club
	return {}
