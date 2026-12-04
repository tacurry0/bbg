extends SceneTree
const Sim = preload("res://engine/ball_sim.gd")
const State = preload("res://engine/match_state.gd")
var failed: bool = false

func check(ok: bool, description: String) -> void:
	if not ok:
		failed = true
		push_error(description)

func _initialize() -> void:
	call_deferred("run")

func run() -> void:
	for path in ["res://scenes/menu.tscn", "res://scenes/practice.tscn", "res://scenes/match.tscn", "res://scenes/lab.tscn"]:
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
			if failed:
				scene.free()
				quit(1)
				return
			scene.start()
			check(scene.pending, "practice starts")
			scene.release_pitch()
			check(scene.sim.phase == "pitch", "practice pitch released")
			check(scene.sim.position.distance_to(scene.pitcher.release_point()) < 0.001, "pitch uses visual hand release")
			check(is_instance_valid(scene.batter_model.bat_root) and scene.batter_model.jersey.size() > 0, "ported uniform and chibi bat")
			check(scene.batter_model.hands[0].position.distance_to(scene.batter_model.hands[1].position) < 0.18, "two-handed grip")
			check(scene.batter_model.head.position.y > 0.85, "chibi head proportions")
			# Drive a full contact and result through actual scene callbacks.
			scene.set_physics_process(false)
			for i in range(220):
				if scene.sim.phase != "pitch":
					break
				if scene.sim.position.z <= 0.22:
					scene.aim = Vector2(scene.sim.position.x,scene.sim.position.y)
					scene.swing()
					break
				scene._physics_process(Sim.DT)
			check(scene.contacts == 1 and scene.sim.exit_kmh > 100, "real swing callback makes contact")
			for i in range(2000):
				scene._physics_process(Sim.DT)
				if scene.sim.phase == "done":
					break
			check(scene.sim.phase == "done" and scene.replay.ready(), "result and replay ready")
			var before: Vector3 = scene.ball.position
			var contacts: int = scene.contacts
			scene.toggle_replay()
			check(scene.replay.active and scene.pitch_button.disabled, "replay locks gameplay")
			for i in range(3000):
				scene._physics_process(Sim.DT)
				if not scene.replay.active:
					break
			check(not scene.replay.active and scene.ball.position.is_equal_approx(before) and scene.contacts == contacts, "replay restores game view without duplicate result")
		elif path.ends_with("match.tscn"):
			check(is_instance_valid(scene.hud) and scene.field.positions.size() == 8, "match scene ready")
			if failed:
				scene.free()
				quit(1)
				return
			check(scene.state.inning >= 1, "match rules connected")
			scene.set_physics_process(false)
			scene.state = State.new(3,3)
			scene.reset_field()
			scene.refresh()
			scene.rng.seed = 441
			# Take a pitch and ensure exactly one result is committed.
			scene.start()
			scene.release_pitch()
			for i in range(240):
				scene._physics_process(Sim.DT)
				if not scene.pitch_pending:
					break
			check(scene.state.pitches == 1 and not scene.pitch_pending, "match commits one pitch")
			check(scene.state.pitch_log.size() == 1, "one actual pitch recorded")
			var saved: Dictionary = scene.state.snapshot()
			scene.toggle_replay()
			for i in range(600):
				scene._physics_process(Sim.DT)
				if not scene.replay.active:
					break
			check(scene.state.snapshot() == saved, "match replay does not mutate state")
			for i in range(3):
				scene.state.apply("OUT")
			scene.reset_field()
			scene.refresh()
			check(scene.aim_pad.pitching and scene.catcher.visible, "pitching view and controls flip")
		elif path.ends_with("lab.tscn"):
			check(is_instance_valid(scene.side_select) and is_instance_valid(scene.kind_select) and scene.content.get_child_count() > 0, "LAB renders saved data")
		else:
			check(is_instance_valid(scene.length) and is_instance_valid(scene.difficulty), "menu ready")
		root.remove_child(scene)
		scene.free()
	print("NIGHTBALL scene smoke: ", "FAIL" if failed else "PASS")
	quit(1 if failed else 0)
