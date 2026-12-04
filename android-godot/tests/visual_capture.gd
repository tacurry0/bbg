extends SceneTree
## Run with a real GL context (e.g. xvfb-run), not --headless.
const OUTPUT := "/tmp/nightball-preview"
const State = preload("res://engine/match_state.gd")
var errors: int = 0

func _initialize() -> void:
	call_deferred("run")

func capture(scene_path: String, file_name: String, portrait: bool = false, defense: bool = false) -> void:
	var packed := load(scene_path) as PackedScene
	if packed == null:
		errors += 1
		return
	var scene = packed.instantiate()
	root.add_child(scene)
	if scene_path.ends_with("practice.tscn") or scene_path.ends_with("match.tscn"):
		scene.control_options["auto_pitch"] = false
		if scene_path.ends_with("match.tscn"):
			scene.state = State.new(3,3)
			if defense:
				for i in range(3):
					scene.state.apply("OUT")
			scene.reset_field()
			scene.refresh()
	for i in range(7):
		await process_frame
		await RenderingServer.frame_post_draw
	if portrait:
		scene.camera.position = Vector3(3.4, 2.0, -4.4)
		scene.batter_model.rotation.y = PI - 0.42
		scene.camera.look_at(Vector3(0.91, 1.10, -0.15))
		scene.camera.fov = 34
		for child in scene.get_children():
			if child is CanvasLayer:
				child.hide()
		await process_frame
		await RenderingServer.frame_post_draw
	var img := root.get_texture().get_image()
	if img == null or img.is_empty() or img.save_png(OUTPUT + "/" + file_name) != OK:
		errors += 1
	root.remove_child(scene)
	scene.free()

func run() -> void:
	DirAccess.make_dir_recursive_absolute(OUTPUT)
	root.size = Vector2i(540, 960)
	await capture("res://scenes/menu.tscn","menu.png")
	await capture("res://scenes/practice.tscn","batting.png")
	await capture("res://scenes/practice.tscn","character.png",true)
	await capture("res://scenes/match.tscn","match.png")
	await capture("res://scenes/match.tscn","pitching.png",false,true)
	print("NIGHTBALL screenshots: ", "PASS" if errors == 0 else "FAIL")
	quit(1 if errors else 0)
