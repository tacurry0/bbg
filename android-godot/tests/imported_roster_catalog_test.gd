extends SceneTree
const Catalog = preload("res://engine/imported_roster_catalog.gd")
const Legacy = preload("res://engine/rosters.gd")
const JerseyArt = preload("res://visual/jersey_art.gd")
var failures := 0

func check(ok: bool,label: String) -> void:
	if not ok:
		failures+=1
		push_error(label)

# JSON numbers arrive as floats in Godot; preserve the original payload.
# Accept only nonnegative integral numeric values or digit-only strings.
static func number_key(value: Variant) -> String:
	if value is int or value is float:
		var n := float(value)
		if not is_finite(n) or n<0 or n!=floorf(n) or n>9999:
			return ""
		return str(int(n))
	if value is String:
		if value.is_empty() or value.length()>4:
			return ""
		for ch in value:
			if ch<"0" or ch>"9":
				return ""
		return str(int(value))
	return ""

func _initialize() -> void:
	check(number_key(28.0)=="28","JSON integral number")
	check(number_key("28")=="28","string number")
	check(number_key(0)=="0","zero number")
	check(number_key(28.5).is_empty(),"reject fractional number")
	check(number_key("28x").is_empty(),"reject malformed number")
	check(number_key(null).is_empty(),"reject missing number")
	var catalog := Catalog.load_catalog()
	check(not catalog.is_empty(),"catalog load")
	check(Catalog.clubs_for(catalog,"").size()==34,"all clubs")
	var counts := {"cpbl":6,"npb":14,"kbo":10,"apbc":4}
	var total := 0
	var kits := 0
	var engine_profiles := 0
	var patterns: Dictionary = {}
	for league in counts:
		var clubs := Catalog.clubs_for(catalog,league)
		check(clubs.size()==counts[league],"league count "+league)
		for club in clubs:
			var meta := Catalog.presentation(club)
			check(not str(meta["name"]).is_empty(),"club name")
			check(meta["park_id"] is String and not str(meta["park_id"]).is_empty(),"park mapping "+str(club["id"]))
			check(meta["primary"] is String and meta["accent"] is String,"kit colors "+str(club["id"]))
			for home in [true,false]:
				var kit := Catalog.uniform_kit(club,home)
				check(not kit.is_empty(),"uniform "+str(club["id"]))
				if not kit.is_empty():
					kits+=1
					patterns[kit["pattern"]]=true
					for key in Catalog.KIT_COLORS:
						check(kit[key] is Color,"native kit color "+key)
					var side := "home" if home else "away"
					var source: Dictionary = club["meta"]["uniforms"][side]
					check(kit["shirt"]==Color(source["shirt"]) and kit["mark"]==source["capMark"],"source shirt/cap mark")
					var texture := JerseyArt.texture(kit,18)
					check(texture!=null and texture.get_size()==Vector2(512,256),"native jersey raster")
					var pants := JerseyArt.pants_texture(kit)
					check(pants!=null and pants.get_size()==Vector2(128,32),"native pants raster")
			for pitching in [false,true]:
				var profiles := Catalog.engine_players(club,pitching)
				var order := Catalog.starting_indices(club,pitching)
				check(order.size()==(3 if pitching else 9),"engine starting order")
				for profile in profiles:
					engine_profiles+=1
					check(not str(profile["id"]).is_empty() and profile["no"] is int,"engine identity")
					check(profile.get("stats") is Dictionary,"source stats preserved")
					if pitching:
						check(profile["pitches"] is Dictionary and profile["source_pitches"] is Array,"pitch adapter")
						for kind in profile["pitches"]:
							check(kind in Catalog.ENGINE_PITCHES,"supported pitch")
					else:
						check(profile["positions"] is Array,"field positions")
						for key in ["contact","power","run","field","arm"]:
							check(profile.has(key),"batter ability "+key)
				for idx in order:
					check(idx>=0 and idx<profiles.size(),"engine lineup index")
			for role in ["b","p","rb","rp"]:
				total+=club["roles"][role].size()
	check(total==1725,"membership count")
	check(engine_profiles==1715,"active engine profiles")
	check(kits==68 and patterns.size()==5,"68 uniform presets / five patterns")
	check(Catalog.uniform_kit({},true).is_empty(),"missing uniform safe fallback")
	var matched := 0
	for slot in range(6):
		for pitching in [false,true]:
			var old := Legacy.players(slot,pitching)
			for index in range(old.size()):
				var row := Catalog.player_at(catalog,slot,"p" if pitching else "b",index)
				check(row.get("legacy_id")==old[index]["id"],"legacy id "+str(slot)+"/"+str(index))
				var raw: Dictionary = row.get("raw",{})
				check(raw.get("name")==old[index]["name"],"legacy name")
				var imported_number := number_key(raw.get("no"))
				var legacy_number := number_key(old[index]["no"])
				check(not imported_number.is_empty() and imported_number==legacy_number,"legacy number %s: %s vs %s" % [str(old[index]["id"]),str(raw.get("no")),str(old[index]["no"])])
				matched+=1
	check(matched==180,"legacy count")
	check(Catalog.club_at(catalog,-1).is_empty(),"negative slot")
	check(Catalog.club_at(catalog,34).is_empty(),"out of range slot")
	check(Catalog.player_at(catalog,0,"b",-1).is_empty(),"negative player index")
	if failures==0:
		print("NIGHTBALL native roster catalog: PASS (34 clubs, 1725 memberships, 180 legacy)")
	quit(0 if failures==0 else 1)
