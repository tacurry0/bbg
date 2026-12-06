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

const DERIVED_PATH := "res://assets/generated/derived_roster_staging.json"
const DERIVED_IDS := ["custom-team-mochinyami","custom-team-miichan","custom-team-momonga","custom-team-yosistamp","dream-cpbl","dream-npb","dream-kbo","dream-custom"]

## Read-only staging reader. Never append to the active catalog: its identity
## fingerprint is used by existing imported saves.
static func load_derived(base: Dictionary,path: String = DERIVED_PATH) -> Dictionary:
	if not FileAccess.file_exists(path):
		return {}
	var parsed: Variant = JSON.parse_string(FileAccess.get_file_as_string(path))
	return validate_derived(base,parsed)

static func validate_derived(base: Dictionary,raw: Variant) -> Dictionary:
	if not raw is Dictionary or raw.get("schema")!=1 or raw.get("status")!="staging-only" or raw.get("web_commit")!=base.get("web_commit") or base.get("clubs",[]).size()!=34 or raw.get("base_clubs")!=34 or raw.get("base_memberships")!=1725:
		return {}
	var clubs: Variant = raw.get("clubs")
	if not clubs is Array or clubs.size()!=DERIVED_IDS.size():
		return {}
	var seen := {}
	var counts := [0,0]
	for i in range(clubs.size()):
		var club: Variant = clubs[i]
		if not club is Dictionary or club.get("id")!=DERIVED_IDS[i] or club.get("slot")!=34+i or club.get("engine_id")!=40+i or club.get("league")!=("custom" if i<4 else "dream"):
			return {}
		var meta: Variant = club.get("meta")
		var roles: Variant = club.get("roles")
		if not meta is Dictionary or meta.get("id")!=club["id"] or not roles is Dictionary or roles.size()!=4:
			return {}
		var active_ids := {"b":{},"p":{}}
		for role in ["b","p","rb","rp"]:
			var rows: Variant = roles.get(role)
			if not rows is Array:
				return {}
			for row in rows:
				if not row is Dictionary or row.get("role")!=role or not row.get("source_id") is String or str(row["source_id"]).is_empty() or not row.get("raw") is Dictionary:
					return {}
				var key: String = str(club["id"])+"/"+str(role)+"/"+str(row["source_id"])
				if row.get("membership_key")!=key or seen.has(key) or row["raw"].get("id")!=row["source_id"]:
					return {}
				seen[key] = true
				counts[0 if i<4 else 1]+=1
				if role in active_ids:
					active_ids[role][row["source_id"]] = true
		var order: Variant = meta.get("startingOrder")
		if not order is Array or order.size()!=9 or not active_ids["p"].has(meta.get("startingPitcherId")):
			return {}
		var starters := {}
		for id in order:
			if not active_ids["b"].has(id) or starters.has(id):
				return {}
			starters[id] = true
	if counts!=[226,136]:
		return {}
	return raw

static func derived_at(staging: Dictionary,engine_id: int) -> Dictionary:
	var clubs: Array = staging.get("clubs",[])
	var index := engine_id-40
	if index<0 or index>=clubs.size():
		return {}
	return clubs[index]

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

## Engine-facing isolated profiles. The old six clubs are not switched over here.
## Keep original evidence intact; unsupported pitch types are listed separately.
const ENGINE_PITCHES := ["FAST","SLIDER","FORK","CURVE","CHANGE","CUTTER", "SINKER", "SHOOT", "SPLIT", "VSLIDER", "SLOWCURVE", "KNUCKLE", "TWOSEAM", "SWEEPER", "KNUCKLECURVE", "SLURVE", "POWERCURVE", "SCREW", "ONESEAM", "PALM", "SLOWBALL"]

static func engine_profile(row: Dictionary) -> Dictionary:
	var raw: Dictionary = row.get("raw",{})
	if raw.is_empty():
		return {}
	var p := raw.duplicate(true)
	p["source_id"] = row.get("source_id","")
	p["membership_key"] = row.get("membership_key","")
	p["id"] = row.get("legacy_id",p["source_id"])
	p["no"] = int(raw.get("no",0))
	p["positions"] = raw.get("positions",[raw.get("pos","DH")])
	if row.get("role") in ["p","rp"]:
		p["hand"] = raw.get("throwHand",raw.get("hand","R"))
		var specs: Dictionary = {}
		var unsupported: Array = []
		var details: Dictionary = raw.get("pitchDetails",{})
		for kind in raw.get("pitches",[]):
			var key := str(kind).to_upper()
			if key not in ENGINE_PITCHES:
				unsupported.append(kind)
				continue
			var spec: Dictionary = details.get(kind,{})
			specs[key] = spec.duplicate(true)
			# The live Match.begin_delivery consumes speed and break_scale.
			# Keep source camelCase and evidence unchanged; add engine alias only.
			if spec.has("speed"):
				specs[key]["kmh"] = spec["speed"]
			if spec.has("breakScale"):
				specs[key]["break_scale"] = spec["breakScale"]
		p["source_pitches"] = raw.get("pitches",[]).duplicate(true)
		p["unsupported_pitches"] = unsupported
		p["pitches"] = specs
	return p

static func engine_players(club: Dictionary,pitching: bool = false) -> Array[Dictionary]:
	var result: Array[Dictionary] = []
	var roles: Dictionary = club.get("roles",{})
	for row in roles.get("p" if pitching else "b",[]):
		result.append(engine_profile(row))
	return result

static func starting_indices(club: Dictionary,pitching: bool = false) -> Array[int]:
	var players := engine_players(club,pitching)
	var meta: Dictionary = club.get("meta",{})
	var ids: Array = [meta.get("startingPitcherId","")] if pitching else meta.get("startingOrder",[])
	var result: Array[int] = []
	var target := 3 if pitching else 9
	for id in ids:
		for i in range(players.size()):
			if players[i]["source_id"]==id and i not in result:
				result.append(i)
				break
	for i in range(players.size()):
		if result.size()>=target:
			break
		if i not in result:
			result.append(i)
	return result

## Fingerprint ordered membership identities and the pinned source; never reinterpret indices.
static func identity_key(catalog: Dictionary) -> String:
	var rows: Array = []
	for club in catalog.get("clubs",[]):
		var roles: Dictionary = club.get("roles",{})
		var ids: Array = [club.get("id","")]
		for role in ["b","p","rb","rp"]:
			ids.append(roles.get(role,[]).map(func(row): return row.get("membership_key","")))
		rows.append(ids)
	return JSON.stringify([catalog.get("web_commit",""),rows]).sha256_text()

## Evidence view: source observations, derived game ratings and simulated records
## are distinct. Never substitute a rating or zero for a missing observation.
static func evidence(profile: Dictionary) -> Dictionary:
	var observed: Dictionary = {}
	var stats: Variant = profile.get("stats")
	var source := str(profile.get("sourceUrl",profile.get("source","")))
	if stats is Dictionary and not source.is_empty() and source!="<null>":
		observed = stats.duplicate(true)
	var matchup: Variant = profile.get("matchupEvidence")
	var splits: Variant = null
	if matchup is Dictionary and matchup.get("estimated")==false and matchup.get("splits") is Dictionary:
		splits = {}
		for hand in ["R","L"]:
			var row: Variant = matchup["splits"].get(hand)
			if row is Dictionary and row.get("estimated")==false and row.get("source") is String and not str(row["source"]).is_empty():
				splits[hand] = row.duplicate(true)
		if splits.is_empty():
			splits = null
	var measured_speeds := {}
	var pitch_details: Variant = profile.get("pitchDetails")
	if pitch_details is Dictionary:
		for kind in pitch_details:
			var detail: Variant = pitch_details[kind]
			if not detail is Dictionary:
				continue
			if detail.get("measuredAverage") is float or detail.get("measuredAverage") is int:
				if float(detail.get("samples",0))>0 and detail.get("sourceUrl") is String and not str(detail["sourceUrl"]).is_empty():
					measured_speeds[kind] = {"average":detail["measuredAverage"],"maximum":detail.get("measuredMax"),"samples":detail["samples"],"source":detail["sourceUrl"]}
	var ratings := {}
	for key in ["contact","power","run","field","arm","control","stamina","movement","velocity"]:
		if profile.has(key):
			ratings[key] = profile[key]
	return {"source":source,"source_stats":observed,"stats_period":profile.get("statsPeriod"),"stats_level":profile.get("statsLevel"),"observed_splits":splits,"matchup_evidence":matchup,"measured_pitch_samples":measured_speeds,"velocity_evidence":profile.get("velocityEvidence"),"position_evidence":profile.get("positionEvidence"),"pitch_evidence":profile.get("pitchEvidence"),"game_ratings":ratings,"ratings_based_on_stats":profile.get("ratingsBasedOnStats"),"estimates":profile.get("estimates",[]),"trait":profile.get("trait"),"hand_estimated":profile.get("handEstimated"),"speed_estimated":profile.get("speedEstimated")}

