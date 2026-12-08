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
const Rosters = preload("res://engine/rosters.gd")
var failed := false
var game: Match
var json_rounding_fields := 0
var json_rounding_max := 0.0

func _initialize() -> void:
	call_deferred("run")

func check(ok: bool,message: String) -> void:
	if not ok:
		failed = true
		push_error(message)

# Preserve exact counters, IDs, strings, array lengths, keys, and all
# non-telemetry values. Only binary floating point pitch measurements may
# differ by the tiny precision of the existing JSON encoder/decoder.
# Diagnose the first mismatching path rather than a bare Dictionary ==.
func same_snapshot(expected: Variant,actual: Variant,path: String = "") -> bool:
	if expected is Dictionary:
		if not actual is Dictionary or expected.size()!=actual.size():
			print("NORMAL_MATCH_SAVE_DIFF structure ",path," expected keys=",expected.keys()," actual type=",typeof(actual)," actual=",JSON.stringify(actual))
			return false
		for key in expected:
			if not actual.has(key):
				print("NORMAL_MATCH_SAVE_DIFF missing key ",path,".",key)
				return false
			if not same_snapshot(expected[key],actual[key],path+"."+str(key)):
				return false
		return true
	if expected is Array:
		if not actual is Array or expected.size()!=actual.size():
			print("NORMAL_MATCH_SAVE_DIFF array ",path," expected size=",expected.size()," actual=",JSON.stringify(actual))
			return false
		for i in range(expected.size()):
			if not same_snapshot(expected[i],actual[i],path+"["+str(i)+"]"):
				return false
		return true
	if expected==actual:
		return true
	if path.begins_with(".pitch_log[") and expected is float and actual is float and is_finite(expected) and is_finite(actual):
		var delta := absf(expected-actual)
		if delta<=1.0e-12*maxf(1.0,absf(expected)):
			json_rounding_fields += 1
			json_rounding_max = maxf(json_rounding_max,delta)
			return true
	print("NORMAL_MATCH_SAVE_DIFF value ",path," expected=",JSON.stringify(expected,"",true,true)," actual=",JSON.stringify(actual,"",true,true)," types=",typeof(expected),"/",typeof(actual))
	return false

func primary_save_matches(expected: Dictionary,path: String) -> bool:
	if not FileAccess.file_exists(path):
		print("NORMAL_MATCH_SAVE_DIFF missing primary ",path)
		return false
	var raw := FileAccess.get_file_as_string(path)
	var decoded: Variant = JSON.parse_string(raw)
	if not decoded is Dictionary:
		print("NORMAL_MATCH_SAVE_DIFF invalid primary JSON ",path)
		return false
	# The primary file must contain precisely the existing writer's complete
	# serialized snapshot, not a fallback or stale backup of the same match.
	var bytes_match := raw==JSON.stringify(expected)
	if not bytes_match:
		print("NORMAL_MATCH_SAVE_DIFF primary file differs from current snapshot ",path)
		same_snapshot(expected,decoded)
		return false
	var direct := State.new()
	if not direct.restore(decoded):
		print("NORMAL_MATCH_SAVE_DIFF primary file rejected by restore ",path," pitch=",expected["pitches"]," event=",expected["last_event"])
		return false
	return same_snapshot(expected,direct.snapshot())

func spawn_game() -> void:
	game = load("res://scenes/match.tscn").instantiate()
	game.control_options["auto_pitch"] = false
	game.control_options["release_action"] = false
	game.control_options["field_speed"] = 1
	game.control_options["defense_speed"] = 1
	game.control_options["vibration"] = false
	root.add_child(game)
	game.set_physics_process(false)
	if int(Graphics.override_options.get("park",0))==Graphics.ParkCatalog.index_for_id("standard_park"):
		check(game.stadium.using_web_geometry and game.stadium.park_data.get("id")=="standard_park","production match and resume use selected Standard Park")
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
	# Quick CI retains the historic legacy fixture; full milestone also
	# runs the same production match sequence on the new real park.
	var test_park := 0
	if OS.get_environment("NIGHTBALL_REQUIRE_WEB_VISUALS")=="1":
		test_park = Graphics.ParkCatalog.index_for_id("standard_park")
		check(Graphics.ParkCatalog.is_handcrafted(test_park),"full match flow requires handcrafted venue")
		if failed:
			quit(1)
			return
	Graphics.override_options = {"park":test_park,"quality":0,"fps":60,"batting_speed":2}
	print("NORMAL_MATCH_TEST_PARK ",Graphics.ParkCatalog.id(test_park))
	root.size = Vector2i(780,1690)
	var sentinel := State.new(5,0)
	sentinel.match_id = "11111111111111111111111111111111"
	Save.active_slot = 1
	check(Save.save(sentinel),"other exhibition slot fixture")
	var saved_other := FileAccess.get_sha256("user://"+Save.name_for(1))
	await run_fixture(0,0,false,saved_other)
	if not failed:
		# Also exercise a real roster and the user batting second. Keep the
		# historical neutral/away fixture and its independent 55-pitch log.
		var first_save := FileAccess.get_sha256("user://"+Save.name_for(0))
		await run_fixture(2,1,true,saved_other)
		check(FileAccess.get_sha256("user://"+Save.name_for(0))==first_save,"second fixture preserves first completed match")
	if not failed:
		var second_save := FileAccess.get_sha256("user://"+Save.name_for(2))
		await run_fixture(0,0,true,saved_other,9)
		check(FileAccess.get_sha256("user://"+Save.name_for(2))==second_save,"nine inning fixture preserves second completed match")
	if not failed:
		var nine_away_save := FileAccess.get_sha256("user://"+Save.name_for(0))
		await run_fixture(2,1,true,saved_other,9)
		check(FileAccess.get_sha256("user://"+Save.name_for(0))==nine_away_save,"nine inning home fixture preserves nine inning away save")
	Graphics.override_options.clear()
	print("NIGHTBALL normal match flow: ","FAIL" if failed else "PASS")
	quit(1 if failed else 0)

func run_fixture(slot: int,user: int,roster: bool,saved_other: String,innings: int=3) -> void:
	json_rounding_fields = 0
	json_rounding_max = 0.0
	Save.active_slot = slot
	var initial := State.new(innings,0)
	initial.match_id = ("34343434343434343434343434343434" if user==1 else "32323232323232323232323232323232") if innings==9 else ("29292929292929292929292929292929" if roster else "26262626262626262626262626262626")
	initial.user_side = user
	if roster:
		initial.roster_mode = true
		initial.batting_order = [Rosters.DEFAULT_BATTING.duplicate(),Rosters.DEFAULT_BATTING.duplicate()]
		initial.pitching_order = [Rosters.expanded_pitching_staff(initial.clubs[0],Rosters.DEFAULT_PITCHING),Rosters.expanded_pitching_staff(initial.clubs[1],Rosters.DEFAULT_PITCHING)]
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
	var initial_loaded = Save.load_slot(slot)
	check(initial_loaded!=null and initial_loaded.snapshot()==initial.snapshot(),"initial fixture reloads from disk with correct innings and identity")
	if failed:
		print("NIGHTBALL normal match flow: FAIL (fixture setup)")
		return
	var before_history := Archive.entries().size()
	spawn_game()
	await process_frame
	check(game.normal_match_hud and game.state.scheduled_innings==innings and game.state.match_id==initial.match_id and game.user_side==user and game.batting()==(user==0) and game.state.roster_mode==roster,"loaded regular match with correct user side and roster")
	var resumed := false
	var contacts := 0
	var attack_pitches := 0
	var defense_pitches := 0
	var breaks := 0
	var halves := {}
	var last_contact_half := ""
	var max_pitches := 1080 if innings==9 else (360 if roster else 240)
	while not game.state.finished and game.state.pitches<max_pitches and not failed:
		for frame in range(240):
			if game.result_wait_left<=0.0:
				break
			game._physics_process(Sim.DT)
		if game.half_wait:
			check(game.break_panel.visible and not game.break_action.disabled and game.break_title.text.contains("終了"),"half transition identifies completed inning and remains reachable")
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
			check(game.pitch_button.visible and not game.pitch_button.disabled and game.run_mode_button.visible,"batting next pitch and run-mode controls reachable")
			game.pitch_button.pressed.emit()
			attack_pitches += 1
		else:
			game.set_player_aim(Controls.AIM_CENTER)
			check(game.swing_button.visible and not game.swing_button.disabled and game.pitch_grid.visible,"manual pitching and repertoire reachable")
			game.swing_button.pressed.emit()
			defense_pitches += 1
		check(game.pending and game.pitch_pending,"exactly one delivery starts")
		if failed:
			break
		if innings==3 and not roster and before==0:
			check_live_checkpoint("windup")
		var swung := false
		for frame in range(3600):
			if game.state.pitches>before:
				break
			if attack and not swung and game.sim.phase=="pitch":
				if innings==3 and not roster and before==0 and game.sim.pitch_progress()<0.05:
					check_live_checkpoint("pitch")
				var first_contact := last_contact_half!=half_key
				if game.sim.pitch_progress()>=(0.98 if first_contact else 0.15):
					game.set_player_aim(game.sim.pitch_target if first_contact else Controls.AIM_MAX)
					game.swing_button.pressed.emit()
					swung = true
					if game.active_play:
						if innings==3 and not roster and before==0:
							check_live_checkpoint("contact")
						contacts += 1
						last_contact_half = half_key
			game._physics_process(Sim.DT)
		check(game.state.pitches==before+1 and game.state.pitch_log.size()==game.state.pitches,"one committed pitch and log per action")
		if failed:
			break
		var current := game.state.snapshot()
		check(not game.save_failed and primary_save_matches(current,"user://"+Save.name_for(slot)),"primary save contains complete committed pitch")
		var disk = Save.load_slot(slot)
		if disk!=null:
			print("NORMAL_MATCH_ROSTER_SAVE_READ pitch=" if roster else "NORMAL_MATCH_SAVE_READ pitch=",game.state.pitches," loaded=",disk.pitches," event=",game.state.last_event," id=",disk.match_id)
		else:
			print("NORMAL_MATCH_ROSTER_SAVE_READ missing pitch=" if roster else "NORMAL_MATCH_SAVE_READ missing pitch=",game.state.pitches)
		check(disk!=null and disk.match_id==initial.match_id and same_snapshot(current,disk.snapshot()),"committed pitch restored without state loss")
		if not resumed and game.state.inning>=2 and not game.state.finished and not failed:
			var snapshot := game.state.snapshot()
			game.free()
			spawn_game()
			await process_frame
			check(same_snapshot(snapshot,game.state.snapshot()) and game.state.user_side==user and game.state.roster_mode==roster,"resume real saved scene with original side and roster")
			resumed = true
	check(game.state.finished and game.state.inning>=innings and halves.size()>=innings*2-1,"configured inning fixture reaches final")
	check(contacts>0 and attack_pitches>0 and defense_pitches>0 and breaks>=3 and resumed,"batting, manual pitching, contact, half transition and resume exercised")
	if game.state.finished:
		check(game.break_panel.visible and not game.pitch_button.visible and not game.swing_button.visible,"final screen blocks further pitching")
		game.break_action.pressed.emit()
		check(game.clubhouse.visible and game.clubhouse.result_home_button.visible,"final result opens")
		var end := game.state.snapshot()
		check(game.commit_session_state() and game.commit_session_state() and game.state.snapshot()==end,"repeat final saves are idempotent")
		var archived = Archive.load_game(initial.match_id)
		check(primary_save_matches(end,"user://"+Archive.filename(initial.match_id)),"complete final archive file")
		check(archived!=null and same_snapshot(end,archived.snapshot()) and Archive.entries().size()==before_history+1,"one final archive and actual score")
		if innings==3 and not roster and not failed:
			check_archive_retry(end,before_history+1)
			if not failed:
				check_rematch(end,before_history+1)
	check(FileAccess.get_sha256("user://"+Save.name_for(1))==saved_other,"other exhibition save unchanged")
	print((("NORMAL_MATCH_NINE_HOME_FLOW " if user==1 else "NORMAL_MATCH_NINE_FLOW ") if innings==9 else ("NORMAL_MATCH_ROSTER_FLOW " if roster else "NORMAL_MATCH_FLOW "))+JSON.stringify({"finished":game.state.finished,"innings":game.state.scheduled_innings,"halves":halves.size(),"pitches":game.state.pitches,"attack_pitches":attack_pitches,"defense_pitches":defense_pitches,"human_contacts":contacts,"breaks":breaks,"resumed":resumed,"scores":game.state.scores,"other_slot_unchanged":FileAccess.get_sha256("user://"+Save.name_for(1))==saved_other}))
	print(("NORMAL_MATCH_ROSTER_SAVE_PRECISION " if roster else "NORMAL_MATCH_SAVE_PRECISION ")+JSON.stringify({"rounding_fields":json_rounding_fields,"maximum_absolute_delta":json_rounding_max}, "", true, true))
	game.free()

# Only isolated test data is used. Corrupt both index candidates with valid
# JSON of the wrong schema, then restore the exact bytes before retrying.
func check_archive_retry(end: Dictionary,history_count: int) -> void:
	game.clubhouse.dismiss()
	var originals := {}
	for suffix in ["",".bak"]:
		var path: String = "user://"+Archive.INDEX+str(suffix)
		originals[path] = FileAccess.get_file_as_string(path) if FileAccess.file_exists(path) else null
		var out := FileAccess.open(path,FileAccess.WRITE)
		if out==null:
			check(false,"isolated archive failure fixture can be written")
			break
		out.store_string("{}")
		out.close()
	if not failed:
		check(game.commit_session_state() and game.archive_save_failed,"primary completion is committed even if history fails")
		game.refresh()
		check(game.break_panel.visible and game.break_action.text=="履歴保存を再試行" and not game.save_failed,"history failure has separate retry")
		check(primary_save_matches(end,"user://"+Save.name_for(Save.active_slot)),"archive failure does not roll back primary")
		game.open_result()
		check(not game.clubhouse.visible,"history failure cannot masquerade as saved result")
	for path in originals:
		if originals[path]==null:
			DirAccess.remove_absolute(path)
		else:
			var out := FileAccess.open(path,FileAccess.WRITE)
			if out==null:
				check(false,"restore isolated archive index")
				continue
			out.store_string(str(originals[path]))
			out.close()
	if not failed:
		game.break_action.pressed.emit()
		check(not game.archive_save_failed and not game.save_failed and game.state.snapshot()==end,"archive retry preserves completed state")
		check(Archive.entries().size()==history_count,"archive retry cannot duplicate result")
		game.break_action.pressed.emit()
		check(game.clubhouse.visible and game.clubhouse.mode=="RESULT","saved result becomes reachable after archive retry")
		print("NORMAL_MATCH_ARCHIVE_RETRY PASS")

func check_rematch(end: Dictionary,history_count: int) -> void:
	game.clubhouse.select_result_tab(3)
	game.clubhouse.select_history_filter(1)
	game.clubhouse.step_history(1)
	check(game.state.snapshot()==end,"result history browsing is read-only")
	game.on_timeout_action("restart")
	check(game.clubhouse.mode=="RESTART","final rematch confirmation")
	game.clubhouse.dismiss()
	check(game.clubhouse.mode=="RESULT" and game.state.snapshot()==end,"cancel rematch retains final result")
	var next := game.fresh_normal_match()
	check(next!=null and next.match_id!=game.state.match_id and next.pitches==0 and next.scores==[0,0] and next.clubs==game.state.clubs and next.user_side==game.user_side,"rematch creates independent fresh fixture")
	if next==null or failed:
		return
	check(game.save_normal_rematch(next),"fresh fixture saves to same slot")
	var loaded = Save.load_slot(Save.active_slot)
	check(loaded!=null and loaded.match_id==next.match_id and loaded.pitches==0,"rematch primary is the new fixture")
	var archived = Archive.load_game(game.state.match_id)
	check(Archive.entries().size()==history_count and archived!=null and same_snapshot(end,archived.snapshot()),"rematch retains old archive exactly once")
	check(Save.save(game.state),"restore completed primary for following isolated fixtures")
	check(game.state.snapshot()==end,"rematch preparation does not mutate live finished state")
	print("NORMAL_MATCH_REMATCH PASS")

func check_live_checkpoint(stage: String) -> void:
	var before := game.capture_normal_interruption()
	var ball_position: Vector3 = game.sim.position
	var rng_state: int = game.rng.state
	check(game.save_normal_interruption(),"live "+stage+" atomic checkpoint")
	var disk = Save.load_match()
	check(disk!=null and disk.match_id==game.state.match_id and disk.pitches==game.state.pitches,"live "+stage+" primary unchanged")
	var packed := game.LiveCheckpoint.read_for(Save.name_for(Save.active_slot),disk)
	var decoded := game.LiveCheckpoint.decode(packed)
	check(not decoded.is_empty(),"live "+stage+" bounded decode")
	if decoded.is_empty():
		return
	game.sim.position = Vector3.ZERO
	game.rng.state = 17
	check(game.restore_normal_interruption(decoded),"live "+stage+" restore production checkpoint")
	check(game.sim.position==ball_position and game.rng.state==rng_state and game.pending==bool(before["scene"]["pending"]) and game.active_play==bool(before["scene"]["active_play"]),"live "+stage+" preserves simulation and RNG")
	print("NORMAL_MATCH_LIVE_CHECKPOINT ",stage," PASS")
