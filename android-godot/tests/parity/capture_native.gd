extends SceneTree
## Frozen visual-only benchmark. Does not start or save a game.
const Manifest := "res://tests/parity/cases.json"
const State = preload("res://engine/match_state.gd")
const Graphics = preload("res://visual/graphics_settings.gd")
const Athlete = preload("res://visual/athlete.gd")
const Sim = preload("res://engine/ball_sim.gd")
const Mascots = preload("res://visual/mascot_model.gd")
const OUTPUT := "/tmp/nightball-parity/native"
var errors: int = 0
var results: Array = []
var web_cases: Dictionary = {}
const KIT_COLORS := ["shirt","pants","cap","helmet","visor","trim","letters","outline","number","stripe","socks"]

func _initialize() -> void:
	call_deferred("run")

func vector(v: Vector3) -> Array:
	return [v.x,v.y,v.z]

func color_hex(value: Color) -> String:
	return "#"+value.to_html(false)

func apply_reference(actor: Athlete,reference: Dictionary,match_skin: bool = true) -> void:
	var raw: Dictionary = reference["kit"]
	var kit: Dictionary = raw.duplicate()
	for key in KIT_COLORS:
		kit[key] = Color.from_string(str(raw[key]),Color.WHITE)
	kit["short"] = str(raw["wordmark"])
	kit["mark"] = str(raw["capMark"])
	kit["sleeve"] = kit["trim"] if raw["pattern"]=="contrast" else kit["shirt"]
	actor.set_kit(kit)
	if match_skin:
		actor.set_visual_skin(Color.from_string(str(reference["materials"]["skin"]),actor.skin))

func measure(actor: Athlete,cam: Camera3D) -> Dictionary:
	var face := actor.head.get_child(0) as MeshInstance3D
	var dimensions := face.get_aabb().size*face.global_transform.basis.get_scale().abs()
	var center := actor.head.global_position
	var screen := cam.unproject_position(center)
	var view_size := root.get_visible_rect().size
	var kit: Dictionary = {}
	for key in KIT_COLORS:
		kit[key] = color_hex(actor.active_kit[key])
	for key in ["wordmark","capMark","pattern","font","frontNumber"]:
		kit[key] = actor.active_kit[key]
	var materials := {"shirt":color_hex(actor.active_kit["shirt"]),"pants":color_hex(actor.pants_material.albedo_color),
		"headgear":color_hex(actor.helmet_material.albedo_color),"visor":color_hex(actor.visor_material.albedo_color),
		"trim":color_hex(actor.uniform_trim.albedo_color),"socks":color_hex(actor.socks_material.albedo_color),
		"sleeve":color_hex(actor.sleeve_material.albedo_color),"skin":color_hex(actor.face_material.albedo_color)}
	return {"number":actor.player_no,"root":vector(actor.global_position),"root_scale":vector(actor.scale),
		"head_center":vector(center),"head_size":vector(dimensions),"head_uv":[screen.x/view_size.x,screen.y/view_size.y],
		"kit":kit,"materials":materials,"jersey_texture":actor.jersey_material.albedo_texture!=null,"pants_texture":actor.leg_material.albedo_texture!=null}

func record_file(commit: String) -> void:
	var file := FileAccess.open(OUTPUT+"/metadata.json",FileAccess.WRITE)
	if file==null:
		errors += 1
		return
	file.store_string(JSON.stringify({"engine":"native","commit":commit,"cases":results},"  "))
	file.close()

func capture(c: Dictionary,spec: Dictionary) -> void:
	if not web_cases.has(c["id"]):
		push_error("Missing actual Web kit for "+str(c["id"]))
		errors += 1
		return
	var reference: Dictionary = web_cases[c["id"]]
	root.size = Vector2i(int(c["width"]),int(c["height"]))
	await process_frame
	Graphics.override_options = {"park":int(c["native_park"]),"quality":int(spec["android_quality"]),"lighting":1 if c["lighting"]=="day" else 0,"fps":60}
	var packed := load("res://scenes/match.tscn") as PackedScene
	if packed==null:
		errors += 1
		return
	var scene = packed.instantiate()
	root.add_child(scene)
	scene.set_physics_process(false)
	scene.control_options["auto_pitch"] = false
	scene.state = State.new(3,3)
	scene.state.roster_mode = false
	scene.state.half = 0 if c["role"]=="batting" else 1
	scene.state.lineup[scene.state.half] = int(spec["batter_no"])-1
	scene.reset_field()
	var batter := scene.batter_model as Athlete
	var pitcher := scene.pitcher as Athlete
	batter.set_player_identity(int(spec["batter_no"]),str(c["hand"]))
	pitcher.set_player_identity(int(spec["pitcher_no"]),"R")
	scene.frame_batter()
	pitcher.pose("ready",0.0)
	scene.refresh()
	# Freeze the same source colors on both focal actors. Fielders receive the
	# defending kit too, but keep their individual native numbers and skin.
	apply_reference(batter,reference["batter"])
	apply_reference(pitcher,reference["pitcher"])
	for actor in scene.fielders:
		if actor!=pitcher:
			apply_reference(actor as Athlete,reference["pitcher"],false)
	apply_reference(scene.catcher as Athlete,reference["pitcher"],false)
	var home_kit: Dictionary = reference["pitcher"]["kit"] if c["role"]=="batting" else reference["batter"]["kit"]
	var away_kit: Dictionary = reference["batter"]["kit"] if c["role"]=="batting" else reference["pitcher"]["kit"]
	scene.stadium.set_crowd_colors(Color.from_string(str(home_kit["cap"]),Color.WHITE),Color.from_string(str(away_kit["cap"]),Color.WHITE))
	for child in scene.get_children():
		if child is CanvasLayer:
			child.hide()
	scene.ball.hide()
	scene.catcher.hide()
	if c.has("pitch_form"):
		pitcher.set_player_identity(int(spec["pitcher_no"]),str(c["pitch_hand"]))
		pitcher.set_motion_profile({"pitchingForm":c["pitch_form"]})
		pitcher.pose("windup",float(c["motion_phase"]))
	if c.has("bat_form"):
		batter.set_motion_profile({"battingForm":c["bat_form"]})
		batter.pitch_progress = float(c["motion_phase"])
		batter.pose("ready",0.0)
	if c["view"]!="play":
		var actor: Athlete = batter if c["view"]=="batter" else pitcher
		var close: Dictionary = spec["closeup"]
		var origin := actor.global_position
		var forward := actor.global_transform.basis.z.normalized()
		scene.camera.position = origin+forward*float(c.get("closeup_distance",close["distance"]))+Vector3.UP*float(close["height"])
		scene.camera.look_at(origin+Vector3.UP*float(close["focus_height"]))
		scene.camera.fov = float(close["fov"])
	# Record the same inactive human rig for kit/dimension diagnostics, and
	# independently measure the actual visible mascot sculpt below.
	var batter_reference := measure(batter,scene.camera)
	var pitcher_reference := measure(pitcher,scene.camera)
	var kind := str(c.get("mascot","normal"))
	if kind!="normal" and not batter.set_mascot(kind):
		push_error("Missing native mascot "+kind)
		errors += 1
	for i in range(3):
		await process_frame
		await RenderingServer.frame_post_draw
	var img := root.get_texture().get_image()
	if img==null or img.is_empty():
		errors += 1
	else:
		var row := {"id":c["id"],"park":int(c["native_park"]),"park_model":scene.stadium.venue_name,
			"lighting_requested":c["lighting"],"lighting_effective":"day" if scene.stadium.effective_lighting==1 else "night",
			"weather":"clear","role":c["role"],"hand":batter.handedness,
			"width":img.get_width(),"height":img.get_height(),"viewport":vector(Vector3(root.get_visible_rect().size.x,root.get_visible_rect().size.y,0)),
			"renderer":"gl_compatibility","vertical_fov":scene.camera.fov,"camera":vector(scene.camera.position),
			"batter":batter_reference,"pitcher":pitcher_reference,"mascot":batter.mascot_kind,
			"batter_head_in_frame":scene.batter_head_in_frame(batter,root.get_visible_rect().size.x) if c["view"]=="play" and kind=="normal" else null,
			"fence":scene.stadium.park_data.get("radii",[Sim.WALL_DISTANCE,Sim.WALL_DISTANCE,Sim.WALL_DISTANCE,Sim.WALL_DISTANCE,Sim.WALL_DISTANCE]),"fence_height":scene.stadium.park_data.get("heights",[Sim.WALL_HEIGHT])[0],"source_geometry":scene.stadium.using_web_geometry}
		if kind!="normal" and is_instance_valid(batter.mascot):
			var bounds := AABB()
			var meshes := 0
			for part in Mascots.meshes(batter.mascot):
				if not part.is_visible_in_tree():
					continue
				var world_bounds := part.global_transform*part.get_aabb()
				bounds = world_bounds if meshes==0 else bounds.merge(world_bounds)
				meshes += 1
			row["mascot_meshes"] = meshes
			row["mascot_bounds"] = vector(bounds.size)
			var pos: Vector2 = scene.camera.unproject_position(bounds.get_center())
			var view_size := root.get_visible_rect().size
			row["mascot_uv"] = [pos.x/view_size.x,pos.y/view_size.y]
			if meshes<2 or bounds.size.length_squared()<.01:
				push_error("Empty native mascot "+kind)
				errors += 1
		if not scene.stadium.using_web_geometry:
			push_error("Missing pinned Web venue "+str(c["id"]))
			errors += 1
		if img.get_width()!=int(c["width"]) or img.get_height()!=int(c["height"]) or batter.handedness!=c["hand"] or batter.player_no!=int(spec["batter_no"]) or pitcher.player_no!=int(spec["pitcher_no"]):
			push_error("Native capture conditions mismatch "+str(row))
			errors += 1
		if img.save_png(OUTPUT+"/"+str(c["id"])+".png")!=OK:
			errors += 1
		results.append(row)
		print("NATIVE ",c["id"]," ",JSON.stringify(row))
		root.remove_child(scene)
		scene.free()

func run() -> void:
	DirAccess.make_dir_recursive_absolute(OUTPUT)
	var raw: Variant = JSON.parse_string(FileAccess.get_file_as_string(Manifest))
	if not raw is Dictionary or not raw.get("cases") is Array:
		push_error("Invalid parity manifest")
		quit(1)
		return
	var spec: Dictionary = raw
	var web: Variant = JSON.parse_string(FileAccess.get_file_as_string("/tmp/nightball-parity/web/metadata.json"))
	if not web is Dictionary or web.get("commit")!=spec["web_commit"] or not web.get("cases") is Array:
		push_error("Missing or stale Web baseline metadata")
		quit(1)
		return
	for entry in web["cases"]:
		if entry.has("batter") and entry.has("pitcher"):
			web_cases[entry["id"]] = entry
	for entry in spec["cases"]:
		await capture(entry,spec)
		record_file(OS.get_environment("GITHUB_SHA"))
	Graphics.override_options.clear()
	print("NIGHTBALL native parity captures: ","PASS" if errors==0 and results.size()==spec["cases"].size() else "FAIL")
	quit(0 if errors==0 and results.size()==spec["cases"].size() else 1)
