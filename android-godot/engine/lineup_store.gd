extends RefCounted
const Disk = preload("res://engine/disk_store.gd")
const Rosters = preload("res://engine/rosters.gd")
const Clubs = preload("res://engine/clubs.gd")
const PATH := "nightball_lineups_v1.json"

static func path_for(club: int) -> String:
	return "nightball_derived_lineups_v1.json" if club>=40 else ("nightball_imported_lineups_v1.json" if club>=6 else PATH)

static func read_all(club: int=0) -> Dictionary:
	var identity := Clubs.session_identity(club>=40) if club>=6 else ""
	for data in Disk.candidates(path_for(club)):
		if data.get("version")==1 and data.get("clubs") is Dictionary and (club<6 or (not identity.is_empty() and data.get("identity")==identity)):
			return data
	var result := {"version":1,"clubs":{}}
	if club>=6:
		result["identity"] = identity
	return result

static func get_order(club: int,pitching: bool) -> Array:
	var data := read_all(club)
	var row: Variant = data["clubs"].get(str(club),{})
	var saved: Variant = row.get("pitching" if pitching else "batting") if row is Dictionary else null
	if Rosters.valid_order(saved,club,pitching):
		return saved.map(func(id): return int(id))
	if club>=6:
		return Clubs.Imported.starting_indices(Clubs.imported_club(club),pitching)
	return Rosters.DEFAULT_PITCHING.duplicate() if pitching else Rosters.DEFAULT_BATTING.duplicate()

static func save_order(club: int,batting: Array,pitching: Array) -> bool:
	if not Rosters.valid_order(batting,club) or not Rosters.valid_order(pitching,club,true):
		return false
	var data := read_all(club)
	if club>=6 and str(data.get("identity","")).is_empty():
		return false
	data["clubs"][str(club)] = {"batting":batting.duplicate(),"pitching":pitching.duplicate()}
	return Disk.write(path_for(club),data)
