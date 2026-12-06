extends SceneTree
const State = preload("res://engine/match_state.gd")
const Clubs = preload("res://engine/clubs.gd")
const Catalog = preload("res://engine/imported_roster_catalog.gd")
const Save = preload("res://engine/match_save.gd")
const Match = preload("res://scenes/match.gd")
const Graphics = preload("res://visual/graphics_settings.gd")
const Sim = preload("res://engine/ball_sim.gd")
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
	Graphics.override_options = {"park":0,"quality":0,"lighting":0,"fps":60}
	var legacy := State.new()
	legacy.match_id = "0123456789abcdef0123456789abcdef"
	check(Save.save(legacy),"legacy fixture saved")
	var before: Dictionary = Save.load_match().snapshot()
	var imported := Catalog.load_catalog()
	check(Clubs.enable_imported_preview(imported),"imported registry")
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
	var confirmation = menu.pages.back()
	var opponent := confirmation.find_child("ImportedOpponent",true,false) as OptionButton
	for i in range(opponent.item_count):
		if opponent.get_item_id(i)==13:
			opponent.select(i)
			break
	check(opponent.get_selected_id()==13,"NPB opponent chosen")
	var innings := confirmation.find_child("ImportedInnings",true,false) as OptionButton
	innings.select(0)
	var start_button := confirmation.footer.get_child(confirmation.footer.get_child_count()-1) as Button
	start_button.pressed.emit()
	for i in range(600):
		await process_frame
		if current_scene is Match:
			break
	var scene := current_scene as Match
	if scene==null:
		check(false,"menu-to-match transition")
		quit(1)
		return
	scene.set_physics_process(false)
	var state := scene.state
	check(state.clubs==[12,13] and state.scheduled_innings==1,"selected matchup and innings")
	check(scene.imported_session and not has_meta("imported_match_session"),"one shot scene session")
	check(scene.active_batter.has("source_id") and scene.active_pitcher.has("source_id"),"real imported actors")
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
	var checkpoint := ImportedSave.load_current()
	check(checkpoint!=null and checkpoint.pitches==state.pitches and checkpoint.clubs==state.clubs,"imported checkpoint round trip")
	scene.user_side = 1-state.half
	scene.change_pitcher()
	check(state.pitcher_slots[scene.user_side]==1,"live relief")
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
	check(Save.load_match().snapshot()==before,"legacy unchanged after preview result")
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
	print("NIGHTBALL imported session: ","FAIL" if failed else "PASS")
	quit(1 if failed else 0)
