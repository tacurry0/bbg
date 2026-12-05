extends SceneTree
const Menu = preload("res://scenes/menu.gd")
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
	menu.open_match_setup()
	await capture("match-setup")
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
	print("NIGHTBALL UI capture: ","FAIL" if errors else "PASS")
	quit(1 if errors else 0)
