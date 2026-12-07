extends SceneTree
## Real production Match scene, fixed user side, deterministic scripted human
## input. No injected pitch outcomes. CI runs with an isolated XDG_DATA_HOME.
const Match = preload("res://scenes/match.gd")
const State = preload("res://engine/match_state.gd")
const Save = preload("res://engine/match_save.gd")
const Archive = preload("res://engine/match_archive.gd")
const Sim = preload("res://engine/ball_sim.gd")
const Graphics = preload("res://visual/graphics_settings.gd")
const Controls = preload("res://engine/control_settings.gd")
var failed := false
var game: Match

func _initialize() -> void:
	call_deferred("run")

func check(ok: bool,message: String) -> void:
	if not ok:
		failed = true
		push_error(message)

func spawn_game() -> void:
	game = load("res://scenes/match.tscn").instantiate()
	game.control_options["auto_pitch"] = false
	game.control_options["release_action"] = false
	game.control_options["field_speed"] = 1
	game.control_options["defense_speed"] = 1
	game.control_options["vibration"] = false
	root.add_child(game)
	game.set_physics_process(false)
	game.stop_cinematic()
	game.highlight.dismiss()
	game.practice_speed = 1.0
	game.rng.seed = 421+game.state.pitches
	game.refresh()

func run() -> void:
	# Explicit safeguard: never run a destructive fixture against user data.
	if OS.get_environment("XDG_DATA_HOME").is_empty():
		push_error("Normal match flow requires isolated XDG_DATA_HOME")
		quit(1)
		return
	Graphics.override_options = {"park":0,"quality":0,"fps":60,"batting_speed":2}
	root.size = Vector2i(780,1690)
	var sentinel := State.new(5,0)
	sentinel.match_id = "11111111111111111111111111111111"
	Save.active_slot = 1
	check(Save.save(sentinel),"other exhibition slot fixture")
	var saved_other := FileAccess.get_sha256("user://"+Save.name_for(1))
	Save.active_slot = 0
	var initial := State.new(3,0)
	initial.match_id = "26262626262626262626262626262626"
	initial.user_side = 0
	initial.difficulty = 0
	initial.gameplay_difficulty = 1
	# This fixture deliberately excludes review branches (covered separately).
	# The saved ABS invariant is remaining + unsuccessful challenges == 2.
	initial.challenges_left = [0,0]
	initial.challenge_losses = [2,2]
	initial.base_challenges_left = [0,0]
	var fixture_roundtrip := State.new()
	check(fixture_roundtrip.restore(initial.snapshot()),"initial fixture passes production save validation")
	check(Save.save(initial),"new normal match save")
	var initial_loaded = Save.load_slot(0)
	check(initial_loaded!=null and initial_loaded.snapshot()==initial.snapshot(),"initial fixture reloads from disk with correct innings and identity")
	if failed:
		print("NIGHTBALL normal match flow: FAIL (fixture setup)")
		quit(1)
		return
	var before_history := Archive.entries().size()
	spawn_game()
	await process_frame
	check(game.normal_match_hud and game.state.scheduled_innings==3 and game.state.match_id==initial.match_id and game.batting(),"loaded regular match")
	var resumed := false
	var contacts := 0
	var attack_pitches := 0
	var defense_pitches := 0
	var breaks := 0
	var halves := {}
	var last_contact_half := ""
	var max_pitches := 240
	while not game.state.finished and game.state.pitches<max_pitches and not failed:
		for frame in range(240):
			if game.result_wait_left<=0.0:
				break
			game._physics_process(Sim.DT)
		if game.half_wait:
			check(game.break_panel.visible and not game.break_action.disabled,"half transition action reachable")
			game.break_action.pressed.emit()
			check(not game.half_wait and not game.pending and not game.pitch_pending,"half transition does not throw a pitch")
			breaks += 1
		if game.state.finished or failed:
			break
		var half_key := "%d:%d" % [game.state.inning,game.state.half]
		halves[half_key] = true
		var attack := game.batting()
		var before := game.state.pitches
		check(game.idle_for_action(),"next pitch becomes ready")
		if attack:
			check(game.pitch_button.visible and not game.pitch_button.disabled,"batting next pitch control")
			game.pitch_button.pressed.emit()
			attack_pitches += 1
		else:
			game.set_player_aim(Controls.AIM_CENTER)
			check(game.swing_button.visible and not game.swing_button.disabled,"manual pitching control")
			game.swing_button.pressed.emit()
			defense_pitches += 1
		check(game.pending and game.pitch_pending,"exactly one delivery starts")
		if failed:
			break
		var swung := false
		for frame in range(3600):
			if game.state.pitches>before:
				break
			if attack and not swung and game.sim.phase=="pitch":
				var first_contact := last_contact_half!=half_key
				if game.sim.pitch_progress()>=(0.98 if first_contact else 0.15):
					game.set_player_aim(game.sim.pitch_target if first_contact else Controls.AIM_MAX)
					game.swing_button.pressed.emit()
					swung = true
					if game.active_play:
						contacts += 1
						last_contact_half = half_key
			game._physics_process(Sim.DT)
		check(game.state.pitches==before+1 and game.state.pitch_log.size()==game.state.pitches,"one committed pitch and log per action")
		if failed:
			break
		var disk = Save.load_slot(0)
		check(disk!=null and disk.match_id==initial.match_id and disk.snapshot()==game.state.snapshot(),"committed pitch saved exactly")
		if not resumed and game.state.inning>=2 and not game.state.finished and not failed:
			var snapshot := game.state.snapshot()
			game.free()
			spawn_game()
			await process_frame
			check(game.state.snapshot()==snapshot and game.state.user_side==0,"resume real saved scene with original side")
			resumed = true
	check(game.state.finished and game.state.inning>=3 and halves.size()>=5,"three-inning fixture reaches final")
	check(contacts>0 and attack_pitches>0 and defense_pitches>0 and breaks>=3 and resumed,"batting, manual pitching, contact, half transition and resume exercised")
	if game.state.finished:
		check(game.break_panel.visible and not game.pitch_button.visible and not game.swing_button.visible,"final screen blocks further pitching")
		game.break_action.pressed.emit()
		check(game.clubhouse.visible and game.clubhouse.result_home_button.visible,"final result opens")
		var end := game.state.snapshot()
		check(game.commit_session_state() and game.commit_session_state() and game.state.snapshot()==end,"repeat final saves are idempotent")
		var archived = Archive.load_game(initial.match_id)
		check(archived!=null and archived.snapshot()==end and Archive.entries().size()==before_history+1,"one final archive and actual score")
	check(FileAccess.get_sha256("user://"+Save.name_for(1))==saved_other,"other exhibition save unchanged")
	print("NORMAL_MATCH_FLOW "+JSON.stringify({"finished":game.state.finished,"innings":game.state.scheduled_innings,"halves":halves.size(),"pitches":game.state.pitches,"attack_pitches":attack_pitches,"defense_pitches":defense_pitches,"human_contacts":contacts,"breaks":breaks,"resumed":resumed,"scores":game.state.scores,"other_slot_unchanged":FileAccess.get_sha256("user://"+Save.name_for(1))==saved_other}))
	game.free()
	Graphics.override_options.clear()
	print("NIGHTBALL normal match flow: ","FAIL" if failed else "PASS")
	quit(1 if failed else 0)
