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
		if button.visible:
			check(screen_rect().grow(2).encloses(button.get_global_rect()) and button.is_visible_in_tree(),"footer reachable "+context+" "+str(button.name))

func run() -> void:
	check(Menu.directory_search_key("　ＡＢＣ１２　")=="abc12","directory full width ASCII")
	check(Menu.directory_search_key("ﾊﾟﾜｰ･ｶﾞｯﾂ")=="パワー・ガッツ","directory half width kana")
	check(Menu.directory_search_key("ガ")=="ガ","directory combining kana")
	check(Menu.directory_search_key("王 柏融")=="王 柏融","directory native name preserved")
	var menu: Menu = load("res://scenes/menu.tscn").instantiate()
	root.add_child(menu)
	await settle()
	check(menu.directory_stat_value("pa",440.0)=="440","integer source count format")
	check(menu.directory_stat_value("avg",0.3)=="0.300","batting average format")
	check(menu.directory_stat_value("era",2.5)=="2.50","ERA format")
	if menu.existing==null:
		check(menu.length.get_selected_id()==3,"fresh normal match defaults to three innings")
	if not menu.setup_catalog.is_empty():
		check(menu.away_club.get_selected_id()>=6 and menu.home_club.get_selected_id()>=6,"new match defaults to real CPBL teams")
		check(menu.team_buttons[0].find_child("ClubLogo",true,false)!=null and menu.team_buttons[1].find_child("ClubLogo",true,false)!=null,"default teams use actual logos")
	# Explicit legacy fixture verifies old save and roster paths without exposing aliases in the picker.
	menu.away_club.select(menu.away_club.get_item_index(1))
	menu.home_club.select(menu.home_club.get_item_index(0))
	menu.refresh_team_cards()
	check(menu.directory_stat_value("avg",null)=="不明","missing stat remains unknown")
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
		check(not menu.setup_detail_page.visible and not menu.cpu_detail_panel.visible and menu.setup_page.find_child("SetupSaveSlot",true,false)==null,"no native save selector or expanded default panel")
		var main: VBoxContainer = menu.setup_page.body
		var order_names := ["SetupMatchup","SetupConditions","SetupCPUSection","SetupVenue","SetupRoster","SetupAdvancedShortcut"]
		var last := -1
		for section in order_names:
			var node := main.get_node_or_null(section) as Control
			check(node!=null,"Web v323 section exists "+section)
			if node!=null:
				check(node.get_index()>last and node.visible,"Web v323 section order "+section)
				last = node.get_index()
		check(main.get_node("SetupCPUSection").is_ancestor_of(menu.setup_details_button),"difficulty details inside CPU panel")
		check(menu.team_buttons[0].find_child("MatchupExchange",true,false)!=null and menu.team_buttons[1].find_child("MatchupAccent",true,false)!=null,"matchup color and exchange affordance")
		check(menu.setup_page.header_title.text=="対戦" and not menu.setup_page.back_button.visible and menu.setup_start_button.is_visible_in_tree(),"Web preflight header and fixed launch footer")
		check(menu.team_buttons[0].is_visible_in_tree() and menu.team_buttons[1].is_visible_in_tree(),"matchup cards visible")
		for choice in [menu.batting_side_option,menu.length,menu.difficulty]:
			for key in menu.setup_choice_buttons[choice]:
				var bounds: Rect2 = key.get_global_rect()
				check(bounds.position.x>=screen_rect().position.x-2 and bounds.end.x<=screen_rect().end.x+2,"segmented control fits horizontally "+context)
		check(not menu.length.visible and not menu.difficulty.visible and not menu.batting_side_option.visible,"native choices are segmented, no duplicate dropdowns")
		var old_side := menu.batting_side_option.selected
		var side_keys: Array = menu.setup_choice_buttons[menu.batting_side_option]
		side_keys[1].pressed.emit()
		check(menu.batting_side_option.get_selected_id()==1 and side_keys[1].get_meta("selected")==true,"segmented side drives actual model")
		check(menu.team_buttons[0].tooltip_text.contains("自チーム・後攻") and menu.team_buttons[1].tooltip_text.contains("相手チーム・先攻"),"matchup reflects user batting second")
		check(menu.setup_match_summary.text.contains("後攻") and menu.setup_match_summary.text.contains("CPU："),"actual setup model")
		var starter_profile: Dictionary = menu.Rosters.player(menu.draft_clubs[0],int(menu.draft_pitching[0][0]),true)
		check(menu.setup_pitcher_button.text.contains(str(starter_profile["name"])) and menu.setup_pitcher_button.text.contains("%d km/h" % roundi(float(starter_profile["velocity"]))),"starter identity and velocity on main screen")
		check(menu.setup_order_preview.columns==3 and menu.setup_order_cells.size()==9,"original nine-player 3-column order")
		check(menu.setup_choice_buttons[menu.length][0].text=="1回" and menu.setup_choice_buttons[menu.length][8].text=="9回","Web inning labels retain inning unit")
		var inning_grid := menu.setup_choice_buttons[menu.length][0].get_parent() as GridContainer
		check(inning_grid.columns==3 and menu.setup_choice_buttons[menu.length][3].get_global_rect().position.y>menu.setup_choice_buttons[menu.length][0].get_global_rect().position.y,"actual Web capture uses 3 by 3 inning choices")
		var side_badge := menu.team_buttons[0].find_child("MatchupSide",true,false) as Label
		check(side_badge!=null and side_badge.autowrap_mode==TextServer.AUTOWRAP_OFF and side_badge.get_line_count()==1 and side_badge.get_visible_line_count()==1,"team side badge rendered in one horizontal line")
		for i in range(9):
			var hitter: Dictionary = menu.Rosters.player(menu.draft_clubs[0],int(menu.draft_batting[0][i]))
			check(menu.setup_order_cells[i].text.contains(str(hitter["name"])) and menu.setup_order_cells[i].text.begins_with(str(i+1)),"actual draft position in main preview")
		menu.choose_setup_segment(menu.batting_side_option,old_side)
		menu.setup_pitcher_button.pressed.emit()
		await settle()
		check(menu.pages.back()==menu.setup_pitcher_page and menu.setup_pitcher_page.shell.get_node("SelectedStarter")!=null,"dedicated starter selection")
		check_footer(menu.setup_pitcher_page,context+" starter")
		var original_staff: Array = menu.draft_pitching[0].duplicate()
		var current_starter := menu.setup_pitcher_list.get_node("Starter"+str(original_staff[0])) as Button
		check(current_starter.get_meta("starter_selected")==true and current_starter.find_child("Starter_speed",true,false)!=null and current_starter.find_child("Starter_grade",true,false)!=null,"Web starter row includes number/name/speed/overall/selection")
		for stat in ["control","stamina","movement"]:
			check(current_starter.find_child("Metric_"+stat,true,false)!=null,"Web starter row includes "+stat)
		check(current_starter.find_child("ConditionFace",true,false)!=null and menu.starter_fixed.find_child("Metric_velocity",true,false)!=null,"Web condition and fixed starter rating panel")
		var alternate: int = int(original_staff[1])
		menu.setup_pitcher_list.get_node("Starter"+str(alternate)).pressed.emit()
		check(menu.draft_pitching[0][0]==alternate and menu.configured_match().pitching_order[menu.batting_side_option.get_selected_id()][0]==alternate,"starter selection changes actual configured game")
		menu.choose_setup_pitcher(int(original_staff[0]))
		check(menu.draft_pitching[0]==original_staff,"starter restoration")
		menu.close_page()
		await settle()
		var old_teams := [menu.away_club.selected,menu.home_club.selected]
		menu.setup_details_button.pressed.emit()
		await settle()
		check(menu.pages.back()==menu.setup_page and menu.cpu_detail_panel.visible,"CPU adjustment expands in place")
		var adjust := menu.cpu_detail_panel.find_child("CPUAdjust_bat",true,false) as HSlider
		check(adjust!=null and adjust.min_value==-10 and adjust.max_value==10,"Web CPU slider range")
		adjust.value = 4
		var adjusted := menu.configured_match()
		check(adjusted!=null and adjusted.cpu_adjustments["bat"]==4 and is_equal_approx(menu.Intelligence.web_cpu_skill(1,4),.71),"CPU adjustment reaches actual match formula")
		var restored := State.new()
		check(adjusted!=null and restored.restore(adjusted.snapshot()) and restored.cpu_adjustments==adjusted.cpu_adjustments,"CPU adjustment save round trip")
		adjust.value = 0
		# Actual emulated touch path: drag starting over a matchup card.
		menu.setup_page.scroll.scroll_vertical = 0
		await settle()
		var start := menu.team_buttons[0].get_global_rect().get_center()
		var move := InputEventMouseMotion.new()
		move.device = InputEvent.DEVICE_ID_EMULATION
		move.position = start
		root.push_input(move,true)
		var down := InputEventMouseButton.new()
		down.device = InputEvent.DEVICE_ID_EMULATION
		down.button_index = MOUSE_BUTTON_LEFT
		down.pressed = true
		down.position = start
		root.push_input(down,true)
		move = InputEventMouseMotion.new()
		move.device = InputEvent.DEVICE_ID_EMULATION
		move.position = start-Vector2(0,260)
		move.relative = Vector2(0,-260)
		move.button_mask = MOUSE_BUTTON_MASK_LEFT
		root.push_input(move,true)
		await settle()
		check(menu.setup_page.scroll.scroll_vertical>0,"drag over a team card actually scrolls")
		down.pressed = false
		down.position = move.position
		root.push_input(down,true)
		await settle()
		check(menu.pages.back()==menu.setup_page,"drag release never opens team picker")
		menu.setup_details_button.pressed.emit()
		menu.setup_page.scroll.scroll_vertical = 0
		await settle()
		check(not menu.cpu_detail_panel.visible and [menu.away_club.selected,menu.home_club.selected]==old_teams,"collapse preserves draft")
		var lighting := menu.setup_page.find_child("Setup_lighting",true,false) as OptionButton
		menu.set_setup_graphics(1,"lighting",lighting)
		check(int(Graphics.read()["lighting"])==1 and lighting.selected==1,"inline lighting saved")
		menu.set_innings(3)
		check(menu.length.get_selected_id()==3 and menu.setup_match_summary.text.begins_with("3回"),"innings preset and overview")
		menu.open_team_picker(0)
		await settle()
		check_footer(menu.pages.back(),context+" teams")
		var team_page: MenuPage = menu.pages.back()
		var league_filter := team_page.find_child("TeamLeagueFilter",true,false) as OptionButton
		var team_grid := team_page.find_child("TeamLeagueGrid",true,false) as GridContainer
		check(league_filter!=null and team_grid!=null,"league controls")
		if league_filter!=null and team_grid!=null:
			var before: int = menu.away_club.selected
			check(not league_filter.visible and league_filter.get_item_text(0)=="CPBL","Web tabs replace legacy dropdown")
			check(team_page.header_title.text=="球団選択" and not team_page.footer.get_parent().visible,"shared picker header and immediate selection")
			check(team_page.find_child("TeamSideFilterTab1",true,false)!=null and team_page.find_child("TeamCurrent",true,false)!=null,"side tabs and current identity")
			if not menu.setup_catalog.is_empty():
				var derived := not menu.setup_staging.is_empty()
				for league_index in range(5):
					league_filter.select(league_index)
					league_filter.item_selected.emit(league_index)
					check(team_grid.get_child_count()==([7,15,11,5,4] if derived else [6,14,10,0,4])[league_index],"imported league count including the matching dream team")
					for card in team_grid.get_children():
						check(not (card as Button).disabled,"imported preview selectable")
						check(int(card.get_meta("club_id",-1))>=6,"legacy aliases are never selectable")
						if int(card.get_meta("club_id",-1))<44:
							check(card.find_child("ClubLogo",true,false)!=null,"imported source logo")
						check(card.has_meta("home_park_index"),"imported park mapping")
					check(menu.away_club.selected==before,"league browse leaves legacy draft")
				var preview_card := team_grid.get_child(0) as Button
				preview_card.pressed.emit()
				await settle()
				check(menu.pages.size()==1 and menu.pages.back()==menu.setup_page,"registered selection returns to the original setup page")
				var preview_page: MenuPage = menu.pages.back()
				check_footer(preview_page,context+" registered setup")
				var registered_id: int = menu.away_club.get_selected_id()
				check(registered_id>=6 and menu.setup_group()!=0 and menu.length.item_count==9,"registered team uses normal innings control")
				check(menu.away_club.item_count in [40,48] and menu.home_club.item_count==menu.away_club.item_count,"all team selectors support stable original and imported IDs")
				check(menu.team_buttons[0].find_child("ClubLogo",true,false)!=null and menu.setup_lineup_button.visible and menu.park_summary.visible and menu.setup_choice_buttons[menu.difficulty][0].visible and menu.setup_choice_buttons[menu.batting_side_option][0].visible,"same essential controls and source logo")
				check(menu.draft_batting[0].size()==9 and menu.draft_pitching[0].size()==3,"source starting order and pitcher")
				check(menu.setup_order_cells.size()==9 and menu.setup_order_preview.visible,"registered uses same nine-player preview")
				var previous_slot: int = menu.setup_slot()
				var legacy_slot: int = menu.MatchSave.exhibition_slot
				for slot in [0,1,2]:
					menu.select_save_slot(slot)
					check(menu.setup_slot()==slot and menu.ImportedSave.selected_slot()==slot,"internal registered slot storage isolation")
					check(menu.MatchSave.exhibition_slot==legacy_slot,"registered slot never changes legacy slot")
				menu.select_save_slot(previous_slot)
				menu.open_roster()
				await settle()
				check_footer(menu.roster_dialog,context+" registered lineup")
				menu.roster_side = 0
				menu.render_roster()
				var original: Array = menu.draft_batting[0].duplicate()
				menu.roster_swap(0,false)
				menu.roster_swap(1,false)
				check(menu.draft_batting[0][0]==original[1],"registered batting order editable")
				menu.roster_swap(0,false)
				menu.roster_swap(1,false)
				check(menu.draft_batting[0]==original,"registered order restored")
				menu.close_page()
				await settle()
				menu.batting_side_option.select(1)
				menu.batting_side_option.item_selected.emit(1)
				var configured := menu.configured_match()
				check(configured!=null and configured.user_side==1 and configured.clubs[1]==registered_id and configured.batting_order[1]==original,"registered home side and lineup propagate")
				menu.batting_side_option.select(old_side)
				menu.batting_side_option.item_selected.emit(old_side)
				menu.set_setup_details(true)
				var directory_link := menu.setup_detail_page.find_child("ImportedDirectoryLink",true,false) as Button
				check(directory_link!=null,"imported directory link")
				if directory_link!=null:
					directory_link.pressed.emit()
					await settle()
					check(menu.pages.size()==3,"imported player list page from advanced")
					var directory_page: MenuPage = menu.pages.back()
					check_footer(directory_page,context+" imported players")
					var directory_rows := directory_page.find_child("DirectoryRows",true,false) as VBoxContainer
					var directory_role := directory_page.find_child("DirectoryRole",true,false) as OptionButton
					var directory_search := directory_page.find_child("DirectorySearch",true,false) as LineEdit
					var directory_sort := directory_page.find_child("DirectorySort",true,false) as OptionButton
					check(directory_rows!=null and directory_role!=null and directory_search!=null and directory_sort!=null,"directory filters")
					directory_role.select(1)
					directory_role.item_selected.emit(1)
					check(directory_rows.get_child_count()==9,"directory starters")
					directory_role.select(3)
					directory_role.item_selected.emit(3)
					for directory_row in directory_rows.get_children():
						check(directory_row.has_meta("directory_pitching") and directory_row.get_meta("directory_pitching")==true,"directory pitcher filter")
					directory_role.select(0)
					directory_role.item_selected.emit(0)
					directory_search.text = "__NO_MATCH_603__"
					directory_search.text_changed.emit(directory_search.text)
					check(directory_rows.get_child_count()==1 and directory_rows.get_child(0) is Label,"directory empty search")
					directory_search.text = "1"
					directory_search.text_changed.emit("1")
					var ascii_count := directory_rows.get_child_count()
					directory_search.text = "１"
					directory_search.text_changed.emit("１")
					check(directory_rows.get_child_count()==ascii_count,"directory fullwidth number match")
					directory_search.text = ""
					directory_search.text_changed.emit("")
					directory_sort.select(1)
					directory_sort.item_selected.emit(1)
					var previous_number := -1
					for directory_row in directory_rows.get_children():
						var current_number := int(directory_row.get_meta("directory_number",-1))
						check(current_number>=previous_number,"directory number sort")
						previous_number = current_number
					directory_sort.select(3)
					directory_sort.item_selected.emit(3)
					var previous_rating := 1000
					for rating_row in directory_rows.get_children():
						var current_rating := int(rating_row.get_meta("directory_rating",-1))
						check(current_rating<=previous_rating,"directory overall sort")
						previous_rating = current_rating
					var first_directory_player := directory_rows.get_child(0) as Button
					first_directory_player.pressed.emit()
					await settle()
					var next_directory_player := menu.pages.back().find_child("DirectoryNext",true,false) as Button
					check(next_directory_player!=null and not next_directory_player.disabled,"directory next available")
					if next_directory_player!=null:
						next_directory_player.pressed.emit()
						await settle()
						check(menu.pages.size()==4,"directory next replaces detail, preserving setup and advanced pages")
						var previous_directory_player := menu.pages.back().find_child("DirectoryPrevious",true,false) as Button
						check(previous_directory_player!=null and not previous_directory_player.disabled,"directory previous available")
					menu.close_page()
					await settle()

					for pitching_detail in [false,true]:
						var player_button: Button = null
						for directory_child in directory_page.find_child("DirectoryRows",true,false).get_children():
							if directory_child is Button and directory_child.has_meta("directory_pitching") and directory_child.get_meta("directory_pitching")==pitching_detail:
								player_button = directory_child
								break
						check(player_button!=null,"imported player role available")
						if player_button==null:
							continue
						player_button.pressed.emit()
						await settle()
						var evidence_page: MenuPage = menu.pages.back()
						check_footer(evidence_page,context+" imported evidence")
						check(evidence_page.find_child("ImportedGameRatings",true,false)!=null,"game ratings separate")
						check(evidence_page.find_child("ImportedOverall",true,false)!=null,"overall hero visible")
						check(evidence_page.find_child("ImportedAbilityGauge_*",true,false)!=null,"ability gauge present")
						check(evidence_page.find_child("ImportedStatCards",true,false)!=null,"source stat cards present")
						check(evidence_page.find_child("ImportedSourceStats",true,false)!=null,"source stats separate")
						check(evidence_page.find_child("ImportedObservedSplits",true,false)!=null,"observed splits separate")
						check((evidence_page.find_child("ImportedMeasuredPitch",true,false)!=null)==pitching_detail,"pitch evidence role")
						menu.close_page()
						await settle()
					menu.close_page()
					await settle()
				check(menu.away_club.get_selected_id()==registered_id,"directory preserves selected club")
				menu.set_setup_details(false)
				await settle()
				check(menu.pages.size()==1 and menu.pages.back()==menu.setup_page,"directory and advanced return to preflight")
				menu.open_team_picker(0)
				menu.select_team(0,before)
				await settle()
				check(menu.setup_group()==0 and menu.away_club.get_selected_id()==before,"original setup and save group restored")
				menu.open_team_picker(0)
				await settle()
				var original_grid := menu.pages.back().find_child("TeamLeagueGrid",true,false) as GridContainer
				check(original_grid.get_child_count()==(7 if derived else 6),"CPBL grid replaces legacy choices")
				for card in original_grid.get_children():
					check(not (card as Button).disabled and int(card.get_meta("club_id",-1))>=6,"only real/derived teams selectable")
			else:
				check(team_grid.get_child_count()==0,"missing catalog never offers legacy aliases")
		menu.select_team(0,menu.home_club.selected)
		await settle()
		check(menu.pages.size()==1 and menu.setup_page.visible,"team selection returns to setup")
		check(menu.away_club.selected!=menu.home_club.selected,"duplicate clubs prevented")
		menu.open_park_picker()
		await settle()
		check_footer(menu.pages.back(),context+" parks")
		menu.park_filter = 2
		menu.render_park_grid()
		var dome_card: Button = null
		for card in menu.park_grid.get_children():
			if int(card.get_meta("park_index",-1))==2:
				dome_card = card as Button
		check(dome_card!=null,"Japan tab exposes Tokyo Dome")
		if dome_card!=null:
			dome_card.pressed.emit()
		await settle()
		check(int(Graphics.read()["park"])==2 and menu.pages.size()==1,"park selects directly and returns to setup")
		check(menu.setup_page.find_child("IndoorWeather",true,false).visible,"indoor weather fixed")
		var standard_park := Catalog.index_for_id("standard_park")
		if Catalog.is_handcrafted(standard_park):
			menu.open_park_picker()
			await settle()
			menu.park_filter = 5
			menu.render_park_grid()
			var standard_card: Button = null
			for card in menu.park_grid.get_children():
				if int(card.get_meta("park_index",-1))==standard_park:
					standard_card = card as Button
			check(standard_card!=null,"custom tab contains standard park")
			if standard_card!=null:
				standard_card.pressed.emit()
			await settle()
			check(int(Graphics.read()["park"])==standard_park and menu.pages.size()==1,"custom park selected directly")
			menu.open_park_picker()
			await settle()
			menu.choose_park(2,menu.pages.back())
			await settle()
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
		check(menu.roster_content.find_child("WebLineupBoard",true,false)!=null and menu.roster_fixed.find_child("Metric_contact",true,false)!=null,"Web two-column lineup and fixed ability preview")
		var available: Array[int] = menu.reserve_ids(menu.draft_clubs[menu.roster_side],false)
		if not available.is_empty():
			var replacement := available[0]
			menu.roster_player_tap(int(order[0]))
			menu.roster_player_tap(replacement)
			check(menu.draft_batting[menu.roster_side][0]==replacement and not int(order[0]) in menu.draft_batting[menu.roster_side],"Web starter/bench two-tap replacement")
			menu.roster_player_drop(replacement,int(order[0]))
			check(menu.draft_batting[menu.roster_side]==order,"Web drag swap model restores actual order")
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
		menu.handle_menu_back()
		await settle()
		menu.open_settings_page()
		await settle()
		menu.open_graphics_settings()
		await settle()
		check(screen_rect().grow(2).encloses(menu.graphics_save_button.get_global_rect()),"graphics save reachable")
		check(screen_rect().grow(2).encloses(menu.graphics_cancel_button.get_global_rect()),"graphics cancel reachable")
		var safe := menu.graphics_dialog.find_child("GraphicsSafeArea",true,false) as MarginContainer
		check(safe!=null and safe.get_theme_constant("margin_bottom")>=20,"graphics safe padding retained")
		menu.graphics_data["quality"] = 0
		menu.save_graphics_settings()
		await settle()
		check(int(Graphics.read()["quality"])==0 and menu.settings_page.visible,"graphics save returns to home settings")
		check(not quit_on_go_back,"nested back policy retained")
		menu.handle_menu_back()
		await settle()
		check(menu.pages.is_empty() and not menu.setup_page.visible,"settings back to home")
		menu.open_settings_page()
		await settle()
		check_footer(menu.settings_page,context+" settings hub")
		check(menu.settings_graphics_summary.text.contains(Graphics.QUALITY[0]),"saved graphics summary")
		var before: Dictionary = Controls.read()
		var old_summary: String = menu.settings_controls_summary.text
		menu.open_control_settings()
		await settle()
		check_footer(menu.control_dialog,context+" controls")
		check(menu.control_dialog.find_child("Control_sound_enabled",true,false)!=null and menu.control_dialog.find_child("Control_stadium_dj",true,false)!=null and menu.control_dialog.find_child("Control_batting_assist",true,false)!=null and menu.control_dialog.find_child("Control_manual_running",true,false)!=null,"Web v323 audio and running options are reachable from home settings")
		check(menu.control_dialog.find_child("Control_hud_scale",true,false)!=null and menu.control_dialog.find_child("Control_sound_volume",true,false)!=null,"Web v323 display and volume controls are reachable")
		var shift := menu.control_dialog.find_child("Control_shift",true,false) as HSlider
		var lift := menu.control_dialog.find_child("Control_lift",true,false) as HSlider
		shift.value = 120
		lift.value = 140
		menu.store_toggle(false,"left_handed")
		var right: PackedVector2Array = menu.control_preview.preview_points()
		var factor: float = menu.control_preview.preview_scale()
		check((right[1]-right[0]).is_equal_approx(Controls.adjusted(Vector2.ZERO,390.0,menu.options_data,true)*factor),"preview uses actual right-hand correction")
		menu.store_toggle(true,"left_handed")
		var left: PackedVector2Array = menu.control_preview.preview_points()
		check(left[1].x>left[0].x and right[1].x<right[0].x and is_equal_approx(left[1].y,right[1].y),"preview mirrors left hand")
		check(Rect2(Vector2.ZERO,menu.control_preview.size).has_point(left[1]) and Rect2(Vector2.ZERO,menu.control_preview.size).has_point(right[1]),"maximum preview offset fits")
		check(menu.control_preview_caption.text.contains("左親指") and menu.control_preview_caption.text.contains("140 px"),"preview caption follows draft")
		menu.handle_menu_back()
		await settle()
		check(Controls.read()==before and menu.settings_controls_summary.text==old_summary,"cancel discards control draft")
		menu.open_control_settings()
		await settle()
		menu.store_toggle(true,"left_handed")
		menu.options_data["auto_pitch"]=false
		menu.options_data["sound_enabled"]=false
		menu.options_data["stadium_dj"]=true
		menu.options_data["batting_assist"]=true
		menu.options_data["manual_running"]=true
		menu.options_data["sound_volume"]=65
		menu.save_control_settings()
		await settle()
		check(not bool(Controls.read()["auto_pitch"]) and menu.pages.size()==1,"control settings saved")
		check(not bool(Controls.read()["sound_enabled"]) and bool(Controls.read()["stadium_dj"]) and bool(Controls.read()["batting_assist"]) and bool(Controls.read()["manual_running"]) and int(Controls.read()["sound_volume"])==65,"Web v323 audio and running options persist")
		check(menu.settings_controls_summary.text.contains("左親指") and menu.settings_controls_summary.text.contains("自動投球 OFF"),"settings summary refreshes after save")
		menu.open_graphics_settings()
		await settle()
		menu.graphics_data["quality"] = 2
		menu.save_graphics_settings()
		await settle()
		check(menu.settings_graphics_summary.text.contains(Graphics.QUALITY[2]),"graphics summary refreshes after save")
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
	check(source.texture!=null and source.texture.get_width()==360 and source.texture.get_height()==220 and source.texture!=schematic.texture,"source boundary creates landscape texture")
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
