extends SceneTree
const Menu = preload("res://scenes/menu.gd")
const MenuUI = preload("res://ui/menu_ui.gd")
const Graphics = preload("res://visual/graphics_settings.gd")
const Controls = preload("res://engine/control_settings.gd")
const Clubs = preload("res://engine/clubs.gd")
const State = preload("res://engine/match_state.gd")
const MenuPage = preload("res://ui/menu_page.gd")
const Catalog = preload("res://visual/park_catalog.gd")
var failed := false

func _initialize() -> void:
	call_deferred("run")

func check(ok: bool,message: String) -> void:
	if not ok:
		failed = true
		push_error(message)

func settle() -> void:
	for i in range(3):
		await process_frame

func screen_rect() -> Rect2:
	return root.get_visible_rect()

func check_footer(page: MenuPage,context: String) -> void:
	check(page.visible and page.scroll.size.y>0,"scroll "+context)
	for child in page.footer.get_children():
		var button := child as Control
		check(screen_rect().grow(2).encloses(button.get_global_rect()) and button.is_visible_in_tree(),"footer reachable "+context+" "+str(button.name))

func run() -> void:
	var menu: Menu = load("res://scenes/menu.tscn").instantiate()
	root.add_child(menu)
	await settle()
	for physical_size in [Vector2i(640,1136),Vector2i(780,1690),Vector2i(824,1800)]:
		root.size = physical_size
		await settle()
		var context := str(physical_size)
		check(menu.home_scroll.size.y>0,"home scroll "+context)
		var nav := menu.home_nav.get_child(1) as Button
		check(nav.get_theme_stylebox("normal") is StyleBoxFlat,"light nav skin survives resize")
		check(menu.continuation.visible==(menu.existing!=null),"resume only when saved")
		check(screen_rect().grow(2).encloses(menu.home_nav.get_global_rect()),"home nav "+context)
		check(menu.length.item_count==9 and menu.length.get_selected_id() in range(1,10),"1 to 9 innings")
		check(State.new(1,3).scheduled_innings==1,"existing 1 inning rule")
		menu.open_match_setup()
		await settle()
		check_footer(menu.setup_page,context+" setup")
		var lighting := menu.setup_page.find_child("Setup_lighting",true,false) as OptionButton
		menu.set_setup_graphics(1,"lighting",lighting)
		check(int(Graphics.read()["lighting"])==1 and lighting.selected==1,"inline lighting saved")
		menu.set_innings(3)
		check(menu.length.get_selected_id()==3,"innings preset")
		menu.open_team_picker(0)
		await settle()
		check_footer(menu.pages.back(),context+" teams")
		menu.select_team(0,menu.home_club.selected)
		await settle()
		check(menu.pages.size()==1 and menu.setup_page.visible,"team selection returns to setup")
		check(menu.away_club.selected!=menu.home_club.selected,"duplicate clubs prevented")
		menu.open_park_picker()
		await settle()
		check_footer(menu.pages.back(),context+" parks")
		menu.park_filter = 2
		menu.park_query = "東京"
		menu.render_park_grid()
		check(Catalog.filtered(2,"東京")==[2] and menu.park_grid.get_child_count()==1,"region and search")
		menu.open_park_detail(2)
		await settle()
		check_footer(menu.pages.back(),context+" park detail")
		menu.choose_park(2,menu.pages.back())
		await settle()
		check(int(Graphics.read()["park"])==2 and menu.pages.size()==1,"park stored and returns to setup")
		menu.open_roster()
		await settle()
		check_footer(menu.roster_dialog,context+" roster")
		check(menu.draft_batting[0].size()==9 and menu.draft_pitching[0].size()==3,"draft preserved")
		var order: Array = menu.draft_batting[menu.roster_side].duplicate()
		menu.roster_swap(0,false)
		menu.roster_swap(1,false)
		check(menu.draft_batting[menu.roster_side][0]==order[1] and menu.draft_batting[menu.roster_side][1]==order[0],"two-tap swap")
		menu.roster_swap(1,false)
		menu.roster_swap(0,false)
		check(menu.draft_batting[menu.roster_side]==order,"swap restores")
		var club: int = menu.draft_clubs[menu.roster_side]
		menu.select_roster_tab(1)
		var rows := menu.defense_rows(club)
		check(rows.size()==8 and rows[0]["position"]=="C","actual defense assignment")
		menu.select_roster_tab(2)
		check(menu.reserve_ids(club,false).size()==7 and menu.reserve_ids(club,true).size()==11,"unused roster players")
		menu.select_roster_tab(0)
		check(menu.draft_batting[menu.roster_side]==order,"read-only roster views")
		var profile: Dictionary = menu.Rosters.player(menu.draft_clubs[menu.roster_side],int(order[0]))
		menu.open_roster_detail(profile,false)
		await settle()
		check_footer(menu.pages.back(),context+" player detail")
		menu.handle_menu_back()
		await settle()
		check(menu.roster_dialog.visible,"detail returns to lineup")
		menu.handle_menu_back()
		await settle()
		check(menu.setup_page.visible and menu.pages.size()==1,"roster back")
		menu.open_graphics_settings()
		await settle()
		check(screen_rect().grow(2).encloses(menu.graphics_save_button.get_global_rect()),"graphics save reachable")
		menu.graphics_data["batting_speed"] = 1
		menu.save_graphics_settings()
		await settle()
		check(int(Graphics.read()["batting_speed"])==1 and menu.setup_page.visible,"graphics save returns to setup")
		check(not quit_on_go_back,"nested back policy retained")
		menu.handle_menu_back()
		await settle()
		check(menu.pages.is_empty() and not menu.setup_page.visible,"setup back to home")
		menu.open_settings_page()
		menu.open_control_settings()
		await settle()
		check_footer(menu.control_dialog,context+" controls")
		menu.options_data["auto_pitch"]=false
		menu.save_control_settings()
		await settle()
		check(not bool(Controls.read()["auto_pitch"]) and menu.pages.size()==1,"control settings saved")
		menu.handle_menu_back()
		await settle()
		check(menu.pages.is_empty() and quit_on_go_back==menu.home_back_policy,"back policy restored")
	menu.show_loading("試合")
	await settle()
	check(is_instance_valid(menu.loading_overlay) and menu.handle_menu_back() and not quit_on_go_back,"loading blocks accidental back")
	menu.loading_overlay.set_progress(.42)
	check(is_equal_approx(menu.loading_overlay.progress_bar.value,42.0),"real loader progress")
	menu.fail_loading("test error")
	check(menu.loading_overlay.back_button.visible,"loading failure offers back")
	menu.handle_menu_back()
	await settle()
	check(not is_instance_valid(menu.loading_overlay) and quit_on_go_back==menu.home_back_policy,"loading error back restored")
	var grid := menu.find_child("MainModes",true,false) as GridContainer
	check(grid.get_child_count()==4 and grid.get_child(2).disabled and grid.get_child(3).disabled,"unported modes disabled")
	var extras := menu.find_child("ExtraModes",true,false) as GridContainer
	check(extras.get_child_count()==9,"source extra modes visible")
	for child in extras.get_children():
		check(child.disabled and child.get_theme_stylebox("disabled") is StyleBoxFlat,"unported extra mode has readable disabled skin")
	var schematic: TextureRect = MenuUI.park_preview({})
	check(schematic.texture!=null and schematic.texture.get_width()>schematic.texture.get_height(),"landscape schematic fallback")
	var malformed: TextureRect = MenuUI.park_preview({"radii":"invalid"})
	check(malformed.texture==schematic.texture,"invalid metadata uses generic schematic")
	var samples: Array = []
	samples.resize(97)
	samples.fill(100.0)
	samples[48] = 122.0
	var source: TextureRect = MenuUI.park_preview({"id":"test-metadata","radii":samples})
	check(source.texture!=null and source.texture.get_width()==360 and source.texture.get_height()==270 and source.texture!=schematic.texture,"source boundary creates landscape texture")
	var cached: TextureRect = MenuUI.park_preview({"id":"test-metadata","radii":samples})
	check(cached.texture==source.texture,"source texture cache")
	schematic.free()
	malformed.free()
	source.free()
	cached.free()
	menu.react_momonga()
	check(menu.momonga.texture!=menu.MOMONGA,"mascot reaction")
	menu.free()
	print("NIGHTBALL UI quick: ","FAIL" if failed else "PASS")
	quit(1 if failed else 0)
