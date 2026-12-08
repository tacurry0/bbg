extends SceneTree
const Menu = preload("res://scenes/menu.gd")
const Imported = preload("res://engine/imported_roster_catalog.gd")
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
	menu.close_page()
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
	menu.free()
	await capture_normal_match()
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
