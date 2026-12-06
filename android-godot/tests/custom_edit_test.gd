extends SceneTree
const Edit = preload("res://engine/custom_edit_store.gd")
const Catalog = preload("res://engine/imported_roster_catalog.gd")
const Disk = preload("res://engine/disk_store.gd")
var failed := false
func _initialize() -> void:
	call_deferred("run")
func check(value: bool,message: String) -> void:
	if not value:
		failed = true
		push_error(message)
func run() -> void:
	var base := Catalog.load_catalog()
	var derived := Catalog.load_derived(base)
	check(not base.is_empty() and not derived.is_empty(),"real catalogs")
	if base.is_empty() or derived.is_empty():
		quit(1)
		return
	var original := JSON.stringify([base,derived])
	var club: Dictionary = base["clubs"][0]
	var member: Dictionary = club["roles"]["b"][0]
	var key: String = member["membership_key"]
	var team := {"kind":"team","id":Edit.new_id("team"),"base_id":club["id"],"source_identity":Catalog.identity_key({"web_commit":base["web_commit"],"clubs":[club]}),"name":"編集球団","short":"編集","model":"normal","edits":{key:{"name":"編集選手","contact":88}}}
	check(not Edit.validate(team,base,derived).is_empty(),"team definition")
	var code := Edit.encode(team,base,derived)
	check(not code.is_empty() and Edit.decode(code,base,derived).get("id")==team["id"] and int(Edit.decode(code,base,derived).get("edits",{}).get(key,{}).get("contact",0))==88 and Edit.decode(code,base,derived).get("name")==team["name"] and Edit.decode(code,base,derived).get("edits",{}).get(key,{}).get("name")=="編集選手","Japanese sharing round trip")
	check(Edit.decode(code+"x",base,derived).is_empty(),"corrupt sharing rejected")
	var view := Edit.edited_profile(member,team)
	check(view["profile"]["contact"]==88 and view["user_game_ratings"]["contact"]==88,"user rating separate")
	check(view["source_evidence"]==Catalog.evidence(Catalog.engine_profile(member)),"source evidence unchanged")
	var bad := team.duplicate(true)
	bad["edits"][key]["stats"] = {"avg":0.999}
	check(Edit.validate(bad,base,derived).is_empty(),"observed data cannot be edited")
	bad = team.duplicate(true)
	bad["id"] = club["id"]
	check(Edit.validate(bad,base,derived).is_empty(),"reserved ID rejected")
	bad = team.duplicate(true)
	bad["edits"][key]["contact"] = 100
	check(Edit.validate(bad,base,derived).is_empty(),"out of range rejected")
	bad = team.duplicate(true)
	bad["source_identity"] = "wrong"
	check(Edit.validate(bad,base,derived).is_empty(),"source mismatch rejected")
	var spec := {}
	for field in Edit.LIMITS:
		var bounds: Array = Edit.LIMITS[field]
		spec[field] = (float(bounds[0])+float(bounds[1]))/2.0
	for field in Edit.OPTIONS:
		spec[field] = Edit.OPTIONS[field][0]
	var park := {"kind":"park","id":Edit.new_id("park"),"name":"編集球場","spec":spec}
	check(Edit.decode(Edit.encode(park,base,derived),base,derived)==park,"park sharing round trip")
	bad = park.duplicate(true)
	bad["spec"]["center"] = 999
	check(Edit.validate(bad,base,derived).is_empty(),"park bounds")
	var dir := DirAccess.open("user://")
	var protected := {"nightball_match_v1.json":{"sentinel":1},"nightball_imported_match_v1.json":{"sentinel":2},"nightball_derived_match_v1.json":{"sentinel":3}}
	var hashes := {}
	for file in protected:
		check(Disk.write(file,protected[file]),"seed protected fixture")
		hashes[file] = FileAccess.get_sha256("user://"+file)
	check(Edit.upsert(team,base,derived),"save team")
	check(not Edit.upsert(team,base,derived),"duplicate import rejected")
	check(Edit.upsert(park,base,derived),"save park")
	check(Edit.load_library(base,derived)["definitions"].size()==2,"reload both")
	check(Edit.upsert(team,base,derived,true),"explicit replacement")
	for file in hashes:
		check(FileAccess.get_sha256("user://"+file)==hashes[file],"protected byte hash "+file)
	check(JSON.stringify([base,derived])==original,"catalog unchanged")
	print("NIGHTBALL custom edit: ","FAIL" if failed else "PASS")
	quit(1 if failed else 0)
