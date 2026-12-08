extends SceneTree
const Menu = preload("res://scenes/menu.gd")
const Imported = preload("res://engine/imported_roster_catalog.gd")
const Clubs = preload("res://engine/clubs.gd")
const State = preload("res://engine/match_state.gd")
const Graphics = preload("res://visual/graphics_settings.gd")
const OUTPUT := "/tmp/nightball-ui"
var errors := 0

func _initialize() -> void:
	call_deferred("run")

func capture(name: String) -> void:
	for i in range(4):
		await process_frame
		await RenderingServer.frame_post_draw
	var image := root.get_texture().get_image()
	if image==null or image.is_empty() or image.save_png(OUTPUT+"/"+name+".png")!=OK:
		errors += 1

func run() -> void:
	DirAccess.make_dir_recursive_absolute(OUTPUT)
	root.size = Vector2i(720,1472)
	var menu: Menu = load("res://scenes/menu.tscn").instantiate()
	root.add_child(menu)
	await capture("home")
	var directory_catalog := Imported.load_catalog()
	var directory_clubs := Imported.clubs_for(directory_catalog,"cpbl")
	if not directory_clubs.is_empty():
		var directory_club: Dictionary = directory_clubs[0]
		menu.open_imported_directory()
		await capture("directory-teams")
		menu.open_imported_players(directory_club)
		await capture("directory-roster")
		var directory_batters := Imported.engine_players(directory_club,false)
		if directory_batters.is_empty():
			errors += 1
		else:
			menu.open_imported_player_detail(directory_batters[0],false)
			await capture("directory-player")
			menu.close_page()
		var directory_pitchers := Imported.engine_players(directory_club,true)
		if directory_pitchers.is_empty():
			errors += 1
		else:
			menu.open_imported_player_detail(directory_pitchers[0],true)
			await capture("directory-pitcher")
			menu.close_page()
		menu.close_page()
		menu.close_page()
	else:
		if OS.get_environment("NIGHTBALL_REQUIRE_WEB_VISUALS")=="1":
			errors += 1
	menu.open_match_setup()
	await capture("match-setup")
	menu.setup_page.scroll.scroll_vertical = 100000
	await capture("match-setup-order")
	menu.setup_page.scroll.scroll_vertical = 0
	menu.setup_details_button.pressed.emit()
	await capture("match-setup-details")
	menu.setup_details_button.pressed.emit()
	menu.open_setup_pitchers()
	await capture("match-setup-pitcher")
	menu.close_page()
	menu.setup_page.scroll.scroll_vertical = 0
	menu.open_team_picker(0)
	await capture("team-selection")
	menu.close_page()
	menu.open_park_picker()
	await capture("park-selection")
	menu.open_park_detail(1)
	await capture("park-detail")
	await menu.park_detail_preview.request_preview()
	if not menu.park_detail_preview.preview_ready:
		errors += 1
	await capture("park-detail-3d")
	if OS.get_environment("NIGHTBALL_REQUIRE_WEB_VISUALS")=="1":
		if not menu.park_detail_preview.using_source:
			errors += 1
		menu.close_page()
		menu.open_park_detail(2)
		await menu.park_detail_preview.request_preview()
		if not menu.park_detail_preview.preview_ready or not menu.park_detail_preview.using_source:
			errors += 1
		await capture("park-detail-dome-3d")
	menu.close_page()
	menu.close_page()
	menu.open_roster()
	await capture("lineup")
	menu.select_roster_tab(1)
	await capture("lineup-defense")
	menu.select_roster_tab(2)
	await capture("lineup-reserves")
	menu.select_roster_tab(0)
	var profile: Dictionary = menu.Rosters.player(menu.draft_clubs[menu.roster_side],int(menu.draft_batting[menu.roster_side][0]))
	menu.open_roster_detail(profile,false)
	await capture("lineup-player-detail")
	menu.close_page()
	menu.close_page()
	menu.open_graphics_settings()
	await capture("graphics-settings")
	menu.close_graphics_settings()
	menu.close_page()
	menu.open_settings_page()
	await capture("settings-hub")
	menu.open_control_settings()
	await capture("control-settings")
	menu.store_toggle(true,"left_handed")
	await capture("control-settings-left")
	menu.close_page()
	menu.close_page()
	menu.show_loading("試合")
	await capture("loading")
	menu.fail_loading("画面を読み込めませんでした。")
	await capture("loading-error")
	menu.close_loading()
	if OS.get_environment("NIGHTBALL_UI_ALIGNED")=="1":
		await capture_aligned_setup(menu)
	menu.free()
	await capture_normal_match()
	if OS.get_environment("NIGHTBALL_UI_ALIGNED")=="1":
		await capture_aligned_matches()
	print("NIGHTBALL UI capture: ","FAIL" if errors else "PASS")
	quit(1 if errors else 0)

# Measure production Control rectangles in the same rendered frame. Do
# not use nominal offsets as a substitute for actual post-layout bounds.
func normal_layout(game) -> Dictionary:
	var boxes: Dictionary = {}
	var nodes: Dictionary = {"score":game.count_strip,"pitcher":game.pitcher_card,"batter":game.batter_card,"deck":game.pitch_grid,"hint":game.pitch_hint,"status":game.status,"feedback":game.feedback,"tempo":game.tempo_button,"auto_defense":game.auto_defense_button,"topbar":game.top_panel,"pitch_info":game.pitch_caption.get_parent().get_parent(),"chart":game.atbat_chart,"primary_action":game.swing_button,"next_pitch":game.pitch_button,"bat_style":game.batting_actions,"run_mode":game.run_mode_button}
	for i in range(game.normal_shift_buttons.size()):
		nodes["shift_"+str(i)] = game.normal_shift_buttons[i]
	for key in nodes:
		var node: Control = nodes[key]
		var rect := node.get_global_rect()
		boxes[key] = {"visible":node.is_visible_in_tree(),"x":rect.position.x,"y":rect.position.y,"w":rect.size.x,"h":rect.size.y}
	var relevant: Array[String] = ["score","pitcher","batter","deck","hint","status","feedback","tempo","auto_defense","topbar","pitch_info","chart","shift_0","shift_1","shift_2","primary_action","next_pitch","bat_style","run_mode"]
	for i in range(relevant.size()):
		var first: Control = nodes[relevant[i]]
		if not first.is_visible_in_tree():
			continue
		var bounds := first.get_global_rect()
		if not root.get_visible_rect().grow(2).encloses(bounds):
			push_error("Rendered HUD outside viewport: "+relevant[i])
			errors += 1
		for j in range(i+1,relevant.size()):
			var second: Control = nodes[relevant[j]]
			if second.is_visible_in_tree() and bounds.intersects(second.get_global_rect()):
				var intersection := bounds.intersection(second.get_global_rect())
				if intersection.size.x>2.0 and intersection.size.y>2.0:
					push_error("Rendered HUD overlap: "+relevant[i]+" / "+relevant[j]+" "+str(intersection))
					errors += 1
	var pills: Array[Dictionary] = []
	if game.pitch_grid.visible:
		for i in range(game.pitch_grid.keys.size()):
			var key: Button = game.pitch_grid.keys[i]
			if key.is_visible_in_tree():
				var rect := key.get_global_rect()
				pills.append({"id":game.pitch_grid.ids[i],"text":key.text,"x":rect.position.x,"y":rect.position.y,"w":rect.size.x,"h":rect.size.y})
	boxes["pitch_pills"] = pills
	boxes["ring_source_fallback"] = game.pitch_grid.ring_source_fallback if game.pitch_grid.ring_active() else false
	return boxes

func capture_normal_match() -> void:
	# Real GL captures of the actual normal match.
	var game = load("res://scenes/match.tscn").instantiate()
	game.control_options["auto_pitch"] = false
	game.control_options["left_handed"] = false
	game.graphics_options["quality"] = 0
	root.add_child(game)
	game.set_physics_process(false)
	game.stop_cinematic()
	game.highlight.dismiss()
	game.state.half = 0
	game.user_side = 0
	game.reset_field()
	game.refresh()
	await capture("normal-match-batting")
	var attack_layout := normal_layout(game)
	game.state.half = 1
	game.reset_field()
	game.refresh()
	await capture("normal-match-pitching")
	var defense_layout := normal_layout(game)
	var metadata := FileAccess.open(OUTPUT+"/normal-layout.json",FileAccess.WRITE)
	if metadata==null:
		errors += 1
	else:
		metadata.store_string(JSON.stringify({"width":root.size.x,"height":root.size.y,"batting":attack_layout,"pitching":defense_layout}, "\t"))
		metadata.close()
	game.hud_detail_button.button_pressed = true
	await capture("normal-match-details")
	# A real contact fixture, not a manually placed ball or a mocked HUD.
	game.hud_detail_button.button_pressed = false
	game.state.half = 0
	game.user_side = 0
	game.reset_field()
	game.refresh()
	game.rng.seed = 421
	game.start()
	game.release_pitch()
	game.sim.step(game.sim.pitch_duration)
	game.attempt_swing(game.sim.pitch_target,false)
	if game.active_play:
		await capture("normal-match-contact")
		var contact_layout := normal_layout(game)
		var readout: Label = game.status
		if not readout.visible or readout.get_line_count()!=2 or readout.get_visible_line_count()!=2 or not readout.text.contains("°"):
			push_error("Contact readout must show both measured lines, not an ellipsis")
			errors += 1
		var contact_metadata := FileAccess.open(OUTPUT+"/contact-layout.json",FileAccess.WRITE)
		if contact_metadata==null:
			errors += 1
		else:
			contact_metadata.store_string(JSON.stringify({"layout":contact_layout,"readout":readout.text,"line_count":readout.get_line_count(),"visible_lines":readout.get_visible_line_count()}))
			contact_metadata.close()
		# Capture the real live ball while its command surface is shown.
		game.field.manual_running = true
		game.refresh_tactics()
		await capture("normal-match-running-controls")
	else:
		errors += 1
	game.free()

# Use pinned imported clubs and the real exported source stadium. Legacy
# captures above remain for save compatibility and real-contact coverage.
func aligned_ids(catalog: Dictionary) -> Array[int]:
	var ids: Array[int] = []
	for id in ["owls","foxes"]:
		var club := Imported.club_by_id(catalog,id)
		if club.is_empty():
			return []
		ids.append(int(club["slot"])+Clubs.CLUBS.size())
	return ids

func capture_aligned_setup(menu: Menu) -> void:
	var catalog := Imported.load_catalog()
	var ids := aligned_ids(catalog)
	if ids.size()!=2:
		push_error("Aligned Web clubs unavailable")
		errors += 1
		return
	Graphics.override_options = {"park":1,"quality":1,"lighting":0,"weather":0,"mascot":0}
	var own := menu.away_club.get_item_index(ids[0])
	var opponent := menu.home_club.get_item_index(ids[1])
	if own<0 or opponent<0:
		errors += 1
		Graphics.override_options.clear()
		return
	menu.away_club.select(own)
	menu.home_club.select(opponent)
	menu.batting_side_option.select(menu.batting_side_option.get_item_index(1))
	if not menu.activate_setup_catalog():
		errors += 1
		Graphics.override_options.clear()
		return
	menu.sync_roster_draft()
	menu.difficulty.select(menu.difficulty.get_item_index(1))
	menu.open_match_setup()
	menu.set_innings(3)
	menu.refresh_team_cards()
	menu.refresh_park_summary()
	await capture("aligned-match-setup")
	if menu.draft_clubs!=ids or menu.batting_side_option.get_selected_id()!=1 or menu.length.get_selected_id()!=3:
		push_error("Aligned setup draft differs from the requested fixture")
		errors += 1
	Graphics.override_options.clear()

func capture_aligned_matches() -> void:
	var catalog := Imported.load_catalog()
	var ids := aligned_ids(catalog)
	if ids.size()!=2 or not Clubs.enable_imported_preview(catalog):
		push_error("Aligned Web roster unavailable")
		errors += 1
		return
	var records: Dictionary = {}
	for side in [0,1]:
		var fixture := State.new(3,3)
		var away: int = ids[0] if side==0 else ids[1]
		var home: int = ids[1] if side==0 else ids[0]
		if not Clubs.enable_imported_preview(catalog) or not fixture.configure_imported_preview(away,home):
			errors += 1
			break
		fixture.user_side = side
		fixture.difficulty = 1
		fixture.gameplay_difficulty = 1
		Graphics.override_options = {"park":1,"quality":1,"lighting":0,"weather":0,"mascot":0}
		set_meta("imported_match_session",fixture)
		set_meta("imported_match_setup_venue",true)
		var game = load("res://scenes/match.tscn").instantiate()
		game.control_options["auto_pitch"] = false
		game.control_options["left_handed"] = false
		root.add_child(game)
		game.set_physics_process(false)
		game.stop_cinematic()
		game.highlight.dismiss()
		game.reset_field()
		game.refresh()
		var name := "aligned-match-batting" if side==0 else "aligned-match-pitching"
		if not game.stadium.using_web_geometry or game.state!=fixture or not game.state.roster_mode or game.state.inning!=1 or game.state.half!=0 or game.user_side!=side or str(game.stadium.park_data.get("id",""))!="night":
			push_error("Aligned match must use actual source venue and registered roster")
			errors += 1
		await capture(name)
		records[name] = {"own":"owls","opponent":"foxes","away":str(Clubs.imported_club(away).get("id","")),"home":str(Clubs.imported_club(home).get("id","")),"park":game.stadium.park_data.get("id","night"),"source_geometry":game.stadium.using_web_geometry,"inning":game.state.inning,"half":game.state.half,"user_side":game.user_side,"batter":game.active_batter.get("name",""),"pitcher":game.active_pitcher.get("name",""),"repertoire":game.current_repertoire,"layout":normal_layout(game)}
		game.free()
		Graphics.override_options.clear()
	Clubs.disable_imported_preview()
	var metadata := FileAccess.open(OUTPUT+"/aligned-layout.json",FileAccess.WRITE)
	if metadata==null:
		errors += 1
	else:
		metadata.store_string(JSON.stringify(records,"\t"))
