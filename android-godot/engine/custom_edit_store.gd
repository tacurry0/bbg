extends RefCounted
## User definitions are isolated deltas, never patches to pinned catalog or match saves.
const Disk = preload("res://engine/disk_store.gd")
const Catalog = preload("res://engine/imported_roster_catalog.gd")
const FILE := "nightball_custom_edits_v1.json"
const PREFIX := "NBEDIT1."
const MAX_CODE := 262144
const MAX_DEFS := 32
const BAT := ["contact","power","run","field","arm"]
const ARM := ["velocity","control","movement","stamina"]
const MODELS := ["normal","mochi","mochi-lion","mie","momonga","yosi"]
const LIMITS := {"left":[55,160],"leftGap":[55,180],"leftCenter":[60,180],"leftDeep":[60,200],"center":[70,200],"rightDeep":[60,200],"rightCenter":[60,180],"rightGap":[55,180],"right":[55,160],"wallHeight":[0.5,25],"foulWidth":[5,35],"trackWidth":[0,12],"infieldSize":[24,45],"bounce":[0.55,1.45],"roll":[0.5,1.5],"wallRebound":[0.05,0.85]}
const OPTIONS := {"fieldArt":["standard","mochi-face","mochi-logos","mie-face","mie-logos","momonga-face","momonga-logos","yosi-face","yosi-logos"],"surface":["grass","artificial","dirt"],"fenceShape":["curve","straight"],"venue":["outdoor","dome","retractable","school"]}

static func valid_id(id: Variant,kind: String) -> bool:
	if not id is String:
		return false
	var pattern := RegEx.new()
	pattern.compile("^nb-edit-"+kind+"-[0-9a-f]{32}$")
	return pattern.search(id)!=null

static func new_id(kind: String) -> String:
	return "nb-edit-"+kind+"-"+Crypto.new().generate_random_bytes(16).hex_encode() if kind in ["team","park"] else ""

static func clean_name(value: Variant,max_len: int) -> bool:
	if not value is String or value.is_empty() or value.length()>max_len or value.strip_edges()!=value:
		return false
	for i in range(value.length()):
		if value.unicode_at(i)<32 or value.unicode_at(i)==127 or value[i] in ["<",">","&"]:
			return false
	return true

static func number(value: Variant,low: float,high: float,whole: bool=false) -> bool:
	if not (value is int or value is float):
		return false
	var v := float(value)
	return is_finite(v) and v>=low and v<=high and (not whole or floor(v)==v)

static func only_keys(row: Dictionary,keys: Array) -> bool:
	for key in row:
		if key not in keys:
			return false
	return true

static func source_club(base: Dictionary,derived: Dictionary,id: String) -> Dictionary:
	for catalog in [base,derived]:
		for club in catalog.get("clubs",[]):
			if club.get("id")==id:
				return club
	return {}

static func validate_team(raw: Variant,base: Dictionary,derived: Dictionary) -> Dictionary:
	if not raw is Dictionary or not only_keys(raw,["kind","id","base_id","source_identity","name","short","model","edits"]):
		return {}
	if raw.get("kind")!="team" or not valid_id(raw.get("id"),"team") or not clean_name(raw.get("name"),24) or not clean_name(raw.get("short"),12) or raw.get("model") not in MODELS or not raw.get("base_id") is String:
		return {}
	var club := source_club(base,derived,raw["base_id"])
	if club.is_empty() or raw.get("source_identity")!=Catalog.identity_key({"web_commit":base.get("web_commit",""),"clubs":[club]}):
		return {}
	var edits: Variant = raw.get("edits")
	if not edits is Dictionary:
		return {}
	var roles: Dictionary = club.get("roles",{})
	var allowed := {}
	for role in ["b","p","rb","rp"]:
		for member in roles.get(role,[]):
			allowed[member["membership_key"]] = ARM if role in ["p","rp"] else BAT
	if edits.size()>allowed.size():
		return {}
	for key in edits:
		var delta: Variant = edits[key]
		if not allowed.has(key) or not delta is Dictionary or delta.is_empty() or not only_keys(delta,allowed[key]+["name"]):
			return {}
		for field in delta:
			if field=="name":
				if not clean_name(delta[field],24):
					return {}
			elif not number(delta[field],100 if field=="velocity" else 1,165 if field=="velocity" else 99,true):
				return {}
	return raw.duplicate(true)

static func validate_park(raw: Variant) -> Dictionary:
	if not raw is Dictionary or not only_keys(raw,["kind","id","name","spec"]) or raw.get("kind")!="park" or not valid_id(raw.get("id"),"park") or not clean_name(raw.get("name"),24):
		return {}
	var spec: Variant = raw.get("spec")
	if not spec is Dictionary or not only_keys(spec,LIMITS.keys()+OPTIONS.keys()):
		return {}
	for key in LIMITS:
		var bounds: Array = LIMITS[key]
		if not number(spec.get(key),bounds[0],bounds[1]):
			return {}
	for key in OPTIONS:
		if spec.get(key) not in OPTIONS[key]:
			return {}
	return raw.duplicate(true)

static func validate(raw: Variant,base: Dictionary,derived: Dictionary) -> Dictionary:
	if not raw is Dictionary:
		return {}
	if raw.get("kind")=="team":
		return validate_team(raw,base,derived)
	if raw.get("kind")=="park":
		return validate_park(raw)
	return {}

## Source profile is not modified. Explicit user ratings are marked separately
## and never presented as measured observations.
static func edited_profile(member: Dictionary,definition: Dictionary) -> Dictionary:
	var original := Catalog.engine_profile(member)
	var result := original.duplicate(true)
	var delta: Dictionary = definition.get("edits",{}).get(member.get("membership_key",""),{})
	var ratings := {}
	for field in delta:
		result[field] = delta[field]
		if field in BAT or field in ARM:
			ratings[field] = delta[field]
	result["custom_game_ratings"] = ratings
	result["custom_rating_origin"] = "user-edited"
	return {"profile":result,"source_evidence":Catalog.evidence(original),"user_game_ratings":ratings}

static func encode(raw: Variant,base: Dictionary,derived: Dictionary) -> String:
	var def := validate(raw,base,derived)
	if def.is_empty():
		return ""
	var payload := JSON.stringify(def).to_utf8_buffer()
	var code := PREFIX+Marshalls.raw_to_base64(payload)+"."+payload.hex_encode().sha256_text()
	return code if code.length()<=MAX_CODE else ""

static func decode(code: String,base: Dictionary,derived: Dictionary) -> Dictionary:
	if code.length()>MAX_CODE or not code.begins_with(PREFIX):
		return {}
	var parts := code.split(".")
	if parts.size()!=3:
		return {}
	var bytes := Marshalls.base64_to_raw(parts[1])
	if bytes.is_empty() or Marshalls.raw_to_base64(bytes)!=parts[1] or bytes.hex_encode().sha256_text()!=parts[2]:
		return {}
	return validate(JSON.parse_string(bytes.get_string_from_utf8()),base,derived)

static func valid_library(raw: Variant,base: Dictionary,derived: Dictionary) -> bool:
	if not raw is Dictionary or raw.get("schema")!=1 or not raw.get("definitions") is Array or raw["definitions"].size()>MAX_DEFS:
		return false
	var seen := {}
	for row in raw["definitions"]:
		var def := validate(row,base,derived)
		if def.is_empty() or seen.has(def["id"]):
			return false
		seen[def["id"]] = true
	return true

static func load_library(base: Dictionary,derived: Dictionary) -> Dictionary:
	for raw in Disk.candidates(FILE):
		if valid_library(raw,base,derived):
			return raw
	return {} if Disk.exists(FILE) else {"schema":1,"definitions":[]}

static func upsert(raw: Variant,base: Dictionary,derived: Dictionary,replace_existing: bool=false) -> bool:
	var def := validate(raw,base,derived)
	var library := load_library(base,derived)
	if def.is_empty() or library.is_empty():
		return false
	var rows: Array = library["definitions"]
	for i in range(rows.size()):
		if rows[i]["id"]==def["id"]:
			if not replace_existing:
				return false
			rows[i] = def
			return Disk.write(FILE,library)
	if rows.size()>=MAX_DEFS:
		return false
	rows.append(def)
	return Disk.write(FILE,library)
