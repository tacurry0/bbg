extends SceneTree
const State = preload("res://engine/match_state.gd")
const Clubs = preload("res://engine/clubs.gd")
const Catalog = preload("res://engine/imported_roster_catalog.gd")
const Save = preload("res://engine/match_save.gd")
const Match = preload("res://scenes/match.gd")
const Graphics = preload("res://visual/graphics_settings.gd")
const Sim = preload("res://engine/ball_sim.gd")
const Controls = preload("res://engine/control_settings.gd")
const Board = preload("res://ui/inning_board.gd")
const Menu = preload("res://scenes/menu.gd")
const ImportedSave = preload("res://engine/imported_match_save.gd")
var failed := false

func _initialize() -> void:
	call_deferred("run")

func check(ok: bool,label: String) -> void:
	if not ok:
		failed = true
		push_error(label)

func run() -> void:
	Graphics.override_options = {}
	check(Graphics.save({"park":0,"quality":0,"lighting":0,"weather":0,"fps":60,"mascot":0,"batting_speed":0}),"initial graphics settings")
	var legacy := State.new()
	legacy.match_id = "0123456789abcdef0123456789abcdef"
	check(Save.save(legacy),"legacy fixture saved")
	var before: Dictionary = Save.load_match().snapshot()
	var imported := Catalog.load_catalog()
	check(Clubs.enable_imported_preview(imported),"imported registry")
	# Old-format registered slot 1 must stay byte-identical while playing slot 2.
	var old := State.new(3,3)
	check(old.configure_imported_preview(6,7),"old registered fixture")
	old.match_id = "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"
	check(ImportedSave.save(old),"old slot one format")
	var old_hash := FileAccess.get_sha256("user://"+ImportedSave.CURRENT)
	var third := State.new(3,3)
	check(third.configure_imported_preview(8,9),"third registered slot fixture")
	third.match_id = "cccccccccccccccccccccccccccccccc"
	check(ImportedSave.save(third,2),"third registered slot saved")
	var third_path := "user://"+ImportedSave.slot_name(false,2)
	var third_hash := FileAccess.get_sha256(third_path)
	check(ImportedSave.load_current(false,2).match_id==third.match_id,"third slot restores separately")
	check(ImportedSave.select_slot(false,2) and ImportedSave.selected_slot()==2,"third slot selection persists")
	check(not ImportedSave.select_slot(false,-1) and not ImportedSave.select_slot(false,3) and ImportedSave.selected_slot()==2,"invalid slot selections rejected without changing selection")
	check(ImportedSave.select_slot(false,0),"restore first slot selection")
	# Exercise the actual scoreboard for all imported IDs, not only the match pair.
	var board := Board.new()
	root.add_child(board)
	for id in range(6,40):
		var fixture := State.new(1,3)
		check(fixture.configure_imported_preview(id,6+((id-6+1)%34)),"scoreboard fixture")
		board.update_state(fixture)
		check(board.cells.size()==2 and board.team_colors.size()==2,"complete scoreboard rows")
		if board.cells.size()==2:
			check(board.cells[0][0]==str(Clubs.display_row(id)[1]),"scoreboard imported short name")
		fixture.finished = true
		board.update_state(fixture)
		check(board.cells.size()==2,"completed scoreboard rows")
	board.free()
	var menu: Menu = load("res://scenes/menu.tscn").instantiate()
	root.add_child(menu)
	current_scene = menu
	await process_frame
	menu.open_match_setup()
	menu.open_team_picker(0)
	var picker = menu.pages.back()
	var filter := picker.find_child("TeamLeagueFilter",true,false) as OptionButton
	filter.select(2)
	filter.item_selected.emit(2)
	var grid := picker.find_child("TeamLeagueGrid",true,false) as GridContainer
	var first := grid.get_child(0) as Button
	first.pressed.emit()
	check(menu.pages.back()==menu.setup_page and menu.away_club.get_selected_id()==12,"NPB selection uses shared setup")
	menu.open_team_picker(1)
	menu.select_team(1,13)
	check(menu.home_club.get_selected_id()==13 and menu.setup_group()==1,"NPB opponent chosen on same screen")
	menu.open_roster()
	menu.roster_side = 0
	menu.render_roster()
	menu.roster_swap(0,false)
	menu.roster_swap(1,false)
	menu.roster_swap(0,true)
	menu.roster_swap(1,true)
	var bats: Array = menu.draft_batting[0].duplicate()
	var arms: Array = menu.draft_pitching[0].duplicate()
	check(menu.LineupStore.get_order(12,false)==bats and menu.LineupStore.get_order(12,true)==arms,"edited registered order and starter persisted")
	menu.close_page()
	menu.length.select(0)
	menu.difficulty.select(menu.difficulty.get_item_index(2))
	menu.gameplay_difficulty.select(2)
	menu.tiebreak_option.button_pressed = true
	menu.umpire_option.select(1)
	menu.batting_side_option.select(0)
	menu.open_park_picker()
	menu.open_park_detail(2)
	menu.choose_park(2,menu.pages.back())
	menu.set_setup_graphics(1,"lighting",menu.setup_page.find_child("Setup_lighting",true,false) as OptionButton)
	menu.set_setup_graphics(1,"weather",menu.setup_page.find_child("Setup_weather",true,false) as OptionButton)
	menu.select_save_slot(0)
	check(menu.setup_resume_button.visible and menu.setup_start_button.text.trim_prefix("▶ ")=="新しい試合","old registered slot visible")
	menu.new_match()
	check(is_instance_valid(menu.confirm_page) and menu.pages.back()==menu.confirm_page,"registered overwrite confirmation")
	menu.close_page()
	check(FileAccess.get_sha256("user://"+ImportedSave.CURRENT)==old_hash,"cancelled overwrite protects old save")
	menu.save_slot.select(1)
	menu.save_slot.item_selected.emit(1)
	print("REGISTERED_SETUP_SLOT "+JSON.stringify({"group":menu.setup_group(),"selector":menu.save_slot.get_selected_id(),"stored":ImportedSave.selected_slot(),"resume":menu.setup_resume_button.visible,"caption":menu.setup_save_caption.text,"status":menu.setup_status.text}))
	check(menu.setup_slot()==1 and not menu.setup_resume_button.visible and menu.setup_save_caption.text.contains("セーブ2"),"second registered slot selected")
	menu.setup_start_button.pressed.emit()
	for i in range(600):
		await process_frame
		if current_scene is Match:
			break
	var scene := current_scene as Match
	if scene==null:
		print("REGISTERED_SETUP_START "+JSON.stringify({"status":menu.setup_status.text,"pages":menu.pages.size(),"confirmation":is_instance_valid(menu.confirm_page)}))
		check(false,"menu-to-match transition")
		quit(1)
		return
	scene.set_physics_process(false)
	var state := scene.state
	check(state.clubs==[12,13] and state.scheduled_innings==1,"selected matchup and innings")
	check(scene.imported_session and scene.normal_match_hud and scene.imported_slot==1 and not has_meta("imported_match_session"),"registered match uses ordinary HUD and chosen slot")
	check(state.user_side==0 and state.difficulty==2 and state.gameplay_difficulty==2 and state.tiebreak and state.umpire_profile==1,"all configured rules reached actual scene")
	check(state.batting_order[0]==bats and state.pitching_order[0].slice(0,3)==arms and scene.active_batter["source_id"]==state.batter_profile(0,0)["source_id"],"edited lineup and starter reached scene")
	check(scene.active_batter.has("source_id") and scene.active_pitcher.has("source_id"),"real imported actors")
	check(scene.batter_model.active_kit["shirt"]==Clubs.kit(12,false)["shirt"],"away actor kit")
	check(scene.graphics_options["park"]==2 and scene.graphics_options["lighting"]==1 and scene.graphics_options["weather"]==1,"explicit venue and environment reach scene without home override")
	scene.control_options["auto_pitch"] = false
	scene.control_options["vibration"] = false
	scene.rng.seed = 421
	scene.start()
	scene.release_pitch()
	check(scene.sim.phase=="pitch","live pitch")
	scene.sim.flight_time = scene.sim.pitch_duration
	scene.sim.position = scene.sim.projected_plate()
	scene.attempt_swing(scene.sim.pitch_target,false)
	check(scene.active_play and scene.sim.phase=="hit","live contact")
	for i in range(3000):
		if not scene.active_play:
			break
		scene._physics_process(Sim.DT)
	check(not scene.active_play and state.pitches==1 and state.pitch_log.size()==1,"live result once")
	check(Save.load_match().snapshot()==before,"legacy unchanged after live result")
	var checkpoint := ImportedSave.load_current(false,1)
	check(checkpoint!=null and checkpoint.pitches==state.pitches and checkpoint.clubs==state.clubs,"imported checkpoint round trip")
	check(ImportedSave.load_entry(false,1).get("setup_venue")==true and FileAccess.get_sha256("user://"+ImportedSave.CURRENT)==old_hash,"chosen slot and venue metadata isolated")
	var match_id := state.match_id
	scene.exit_to_menu()
	await process_frame
	await process_frame
	var resumed_menu := current_scene as Menu
	if resumed_menu==null:
		check(false,"return to menu from imported slot")
		quit(1)
		return
	resumed_menu.open_match_setup()
	resumed_menu.open_team_picker(0)
	resumed_menu.select_team(0,12)
	check(resumed_menu.setup_slot()==1 and resumed_menu.setup_resume_button.visible,"persisted registered selected slot and resume button")
	resumed_menu.setup_resume_button.pressed.emit()
	for i in range(600):
		await process_frame
		if current_scene is Match:
			break
	scene = current_scene as Match
	if scene==null:
		check(false,"resume chosen slot from same setup")
		quit(1)
		return
	scene.set_physics_process(false)
	state = scene.state
	check(state.match_id==match_id and state.pitches==1 and state.batting_order[0]==bats and state.pitching_order[0].slice(0,3)==arms and scene.imported_slot==1 and scene.graphics_options["park"]==2,"actual resume retains configured match and venue")
	check(FileAccess.get_sha256("user://"+ImportedSave.CURRENT)==old_hash,"old registered slot protected on resume")
	scene.control_options["auto_pitch"] = false
	scene.control_options["vibration"] = false
	# Exercise the current result lock and real bullpen selection, not the
	# obsolete one-click relief behavior.
	scene.user_side = 1-state.half
	scene.set_auto_defense(false)
	check(state.can_relieve(scene.user_side),"relief eligible at plate appearance boundary")
	if scene.result_wait_left>0.0:
		scene.change_pitcher()
		check(state.pitcher_slots[scene.user_side]==0 and not scene.clubhouse.visible,"relief locked during result")
	for frame in range(240):
		if scene.result_wait_left<=0.0:
			break
		scene._physics_process(Sim.DT)
	check(scene.tactics_idle(),"relief unlocks at result boundary")
	scene.change_pitcher()
	check(scene.clubhouse.visible and scene.clubhouse.mode=="PITCHERS","live relief candidate panel")
	var choice := scene.clubhouse.find_child("ReliefChoice_1",true,false) as Button
	check(choice!=null and not choice.disabled,"first unused relief pitcher selectable")
	if choice!=null:
		choice.pressed.emit()
	check(state.pitcher_slots[scene.user_side]==1 and not scene.clubhouse.visible,"live relief committed")
	var relief_checkpoint := ImportedSave.load_current(false,1)
	check(relief_checkpoint!=null and relief_checkpoint.pitcher_slots==state.pitcher_slots,"live relief persisted")
	check(Save.load_match().snapshot()==before,"legacy unchanged after relief")
	# Complete through the actual match result handler, without forcing finished.
	# Deterministic adjudicated outcomes supplement the earlier live physics hit.
	var completed_pitches := state.pitches
	var crossed_half := false
	var hit_home_run := false
	for i in range(40):
		if state.finished:
			break
		if scene.half_wait:
			scene.start()
		var half_before := state.half
		scene.field.reset()
		scene.reset_field()
		scene.sim.pitch_name = "FAST"
		scene.sim.pitch_kmh = 145.0
		scene.sim.crossed_plate = true
		scene.sim.last_plate = Vector3(0,1.02,0)
		scene.did_swing = true
		scene.pitch_pending = true
		var event := "HR" if state.half==1 and not hit_home_run and state.scores[1]<=state.scores[0] else "OUT"
		if event=="HR":
			hit_home_run = true
		scene.finish_pitch(event)
		crossed_half = crossed_half or state.half!=half_before
		check(state.pitches==completed_pitches+i+1,"one record per adjudicated pitch")
		check(Save.load_match().snapshot()==before,"legacy unchanged at every result")
	check(crossed_half,"natural half-inning transition")
	check(state.finished,"natural match completion")
	check(state.pitch_log.size()==state.pitches,"complete pitch ledger")
	check(scene.break_panel.visible,"automatic final scoreboard")
	check(scene.inning_board.cells.size()==2,"final scoreboard has two rows")
	if scene.inning_board.cells.size()==2:
		check(scene.inning_board.cells[0][0]==str(Clubs.display_row(12)[1]),"final scoreboard team label")
	scene.open_result()
	check(scene.detail_open(),"result panel")
	check(scene.commit_session_state(),"preview checkpoint")
	check(ImportedSave.entries().size()==1,"one archived imported match")
	check(not ImportedSave.totals(12,false).is_empty(),"imported cumulative batting records")
	check(scene.commit_session_state() and ImportedSave.entries().size()==1,"archive idempotence")
	var rematch := scene.fresh_normal_match()
	check(rematch!=null and rematch.imported_identity==state.imported_identity and rematch.clubs==state.clubs and rematch.user_side==scene.user_side and rematch.pitches==0 and rematch.match_id!=state.match_id,"registered rematch preserves identity and resets counters")
	if rematch!=null:
		check(scene.save_normal_rematch(rematch),"registered rematch writes only the current slot")
		var fresh := ImportedSave.load_current(false,scene.imported_slot)
		check(fresh!=null and fresh.match_id==rematch.match_id and fresh.pitches==0 and ImportedSave.entries().size()==1,"registered rematch preserves previous archive")
		check(scene.commit_session_state(),"restore completed registered fixture for remaining tests")
	check(Save.load_match().snapshot()==before,"legacy unchanged after preview result")
	check(FileAccess.get_sha256("user://"+ImportedSave.CURRENT)==old_hash,"old imported slot byte-identical through final result")
	check(FileAccess.get_sha256(third_path)==third_hash and ImportedSave.load_current(false,2).match_id==third.match_id,"third registered slot byte-identical through second-slot match and resume")
	print("REGISTERED_SETUP_SLOT_ISOLATION "+JSON.stringify({"first_unchanged":true,"third_unchanged":true,"played_slot":2}))
	scene.exit_to_menu()
	await process_frame
	await process_frame
	check(not Clubs.preview_valid(12),"preview cleared on exit")
	var returned := current_scene as Menu
	check(returned!=null,"return menu")
	if returned!=null:
		returned.open_imported_records()
		var records_page = returned.pages.back()
		var records_selector := records_page.find_child("ImportedRecordsClub",true,false) as OptionButton
		check(records_selector!=null and records_selector.item_count==34,"records club selector")
		if records_selector!=null:
			records_selector.select(6)
			records_selector.item_selected.emit(6)
			var records_body := records_page.find_child("ImportedRecordsBody",true,false) as VBoxContainer
			check(records_body!=null and records_body.get_child_count()>3,"records page populated")
		check(not Clubs.preview_valid(12),"records viewer releases registry")
	check(Save.load_match().snapshot()==before,"legacy unchanged after exit")
	if returned!=null:
		returned = await exercise_registered_home(returned,before)
	if returned!=null:
		await exercise_derived(returned,imported,before)
	print("NIGHTBALL imported session: ","FAIL" if failed else "PASS")
	quit(1 if failed else 0)

# Both registered sides enter the same actual scene. Verify a second setup
# with user HOME and a different chosen slot, venue and difficulty.
func exercise_registered_home(menu: Menu,legacy_before: Dictionary) -> Menu:
	if not menu.pages.is_empty():
		menu.close_page()
	menu.open_match_setup()
	menu.open_team_picker(0)
	menu.select_team(0,13)
	menu.open_team_picker(1)
	menu.select_team(1,12)
	menu.batting_side_option.select(1)
	menu.batting_side_option.item_selected.emit(1)
	menu.set_innings(9)
	menu.difficulty.select(menu.difficulty.get_item_index(0))
	menu.gameplay_difficulty.select(0)
	menu.umpire_option.select(2)
	menu.tiebreak_option.button_pressed = false
	menu.open_roster()
	menu.roster_side = 0
	menu.render_roster()
	menu.roster_swap(0,false)
	menu.roster_swap(1,false)
	menu.roster_swap(0,true)
	menu.roster_swap(1,true)
	var bats: Array = menu.draft_batting[0].duplicate()
	var arms: Array = menu.draft_pitching[0].duplicate()
	menu.close_page()
	menu.open_park_picker()
	menu.open_park_detail(0)
	menu.choose_park(0,menu.pages.back())
	menu.set_setup_graphics(0,"lighting",menu.setup_page.find_child("Setup_lighting",true,false) as OptionButton)
	menu.set_setup_graphics(2,"weather",menu.setup_page.find_child("Setup_weather",true,false) as OptionButton)
	var first_path := "user://"+ImportedSave.CURRENT
	var second_path := "user://"+ImportedSave.slot_name(false,1)
	var first_hash := FileAccess.get_sha256(first_path)
	var second_hash := FileAccess.get_sha256(second_path)
	menu.save_slot.select(2)
	menu.save_slot.item_selected.emit(2)
	check(menu.setup_slot()==2 and menu.setup_resume_button.visible,"third slot old match is visible")
	menu.new_match()
	check(is_instance_valid(menu.confirm_page) and menu.pages.back()==menu.confirm_page,"third-slot overwrite is explicitly confirmed")
	if not is_instance_valid(menu.confirm_page):
		return menu
	menu.begin_match()
	for i in range(600):
		await process_frame
		if current_scene is Match:
			break
	var scene := current_scene as Match
	if scene==null:
		check(false,"registered home normal setup enters actual scene")
		return null
	scene.set_physics_process(false)
	var state := scene.state
	check(scene.normal_match_hud and scene.imported_session and scene.imported_slot==2 and state.clubs==[12,13] and state.user_side==1 and not scene.batting(),"home setup preserves actual away and home mapping")
	check(state.scheduled_innings==9 and state.difficulty==0 and state.gameplay_difficulty==0 and state.umpire_profile==2 and not state.tiebreak,"home setup rules reach scene")
	check(state.batting_order[1]==bats and state.pitching_order[1].slice(0,3)==arms,"home edited order and starter reach scene")
	check(scene.active_pitcher["source_id"]==state.pitcher_profile(1,0)["source_id"],"actual home starting pitcher")
	check(scene.graphics_options["park"]==0 and scene.graphics_options["lighting"]==0 and scene.graphics_options["weather"]==2,"home explicit park and environment reach scene")
	check(scene.batter_card.profile["contact"]==scene.matchup_batter_profile(scene.active_batter,scene.active_pitcher,"")["contact"],"registered current matchup HUD")
	scene.control_options["auto_pitch"] = false
	scene.control_options["vibration"] = false
	scene.control_options["field_speed"] = 1
	scene.control_options["defense_speed"] = 1
	scene.rng.seed = 312
	scene.start()
	check(scene.pending and scene.pitch_pending,"home user begins actual pitching")
	scene.release_pitch()
	for frame in range(3600):
		if state.pitches>0:
			break
		scene._physics_process(Sim.DT)
	check(state.pitches==1 and state.pitch_log.size()==1,"home user actual pitch committed once")
	var checkpoint := ImportedSave.load_current(false,2)
	check(checkpoint!=null and checkpoint.pitches==state.pitches and checkpoint.batting_order[1]==bats and checkpoint.pitching_order[1].slice(0,3)==arms,"third slot saves home edited setup")
	var match_id := state.match_id
	scene.exit_to_menu()
	await process_frame
	await process_frame
	var reopened := current_scene as Menu
	if reopened==null:
		check(false,"home return menu")
		return null
	reopened.open_match_setup()
	reopened.open_team_picker(0)
	reopened.select_team(0,13)
	check(reopened.setup_slot()==2 and reopened.setup_resume_button.visible,"third slot persisted and can resume")
	reopened.setup_resume_button.pressed.emit()
	for i in range(600):
		await process_frame
		if current_scene is Match:
			break
	scene = current_scene as Match
	if scene==null:
		check(false,"registered home resumed actual scene")
		return null
	scene.set_physics_process(false)
	check(scene.imported_slot==2 and scene.state.match_id==match_id and scene.state.user_side==1 and scene.state.pitches==1 and scene.state.batting_order[1]==bats and scene.state.pitching_order[1].slice(0,3)==arms and scene.graphics_options["park"]==0,"resumed home game retains settings and pitch")
	var protected: bool = FileAccess.get_sha256(first_path)==first_hash and FileAccess.get_sha256(second_path)==second_hash and Save.load_match().snapshot()==legacy_before
	check(protected,"home slot3 preserves slots1/2 and legacy save")
	print("REGISTERED_SETUP_HOME_FLOW "+JSON.stringify({"user_side":scene.state.user_side,"slot":scene.imported_slot+1,"innings":scene.state.scheduled_innings,"pitches":scene.state.pitches,"resumed":true,"other_slots_unchanged":protected}))
	# Continue the same real match after resume, rather than injecting final
	# scores or adjudicated outcomes. Review branches have their own fixtures.
	if not failed:
		await complete_registered_nine(scene,first_path,first_hash,second_path,second_hash,legacy_before)
	scene.exit_to_menu()
	await process_frame
	await process_frame
	return current_scene as Menu

# Production start, swing, CPU and physics callbacks for every delivery.
# Do not call finish_pitch or set finished directly.
func complete_registered_nine(scene: Match,first_path: String,first_hash: String,second_path: String,second_hash: String,legacy_before: Dictionary) -> void:
	var state := scene.state
	var history_before := ImportedSave.entries()
	var match_id := state.match_id
	scene.control_options["auto_pitch"] = false
	scene.control_options["release_action"] = false
	scene.control_options["vibration"] = false
	scene.control_options["field_speed"] = 1
	scene.control_options["defense_speed"] = 1
	scene.practice_speed = 1.0
	scene.rng.seed = 421+state.pitches
	scene.stop_cinematic()
	scene.highlight.dismiss()
	state.challenges_left = [0,0]
	state.challenge_losses = [2,2]
	state.base_challenges_left = [0,0]
	scene.refresh()
	check(scene.commit_session_state(),"registered nine review-free fixture checkpoint")
	var attack_pitches := 0
	var defense_pitches := 1
	var contacts := 0
	var breaks := 0
	var halves := {}
	var last_contact_half := ""
	while not state.finished and state.pitches<1080 and not failed:
		for frame in range(240):
			if scene.result_wait_left<=0.0:
				break
			scene._physics_process(Sim.DT)
		if scene.half_wait:
			check(scene.break_panel.visible and not scene.break_action.disabled,"registered nine break reachable")
			scene.break_action.pressed.emit()
			check(not scene.half_wait and not scene.pending and not scene.pitch_pending,"registered nine break does not consume pitch")
			breaks += 1
		if state.finished or failed:
			break
		var half_key := "%d:%d" % [state.inning,state.half]
		halves[half_key] = true
		var attack := scene.batting()
		var previous := state.pitches
		check(scene.idle_for_action(),"registered nine ready for next pitch")
		if attack:
			check(scene.pitch_button.visible and not scene.pitch_button.disabled,"registered nine batting control reachable")
			scene.pitch_button.pressed.emit()
			attack_pitches += 1
		else:
			scene.set_player_aim(Controls.AIM_CENTER)
			check(scene.swing_button.visible and not scene.swing_button.disabled,"registered nine pitching control reachable")
			scene.swing_button.pressed.emit()
			defense_pitches += 1
		check(scene.pending and scene.pitch_pending,"registered nine exactly one delivery starts")
		var swung := false
		for frame in range(3600):
			if state.pitches>previous or failed:
				break
			if attack and not swung and scene.sim.phase=="pitch":
				var first_contact := last_contact_half!=half_key
				if scene.sim.pitch_progress()>=(0.98 if first_contact else 0.15):
					scene.set_player_aim(scene.sim.pitch_target if first_contact else Controls.AIM_MAX)
					scene.swing_button.pressed.emit()
					swung = true
					if scene.active_play:
						contacts += 1
						last_contact_half = half_key
			scene._physics_process(Sim.DT)
		check(state.pitches==previous+1 and state.pitch_log.size()==state.pitches and not scene.save_failed,"registered nine one committed pitch and checkpoint")
		var disk := ImportedSave.load_current(false,2)
		check(disk!=null and disk.match_id==match_id and disk.pitches==state.pitches and disk.scores==state.scores and disk.user_side==1 and disk.scheduled_innings==9,"registered nine checkpoint restores actual result and identity")
		if state.pitches%12==0:
			await process_frame
	check(state.finished and state.inning>=9 and halves.size()>=17 and attack_pitches>0 and defense_pitches>0 and contacts>0 and breaks>=15,"registered nine actual match completion and both controls")
	if state.finished:
		check(scene.break_panel.visible and not scene.pitch_button.visible and not scene.swing_button.visible,"registered nine final blocks further pitching")
		check(scene.commit_session_state() and scene.commit_session_state(),"registered nine repeat final saves")
		var rows := ImportedSave.entries()
		var matches := 0
		var restored_final := false
		for row in rows:
			if row["id"]!=match_id:
				continue
			matches += 1
			# JSON numeric arrays contain floats. Restore via the production
			# reader before comparing with the live typed integer arrays.
			var archived := State.new()
			restored_final = archived.restore(row["snapshot"]) and archived.finished and archived.match_id==match_id and archived.pitches==state.pitches and archived.scores==state.scores and archived.line_score==state.line_score and archived.pitch_log.size()==state.pitch_log.size() and archived.clubs==state.clubs and archived.batting_order==state.batting_order and archived.pitching_order==state.pitching_order and archived.user_side==state.user_side and archived.scheduled_innings==9
		check(rows.size()==history_before.size()+1 and matches==1 and restored_final and history_before.all(func(row): return row in rows),"registered nine archived once with final result and existing records")
		print("REGISTERED_NINE_ARCHIVE "+JSON.stringify({"before":history_before.size(),"after":rows.size(),"matching":matches,"restored_final":restored_final}))
	var protected: bool = FileAccess.get_sha256(first_path)==first_hash and FileAccess.get_sha256(second_path)==second_hash and Save.load_match().snapshot()==legacy_before
	check(protected,"registered nine protects other slots and legacy")
	print("REGISTERED_NINE_HOME_FLOW "+JSON.stringify({"finished":state.finished,"innings":state.scheduled_innings,"halves":halves.size(),"pitches":state.pitches,"attack_pitches":attack_pitches,"defense_pitches":defense_pitches,"contacts":contacts,"breaks":breaks,"scores":state.scores,"resumed":true,"other_slots_unchanged":protected,"archive_count":ImportedSave.entries().size()}))

## Hash the pre-existing save files, including backup and history files.
func protected_files() -> Dictionary:
	var result := {}
	var dir := DirAccess.open("user://")
	for name in dir.get_files():
		if not name.begins_with("nightball_derived_") and (name.ends_with(".json") or name.ends_with(".json.bak")):
			result[name] = FileAccess.get_sha256("user://"+name)
	return result

func check_protected(before: Dictionary) -> void:
	check(protected_files()==before,"existing save and history byte hashes unchanged")

func exercise_derived(menu: Menu,base: Dictionary,legacy_before: Dictionary) -> void:
	var staging := Catalog.load_derived(base)
	check(not staging.is_empty(),"derived data available")
	if staging.is_empty():
		return
	var protected := protected_files()
	check(protected.has(ImportedSave.CURRENT) and protected.has(ImportedSave.HISTORY),"existing imported saves protected")
	var base_identity := Catalog.identity_key(base)
	check(menu.launch_imported_session(base,40,43,1),"launch special vs special")
	for i in range(600):
		await process_frame
		if current_scene is Match:
			break
	var scene := current_scene as Match
	if scene==null:
		check(false,"derived actual scene")
		return
	scene.set_physics_process(false)
	var game := scene.state
	check(game.clubs==[40,43] and scene.derived_session,"special match selected")
	check(game.imported_identity!=base_identity and Clubs.session_identity()==base_identity,"base identity unchanged")
	var base_history_before := ImportedSave.entries()
	check(base_history_before.size()==2,"both completed registered matches visible before derived play")
	check(is_instance_valid(scene.stadium.special_mesh),"special home mesh instantiated")
	# Home-run effects must not leave an independent SceneTreeTimer referring
	# to a deleted node after a replacement or match-to-menu transition.
	scene.stadium.home_run_fx()
	var old_fx: Node3D = scene.stadium.celebration_fx
	scene.stadium.home_run_fx()
	var fresh_fx: Node3D = scene.stadium.celebration_fx
	check(old_fx.is_queued_for_deletion() and fresh_fx!=old_fx and fresh_fx.get_children().any(func(child): return child is Timer),"home-run cleanup belongs to the current burst")
	scene.stadium.clear_celebration_fx()
	await process_frame
	await process_frame
	check(not is_instance_valid(old_fx) and not is_instance_valid(fresh_fx),"replaced and cancelled burst timers are disposed with their nodes")
	print("REGISTERED_FX_LIFETIME PASS")
	check(str(scene.sim.park_data.get("id",""))==str(Clubs.imported_club(43)["meta"]["park"]),"live special park physics")
	check(scene.batter_model.mascot_kind==Clubs.mascot_for(40,scene.active_batter) and scene.batter_model.mascot_kind!="normal","away character model")
	check(scene.pitcher.mascot_kind.begins_with("yosi-"),"home pitcher character")
	scene.control_options["auto_pitch"] = false
	scene.control_options["vibration"] = false
	scene.rng.seed = 422
	scene.start()
	scene.release_pitch()
	check(scene.sim.phase=="pitch","derived live pitch")
	scene.sim.flight_time = scene.sim.pitch_duration
	scene.sim.position = scene.sim.projected_plate()
	scene.attempt_swing(scene.sim.pitch_target,false)
	check(scene.active_play and scene.sim.phase=="hit","derived live contact")
	for i in range(3000):
		if not scene.active_play:
			break
		scene._physics_process(Sim.DT)
	check(not scene.active_play and game.pitches==1,"derived live result")
	check_protected(protected)
	var restored := ImportedSave.load_current(true)
	check(restored!=null and restored.clubs==game.clubs and restored.pitches==game.pitches,"derived checkpoint")
	var half_changed := false
	var homer := false
	for i in range(40):
		if game.finished:
			break
		if scene.half_wait:
			scene.start()
		var half_before := game.half
		scene.field.reset()
		scene.reset_field()
		scene.sim.pitch_name = "FAST"
		scene.sim.pitch_kmh = 145.0
		scene.sim.crossed_plate = true
		scene.sim.last_plate = Vector3(0,1.02,0)
		scene.did_swing = true
		scene.pitch_pending = true
		var event := "HR" if game.half==1 and not homer and game.scores[1]<=game.scores[0] else "OUT"
		homer = homer or event=="HR"
		var count := game.pitches
		scene.finish_pitch(event)
		check(game.pitches==count+1,"derived pitch counted once")
		half_changed = half_changed or game.half!=half_before
		check_protected(protected)
	check(half_changed and game.finished,"derived natural match completion")
	check(game.pitch_log.size()==game.pitches,"derived complete pitch ledger")
	check(scene.commit_session_state(),"derived final save")
	check(ImportedSave.entries(true).size()==1,"derived archive once")
	check(not ImportedSave.totals(40,false,true).is_empty(),"derived batting totals")
	check(scene.commit_session_state() and ImportedSave.entries(true).size()==1,"derived archive idempotent")
	check(ImportedSave.entries()==base_history_before,"both existing registered archives remain separate and unchanged")
	check_protected(protected)
	check(Save.load_match().snapshot()==legacy_before,"legacy snapshot unchanged")
	scene.exit_to_menu()
	await process_frame
	await process_frame
	var returned := current_scene as Menu
	check(returned!=null,"derived return menu")
	if returned!=null:
		returned.open_imported_records(true)
		var page = returned.pages.back()
		var selector := page.find_child("ImportedRecordsClub",true,false) as OptionButton
		check(selector!=null and selector.item_count==42,"derived records selector")
		returned.resume_imported(true)
		for i in range(600):
			await process_frame
			if current_scene is Match:
				break
		var resumed := current_scene as Match
		check(resumed!=null and resumed.derived_session and resumed.state.finished,"derived resume completed match")
	check_protected(protected)
