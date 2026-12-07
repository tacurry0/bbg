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
	game.state.half = 1
	game.reset_field()
	game.refresh()
	await capture("normal-match-pitching")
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
		# Capture the real live ball while its command surface is shown.
		game.field.manual_running = true
		game.refresh_tactics()
		await capture("normal-match-running-controls")
	else:
		errors += 1
	game.free()
