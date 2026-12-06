extends RefCounted
# Original fictional clubs for the native edition, not licensed real-team kits.
const CLUBS := [
	["NIGHT OWLS","OWL","N","#2765a6","#f4f1e7","#9ddcff","plain"],
	["RED FOXES","FOX","F","#bd3e56","#f4f1e7","#f5c875","plain"],
	["GREEN FALCONS","FAL","G","#185348","#e8efca","#e5bf58","stripe"],
	["OCEAN MARINERS","MAR","M","#176b82","#e3f3f5","#72dce6","stripe"],
	["GOLDEN WOLVES","WOL","W","#a47724","#fff2d2","#e5b14a","plain"],
	["VIOLET COMETS","COM","C","#64449c","#eee8fa","#d1a8ff","stripe"]
]
const Imported = preload("res://engine/imported_roster_catalog.gd")
static var preview_catalog: Dictionary = {}
static var derived_preview: Dictionary = {}

# Explicit, isolated test/session registry. Never auto-enable from disk.
static func enable_imported_preview(catalog: Dictionary) -> bool:
	if catalog.get("schema")!=1 or catalog.get("clubs",[]).size()!=34:
		return false
	preview_catalog = catalog
	derived_preview = {}
	return true

static func enable_derived_preview(base: Dictionary,staging: Dictionary) -> bool:
	if Imported.validate_derived(base,staging).is_empty() or not enable_imported_preview(base):
		return false
	derived_preview = staging
	return true

static func disable_imported_preview() -> void:
	preview_catalog = {}
	derived_preview = {}

static func imported_club(id: int) -> Dictionary:
	if id>=40:
		return Imported.derived_at(derived_preview,id)
	return Imported.club_at(preview_catalog,id-CLUBS.size()) if id>=CLUBS.size() else {}

static func preview_valid(id: int) -> bool:
	return valid(id) or not imported_club(id).is_empty()

static func valid(id: int) -> bool:
	return id >= 0 and id < CLUBS.size()

static func kit(id: int, home: bool) -> Dictionary:
	var imported := imported_club(id)
	if not imported.is_empty():
		var result := Imported.uniform_kit(imported,home)
		if not result.is_empty():
			result["name"] = imported["meta"]["name"]
			return result
	var row: Array = CLUBS[clampi(id,0,CLUBS.size()-1)]
	return {"name":row[0],"short":row[1],"mark":row[2],"cap":Color(row[3]),"shirt":Color(row[4]) if home else Color(row[3]),"pants":Color("#f4f1e7") if home else Color("#dfdfdf"),"trim":Color(row[5]),"pattern":row[6],"letters":Color(row[3]) if home else Color.WHITE}

## Display row for legacy and opt-in imported identities.
static func display_row(id: int) -> Array:
	var imported := imported_club(id)
	if imported.is_empty():
		return CLUBS[clampi(id,0,CLUBS.size()-1)]
	var meta := Imported.presentation(imported)
	var uniform := Imported.uniform_kit(imported,true)
	return [meta["name"],meta["short"],uniform.get("mark",meta["mark"]),str(meta["primary"]),str(meta["accent"]),str(meta["accent"]),uniform.get("pattern","plain")]

## Model choice follows the source club, including dream-custom members.
static func mascot_for(id: int,profile: Dictionary) -> String:
	var club := imported_club(id)
	var meta: Dictionary = club.get("meta",{})
	if id==47:
		var source_team: String = str(profile.get("teamId",""))
		for candidate in derived_preview.get("clubs",[]):
			if candidate.get("id")==source_team:
				meta = candidate["meta"]
				break
	var model: String = str(meta.get("customModel",""))
	if model=="yosi":
		var kind: String = str(profile.get("mascot",""))
		if not kind in ["rabbit","bear","cat","pig","dog","chick"]:
			var choices: Dictionary = meta.get("yosiModels",{})
			kind = str(choices.get(str(int(profile.get("no",0))),"rabbit"))
		return "yosi-"+kind if kind in ["rabbit","bear","cat","pig","dog","chick"] else "yosi-rabbit"
	return model if model in ["momonga","mochi","mochi-lion","mie"] else "normal"

static func session_identity(derived: bool=false) -> String:
	var base := Imported.identity_key(preview_catalog)
	if not derived:
		return base
	if derived_preview.is_empty():
		return ""
	return (base+":"+Imported.identity_key(derived_preview)).sha256_text()
