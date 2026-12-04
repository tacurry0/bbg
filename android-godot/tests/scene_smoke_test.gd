extends SceneTree
var failed: bool = false

func check(ok: bool, description: String) -> void:
	if not ok:
		failed = true
		push_error(description)

func _initialize() -> void:
	call_deferred("run")

func run() -> void:
	for path in ["res://scenes/menu.tscn", "res://scenes/practice.tscn", "res://scenes/match.tscn"]:
		var resource: Resource = load(path)
		check(resource is PackedScene, "scene loads: " + path)
		if not resource is PackedScene:
			continue
		var packed := resource as PackedScene
		var scene = packed.instantiate()
		root.add_child(scene)
		await process_frame
		await physics_frame
		if path.ends_with("practice.tscn"):
			check(is_instance_valid(scene.ball) and scene.fielders.size() == 8, "practice field ready")
			scene.start()
			check(scene.pending, "practice starts")
			scene.release_pitch()
			check(scene.sim.phase == "pitch", "practice pitch released")
			check(scene.sim.position.distance_to(scene.pitcher.release_point()) < 0.001, "pitch uses visual hand release")
			check(is_instance_valid(scene.batter_model.bat_root) and scene.batter_model.jersey.size() > 0, "ported uniform and chibi bat")
			check(scene.batter_model.hands[0].position.distance_to(scene.batter_model.hands[1].position) < 0.18, "two-handed grip")
			check(scene.batter_model.head.position.y > 0.85, "chibi head proportions")
		elif path.ends_with("match.tscn"):
			check(is_instance_valid(scene.hud) and scene.field.positions.size() == 8, "match scene ready")
			check(scene.state.inning >= 1, "match rules connected")
		else:
			check(is_instance_valid(scene.length), "menu ready")
		root.remove_child(scene)
		scene.free()
	print("NIGHTBALL scene smoke: ", "FAIL" if failed else "PASS")
	quit(1 if failed else 0)
