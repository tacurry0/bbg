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

## Read-only presentation API; not a replacement for Clubs or Rosters.
static func clubs_for(catalog: Dictionary,league: String) -> Array[Dictionary]:
	var result: Array[Dictionary] = []
	for club in catalog.get("clubs",[]):
		if league=="" or club.get("league")==league:
			result.append(club)
	return result

static func club_at(catalog: Dictionary,slot: int) -> Dictionary:
	var clubs: Array = catalog.get("clubs",[])
	if slot<0 or slot>=clubs.size():
		return {}
	return clubs[slot]

static func presentation(club: Dictionary) -> Dictionary:
	var meta: Dictionary = club.get("meta",{})
	return {"id":club.get("id",""),"name":meta.get("name",""),"short":meta.get("short",""),"mark":meta.get("mark",""),"logo_source":meta.get("logo"),"park_id":meta.get("park"),"primary":meta.get("color"),"accent":meta.get("accent"),"league":club.get("league","")}

static func player_at(catalog: Dictionary,slot: int,role: String,index: int) -> Dictionary:
	var club := club_at(catalog,slot)
	var roles: Dictionary = club.get("roles",{})
	var list: Array = roles.get(role,[])
	if index<0 or index>=list.size():
		return {}
	return list[index]

## Convert the pinned Web kit without modifying the stored source values.
const KIT_COLORS := ["shirt","pants","cap","visor","helmet","trim","letters","outline","number","stripe","socks"]
const KIT_PATTERNS := ["plain","pinstripe","contrast","panel","chevron"]

static func uniform_kit(club: Dictionary,home: bool) -> Dictionary:
	var meta: Dictionary = club.get("meta",{})
	var uniforms: Dictionary = meta.get("uniforms",{})
	var raw: Dictionary = uniforms.get("home" if home else "away",{})
	if raw.is_empty() or raw.get("pattern") not in KIT_PATTERNS:
		return {}
	var kit := raw.duplicate(true)
	for key in KIT_COLORS:
		var value: Variant = raw.get(key)
		if not value is String or not Color.html_is_valid(value):
			return {}
		kit[key] = Color(value)
	kit["short"] = str(meta.get("short","TEAM"))
	kit["mark"] = str(raw.get("capMark",""))
	return kit
