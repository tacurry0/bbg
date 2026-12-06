extends SceneTree
const Parks = preload("res://engine/special_park_catalog.gd")
const Rosters = preload("res://engine/imported_roster_catalog.gd")
const ParkMesh = preload("res://visual/special_park_mesh.gd")
var failed := false
func check(ok: bool,message: String) -> void:
	if not ok:
		failed = true
		push_error(message)

func _initialize() -> void:
	var base := Rosters.load_catalog()
	var commit: String = str(base.get("web_commit",""))
	var catalog := Parks.load_catalog(commit)
	check(not catalog.is_empty(),"special park staging loads")
	if not catalog.is_empty():
		for id in Parks.IDS:
			var park := Parks.by_id(catalog,id)
			for i in range(97):
				var angle := -PI/4.0+float(i)*PI/192.0
				check(is_equal_approx(Parks.fair_radius(park,angle),float(park["radii"][i])),"radius sample "+id)
				check(is_equal_approx(Parks.fence_height(park,angle),float(park["heights"][i])),"height sample "+id)
			for i in range(361):
				var angle := -PI+float(i)*PI/180.0
				check(is_equal_approx(Parks.boundary_radius(park,angle),float(park["boundary"][i])),"boundary sample "+id)
			var points := Parks.native_outline(park)
			check(points.size()>=97 and is_equal_approx(points[0].x,-float(park["outline"][0][0])),"native outline "+id)
			for decal in park["art"]["decals"]:
				check(FileAccess.file_exists(decal["native_asset"]),"park art exists "+id)
				check(FileAccess.get_sha256(decal["native_asset"])==decal["sha256"],"park art hash "+id)
			var geometry := ParkMesh.new()
			var built := geometry.build(park)
			check(built,"special park mesh builds "+id)
			if built:
				check(geometry.field_mesh.mesh.get_surface_count()==1 and geometry.fence_mesh.mesh.get_surface_count()==1,"field and fence surfaces "+id)
				check(geometry.field_points.size()==361 and geometry.fence_points.size()==97,"mesh sample counts "+id)
				check(geometry.art_meshes.size()==park["art"]["decals"].size(),"all source decals rendered "+id)
				for i in range(97):
					var v: Vector3 = geometry.fence_points[i]
					check(is_equal_approx(Vector2(v.x,v.z).length(),float(park["radii"][i])) and is_equal_approx(v.y,float(park["heights"][i])),"mesh fence matches source "+id)
				for art in geometry.art_meshes:
					check(art.mesh.get_surface_count()==1 and art.material_override.albedo_texture!=null,"textured art mesh "+id)
			geometry.free()
		var damaged := catalog.duplicate(true)
		damaged["parks"][0]["radii"][0] = -1
		check(Parks.validate(damaged,commit).is_empty(),"invalid radius rejected")
		damaged = catalog.duplicate(true)
		damaged["parks"][0]["art"]["decals"][0]["native_asset"] = "res://../bad.svg"
		check(Parks.validate(damaged,commit).is_empty(),"invalid asset path rejected")
		check(Parks.validate(catalog,"wrong").is_empty(),"source mismatch rejected")
	check(Parks.by_id(catalog,"unknown").is_empty(),"unknown park rejected")
	print("NIGHTBALL special park catalog: ","FAIL" if failed else "PASS")
	quit(1 if failed else 0)
