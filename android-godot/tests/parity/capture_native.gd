extends SceneTree
## Frozen visual-only benchmark. Does not start or save a game.
const Manifest := "res://tests/parity/cases.json"
const State = preload("res://engine/match_state.gd")
const Graphics = preload("res://visual/graphics_settings.gd")
const Athlete = preload("res://visual/athlete.gd")
const Sim = preload("res://engine/ball_sim.gd")
const OUTPUT := "/tmp/nightball-parity/native"
var errors: int = 0
var results: Array = []

func _initialize() -> void:
	call_deferred("run")

func vector(v: Vector3) -> Array:
	return [v.x,v.y,v.z]

func measure(actor: Athlete,cam: Camera3D) -> Dictionary:
	var face := actor.head.get_child(0) as MeshInstance3D
	var dimensions := face.get_aabb().size*face.global_transform.basis.get_scale().abs()
	var center := actor.head.global_position
	var screen := cam.unproject_position(center)
	var view_size := root.get_visible_rect().size
	return {"number":actor.player_no,"root":vector(actor.global_position),"root_scale":vector(actor.scale),
		"head_center":vector(center),"head_size":vector(dimensions),"head_uv":[screen.x/view_size.x,screen.y/view_size.y]}

func record_file(commit: String) -> void:
	var file := FileAccess.open(OUTPUT+"/metadata.json",FileAccess.WRITE)
	if file==null:
		errors += 1
		return
	file.store_string(JSON.stringify({"engine":"native","commit":commit,"cases":results},"  "))
	file.close()

func capture(c: Dictionary,spec: Dictionary) -> void:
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
	for child in scene.get_children():
		if child is CanvasLayer:
			child.hide()
	scene.ball.hide()
	scene.catcher.hide()
	if c["view"]!="play":
		var actor: Athlete = batter if c["view"]=="batter" else pitcher
		var close: Dictionary = spec["closeup"]
		var origin := actor.global_position
		var forward := actor.global_transform.basis.z.normalized()
		scene.camera.position = origin+forward*float(close["distance"])+Vector3.UP*float(close["height"])
		scene.camera.look_at(origin+Vector3.UP*float(close["focus_height"]))
		scene.camera.fov = float(close["fov"])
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
			"batter":measure(batter,scene.camera),"pitcher":measure(pitcher,scene.camera),
			"fence":scene.stadium.park_data.get("radii",[Sim.WALL_DISTANCE,Sim.WALL_DISTANCE,Sim.WALL_DISTANCE,Sim.WALL_DISTANCE,Sim.WALL_DISTANCE]),"fence_height":scene.stadium.park_data.get("heights",[Sim.WALL_HEIGHT])[0],"source_geometry":scene.stadium.using_web_geometry}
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
	for entry in spec["cases"]:
		await capture(entry,spec)
		record_file(OS.get_environment("GITHUB_SHA"))
	Graphics.override_options.clear()
	print("NIGHTBALL native parity captures: ","PASS" if errors==0 and results.size()==spec["cases"].size() else "FAIL")
	quit(0 if errors==0 and results.size()==spec["cases"].size() else 1)
