extends RefCounted
const Disk = preload("res://engine/disk_store.gd")
const Rosters = preload("res://engine/rosters.gd")
const PATH := "nightball_lineups_v1.json"

static func read_all() -> Dictionary:
	for data in Disk.candidates(PATH):
		if data.get("version")==1 and data.get("clubs") is Dictionary:
			return data
	return {"version":1,"clubs":{}}

static func get_order(club: int,pitching: bool) -> Array:
	var data := read_all()
	var row: Variant = data["clubs"].get(str(club),{})
	var saved: Variant = row.get("pitching" if pitching else "batting") if row is Dictionary else null
	if Rosters.valid_order(saved,club,pitching):
		return saved.map(func(id): return int(id))
	return Rosters.DEFAULT_PITCHING.duplicate() if pitching else Rosters.DEFAULT_BATTING.duplicate()

static func save_order(club: int,batting: Array,pitching: Array) -> bool:
	if not Rosters.valid_order(batting,club) or not Rosters.valid_order(pitching,club,true):
		return false
	var data := read_all()
	data["clubs"][str(club)] = {"batting":batting.duplicate(),"pitching":pitching.duplicate()}
	return Disk.write(PATH,data)
