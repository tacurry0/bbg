extends SceneTree
const State = preload("res://engine/match_state.gd")
const Clubs = preload("res://engine/clubs.gd")
const Catalog = preload("res://engine/imported_roster_catalog.gd")
const Save = preload("res://engine/match_save.gd")
const Match = preload("res://scenes/match.gd")
const Graphics = preload("res://visual/graphics_settings.gd")
const Sim = preload("res://engine/ball_sim.gd")
var failed := false

func _initialize() -> void:
	call_deferred("run")

func check(ok: bool,label: String) -> void:
	if not ok:
		failed = true
		push_error(label)

func run() -> void:
	Graphics.override_options = {"park":0,"quality":0,"lighting":0,"fps":60}
	var legacy := State.new()
	legacy.match_id = "0123456789abcdef0123456789abcdef"
	check(Save.save(legacy),"legacy fixture saved")
	var before: Dictionary = Save.load_match().snapshot()
	var imported := Catalog.load_catalog()
	check(Clubs.enable_imported_preview(imported),"imported registry")
	var state := State.new(1,3)
	check(state.configure_imported_preview(12,13),"NPB preview setup")
	state.match_id = "import-preview"
	set_meta("imported_match_session",state)
	var scene: Match = load("res://scenes/match.tscn").instantiate()
	root.add_child(scene)
	current_scene = scene
	scene.set_physics_process(false)
	await process_frame
	check(scene.imported_session and not has_meta("imported_match_session"),"one shot scene session")
	check(scene.state==state and scene.active_batter.has("source_id") and scene.active_pitcher.has("source_id"),"real imported actors")
	check(scene.batter_model.active_kit["shirt"]==Clubs.kit(12,false)["shirt"],"away actor kit")
	check(scene.graphics_options["park"]==Graphics.ParkCatalog.index_for_id(str(Clubs.imported_club(13)["meta"]["park"])),"home park selection")
	scene.control_options["auto_pitch"] = false
	scene.control_options["vibration"] = false
	scene.rng.seed = 421
	scene.start()
	scene.release_pitch()
	check(scene.sim.phase=="pitch","live pitch")
	scene.sim.position = Vector3(0,1.02,0.1)
	scene.attempt_swing(Vector2(0,1.02),false)
	check(scene.active_play and scene.sim.phase=="hit","live contact")
	for i in range(3000):
		if not scene.active_play:
			break
		scene._physics_process(Sim.DT)
	check(not scene.active_play and state.pitches==1 and state.pitch_log.size()==1,"live result once")
	check(Save.load_match().snapshot()==before,"legacy unchanged after live result")
	scene.user_side = 1-state.half
	scene.change_pitcher()
	check(state.pitcher_slots[scene.user_side]==1,"live relief")
	state.finished = true
	scene.show_final()
	scene.open_result()
	check(scene.detail_open(),"result panel")
	check(scene.commit_session_state(),"preview checkpoint")
	check(Save.load_match().snapshot()==before,"legacy unchanged after preview result")
	scene.exit_to_menu()
	await process_frame
	await process_frame
	check(not Clubs.preview_valid(12),"preview cleared on exit")
	check(Save.load_match().snapshot()==before,"legacy unchanged after exit")
	print("NIGHTBALL imported session: ","FAIL" if failed else "PASS")
	quit(1 if failed else 0)
