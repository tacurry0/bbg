extends Control
const MatchSave = preload("res://engine/match_save.gd")
const MatchState = preload("res://engine/match_state.gd")
const VisualTheme = preload("res://ui/visual_theme.gd")
const Broadcast = preload("res://ui/broadcast_style.gd")
var home_scroll: ScrollContainer
var hero_art: TextureRect
const MenuUI = preload("res://ui/menu_ui.gd")
const MenuPage = preload("res://ui/menu_page.gd")
const TouchScroll = preload("res://ui/menu_touch_scroll.gd")
const RosterUI = preload("res://ui/menu_roster_widgets.gd")
const RosterGrip = preload("res://ui/menu_roster_drag.gd")
var starter_fixed: PanelContainer
var roster_fixed: PanelContainer
var roster_focus_id := -1
var roster_pending_id := -1
var roster_lists: Array[ScrollContainer] = []
const ParkPreview = preload("res://ui/menu_park_preview.gd")
const LoadingUI = preload("res://ui/menu_loading.gd")
const ControlPreview = preload("res://ui/menu_control_preview.gd")
var settings_page: MenuPage
var settings_graphics_summary: Label
var settings_controls_summary: Label
var control_preview: ControlPreview
var control_preview_caption: Label
var loading_overlay: LoadingUI
var loading_failed := false
var park_detail_preview: ParkPreview
var roster_tab: int = 0
var pages: Array[MenuPage] = []
var setup_page: MenuPage
var setup_status: Label
var cpu_detail_panel: VBoxContainer
var cpu_adjustments := {"bat":0,"pitch":0,"field":0,"run":0}
var setup_detail_page: MenuPage
var setup_pitcher_page: MenuPage
var setup_pitcher_list: VBoxContainer
var setup_choice_buttons: Dictionary = {}
var setup_park_image: TextureRect
var setup_order_cells: Array[Label] = []
var setup_details_button: Button
var setup_save_caption: Label
var setup_match_summary: Label
var setup_lineup_button: Button
var setup_order_preview: GridContainer
var setup_pitcher_button: Button
var roster_pitchers_first := false
var setup_directory_button: Button
var setup_catalog: Dictionary = {}
var setup_staging: Dictionary = {}
var setup_special_home := false
const SetupSpecialParks = preload("res://engine/special_park_catalog.gd")
var setup_resume_button: Button
var setup_start_button: Button
var team_buttons: Array[Button] = []
var park_summary: Button
var control_status: Label
var roster_status: Label
var home_nav: HBoxContainer
var home_back_policy: bool = true
var momonga: TextureRect
var reaction_index := 0
var home_movies: Array[VideoStreamPlayer] = []
var hero_movie: VideoStreamPlayer
var movie_clock: float = 0.0
var park_filter: int = 0
var park_query: String = ""
var park_grid: GridContainer
var park_count: Label
var roster_swap_slot: int = -1
var roster_swap_pitching: bool = false
var roster_slot_buttons: Array[Button] = []
var reaction_tween: Tween
var notice_index := 0
var notice_button: Button
const NOTICES := ["試合品質集中改善中 / Web v323との操作・描画差を優先","v0.24.1  登録球団34・追加8球団","v0.22.0  投打操作・タイミングガイド・試合速度","v0.21.1  設定画面・親指と照準のプレビュー","v0.21.0  UI工程の完了候補","v0.20.4  ホーム・対戦設定のデザイン仕上げ","v0.20.3  球場3D・守備配置・ロード画面","v0.20.2  ホーム動画・球場検索・打順交換","v0.20.1  試合HUD・ベンチ・結果画面を再構築","v0.20.0  ホーム・対戦設定を再構築","v0.19.0  グラフィック工程完了"]
const HERO = preload("res://assets/menu/motion-hero.webp")
const MATCH_ART = preload("res://assets/menu/motion-match.webp")
const SEASON_ART = preload("res://assets/menu/motion-season.webp")
const ONLINE_ART = preload("res://assets/menu/motion-online.webp")
const CAREER_ART = preload("res://assets/menu/motion-career.webp")
const MOMONGA = preload("res://assets/menu/momonga.webp")
const REACTIONS = [preload("res://assets/menu/momonga-peace.webp"),preload("res://assets/menu/momonga-smile.webp"),preload("res://assets/menu/momonga-cry.webp")]
const Intelligence = preload("res://engine/match_intelligence.gd")
const ControlSettings = preload("res://engine/control_settings.gd")
const GraphicsSettings = preload("res://visual/graphics_settings.gd")
const Catalog = preload("res://visual/park_catalog.gd")
var graphics_data := GraphicsSettings.read()
var graphics_dialog: Control
var graphics_scroll: ScrollContainer
var graphics_status: Label
var graphics_save_button: Button
var graphics_cancel_button: Button
var graphics_close_button: Button
var graphics_selectors: Dictionary = {}
var previous_quit_on_back: bool = true
var control_dialog: MenuPage
var options_data := ControlSettings.read()
const Clubs = preload("res://engine/clubs.gd")
const Rosters = preload("res://engine/rosters.gd")
const ImportedCatalog = preload("res://engine/imported_roster_catalog.gd")
const DetailForms = preload("res://visual/form_motion.gd")
var draft_clubs: Array[int] = [-1,-1]
var draft_batting: Array = [[],[]]
var draft_pitching: Array = [[],[]]
var roster_dialog: MenuPage
var roster_content: VBoxContainer
var roster_side: int = 0
var away_club: OptionButton
var batting_side_option: OptionButton
var home_club: OptionButton
var length: OptionButton
var difficulty: OptionButton
var confirm_page: MenuPage
var existing
var continuation: Button
const Disk = preload("res://engine/disk_store.gd")
const LineupStore = preload("res://engine/lineup_store.gd")
const Archive = preload("res://engine/match_archive.gd")

func _ready() -> void:
	Clubs.disable_imported_preview()
	setup_catalog = ImportedCatalog.load_catalog()
	setup_staging = ImportedCatalog.load_derived(setup_catalog)
	for key in ["imported_match_session","imported_match_slot","imported_match_setup_venue"]:
		if get_tree().has_meta(key):
			get_tree().remove_meta(key)
	MatchSave.restore_exhibition_slot()
	for slot in range(5):
		MatchSave.preserve_finished(slot)
	existing = MatchSave.load_match()
	theme = VisualTheme.make()
	home_back_policy = get_tree().quit_on_go_back
	build_home()
	build_setup()
	refresh_team_cards()
	refresh_park_summary()
	# Imported defaults render the hidden setup, but do not keep its registry
	# active on the home screen. Resume and setup enable their own catalog.
	Clubs.disable_imported_preview()

const ImportedSave = preload("res://engine/imported_match_save.gd")

func resume_imported(derived: bool=false,slot: int=-1) -> void:
	var base := ImportedCatalog.load_catalog()
	if derived:
		if not Clubs.enable_derived_preview(base,ImportedCatalog.load_derived(base)):
			return
	else:
		if not Clubs.enable_imported_preview(base):
			return
	var requested := ImportedSave.selected_slot(derived) if slot<0 else slot
	var entry := ImportedSave.load_entry(derived,requested)
	# Home shortcut can find a populated slot; setup resume is exact.
	if slot<0 and entry.is_empty():
		for i in range(3):
			entry = ImportedSave.load_entry(derived,i)
			if not entry.is_empty():
				requested = i
				break
	if entry.is_empty():
		Clubs.disable_imported_preview()
		return
	open_imported_game(entry["game"],requested,bool(entry["setup_venue"]))

func open_imported_game(game: MatchState,slot: int,setup_venue: bool) -> void:
	get_tree().set_meta("imported_match_session",game)
	get_tree().set_meta("imported_match_slot",slot)
	get_tree().set_meta("imported_match_setup_venue",setup_venue)
	load_scene("res://scenes/match.tscn","試合")

## Dedicated imported records page; never merge with the old six-club records.
func open_imported_records(derived: bool=false) -> void:
	var catalog := ImportedCatalog.load_catalog()
	var staging := ImportedCatalog.load_derived(catalog)
	if derived:
		if not Clubs.enable_derived_preview(catalog,staging):
			return
	else:
		if not Clubs.enable_imported_preview(catalog):
			return
	var page := make_page("追加球団対戦 / 通算成績" if derived else "登録球団 / 通算成績")
	var selector := OptionButton.new()
	selector.name = "ImportedRecordsClub"
	selector.fit_to_longest_item = false
	selector.custom_minimum_size.y = 72
	for club in catalog.get("clubs",[])+(staging.get("clubs",[]) if derived else []):
		selector.add_item(str(club["league"]).to_upper()+" / "+str(club["meta"]["name"]),int(club["slot"])+Clubs.CLUBS.size())
	page.body.add_child(MenuUI.line("ゲーム内の試合成績です。現実の実測成績とは別集計です。",21))
	page.body.add_child(selector)
	var body := VBoxContainer.new()
	body.name = "ImportedRecordsBody"
	page.body.add_child(body)
	selector.item_selected.connect(func(index: int): render_imported_records(body,catalog,selector.get_item_id(index),derived))
	render_imported_records(body,catalog,selector.get_selected_id(),derived)
	Clubs.disable_imported_preview()
	push_page(page)

func render_imported_records(body: VBoxContainer,catalog: Dictionary,id: int,derived: bool=false) -> void:
	for child in body.get_children():
		body.remove_child(child)
		child.queue_free()
	if derived:
		if not Clubs.enable_derived_preview(catalog,ImportedCatalog.load_derived(catalog)):
			return
	else:
		if not Clubs.enable_imported_preview(catalog):
			return
	var games := ImportedSave.entries(derived)
	var games_played := 0
	for entry in games:
		if id in entry["snapshot"]["clubs"]:
			games_played+=1
	body.add_child(MenuUI.line("試合数 %d" % games_played,23))
	for pitching in [false,true]:
		body.add_child(MenuUI.line("投手成績" if pitching else "打者成績",25))
		var totals := ImportedSave.totals(id,pitching,derived)
		var profiles := ImportedCatalog.engine_players(Clubs.imported_club(id),pitching)
		for index in range(profiles.size()):
			var key := str(index)
			if not totals.has(key):
				continue
			var row: Dictionary = totals[key]
			var line_text := "%s / %s" % [str(profiles[index]["name"]),str(row)]
			body.add_child(MenuUI.line(line_text,19))
		if totals.is_empty():
			body.add_child(MenuUI.line("記録なし",20))
	Clubs.disable_imported_preview()

func build_home() -> void:
	var background := TextureRect.new()
	background.texture = MenuUI.gradient()
	background.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	background.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(background)
	background.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var safe := MarginContainer.new()
	safe.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(safe)
	safe.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	MenuUI.safe_margins(safe)
	resized.connect(func(): MenuUI.safe_margins(safe))
	var shell := VBoxContainer.new()
	shell.add_theme_constant_override("separation",0)
	safe.add_child(shell)
	var header := PanelContainer.new()
	header.add_theme_stylebox_override("panel",Broadcast.gloss("header",Vector2(720,90)))
	shell.add_child(header)
	var brand_row := HBoxContainer.new()
	header.add_child(brand_row)
	var brand := TextureRect.new()
	brand.texture = preload("res://assets/nightball-logo.png")
	brand.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	brand.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	brand.custom_minimum_size = Vector2(0,76)
	brand.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	brand_row.add_child(brand)
	for entry in [["お知らせ",open_notices],["設定",open_settings_page]]:
		var b := MenuUI.button(str(entry[0]),entry[1],21)
		b.custom_minimum_size = Vector2(105,70)
		brand_row.add_child(b)
	home_scroll = TouchScroll.new()
	home_scroll.name = "HomeScroll"
	home_scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	home_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	shell.add_child(home_scroll)
	var margin := MarginContainer.new()
	margin.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	margin.size_flags_vertical = Control.SIZE_EXPAND_FILL
	for side in ["left","right","top","bottom"]:
		margin.add_theme_constant_override("margin_"+side,12)
	home_scroll.add_child(margin)
	var column := VBoxContainer.new()
	column.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	column.add_theme_constant_override("separation",10)
	margin.add_child(column)
	var hero := Control.new()
	hero.name = "Hero"
	hero.custom_minimum_size.y = 240
	hero.size_flags_vertical = Control.SIZE_EXPAND_FILL
	hero.size_flags_stretch_ratio = .8
	hero.clip_contents = true
	column.add_child(hero)
	hero_art = MenuUI.art(HERO,hero)
	hero_movie = add_home_movie(hero,"hero")
	var shade := ColorRect.new()
	shade.color = Color("#04295444")
	shade.mouse_filter = Control.MOUSE_FILTER_IGNORE
	hero.add_child(shade)
	shade.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var title := label("PLAY BASEBALL",40)
	title.add_theme_font_override("font",Broadcast.font())
	title.add_theme_color_override("font_outline_color",Color("#09264b"))
	title.add_theme_constant_override("outline_size",7)
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_LEFT
	hero.add_child(title)
	title.set_anchors_and_offsets_preset(Control.PRESET_CENTER_LEFT)
	title.offset_left = 20
	title.offset_top = -34
	var version := label("NIGHTBALL 2.0 / Android v"+str(ProjectSettings.get_setting("application/config/version")),19)
	hero.add_child(version)
	version.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_LEFT)
	version.offset_left = 20
	version.offset_top = -42
	var mascot_button := Button.new()
	mascot_button.name = "Momonga"
	mascot_button.tooltip_text = "モモンガ"
	mascot_button.flat = true
	mascot_button.focus_mode = Control.FOCUS_NONE
	hero.add_child(mascot_button)
	mascot_button.set_anchors_and_offsets_preset(Control.PRESET_RIGHT_WIDE)
	mascot_button.offset_left = -178
	mascot_button.offset_right = -5
	mascot_button.offset_top = 4
	mascot_button.offset_bottom = -4
	momonga = MenuUI.art(MOMONGA,mascot_button,TextureRect.STRETCH_KEEP_ASPECT_CENTERED)
	mascot_button.pressed.connect(react_momonga)
	continuation = MenuUI.button("つづきから",resume_match,28,true)
	continuation.add_theme_font_override("font",Broadcast.font())
	continuation.name = "ContinueMatch"
	continuation.custom_minimum_size.y = 78
	VisualTheme.primary(continuation)
	column.add_child(continuation)
	refresh_continue()
	if ImportedSave.has_any():
		column.add_child(MenuUI.button("登録球団対戦・再開",resume_imported,24,true))
	if not ImportedCatalog.load_derived(ImportedCatalog.load_catalog()).is_empty():
		if ImportedSave.has_any(true):
			column.add_child(MenuUI.button("追加球団対戦・再開",resume_imported.bind(true),24,true))
		column.add_child(MenuUI.button("追加球団対戦・通算成績",open_imported_records.bind(true),24))
	if not ImportedCatalog.load_catalog().is_empty():
		column.add_child(MenuUI.button("登録球団・通算成績",open_imported_records,24))
		column.add_child(MenuUI.button("登録球団・選手名鑑",open_imported_directory,24))
		var editor_button := MenuUI.button("選手・球団・球場エディット",open_custom_editor,24)
		editor_button.name = "CustomEditorEntry"
		column.add_child(editor_button)
	var primary_grid := GridContainer.new()
	primary_grid.name = "MainModes"
	primary_grid.columns = 2
	primary_grid.size_flags_vertical = Control.SIZE_EXPAND_FILL
	primary_grid.size_flags_stretch_ratio = 1.0
	primary_grid.add_theme_constant_override("h_separation",10)
	primary_grid.add_theme_constant_override("v_separation",10)
	column.add_child(primary_grid)
	var match_card := MenuUI.mode_card("対戦","CPU戦",MATCH_ART,open_match_setup)
	primary_grid.add_child(match_card)
	add_home_movie(match_card,"match",1)
	var season_card := MenuUI.mode_card("ペナントレース","シーズン",SEASON_ART,open_season)
	primary_grid.add_child(season_card)
	add_home_movie(season_card,"season",1)
	primary_grid.add_child(MenuUI.mode_card("オンライン対戦","未移植",ONLINE_ART,Callable(),false))
	primary_grid.add_child(MenuUI.mode_card("選手キャリア","未移植",CAREER_ART,Callable(),false))
	var training := section(column,"練習・カスタム")
	var training_row := GridContainer.new()
	training_row.columns = 4
	training_row.add_theme_constant_override("h_separation",6)
	training.add_child(training_row)
	training_row.add_child(MenuUI.mini_mode("打撃練習",practice))
	for title_text in ["HR競争","投球練習","ブルペン"]:
		training_row.add_child(MenuUI.mini_mode(title_text,Callable()))
	var other := section(column,"大会・チャレンジ")
	var grid := GridContainer.new()
	grid.name = "ExtraModes"
	grid.columns = 3
	grid.add_theme_constant_override("h_separation",6)
	grid.add_theme_constant_override("v_separation",6)
	other.add_child(grid)
	# The source modes keep their positions and names. Unsupported modes
	# are explicitly disabled; the existing round-robin is not a knockout.
	for title_text in ["トーナメント","APBC","タイムアタック","サバイバル","ドラフト対決","全球団制覇","バラエティ野球","リアル野球盤","紅白戦"]:
		grid.add_child(MenuUI.mini_mode(title_text,Callable()))
	var utility := section(column,"チーム・記録")
	var links := GridContainer.new()
	links.columns = 2
	links.add_theme_constant_override("h_separation",6)
	links.add_theme_constant_override("v_separation",6)
	utility.add_child(links)
	for entry in [["総当たり大会",open_league],["NIGHTBALL LAB",open_lab],["選手・オーダー",open_roster],["画面表示",open_graphics_settings]]:
		links.add_child(MenuUI.mini_mode(str(entry[0]),entry[1]))
	var notices := HBoxContainer.new()
	column.add_child(notices)
	notices.add_child(MenuUI.button("‹",step_notice.bind(-1),30))
	notice_button = MenuUI.button(NOTICES[0],open_notices,21)
	notice_button.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	notices.add_child(notice_button)
	notices.add_child(MenuUI.button("›",step_notice.bind(1),30))
	home_nav = HBoxContainer.new()
	home_nav.name = "BottomNavigation"
	home_nav.add_theme_constant_override("separation",6)
	shell.add_child(home_nav)
	for entry in [["ホーム",scroll_home],["選手",open_roster],["記録",open_records],["大会",open_league],["設定",open_settings_page]]:
		var b := MenuUI.nav_button(str(entry[0]),entry[1],home_nav.get_child_count())
		home_nav.add_child(b)

# Only one visible movie decodes at once. Other cards keep their original
# posters. No extra video plugin or sound track is required.
func add_home_movie(parent: Control,key: String,child_index: int = -1) -> VideoStreamPlayer:
	var path := "res://assets/menu/motion-"+key+".ogv"
	if not ResourceLoader.exists(path):
		return null
	var stream := load(path) as VideoStream
	if stream==null:
		return null
	var video := VideoStreamPlayer.new()
	video.stream = stream
	video.expand = true
	video.loop = true
	video.volume_db = -80
	video.mouse_filter = Control.MOUSE_FILTER_IGNORE
	parent.add_child(video)
	video.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	if child_index>=0:
		parent.move_child(video,child_index)
		video.offset_left = 5
		video.offset_right = -5
		video.offset_top = 5
		video.offset_bottom = -5
	video.hide()
	home_movies.append(video)
	return video

func _process(delta: float) -> void:
	movie_clock += delta
	if movie_clock<.30:
		return
	movie_clock = 0
	update_home_movies()

func update_home_movies() -> void:
	if not is_instance_valid(home_scroll):
		return
	var chosen: VideoStreamPlayer
	if pages.is_empty() and not is_instance_valid(graphics_dialog) and not is_instance_valid(loading_overlay):
		var area := home_scroll.get_global_rect()
		for movie in home_movies:
			if not is_instance_valid(movie):
				continue
			var rect := movie.get_global_rect()
			if rect.size.y>0 and area.intersection(rect).size.y>=rect.size.y*.65:
				chosen = movie
				break
	for movie in home_movies:
		if movie==chosen:
			movie.show()
			if not movie.is_playing():
				movie.play()
		else:
			movie.stop()
			movie.hide()

func refresh_continue() -> void:
	continuation.disabled = existing==null
	continuation.visible = existing!=null
	continuation.text = "つづきから  /  保存なし" if existing==null else (("前回の試合結果  /  %d - %d" if existing.finished else "つづきから  /  %d回  %d - %d") % ([existing.scores[0],existing.scores[1]] if existing.finished else [existing.inning,existing.scores[0],existing.scores[1]]))

func scroll_home() -> void:
	home_scroll.scroll_vertical = 0

func react_momonga() -> void:
	if not is_instance_valid(momonga):
		return
	if reaction_tween!=null and reaction_tween.is_valid():
		reaction_tween.kill()
	momonga.texture = REACTIONS[reaction_index]
	reaction_index = (reaction_index+1)%REACTIONS.size()
	reaction_tween = create_tween()
	reaction_tween.tween_interval(1.5)
	reaction_tween.tween_callback(func(): momonga.texture = MOMONGA)

func step_notice(amount: int) -> void:
	notice_index = posmod(notice_index+amount,NOTICES.size())
	notice_button.text = NOTICES[notice_index]

func make_page(title: String) -> MenuPage:
	var page := MenuPage.new()
	page.name = "MenuPage"
	add_child(page)
	page.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	page.build(title,close_page)
	page.hide()
	return page

func push_page(page: MenuPage) -> void:
	if pages.has(page):
		return
	if not pages.is_empty():
		pages.back().hide()
	pages.append(page)
	get_tree().quit_on_go_back = false
	page.show()
	move_child(page,get_child_count()-1)
	update_home_movies()

func close_page() -> void:
	if pages.is_empty():
		return
	var page: MenuPage = pages.pop_back()
	page.hide()
	if page!=setup_page and page!=setup_detail_page:
		if page==setup_pitcher_page:
			setup_pitcher_page = null
			setup_pitcher_list = null
			starter_fixed = null
		if page==roster_dialog:
			roster_dialog = null
			roster_fixed = null
			roster_lists.clear()
		if page==control_dialog:
			control_dialog = null
			control_preview = null
			control_preview_caption = null
		if page==settings_page:
			settings_page = null
			settings_graphics_summary = null
			settings_controls_summary = null
		if page==confirm_page:
			confirm_page = null
		page.queue_free()
	if not pages.is_empty():
		pages.back().show()
	refresh_team_cards()
	refresh_park_summary()
	refresh_settings_summary()
	if not pages.has(setup_page):
		Clubs.disable_imported_preview()
	update_home_movies()
	restore_menu_back.call_deferred()

func restore_menu_back() -> void:
	if is_inside_tree() and not is_instance_valid(graphics_dialog):
		get_tree().quit_on_go_back = home_back_policy if pages.is_empty() else false

# Normal exhibition only. Keep canonical draft controls and save logic intact.
func setup_field(parent: Container,title: String,choice: OptionButton) -> void:
	var field := VBoxContainer.new()
	field.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	field.add_theme_constant_override("separation",4)
	parent.add_child(field)
	var caption := MenuUI.line(title,20)
	caption.add_theme_color_override("font_color",Color("#42637d"))
	field.add_child(caption)
	choice.fit_to_longest_item = false
	choice.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	choice.custom_minimum_size.y = 64
	choice.add_theme_font_size_override("font_size",24)
	field.add_child(choice)

# The visible controls follow app.js setupMatch() (v323), not the previous
# Android settings stack. Hidden OptionButtons are just stable model/ID
# adapters for existing saves and engine tests, never a second visible UI.
func setup_segmented(parent: Container,title: String,choice: OptionButton,columns: int,ratio: float=1.0,inline_label: bool=false) -> void:
	var column: BoxContainer = HBoxContainer.new() if inline_label else VBoxContainer.new()
	column.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	column.size_flags_stretch_ratio = ratio
	column.add_theme_constant_override("separation",4)
	parent.add_child(column)
	var caption := MenuUI.line(title,20)
	caption.add_theme_color_override("font_color",Color("#5a7186"))
	if choice.name=="SetupCPU":
		caption.add_theme_font_override("font",MenuUI.preflight_font(true))
		caption.add_theme_font_size_override("font_size",24)
	if inline_label:
		caption.custom_minimum_size.x = 94
		caption.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN
		caption.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	column.add_child(caption)
	column.add_child(choice)
	choice.hide()
	var grid := GridContainer.new()
	grid.name = str(choice.name)+"Choices"
	grid.columns = columns
	grid.add_theme_constant_override("h_separation",3)
	grid.add_theme_constant_override("v_separation",3)
	var choice_surface := PanelContainer.new()
	choice_surface.add_theme_stylebox_override("panel",VisualTheme.style(Color("#dfeaf3"),Color("#c9dbe8"),16,6))
	column.add_child(choice_surface)
	choice_surface.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	choice_surface.add_child(grid)
	var buttons: Array[Button] = []
	for i in range(choice.item_count):
		var caption_text := choice.get_item_text(i)
		var button := MenuUI.button(caption_text,choose_setup_segment.bind(choice,i),18,true)
		button.tooltip_text = choice.get_item_text(i)
		button.custom_minimum_size = Vector2(0,54 if inline_label else 62)
		if choice.name in ["SetupInnings","SetupBattingSide","SetupCPU"]:
			button.custom_minimum_size.y = 72 if choice.name!="SetupCPU" else 68
			button.add_theme_font_size_override("font_size",23 if choice.name!="SetupCPU" else 19)
			button.add_theme_font_override("font",MenuUI.preflight_font(true))
		button.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		button.add_theme_stylebox_override("normal",VisualTheme.style(Color("#dfeaf3"),Color("#c9dbe8"),9,2))
		grid.add_child(button)
		buttons.append(button)
	setup_choice_buttons[choice] = buttons

func choose_setup_segment(choice: OptionButton,index: int) -> void:
	if index<0 or index>=choice.item_count:
		return
	choice.select(index)
	choice.item_selected.emit(index)
	refresh_setup_segments()

func refresh_setup_segments() -> void:
	for choice in setup_choice_buttons:
		var buttons: Array = setup_choice_buttons[choice]
		for i in range(buttons.size()):
			var selected: bool = i==choice.selected
			var b: Button = buttons[i]
			for style in ["normal","hover","pressed"]:
				b.add_theme_stylebox_override(style,VisualTheme.style(Color("#176fae") if selected else Color("#dfeaf3"),Color("#176fae") if selected else Color("#dfeaf3"),12,2))
			for color in ["font_color","font_hover_color","font_pressed_color"]:
				b.add_theme_color_override(color,Color.WHITE if selected else Color("#385b76"))
			b.set_meta("selected",selected)

# Flat preflight links follow v323's white pf-link / pf-venue surface.
# These are confined to normal match setup, not the global menu theme.
func style_setup_link(button: Button,selected: bool=false) -> void:
	for state in ["normal","hover","pressed"]:
		var fill := Color("#e8f5ff") if selected or state!="normal" else Color.WHITE
		button.add_theme_stylebox_override(state,VisualTheme.style(fill,Color("#187ab6") if selected else Color("#d5e2ed"),12,8))
	for key in ["font_color","font_hover_color","font_pressed_color"]:
		button.add_theme_color_override(key,Color("#15334d"))
	button.alignment = HORIZONTAL_ALIGNMENT_LEFT

func build_setup() -> void:
	setup_page = make_page("対戦")
	setup_page.name = "MatchPreflight"
	setup_page.use_match_preflight("対戦")
	var body: VBoxContainer = setup_page.body
	body.add_theme_constant_override("separation",14)
	var margins := body.get_parent() as MarginContainer
	for side in ["left","right","top","bottom"]:
		margins.add_theme_constant_override("margin_"+side,26 if side=="left" or side=="right" else 18)
	away_club = club_selector("YOU",default_setup_club(0))
	home_club = club_selector("CPU",default_setup_club(1))
	body.add_child(away_club)
	body.add_child(home_club)
	away_club.hide()
	home_club.hide()
	setup_match_summary = MenuUI.line("",20)
	body.add_child(setup_match_summary)
	setup_match_summary.hide()
	var matchup := Control.new()
	matchup.name = "SetupMatchup"
	matchup.custom_minimum_size.y = 286
	body.add_child(matchup)
	var team_row := HBoxContainer.new()
	team_row.add_theme_constant_override("separation",0)
	matchup.add_child(team_row)
	team_row.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	for side in range(2):
		var b := MenuUI.button("",open_team_picker.bind(side),23,true)
		b.name = "SetupTeam"+str(side)
		b.custom_minimum_size.y = 286
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		b.clip_contents = true
		team_buttons.append(b)
		team_row.add_child(b)
	var vs := MenuUI.line("VS",24)
	vs.name = "SetupVersus"
	vs.mouse_filter = Control.MOUSE_FILTER_IGNORE
	vs.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	vs.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	vs.add_theme_stylebox_override("normal",VisualTheme.style(Color("#e8f5ff"),Color("#93c7e8"),8,2))
	matchup.add_child(vs)
	vs.set_anchors_and_offsets_preset(Control.PRESET_CENTER)
	vs.offset_left = -30
	vs.offset_right = 30
	vs.offset_top = -25
	vs.offset_bottom = 25
	vs.rotation = deg_to_rad(-8.0)

	var conditions := HBoxContainer.new()
	conditions.name = "SetupConditions"
	conditions.add_theme_constant_override("separation",8)
	body.add_child(conditions)
	batting_side_option = OptionButton.new()
	batting_side_option.name = "SetupBattingSide"
	batting_side_option.add_item("先攻",0)
	batting_side_option.add_item("後攻",1)
	batting_side_option.select(existing.user_side if existing!=null else 0)
	setup_segmented(conditions,"先攻・後攻",batting_side_option,2,0.86)
	batting_side_option.item_selected.connect(func(_index: int): refresh_team_cards(); refresh_park_summary())
	length = OptionButton.new()
	length.name = "SetupInnings"
	for n in range(1,10):
		length.add_item("%d回" % n,n)
	length.select(clampi(existing.scheduled_innings,1,9)-1 if existing!=null else 2)
	setup_segmented(conditions,"イニング",length,3,1.14)
	length.item_selected.connect(func(_index: int): refresh_setup_overview())
	var cpu_panel := PanelContainer.new()
	cpu_panel.name = "SetupCPUSection"
	cpu_panel.add_theme_stylebox_override("panel",VisualTheme.style(Color("#edf8fd"),Color("#9acde5"),20,16))
	body.add_child(cpu_panel)
	var cpu := VBoxContainer.new()
	cpu.add_theme_constant_override("separation",12)
	cpu_panel.add_child(cpu)
	difficulty = OptionButton.new()
	difficulty.name = "SetupCPU"
	# Preserve frozen IDs while adopting the original six displayed labels.
	for i in range(Intelligence.CPU_LEVEL_ORDER.size()):
		difficulty.add_item(["やさしい","ふつう","強い","かなり強い","最強","超最強"][i],Intelligence.CPU_LEVEL_ORDER[i])
	difficulty.select(difficulty.get_item_index(existing.difficulty if existing!=null else 1))
	setup_segmented(cpu,"CPUの強さ  /  推奨：強い",difficulty,6)
	difficulty.item_selected.connect(func(_index: int): refresh_setup_overview())
	var cpu_rule := HSeparator.new()
	cpu.add_child(cpu_rule)
	# v323 puts the difficulty-detail entry inside the CPU panel. Reuse
	# the existing native detail page; do not expose unimplemented options.
	setup_details_button = MenuUI.button("▸ 打撃・投球・守備・走塁の個別調整",toggle_cpu_details,21,true)
	setup_details_button.name = "SetupDetailsButton"
	setup_details_button.custom_minimum_size.y = 54
	setup_details_button.add_theme_font_override("font",MenuUI.preflight_font(true))
	setup_details_button.add_theme_stylebox_override("normal",VisualTheme.style(Color("#edf8fd"),Color("#edf8fd"),6,2))
	setup_details_button.alignment = HORIZONTAL_ALIGNMENT_LEFT
	cpu.add_child(setup_details_button)
	cpu_detail_panel = VBoxContainer.new()
	cpu_detail_panel.name = "CPUAdjustments"
	cpu.add_child(cpu_detail_panel)
	for row in [["bat","CPU打撃","選球眼・ミート精度・タイミング"],["pitch","CPU投球","配球・コース・制球"],["field","CPU守備","初動・捕球の精度"],["run","CPU走塁","積極性・帰塁判断"]]:
		add_cpu_adjustment(str(row[0]),str(row[1]),str(row[2]))
	cpu_detail_panel.add_child(MenuUI.line("選択した強さに上乗せします。0は補正なし。",18))
	cpu_detail_panel.hide()

	var venue := PanelContainer.new()
	venue.name = "SetupVenue"
	body.add_child(venue)
	var venue_body := VBoxContainer.new()
	venue_body.add_theme_constant_override("separation",6)
	venue.add_child(venue_body)
	var venue_row := HBoxContainer.new()
	venue_body.add_child(venue_row)
	setup_park_image = MenuUI.park_preview(Catalog.metadata(int(GraphicsSettings.read()["park"])),Catalog.indoor(int(GraphicsSettings.read()["park"])))
	setup_park_image.name = "SetupParkPreview"
	setup_park_image.custom_minimum_size = Vector2(184,112)
	setup_park_image.mouse_filter = Control.MOUSE_FILTER_IGNORE
	venue_row.add_child(setup_park_image)
	park_summary = MenuUI.button("",open_park_picker,23,true)
	park_summary.name = "SetupPark"
	park_summary.custom_minimum_size.y = 112
	style_setup_link(park_summary)
	for state in ["normal","hover","pressed"]:
		park_summary.add_theme_stylebox_override(state,VisualTheme.style(Color.WHITE,Color.WHITE,8,4))
	park_summary.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	venue_row.add_child(park_summary)
	for key in ["lighting","weather"]:
		var choice := OptionButton.new()
		choice.name = "Setup_"+key
		var labels: Array = GraphicsSettings.LIGHTING if key=="lighting" else GraphicsSettings.WEATHER
		for value in labels:
			choice.add_item(str(value))
		choice.select(int(GraphicsSettings.read()[key]))
		setup_segmented(venue_body,"時間帯" if key=="lighting" else "天候",choice,labels.size(),1.0,true)
		choice.item_selected.connect(set_setup_graphics.bind(key,choice))
	var indoor_label := MenuUI.line("天候       屋内（固定）",22)
	indoor_label.name = "IndoorWeather"
	venue_body.add_child(indoor_label)
	indoor_label.hide()

	var roster := VBoxContainer.new()
	roster.name = "SetupRoster"
	roster.add_theme_constant_override("separation",7)
	body.add_child(roster)
	setup_pitcher_button = MenuUI.button("先発投手  ›",open_setup_pitchers,23,true)
	setup_pitcher_button.name = "SetupPitcherShortcut"
	setup_pitcher_button.custom_minimum_size.y = 70
	setup_pitcher_button.icon = MenuUI.preflight_icon("ball")
	style_setup_link(setup_pitcher_button)
	roster.add_child(setup_pitcher_button)
	var order_card := PanelContainer.new()
	roster.add_child(order_card)
	var order_body := VBoxContainer.new()
	order_card.add_child(order_body)
	setup_lineup_button = MenuUI.button("オーダー編成  ›",open_roster,23,true)
	setup_lineup_button.name = "SetupLineup"
	setup_lineup_button.custom_minimum_size.y = 56
	setup_lineup_button.icon = MenuUI.preflight_icon("lineup")
	style_setup_link(setup_lineup_button)
	for state in ["normal","hover","pressed"]:
		setup_lineup_button.add_theme_stylebox_override(state,VisualTheme.style(Color.WHITE,Color.WHITE,8,4))
	order_body.add_child(setup_lineup_button)
	order_body.add_child(HSeparator.new())
	setup_order_preview = GridContainer.new()
	setup_order_preview.name = "SetupOrderPreview"
	setup_order_preview.columns = 3
	setup_order_preview.add_theme_constant_override("h_separation",8)
	setup_order_preview.add_theme_constant_override("v_separation",4)
	order_body.add_child(setup_order_preview)
	for i in range(9):
		var cell := MenuUI.line("",18)
		cell.name = "Order"+str(i+1)
		cell.autowrap_mode = TextServer.AUTOWRAP_OFF
		cell.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
		cell.custom_minimum_size.y = 29
		cell.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		cell.add_theme_color_override("font_color",Color("#234861"))
		setup_order_preview.add_child(cell)
		setup_order_cells.append(cell)

	var auxiliary := MenuUI.button("詳細設定  ›",set_setup_details.bind(true),21,true)
	auxiliary.name = "SetupAdvancedShortcut"
	auxiliary.icon = MenuUI.preflight_icon("gear")
	auxiliary.custom_minimum_size.y = 58
	style_setup_link(auxiliary)
	body.add_child(auxiliary)
	setup_save_caption = MenuUI.line("",18)
	setup_save_caption.name = "SetupSaveCaption"
	setup_save_caption.hide()
	body.add_child(setup_save_caption)
	setup_status = MenuUI.line("",20)
	setup_status.add_theme_color_override("font_color",Color("#a23e32"))
	body.add_child(setup_status)
	# Native save slots are an intentional compatibility exception to v323.
	# Keep the current destination and overwrite warning, with resume in
	# the fixed footer rather than another large block in the main screen.
	setup_resume_button = setup_page.add_footer("再開",resume_setup_match)
	setup_resume_button.name = "SetupResume"
	setup_start_button = setup_page.add_footer("▶ 試合開始",new_match,true)
	setup_start_button.custom_minimum_size.y = 78
	setup_start_button.add_theme_font_override("font",MenuUI.preflight_font(true))
	setup_start_button.add_theme_font_size_override("font_size",28)

	setup_detail_page = make_page("詳細設定")
	setup_detail_page.name = "MatchPreflightDetails"
	setup_detail_page.use_match_preflight("詳細設定",true)
	# Only implemented Web options belong here; native device preferences are
	# in home Settings. Do not display unimplemented switches.
	var details := settings_card(setup_detail_page.body,"選手情報","")
	setup_directory_button = MenuUI.button("選手の能力を見る  ›",open_setup_directory,22,true)
	setup_directory_button.name = "ImportedDirectoryLink"
	details.add_child(setup_directory_button)
	setup_directory_button.visible = setup_group()!=0
	refresh_setup_save_caption()
	refresh_setup_overview()

func toggle_cpu_details() -> void:
	cpu_detail_panel.visible = not cpu_detail_panel.visible
	setup_details_button.text = ("▾" if cpu_detail_panel.visible else "▸")+" 打撃・投球・守備・走塁の個別調整"

func add_cpu_adjustment(key: String,title: String,explanation: String) -> void:
	var heading := HBoxContainer.new()
	cpu_detail_panel.add_child(heading)
	heading.add_child(MenuUI.line(title+"（"+explanation+"）",19))
	var number := MenuUI.line("0",20)
	number.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	number.size_flags_horizontal = Control.SIZE_SHRINK_END
	number.custom_minimum_size.x = 56
	heading.add_child(number)
	var slider := HSlider.new()
	slider.name = "CPUAdjust_"+key
	slider.min_value = -10
	slider.max_value = 10
	slider.step = 1
	slider.value = float(cpu_adjustments[key])
	slider.custom_minimum_size.y = 48
	slider.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	cpu_detail_panel.add_child(slider)
	slider.value_changed.connect(func(value: float):
		cpu_adjustments[key] = int(value)
		number.text = ("+" if value>0.0 else "")+str(int(value))
	)

func set_setup_details(expanded: bool) -> void:
	if expanded and pages.has(setup_page) and not pages.has(setup_detail_page):
		setup_detail_page.scroll.scroll_vertical = 0
		refresh_setup_overview()
		push_page(setup_detail_page)
	elif not expanded and not pages.is_empty() and pages.back()==setup_detail_page:
		close_page()

# The original has a dedicated starter picker rather than a reordered
# lineup editor. This selects the actual first member of the saved staff.
func open_setup_pitchers() -> void:
	if is_instance_valid(setup_pitcher_page):
		return
	sync_roster_draft()
	setup_pitcher_page = make_page("先発投手")
	setup_pitcher_page.name = "MatchPreflightPitchers"
	setup_pitcher_page.use_match_preflight("先発投手",true)
	setup_pitcher_list = setup_pitcher_page.body
	starter_fixed = RosterUI.fixed_panel(setup_pitcher_page.shell,Color("#16577f"),Color("#9bcee7"))
	starter_fixed.name = "SelectedStarter"
	render_setup_pitchers()
	push_page(setup_pitcher_page)


func render_setup_pitchers() -> void:
	RosterUI.clear(setup_pitcher_list)
	RosterUI.clear(starter_fixed)
	var club := draft_clubs[0]
	var staff: Array = draft_pitching[0]
	var players := Rosters.players(club,true)
	var active: Dictionary = players[int(staff[0])]
	var summary := VBoxContainer.new()
	summary.add_theme_constant_override("separation",8)
	starter_fixed.add_child(summary)
	summary.add_child(RosterUI.caption("選択中の先発投手",20,Color("#d1eafa"),true))
	var identity := HBoxContainer.new()
	summary.add_child(identity)
	identity.add_child(RosterUI.face(active))
	var selected_name := RosterUI.caption(str(active["name"]),35,Color.WHITE,true)
	selected_name.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	identity.add_child(selected_name)
	identity.add_child(RosterUI.caption("#"+str(active["no"]),25,Color("#d3e9f8"),true))
	summary.add_child(RosterUI.metrics(active,true,true))
	setup_pitcher_list.add_child(RosterUI.club_header(str(Clubs.display_row(club)[0]),setup_club_logo(club)))
	for role in ["SP","RP","CP"]:
		var indices: Array[int] = []
		for i in range(players.size()):
			var kind := str(players[i].get("role","SP"))
			if kind==role or (role=="SP" and not kind in ["RP","CP"]):
				indices.append(i)
		if indices.is_empty():
			continue
		setup_pitcher_list.add_child(RosterUI.caption("%s  %d人" % [{"SP":"先発","RP":"中継ぎ","CP":"抑え"}[role],indices.size()],23,Color("#607f96"),true))
		for i in indices:
			var profile: Dictionary = players[i]
			var row := MenuUI.button("",choose_setup_pitcher.bind(i),21,true)
			row.name = "Starter"+str(i)
			row.custom_minimum_size.y = 154
			row.tooltip_text = str(profile["name"])+" / "+Rosters.summary(profile,true)
			row.set_meta("starter_selected",i==int(staff[0]))
			style_setup_link(row,i==int(staff[0]))
			setup_pitcher_list.add_child(row)
			RosterUI.pitcher_row(row,profile,i==int(staff[0]))

func choose_setup_pitcher(index: int) -> void:
	var club := draft_clubs[0]
	var staff: Array = draft_pitching[0]
	if index<0 or index>=Rosters.players(club,true).size() or staff.is_empty():
		return
	var before: Array = staff.duplicate()
	var conflict := staff.find(index)
	if conflict>=0:
		staff[conflict] = staff[0]
	staff[0] = index
	if not LineupStore.save_order(club,draft_batting[0],staff):
		draft_pitching[0] = before
		setup_status.text = "先発を保存できませんでした。"
		return
	refresh_setup_overview()
	render_setup_pitchers()

func setup_group() -> int:
	if not is_instance_valid(away_club) or not is_instance_valid(home_club):
		return 0
	var highest := maxi(away_club.get_selected_id(),home_club.get_selected_id())
	return 2 if highest>=40 else (1 if highest>=6 else 0)

func setup_slot() -> int:
	var group := setup_group()
	return MatchSave.exhibition_slot if group==0 else ImportedSave.selected_slot(group==2)

func activate_setup_catalog() -> bool:
	var group := setup_group()
	if group==0:
		Clubs.disable_imported_preview()
		return true
	if group==2:
		return Clubs.enable_derived_preview(setup_catalog,setup_staging)
	return Clubs.enable_imported_preview(setup_catalog)

func setup_saved_match() -> MatchState:
	var group := setup_group()
	if group==0:
		return existing
	if not activate_setup_catalog():
		return null
	return ImportedSave.load_current(group==2,setup_slot())

func refresh_setup_save_caption() -> void:
	if not is_instance_valid(setup_save_caption):
		return
	var saved := setup_saved_match()
	setup_save_caption.visible = saved!=null and not saved.finished
	setup_save_caption.text = "新しい試合を開始すると中断中の試合を置き換えます。" if setup_save_caption.visible else ""
	setup_save_caption.add_theme_color_override("font_color",Color("#9d4b21"))
	if is_instance_valid(setup_resume_button):
		setup_resume_button.visible = saved!=null
		if saved!=null:
			var saved_side := clampi(saved.user_side,0,1)
			var saved_score := "%d - %d（自 - 相）" % [saved.scores[saved_side],saved.scores[1-saved_side]]
			setup_resume_button.text = "前回の結果" if saved.finished else "再開  %d回%s" % [saved.inning,"表" if saved.half==0 else "裏"]
			setup_resume_button.tooltip_text = "%s 対 %s / %s / %s" % [Clubs.display_row(saved.clubs[saved_side])[1],Clubs.display_row(saved.clubs[1-saved_side])[1],saved_score,"終了" if saved.finished else ("攻撃" if saved.half==saved_side else "守備")]
	if is_instance_valid(setup_start_button):
		setup_start_button.text = "▶ 新しい試合" if saved!=null and not saved.finished else "▶ 試合開始"
		setup_start_button.disabled = setup_catalog.is_empty()

func resume_setup_match() -> void:
	var group := setup_group()
	if group==0:
		resume_match()
	else:
		resume_imported(group==2,setup_slot())

func open_setup_directory() -> void:
	if not activate_setup_catalog():
		return
	var id := away_club.get_selected_id() if away_club.get_selected_id()>=6 else home_club.get_selected_id()
	var club := Clubs.imported_club(id)
	if not club.is_empty():
		open_imported_players(club)

func refresh_setup_overview() -> void:
	if not is_instance_valid(setup_match_summary) or not activate_setup_catalog():
		return
	setup_match_summary.text = "%d回 / %s / CPU：%s" % [length.get_selected_id(),"先攻" if batting_side_option.get_selected_id()==0 else "後攻",difficulty.get_item_text(difficulty.selected)]
	setup_match_summary.tooltip_text = "チームをタップして変更。"
	if is_instance_valid(setup_lineup_button):
		sync_roster_draft()
		var starters: Array[String] = []
		var starter_speeds: Array[String] = []
		for side in range(2):
			var staff: Array = draft_pitching[side]
			var profile := Rosters.player(draft_clubs[side],int(staff[0]),true) if not staff.is_empty() else {}
			starters.append(str(profile.get("name","未選択")))
			starter_speeds.append("%d km/h" % roundi(float(profile.get("velocity",0.0))) if not profile.is_empty() else "—")
		setup_lineup_button.text = "オーダー編成  /  %d人  ›" % draft_batting[0].size()
		setup_lineup_button.tooltip_text = "相手先発：%s（%s）" % [starters[1],starter_speeds[1]]
		setup_pitcher_button.text = "先発投手   "+starters[0]+"  "+starter_speeds[0]+"  ›"
		setup_pitcher_button.tooltip_text = "自チーム先発 "+starters[0]+" / "+starter_speeds[0]
		for i in range(setup_order_cells.size()):
			var cell := setup_order_cells[i]
			if i>=draft_batting[0].size():
				cell.text = "—"
				continue
			var idx := int(draft_batting[0][i])
			var profile := Rosters.player(draft_clubs[0],idx)
			var assigned := Rosters.assigned_position(draft_clubs[0],draft_batting[0],idx)
			cell.text = "%d  %s  %s" % [i+1,str(profile.get("name","—")),setup_position_label(assigned)]
			cell.tooltip_text = cell.text
	refresh_setup_segments()

static func setup_position_label(position: String) -> String:
	return str({"P":"投","C":"捕","1B":"一","2B":"二","3B":"三","SS":"遊","LF":"左","CF":"中","RF":"右","DH":"指","OF":"外","IF":"内"}.get(position,position))

func set_setup_graphics(value: int,key: String,choice: OptionButton) -> void:
	var options := GraphicsSettings.read()
	if key=="weather" and not setup_special_home and Catalog.indoor(int(options["park"])):
		value = 0
	options[key] = value
	if not GraphicsSettings.save(options):
		choice.select(int(GraphicsSettings.read()[key]))
		setup_status.text = "設定を保存できませんでした。"
		return
	GraphicsSettings.apply(get_viewport(),options)
	refresh_park_summary()

func set_innings(n: int) -> void:
	length.select(clampi(n,1,9)-1)
	refresh_setup_overview()

func open_match_setup() -> void:
	if not pages.has(setup_page):
		set_setup_details(false)
		setup_page.scroll.scroll_vertical = 0
		setup_status.text = ""
		refresh_setup_save_caption()
	refresh_team_cards()
	refresh_park_summary()
	push_page(setup_page)

func refresh_team_cards() -> void:
	if team_buttons.size()!=2 or not is_instance_valid(away_club) or not activate_setup_catalog():
		return
	for side in range(2):
		var index: int = away_club.get_selected_id() if side==0 else home_club.get_selected_id()
		var club: Array = Clubs.display_row(index)
		var button := team_buttons[side]
		var user_bats_first := batting_side_option.get_selected_id()==0
		var first := (side==0)==user_bats_first
		var role := "自チーム" if side==0 else "相手チーム"
		MenuUI.team_card(button,club,role+("・先攻" if first else "・後攻"),false,true,setup_club_logo(index))
	if is_instance_valid(setup_directory_button):
		setup_directory_button.visible = setup_group()!=0
	refresh_setup_save_caption()
	refresh_setup_overview()

func setup_club_logo(id: int) -> Texture2D:
	var raw := Clubs.imported_club(id)
	var path := str(raw.get("meta",{}).get("native_logo",""))
	return load(path) as Texture2D if not path.is_empty() and ResourceLoader.exists(path,"Texture2D") else null

func picker_group_for(side: int) -> int:
	var id := away_club.get_selected_id() if side==0 else home_club.get_selected_id()
	var club := Clubs.imported_club(id)
	var key := str(club.get("league","cpbl"))
	if key=="dream":
		key = str(club.get("id","dream-cpbl")).trim_prefix("dream-")
	return maxi(0,["cpbl","npb","kbo","custom","apbc"].find(key))

func picker_tabs(parent: VBoxContainer,choice: OptionButton) -> void:
	parent.add_child(choice)
	choice.hide() # stable model and automated navigation; never a visible dropdown
	var surface := PanelContainer.new()
	surface.add_theme_stylebox_override("panel",VisualTheme.style(Color("#dfeaf3"),Color("#c9dbe8"),16,5))
	parent.add_child(surface)
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation",4)
	surface.add_child(row)
	var tabs: Array[Button] = []
	for i in range(choice.item_count):
		var button := MenuUI.button(choice.get_item_text(i),func(): choice.select(i); choice.item_selected.emit(i),23,true)
		button.name = str(choice.name)+"Tab"+str(i)
		button.custom_minimum_size.y = 64
		button.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		button.add_theme_font_override("font",MenuUI.preflight_font(true))
		row.add_child(button)
		tabs.append(button)
	choice.item_selected.connect(func(index: int): style_picker_tabs(tabs,index))
	style_picker_tabs(tabs,choice.selected)

func style_picker_tabs(tabs: Array[Button],selected: int) -> void:
	for i in range(tabs.size()):
		var button := tabs[i]
		var active := i==selected
		var fill := Color("#176fae") if active else Color("#dfeaf3")
		for state in ["normal","hover","pressed"]:
			button.add_theme_stylebox_override(state,VisualTheme.style(fill,fill,12,3))
		for key in ["font_color","font_hover_color","font_pressed_color"]:
			button.add_theme_color_override(key,Color.WHITE if active else Color("#385b76"))
		button.set_meta("selected",active)

func open_team_picker(side: int) -> void:
	if not activate_setup_catalog():
		return
	var page := make_page("球団選択")
	page.use_match_preflight("球団選択")
	page.footer.get_parent().hide()
	var imported := setup_catalog
	var sides := OptionButton.new()
	sides.name = "TeamSideFilter"
	sides.add_item("自チーム",0)
	sides.add_item("相手チーム",1)
	sides.select(side)
	picker_tabs(page.body,sides)
	var current := PanelContainer.new()
	current.name = "TeamCurrent"
	page.body.add_child(current)
	var current_row := HBoxContainer.new()
	current_row.add_theme_constant_override("separation",14)
	current.add_child(current_row)
	var current_logo := TextureRect.new()
	current_logo.custom_minimum_size = Vector2(64,64)
	current_logo.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	current_logo.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	current_row.add_child(current_logo)
	var current_name := MenuUI.line("",25)
	current_name.add_theme_font_override("font",MenuUI.preflight_font(true))
	current_name.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	current_row.add_child(current_name)
	var filter := OptionButton.new()
	filter.name = "TeamLeagueFilter"
	# The first four are the Web v323 tabs. APBC remains accessible
	# as an additional tab; its registered IDs must not be lost.
	for caption in ["CPBL","NPB","KBO","カスタム","APBC"]:
		filter.add_item(caption)
	filter.select(picker_group_for(side))
	picker_tabs(page.body,filter)
	var grid := GridContainer.new()
	grid.name = "TeamLeagueGrid"
	grid.columns = 3
	grid.add_theme_constant_override("h_separation",12)
	grid.add_theme_constant_override("v_separation",12)
	page.body.add_child(grid)
	var source_note := MenuUI.line("",18)
	source_note.name = "TeamLeagueStatus"
	source_note.hide()
	var source_button := MenuUI.button("▸ 査定の根拠・出典",func(): source_note.visible = not source_note.visible,21,true)
	source_button.alignment = HORIZONTAL_ALIGNMENT_LEFT
	page.body.add_child(source_button)
	page.body.add_child(source_note)
	var refresh := func():
		var active_side := sides.selected
		var id := away_club.get_selected_id() if active_side==0 else home_club.get_selected_id()
		current_name.text = str(Clubs.display_row(id)[0])
		current_logo.texture = setup_club_logo(id)
		render_team_league(grid,source_note,imported,active_side,filter.selected)
	filter.item_selected.connect(func(_index: int): refresh.call())
	sides.item_selected.connect(func(index: int):
		filter.select(picker_group_for(index))
		filter.item_selected.emit(filter.selected)
	)
	refresh.call()
	push_page(page)

func render_team_league(grid: GridContainer,status: Label,imported: Dictionary,side: int,index: int) -> void:
	for child in grid.get_children():
		grid.remove_child(child)
		child.queue_free()
	if index<0 or index>=5:
		return
	var league: String = ["cpbl","npb","kbo","custom","apbc"][index]
	var clubs := ImportedCatalog.clubs_for(setup_staging if league=="custom" else imported,league)
	var dream := ImportedCatalog.club_by_id(setup_staging,"dream-"+league)
	if not dream.is_empty():
		clubs.append(dream)
	status.text = "選手名鑑で公式成績・個別の査定情報を確認できます。球速・球種などはゲーム用推定を含みます。"
	if imported.is_empty():
		status.text = "球団データが読み込めません。"
		status.show()
		return
	for club in clubs:
		var meta := ImportedCatalog.presentation(club)
		var color := Color.from_string(str(meta["primary"]),Color("#2765a6"))
		var accent := Color.from_string(str(meta["accent"]),Color.WHITE)
		var label := str(meta["mark"])
		if label.is_empty():
			label = str(meta["short"]).left(3)
		var id := int(club["slot"])+Clubs.CLUBS.size()
		var row: Array = [meta["short"],meta["short"],label,color.to_html(),Color.WHITE.to_html(),accent.to_html(),"plain"]
		var button := MenuUI.button("",open_imported_match_setup.bind(imported,id,side),22,true)
		button.custom_minimum_size.y = 174
		button.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		button.clip_contents = true
		var raw_meta: Dictionary = club.get("meta",{})
		var logo_path := str(raw_meta.get("native_logo",""))
		var logo: Texture2D = null
		if not logo_path.is_empty() and ResourceLoader.exists(logo_path,"Texture2D"):
			logo = load(logo_path) as Texture2D
		var selected: int = away_club.get_selected_id() if side==0 else home_club.get_selected_id()
		MenuUI.team_card(button,row,"",id==selected,false,logo)
		var park_index := Catalog.index_for_id(str(meta["park_id"]))
		var park_name := Catalog.names()[park_index] if park_index>=0 else str(meta["park_id"])+"（未対応）"
		button.tooltip_text = "%s / 本拠地: %s" % [str(meta["name"]),park_name]
		button.set_meta("home_park_index",park_index)
		button.set_meta("club_id",id)
		grid.add_child(button)

## Separate confirmation/setup: never mutate legacy draft selectors or saved settings.
func open_imported_directory() -> void:
	var catalog := ImportedCatalog.load_catalog()
	if catalog.is_empty():
		return
	var page := make_page("登録球団 / 選手名鑑")
	var league_filter := OptionButton.new()
	league_filter.name = "DirectoryLeague"
	league_filter.custom_minimum_size.y = 64
	for league in ["CPBL","NPB","KBO","APBC"]:
		league_filter.add_item(league)
	if not ImportedCatalog.load_derived(catalog).is_empty():
		league_filter.add_item("特殊キャラクター")
		league_filter.add_item("ドリームチーム")
	page.body.add_child(league_filter)
	var grid := GridContainer.new()
	grid.columns = 2
	grid.name = "DirectoryClubs"
	page.body.add_child(grid)
	league_filter.item_selected.connect(func(index: int): render_directory_clubs(grid,catalog,index))
	render_directory_clubs(grid,catalog,0)
	push_page(page)

func render_directory_clubs(grid: GridContainer,catalog: Dictionary,index: int) -> void:
	for child in grid.get_children():
		grid.remove_child(child)
		child.queue_free()
	var source := ImportedCatalog.load_derived(catalog) if index>=4 else catalog
	for club in ImportedCatalog.clubs_for(source,["cpbl","npb","kbo","apbc","custom","dream"][clampi(index,0,5)]):
		var meta := ImportedCatalog.presentation(club)
		var tint := Color.from_string(str(meta["primary"]),Color("#2765a6"))
		var accent := Color.from_string(str(meta["accent"]),Color.WHITE)
		var mark := str(meta["mark"])
		var club_row: Array = [meta["name"],meta["short"],mark if not mark.is_empty() else str(meta["short"]).left(3),tint.to_html(),Color.WHITE.to_html(),accent.to_html(),"plain"]
		var club_button := MenuUI.button("",open_imported_players.bind(club),22,true)
		var logo_path := str(club["meta"].get("native_logo",""))
		var logo: Texture2D = null
		if not logo_path.is_empty() and ResourceLoader.exists(logo_path,"Texture2D"):
			logo = load(logo_path) as Texture2D
		MenuUI.team_card(club_button,club_row,"%d人" % (ImportedCatalog.engine_players(club,false).size()+ImportedCatalog.engine_players(club,true).size()),false,false,logo)
		club_button.set_meta("directory_club",club["slot"])
		club_button.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		club_button.custom_minimum_size.y = 180
		grid.add_child(club_button)

func open_imported_players(club: Dictionary) -> void:
	var page := make_page(str(club["meta"]["name"])+" / 選手一覧")
	var role := OptionButton.new()
	role.name = "DirectoryRole"
	for label in ["全選手","スタメン","控え野手","投手"]:
		role.add_item(label)
	page.body.add_child(role)
	var search := LineEdit.new()
	search.name = "DirectorySearch"
	search.placeholder_text = "選手名・背番号・守備位置"
	search.custom_minimum_size.y = 64
	page.body.add_child(search)
	var sort := OptionButton.new()
	sort.name = "DirectorySort"
	for label in ["登録順","背番号","選手名","総合能力"]:
		sort.add_item(label)
	page.body.add_child(sort)
	var count := MenuUI.line("",20)
	page.body.add_child(count)
	var rows := VBoxContainer.new()
	rows.name = "DirectoryRows"
	page.body.add_child(rows)
	var redraw := func(): render_directory_players(rows,count,club,role.selected,search.text,sort.selected)
	role.item_selected.connect(func(_index: int): redraw.call())
	sort.item_selected.connect(func(_index: int): redraw.call())
	search.text_changed.connect(func(_value: String): redraw.call())
	redraw.call()
	push_page(page)

# Fold common full-width ASCII and half-width katakana for directory search.
# This is intentionally not a full Unicode NFKC implementation.
static func directory_search_key(value: String) -> String:
	var result := ""
	var kana := "。「」、・ヲァィゥェォャュョッーアイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワン"
	for i in range(value.length()):
		var code := value.unicode_at(i)
		if code>=0xff01 and code<=0xff5e:
			result += String.chr(code-0xfee0)
		elif code==0x3000:
			result += " "
		elif code>=0xff61 and code<=0xff9d:
			result += kana.substr(code-0xff61,1)
		elif code in [0xff9e,0xff9f,0x3099,0x309a] and not result.is_empty():
			var base := result.substr(result.length()-1,1)
			var plain := "ウカキクケコサシスセソタチツテトハヒフヘホワヰヱヲ" if code in [0xff9e,0x3099] else "ハヒフヘホ"
			var voiced := "ヴガギグゲゴザジズゼゾダヂヅデドバビブベボヷヸヹヺ" if code in [0xff9e,0x3099] else "パピプペポ"
			var index := plain.find(base)
			if index>=0:
				result = result.substr(0,result.length()-1)+voiced.substr(index,1)
			else:
				result += String.chr(code)
		else:
			result += String.chr(code)
	return result.strip_edges().to_lower()

func render_directory_players(rows: VBoxContainer,count: Label,club: Dictionary,role: int,query: String,sort: int) -> void:
	for child in rows.get_children():
		rows.remove_child(child)
		child.queue_free()
	var entries: Array[Dictionary] = []
	var starters := ImportedCatalog.starting_indices(club,false)
	var needle := directory_search_key(query)
	for pitching in [false,true]:
		var profiles := ImportedCatalog.engine_players(club,pitching)
		for i in range(profiles.size()):
			if role==1 and (pitching or i not in starters):
				continue
			if role==2 and (pitching or i in starters):
				continue
			if role==3 and not pitching:
				continue
			var profile: Dictionary = profiles[i]
			var number := int(profile.get("no",0))
			var hay := [str(profile.get("name","")),str(profile.get("nativeName","")),str(number),"%02d" % number,str(profile.get("pos",""))]
			var matched := needle.is_empty()
			for value in hay:
				if needle in directory_search_key(str(value)):
					matched = true
			if matched:
				entries.append({"profile":profile,"pitching":pitching})
	if sort==1:
		entries.sort_custom(func(x: Dictionary,y: Dictionary): return int(x["profile"].get("no",0))<int(y["profile"].get("no",0)))
	elif sort==2:
		entries.sort_custom(func(x: Dictionary,y: Dictionary): return str(x["profile"].get("name",""))<str(y["profile"].get("name","")))
	elif sort==3:
		entries.sort_custom(func(x: Dictionary,y: Dictionary): return Rosters.overall(x["profile"],x["pitching"])>Rosters.overall(y["profile"],y["pitching"]))
	count.text = "%d人" % entries.size()
	for entry_index in range(entries.size()):
		var entry: Dictionary = entries[entry_index]
		var profile: Dictionary = entry["profile"]
		var pitching: bool = entry["pitching"]
		var rating := Rosters.overall(profile,pitching)
		var player_button := MenuUI.button("#%d  %s  %s  %s%d" % [int(profile.get("no",0)),str(profile.get("name","")),str(profile.get("pos","")),Rosters.grade(rating),rating],open_imported_player_detail.bind(profile,pitching,entries,entry_index),22,true)
		player_button.set_meta("directory_rating",rating)
		player_button.set_meta("directory_pitching",pitching)
		player_button.set_meta("directory_number",int(profile.get("no",0)))
		rows.add_child(player_button)
	if entries.is_empty():
		rows.add_child(MenuUI.line("該当する選手がいません",22))

func evidence_value(value: Variant) -> String:
	if value==null:
		return "不明"
	if value is float:
		return str(int(value)) if is_finite(value) and value==floorf(value) else str(value)
	return str(value)

func directory_stat_value(key: String,value: Variant) -> String:
	if value==null:
		return "不明"
	if value is int or value is float:
		if key in ["avg","obp","slg","ops"]:
			return "%.3f" % float(value)
		if key in ["era","whip"]:
			return "%.2f" % float(value)
	return evidence_value(value)

func move_imported_player(entries: Array,index: int) -> void:
	if index<0 or index>=entries.size():
		return
	close_page()
	var entry: Dictionary = entries[index]
	open_imported_player_detail(entry["profile"],entry["pitching"],entries,index)

func directory_card(parent: Container,tint: Color = Color("#edf3fa")) -> VBoxContainer:
	var panel := PanelContainer.new()
	var style := StyleBoxFlat.new()
	style.bg_color = tint
	style.border_color = Color("#b6cddd")
	style.set_border_width_all(2)
	style.set_corner_radius_all(14)
	style.content_margin_left = 16
	style.content_margin_right = 16
	style.content_margin_top = 12
	style.content_margin_bottom = 12
	panel.add_theme_stylebox_override("panel",style)
	panel.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	parent.add_child(panel)
	var body := VBoxContainer.new()
	body.add_theme_constant_override("separation",8)
	panel.add_child(body)
	return body

func directory_rank_color(value: int) -> Color:
	return Color("#a34b19") if value>=80 else (Color("#237c63") if value>=65 else (Color("#346da6") if value>=50 else Color("#6c7789")))

func directory_ability(parent: Container,label: String,value: int,estimated: bool,velocity: bool = false) -> void:
	var row := HBoxContainer.new()
	parent.add_child(row)
	var caption := MenuUI.line(label+("（推定）" if estimated else ""),21)
	caption.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	row.add_child(caption)
	var number := MenuUI.line(str(value)+" km/h" if velocity else Rosters.grade(value)+" "+str(value),23)
	number.add_theme_color_override("font_color",directory_rank_color(value) if not velocity else Color("#183957"))
	row.add_child(number)
	if not velocity:
		var gauge := ProgressBar.new()
		gauge.name = "ImportedAbilityGauge_"+label
		gauge.max_value = 100
		gauge.value = value
		gauge.show_percentage = false
		gauge.custom_minimum_size.y = 16
		var fill := StyleBoxFlat.new()
		fill.bg_color = directory_rank_color(value)
		fill.set_corner_radius_all(5)
		var track := StyleBoxFlat.new()
		track.bg_color = Color("#d5dfe9")
		track.set_corner_radius_all(5)
		gauge.add_theme_stylebox_override("fill",fill)
		gauge.add_theme_stylebox_override("background",track)
		parent.add_child(gauge)

func open_imported_player_detail(profile: Dictionary,pitching: bool,entries: Array = [],entry_index: int = -1) -> void:
	var page := make_page("登録選手 / 詳細")
	var ev := ImportedCatalog.evidence(profile)
	var overall_rating := Rosters.overall(profile,pitching)
	var hero := directory_card(page.body)
	hero.add_child(MenuUI.line("総合能力（ゲーム）",20))
	var overall_label := MenuUI.line(Rosters.grade(overall_rating)+"  "+str(overall_rating),52)
	overall_label.name = "ImportedOverall"
	overall_label.add_theme_color_override("font_color",directory_rank_color(overall_rating))
	hero.add_child(overall_label)
	hero.add_child(MenuUI.line("#%d  %s" % [int(profile.get("no",0)),str(profile.get("name",""))],32))
	page.body.add_child(MenuUI.line("守備位置: "+str(profile.get("pos","不明"))+" / 利き腕: "+evidence_value(profile.get("hand"))+("（推定）" if ev.get("hand_estimated")==true else ""),22))
	var rating_heading := MenuUI.line("ゲーム内能力（実測値ではありません）",25)
	rating_heading.name = "ImportedGameRatings"
	page.body.add_child(rating_heading)
	if not entries.is_empty():
		var nav := HBoxContainer.new()
		var previous := MenuUI.button("‹ 前の選手",move_imported_player.bind(entries,entry_index-1),21)
		previous.name = "DirectoryPrevious"
		previous.disabled = entry_index<=0
		previous.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		nav.add_child(previous)
		var following := MenuUI.button("次の選手 ›",move_imported_player.bind(entries,entry_index+1),21)
		following.name = "DirectoryNext"
		following.disabled = entry_index>=entries.size()-1
		following.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		nav.add_child(following)
		page.body.add_child(nav)
	var labels := {"contact":"ミート","power":"パワー","run":"走力","field":"守備","arm":"肩力","control":"制球","stamina":"スタミナ","movement":"変化量","velocity":"設定球速"}
	var ratings: Dictionary = ev["game_ratings"]
	var ability_card := directory_card(page.body)
	for key in labels:
		if not ratings.has(key):
			continue
		var value := int(ratings[key])
		directory_ability(ability_card,str(labels[key]),value,key in ev.get("estimates",[]) or (key=="velocity" and ev.get("speed_estimated")==true),key=="velocity")
	page.body.add_child(MenuUI.line("特性（ゲーム設定）: "+evidence_value(ev.get("trait")),22))
	page.body.add_child(MenuUI.line("フォーム（ゲーム設定）: "+(DetailForms.pitching(profile) if pitching else DetailForms.batting(profile)),22))
	page.body.add_child(MenuUI.line("守備適性: "+", ".join(PackedStringArray(profile.get("positions",[]))),22))
	if pitching:
		page.body.add_child(MenuUI.line("球種 / ゲーム設定",25))
		for kind in Rosters.pitches(profile):
			var spec := Rosters.pitch_spec(profile,kind)
			page.body.add_child(MenuUI.line(kind+" / "+evidence_value(spec.get("speed"))+" km/h",21))
		var measured_heading := MenuUI.line("実測球速（出典・標本あり）",25)
		measured_heading.name = "ImportedMeasuredPitch"
		page.body.add_child(measured_heading)
		var measured: Dictionary = ev["measured_pitch_samples"]
		if measured.is_empty():
			page.body.add_child(MenuUI.line("実測データなし",20))
		for kind in measured:
			var sample: Dictionary = measured[kind]
			page.body.add_child(MenuUI.line(str(kind)+" / 平均 "+evidence_value(sample.get("average"))+" / 最速 "+evidence_value(sample.get("maximum"))+" km/h / "+evidence_value(sample.get("samples"))+"球",20))
			page.body.add_child(MenuUI.line(str(sample.get("source","")),17))
	var source_heading := MenuUI.line("出典付き成績（現実の記録）",25)
	source_heading.name = "ImportedSourceStats"
	page.body.add_child(source_heading)
	page.body.add_child(MenuUI.line("期間: "+evidence_value(ev.get("stats_period"))+" / 区分: "+evidence_value(ev.get("stats_level")),20))
	var stats: Dictionary = ev["source_stats"]
	if stats.is_empty():
		page.body.add_child(MenuUI.line("出典付き成績なし",20))
	var stat_grid := GridContainer.new()
	stat_grid.name = "ImportedStatCards"
	stat_grid.columns = 2
	stat_grid.add_theme_constant_override("h_separation",8)
	stat_grid.add_theme_constant_override("v_separation",8)
	page.body.add_child(stat_grid)
	for key in stats:
		if not stats[key] is Dictionary and not stats[key] is Array:
			var stat_labels := {"pa":"打席","ab":"打数","h":"安打","hr":"本塁打","rbi":"打点","avg":"打率","slg":"長打率","obp":"出塁率","ops":"OPS","bb":"四球","so":"三振","sb":"盗塁","ip":"投球回","era":"防御率","k":"奪三振","wins":"勝利","losses":"敗戦","saves":"セーブ","games":"試合","doubles":"二塁打","triples":"三塁打","runs":"得点","r":"得点","cs":"盗塁死","whip":"WHIP","hbp":"死球","er":"自責点","hits":"被安打","ha":"被安打","hr_allowed":"被本塁打"}
			var stat_card := directory_card(stat_grid)
			stat_card.add_child(MenuUI.line(str(stat_labels.get(key,key)),19))
			stat_card.add_child(MenuUI.line(directory_stat_value(str(key),stats[key]),27))
	page.body.add_child(MenuUI.line("出典: "+evidence_value(ev.get("source") if not str(ev.get("source","")).is_empty() else null),17))
	var split_heading := MenuUI.line("左右別実測成績",25)
	split_heading.name = "ImportedObservedSplits"
	page.body.add_child(split_heading)
	var splits: Variant = ev["observed_splits"]
	for hand in ["R","L"]:
		var split: Variant = splits.get(hand) if splits is Dictionary else null
		page.body.add_child(MenuUI.line(("対右投手" if hand=="R" else "対左投手"),22))
		if not split is Dictionary:
			page.body.add_child(MenuUI.line("実測データなし（ゲーム補正は推定）",20))
			continue
		for key in ["pa","ab","avg","slg","obp","ops"]:
			page.body.add_child(MenuUI.line(str({"pa":"打席","ab":"打数","avg":"打率","slg":"長打率","obp":"出塁率","ops":"OPS"}.get(key,key))+"  "+directory_stat_value(key,split.get(key)),20))
		page.body.add_child(MenuUI.line("出典: "+evidence_value(split.get("source")),17))
	push_page(page)

func open_imported_match_setup(imported: Dictionary,selected_id: int,side: int) -> void:
	# Registered clubs return to the same setup, never a limited test page.
	if imported.is_empty() or not selected_id in range(6,48):
		return
	select_team(side,selected_id)

func launch_imported_session(imported: Dictionary,away: int,home: int,innings: int) -> bool:
	if is_instance_valid(loading_overlay) or innings<1 or innings>9:
		return false
	var next := make_imported_session(imported,away,home,innings)
	if next==null:
		return false
	var derived := away>=40 or home>=40
	var previous := ImportedSave.load_current(derived)
	if previous!=null and previous.finished and not ImportedSave.record(previous):
		Clubs.disable_imported_preview()
		return false
	if not ImportedSave.save(next):
		Clubs.disable_imported_preview()
		return false
	open_imported_game(next,0,false)
	return true

## Deliberately separate from normal save-backed match setup.
func make_imported_session(imported: Dictionary,away: int,home: int,innings: int = 1,fixture_seed: String = "") -> MatchState:
	if away>=40 or home>=40:
		if not Clubs.enable_derived_preview(imported,ImportedCatalog.load_derived(imported)):
			return null
	else:
		if not Clubs.enable_imported_preview(imported):
			return null
	var next := MatchState.new(clampi(innings,1,9),3)
	if not next.configure_imported_preview(away,home,fixture_seed):
		Clubs.disable_imported_preview()
		return null
	next.match_id = MatchSave.new_id()
	return next

func select_team(side: int,index: int) -> void:
	var changed := away_club if side==0 else home_club
	var other := home_club if side==0 else away_club
	var item := changed.get_item_index(index)
	if item<0:
		return
	var previous := changed.selected
	var previous_other := other.selected
	changed.select(item)
	avoid_duplicate(changed,other)
	if not activate_setup_catalog() or not Clubs.preview_valid(changed.get_selected_id()) or not Clubs.preview_valid(other.get_selected_id()):
		changed.select(previous)
		other.select(previous_other)
		activate_setup_catalog()
		return
	sync_roster_draft()
	refresh_team_cards()
	close_page()

func selected_special_home() -> Dictionary:
	if setup_group()!=2 or not activate_setup_catalog():
		return {}
	var home_id := away_club.get_selected_id() if batting_side_option.get_selected_id()==1 else home_club.get_selected_id()
	var home := Clubs.imported_club(home_id)
	var special := SetupSpecialParks.load_catalog(str(setup_catalog.get("web_commit","")))
	return SetupSpecialParks.by_id(special,str(home.get("meta",{}).get("park","")))

func special_home_label(park: Dictionary) -> String:
	return str(park.get("source",{}).get("name","特殊本拠地"))

func choose_special_home() -> void:
	if selected_special_home().is_empty():
		return
	setup_special_home = true
	close_page()

func refresh_park_summary() -> void:
	if not is_instance_valid(park_summary):
		return
	var g := GraphicsSettings.read()
	var names := GraphicsSettings.ParkCatalog.names()
	var special := selected_special_home() if setup_special_home else {}
	if special.is_empty():
		setup_special_home = false
	var venue_name := names[int(g["park"])] if special.is_empty() else special_home_label(special)
	park_summary.text = venue_name+"  ›\n"+("屋内（固定）" if special.is_empty() and Catalog.indoor(int(g["park"])) else GraphicsSettings.WEATHER[int(g["weather"])])
	if is_instance_valid(setup_park_image):
		var preview := MenuUI.park_preview(Catalog.metadata(int(g["park"])) if special.is_empty() else {},special.is_empty() and Catalog.indoor(int(g["park"])))
		setup_park_image.texture = preview.texture
		preview.free()
	for key in ["lighting","weather"]:
		var page := setup_page
		var choice := page.find_child("Setup_"+key,true,false) as OptionButton if is_instance_valid(page) else null
		if is_instance_valid(choice):
			choice.select(int(g[key]))
			if key=="weather":
				var line := choice.get_parent() as Control
				line.visible = not (special.is_empty() and Catalog.indoor(int(g["park"])))
	var indoor_label := setup_page.find_child("IndoorWeather",true,false) as Label
	if is_instance_valid(indoor_label):
		indoor_label.visible = special.is_empty() and Catalog.indoor(int(g["park"]))
	refresh_setup_segments()

func open_park_picker() -> void:
	var page := make_page("球場選択")
	page.use_match_preflight("球場選択")
	page.name = "MatchParkPicker"
	page.footer.get_parent().hide()
	var special := selected_special_home()
	if not special.is_empty():
		var home_button := MenuUI.button("特殊本拠地："+special_home_label(special)+("  ✓" if setup_special_home else ""),choose_special_home,22,true)
		home_button.name = "SetupSpecialHome"
		page.body.add_child(home_button)
	park_filter = clampi(Catalog.region(int(GraphicsSettings.read()["park"])),1,5)
	park_query = ""
	var filters := OptionButton.new()
	filters.name = "ParkRegionFilter"
	for title in ["台湾","日本","韓国","高校野球","カスタム"]:
		filters.add_item(title)
	filters.select(park_filter-1)
	picker_tabs(page.body,filters)
	park_count = MenuUI.line("",18)
	page.body.add_child(park_count)
	park_count.hide()
	park_grid = GridContainer.new()
	park_grid.columns = 2
	park_grid.add_theme_constant_override("h_separation",8)
	park_grid.add_theme_constant_override("v_separation",8)
	page.body.add_child(park_grid)
	filters.item_selected.connect(func(i: int): park_filter=i+1; render_park_grid())
	render_park_grid()
	push_page(page)

func render_park_grid() -> void:
	if not is_instance_valid(park_grid):
		return
	for node in park_grid.get_children():
		park_grid.remove_child(node)
		node.queue_free()
	var current := int(GraphicsSettings.read()["park"])
	var ids := Catalog.filtered(park_filter,"")
	if park_filter==5 and Catalog.is_handcrafted(Catalog.index_for_id("standard_park")):
		ids.append(Catalog.index_for_id("standard_park"))
	park_count.text = "%d / %d 球場" % [ids.size(),Catalog.names().size()]
	for i in ids:
		var b := MenuUI.button("",func(): choose_park(i,pages.back()),23,true)
		b.set_meta("park_index",i)
		b.custom_minimum_size.y = 190
		b.clip_contents = true
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var content := VBoxContainer.new()
		content.mouse_filter = Control.MOUSE_FILTER_IGNORE
		b.add_child(content)
		content.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
		content.offset_left = 8
		content.offset_right = -8
		content.offset_top = 8
		content.offset_bottom = -8
		var data := Catalog.metadata(i)
		var image := MenuUI.park_preview(data,Catalog.indoor(i))
		image.mouse_filter = Control.MOUSE_FILTER_IGNORE
		image.size_flags_vertical = Control.SIZE_EXPAND_FILL
		image.custom_minimum_size.y = 104
		content.add_child(image)
		var name_label := MenuUI.line(Catalog.names()[i]+("  ✓" if i==current else ""),21)
		name_label.mouse_filter = Control.MOUSE_FILTER_IGNORE
		name_label.max_lines_visible = 2
		name_label.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
		content.add_child(name_label)
		var dimensions := MenuUI.line("概略図（共通）",18)
		dimensions.mouse_filter = Control.MOUSE_FILTER_IGNORE
		dimensions.add_theme_color_override("font_color",Color("#53718a"))
		if not data.is_empty():
			var radii: Array = data["radii"]
			dimensions.text = "%.0f / %.0f / %.0f m" % [radii[0],radii[48],radii[96]]
		content.add_child(dimensions)
		if i==current:
			MenuUI.club_skin(b,Color("#0b79be"),true)
		park_grid.add_child(b)
	if ids.is_empty():
		park_grid.add_child(MenuUI.line("該当する球場がありません",22))

func open_park_detail(index: int) -> void:
	var data: Dictionary = Catalog.metadata(index)
	var page := make_page("球場詳細")
	page.body.add_child(MenuUI.line(Catalog.names()[index],30))
	park_detail_preview = ParkPreview.new()
	page.body.add_child(park_detail_preview)
	park_detail_preview.configure(index,data)
	if not data.is_empty():
		var radii: Array = data["radii"]
		page.body.add_child(MenuUI.line("中堅  %.1f m  /  フェンス %.1f m" % [float(radii[48]),float(data["heights"][48])],24))
		page.body.add_child(MenuUI.line("屋内" if Catalog.indoor(index) else "屋外",23))
	else:
		page.body.add_child(MenuUI.line("個別球場データは読み込み時に確認。",22))
	page.add_footer("この球場を使用",choose_park.bind(index,page),true)
	push_page(page)

func choose_park(index: int,page: MenuPage) -> void:
	var options := GraphicsSettings.read()
	options["park"] = index
	if Catalog.indoor(index):
		options["weather"] = 0
	if not GraphicsSettings.save(options):
		page.body.add_child(MenuUI.line("保存できませんでした。再試行してください。",22))
		return
	GraphicsSettings.apply(get_viewport(),options)
	setup_special_home = false
	var direct := page.name=="MatchParkPicker"
	close_page()
	if not direct:
		close_page()
	refresh_park_summary()

# The source Web settingsModal groups game, controls, display and system.
# Native child pages retain their own save/discard semantics. Ordinary-match
# control, running and audio options are available here and during TIME OUT.
func open_settings_page() -> void:
	if is_instance_valid(settings_page):
		return
	settings_page = make_page("設定")
	var version_card := settings_card(settings_page.body,"アプリの更新","現在のバージョン  v"+str(ProjectSettings.get_setting("application/config/version")))
	version_card.add_child(MenuUI.button("更新履歴・お知らせ  ›",open_notices,24,true))
	var game_card := settings_card(settings_page.body,"ゲーム","")
	var tie := CheckButton.new()
	tie.text = "延長タイブレーク（無死二塁）"
	tie.button_pressed = bool(ControlSettings.read().get("tiebreak",false))
	tie.custom_minimum_size.y = 64
	tie.toggled.connect(func(value: bool):
		var options := ControlSettings.read()
		options["tiebreak"] = value
		ControlSettings.save(options)
	)
	game_card.add_child(tie)
	var graphics_card := settings_card(settings_page.body,"画面表示","")
	settings_graphics_summary = MenuUI.line("",23)
	settings_graphics_summary.name = "SavedGraphicsSummary"
	graphics_card.add_child(settings_graphics_summary)
	graphics_card.add_child(MenuUI.button("描画品質・フレームレート  ›",open_graphics_settings,25,true))
	var controls_card := settings_card(settings_page.body,"操作・サウンド","")
	settings_controls_summary = MenuUI.line("",23)
	settings_controls_summary.name = "SavedControlsSummary"
	controls_card.add_child(settings_controls_summary)
	controls_card.add_child(MenuUI.button("操作・サウンド設定  ›",open_control_settings,25,true))
	var note := MenuUI.line("保存済みの設定を表示しています。操作・画質の変更は各設定画面で保存してください。",20)
	note.add_theme_color_override("font_color",Color("#526d80"))
	settings_page.body.add_child(note)
	refresh_settings_summary()
	push_page(settings_page)

func settings_card(parent: VBoxContainer,title: String,detail: String) -> VBoxContainer:
	var panel := PanelContainer.new()
	panel.add_theme_stylebox_override("panel",VisualTheme.style(Color.WHITE,Color("#c7dce9"),14,14))
	parent.add_child(panel)
	var column := VBoxContainer.new()
	column.add_theme_constant_override("separation",10)
	panel.add_child(column)
	var heading := MenuUI.line(title,27)
	heading.add_theme_font_override("font",Broadcast.font())
	heading.add_theme_color_override("font_color",Color("#0b548e"))
	column.add_child(heading)
	if not detail.is_empty():
		column.add_child(MenuUI.line(detail,23))
	return column

func refresh_settings_summary() -> void:
	if not is_instance_valid(settings_page):
		return
	var saved := GraphicsSettings.read()
	var controls := ControlSettings.read()
	settings_graphics_summary.text = "%s / %d FPS" % [GraphicsSettings.QUALITY[int(saved["quality"])],int(saved["fps"])]
	settings_controls_summary.text = "%s親指  /  横 %.0f px・上 %.0f px\n%s  /  自動投球 %s" % [
		"左" if bool(controls["left_handed"]) else "右",float(controls["shift"]),float(controls["lift"]),
		"離して打つ・投げる" if bool(controls["release_action"]) else "ボタンで打つ・投げる",
		"ON" if bool(controls["auto_pitch"]) else "OFF"]

func open_notices() -> void:
	var page := make_page("お知らせ・更新履歴")
	for message in NOTICES:
		page.body.add_child(MenuUI.line(message,24))
	push_page(page)

func section(parent: VBoxContainer,title: String) -> VBoxContainer:
	var panel := PanelContainer.new()
	panel.add_theme_stylebox_override("panel",VisualTheme.style(Color("#d3f5ff"),Color("#57c9e8"),13,9))
	parent.add_child(panel)
	var body := VBoxContainer.new()
	body.add_theme_constant_override("separation",9)
	panel.add_child(body)
	var heading := label(title,24)
	heading.horizontal_alignment = HORIZONTAL_ALIGNMENT_LEFT
	heading.add_theme_color_override("font_color",Color("#0b4772"))
	heading.add_theme_font_override("font",Broadcast.font())
	body.add_child(heading)
	return body

func label(value: String, font_size: int) -> Label:
	var l := Label.new()
	l.text = value
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	l.add_theme_font_size_override("font_size", font_size)
	return l

func make_button(value: String, action: Callable) -> Button:
	var b := Button.new()
	b.text = value
	b.custom_minimum_size.y = 68
	b.add_theme_font_size_override("font_size", 30)
	b.pressed.connect(action)
	Broadcast.button(b,false)
	return b

func select_save_slot(index: int) -> void:
	var group := setup_group()
	if group!=0:
		if not ImportedSave.select_slot(group==2,index):
			setup_status.text = "保存先を変更できませんでした。"
			return
		refresh_setup_save_caption()
		return
	if not MatchSave.select_exhibition_slot(index):
		setup_status.text = "保存先を変更できませんでした。"
		return
	existing = MatchSave.load_match()
	refresh_continue()
	refresh_setup_save_caption()

func open_season() -> void:
	get_tree().set_meta("club_records_tab",4)
	load_scene("res://scenes/club_records.tscn","球団・試合記録")

func open_league() -> void:
	get_tree().set_meta("club_records_tab",0)
	load_scene("res://scenes/club_records.tscn","球団・試合記録")

func open_records() -> void:
	get_tree().set_meta("club_records_tab",1)
	load_scene("res://scenes/club_records.tscn","球団・試合記録")

func new_match() -> void:
	if setup_group()==0 and setup_catalog.is_empty():
		report_match_error("球団データを読み込めません。アプリのデータを確認してください。")
		return
	var saved := setup_saved_match()
	if saved != null and not saved.finished:
		if is_instance_valid(confirm_page):
			return
		confirm_page = make_page("新しく試合を始めますか？")
		confirm_page.body.add_child(MenuUI.line("中断した試合は上書きされます。戻ると現在の試合を保持します。",25))
		confirm_page.add_footer("新しく始める",begin_match,true)
		push_page(confirm_page)
	else:
		begin_match()

func configured_match() -> MatchState:
	if not activate_setup_catalog():
		return null
	var next := MatchState.new(length.get_selected_id(),3)
	var clubs: Array[int] = [away_club.get_selected_id(),home_club.get_selected_id()]
	if setup_group()!=0 and not next.configure_imported_preview(clubs[0],clubs[1]):
		return null
	next.match_id = MatchSave.new_id()
	next.difficulty = difficulty.get_selected_id()
	next.gameplay_difficulty = 1
	next.cpu_adjustments = cpu_adjustments.duplicate()
	next.clubs.assign(clubs)
	sync_roster_draft()
	next.roster_mode = true
	next.batting_order = draft_batting.duplicate(true)
	next.pitching_order = []
	for side in range(2):
		next.pitching_order.append(Rosters.expanded_pitching_staff(next.clubs[side],draft_pitching[side]))
		if not Rosters.valid_order(next.batting_order[side],clubs[side]) or next.pitching_order[side].is_empty():
			return null
	next.user_side = batting_side_option.get_selected_id()
	next.tiebreak = bool(ControlSettings.read().get("tiebreak",false))
	next.umpire_profile = 0
	if next.user_side==1:
		next.clubs.reverse()
		next.batting_order.reverse()
		next.pitching_order.reverse()
	return next

func begin_match() -> void:
	if is_instance_valid(loading_overlay):
		return
	var group := setup_group()
	var slot := setup_slot()
	var next := configured_match()
	if next==null:
		report_match_error("オーダー・投手登録を確認してください。")
		return
	if group!=0:
		if not ImportedSave.preserve_finished(group==2,slot):
			report_match_error("履歴保存エラー / 空き容量を確認")
			return
		var use_setup_venue := not setup_special_home or selected_special_home().is_empty()
		if not ImportedSave.save(next,slot,use_setup_venue):
			report_match_error("保存できませんでした。以前の試合は保持されます。")
			return
		open_imported_game(next,slot,use_setup_venue)
		return
	if not MatchSave.preserve_finished(MatchSave.active_slot):
		report_match_error("履歴保存エラー / 空き容量を確認")
		return
	if not MatchSave.save(next):
		report_match_error("保存できませんでした。以前の試合は保持されます。")
		return
	existing = next
	refresh_continue()
	resume_match()

func report_match_error(message: String) -> void:
	if is_instance_valid(confirm_page):
		confirm_page.body.add_child(MenuUI.line(message,23))
	elif is_instance_valid(setup_status):
		setup_status.text = message

func resume_match() -> void:
	load_scene("res://scenes/match.tscn","試合")

func practice() -> void:
	load_scene("res://scenes/practice.tscn","練習")

func open_lab() -> void:
	load_scene("res://scenes/lab.tscn","NIGHTBALL LAB")

func show_loading(title: String) -> void:
	if is_instance_valid(loading_overlay):
		return
	loading_failed = false
	loading_overlay = LoadingUI.new()
	loading_overlay.z_index = 200
	add_child(loading_overlay)
	loading_overlay.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	loading_overlay.build(title,close_loading)
	get_tree().quit_on_go_back = false
	update_home_movies()

func close_loading() -> void:
	if not is_instance_valid(loading_overlay) or not loading_failed:
		return
	loading_overlay.hide()
	loading_overlay.queue_free()
	loading_overlay = null
	loading_failed = false
	restore_menu_back.call_deferred()
	update_home_movies()

func fail_loading(message: String) -> void:
	if get_tree().has_meta("imported_match_session"):
		for key in ["imported_match_session","imported_match_slot","imported_match_setup_venue"]:
			if get_tree().has_meta(key):
				get_tree().remove_meta(key)
		Clubs.disable_imported_preview()
	loading_failed = true
	loading_overlay.fail(message)

func load_scene(path: String,title: String) -> void:
	if is_instance_valid(loading_overlay):
		return
	if not get_tree().has_meta("imported_match_session"):
		Clubs.disable_imported_preview()
	show_loading(title)
	# Give the loading surface a rendered frame before requesting the scene.
	await get_tree().process_frame
	await get_tree().process_frame
	var err := ResourceLoader.load_threaded_request(path,"PackedScene")
	if err!=OK:
		fail_loading("読み込みを開始できませんでした。戻って再試行してください。")
		return
	while is_inside_tree():
		var progress: Array = []
		var status_code := ResourceLoader.load_threaded_get_status(path,progress)
		if status_code==ResourceLoader.THREAD_LOAD_LOADED:
			break
		if status_code!=ResourceLoader.THREAD_LOAD_IN_PROGRESS:
			fail_loading("読み込みに失敗しました。戻って再試行してください。")
			return
		if not progress.is_empty():
			loading_overlay.set_progress(float(progress[0]))
		await get_tree().process_frame
	if not is_inside_tree():
		return
	var packed := ResourceLoader.load_threaded_get(path) as PackedScene
	if packed==null:
		fail_loading("画面データを読み込めませんでした。")
		return
	loading_overlay.finish_resources()
	await get_tree().process_frame
	await get_tree().process_frame
	if get_tree().change_scene_to_packed(packed)!=OK:
		fail_loading("画面を開けませんでした。戻って再試行してください。")

func open_control_settings() -> void:
	if is_instance_valid(control_dialog):
		return
	options_data = ControlSettings.read()
	control_dialog = make_page("操作・サウンド設定")
	var controls: VBoxContainer = control_dialog.body
	var aim := settings_card(controls,"親指と照準","照準が指で隠れないように位置を調整できます。")
	control_preview = ControlPreview.new()
	control_preview.name = "ThumbPreview"
	control_preview.custom_minimum_size.y = 220
	aim.add_child(control_preview)
	control_preview_caption = MenuUI.line("",22)
	aim.add_child(control_preview_caption)
	add_control_toggle(aim,"left_handed","左親指で操作","照準を指の右上に変更し、操作ボタンの配置も反転します。")
	add_offset_slider(aim,"shift","指から横への距離",140.0)
	add_offset_slider(aim,"lift","指から上への距離",160.0)
	var input_card := settings_card(controls,"投打操作","既存の操作方式を切り替えます。")
	add_control_toggle(input_card,"release_action","指を離して打つ・投げる","OFFにするとボタンで打撃・投球します。")
	add_control_toggle(input_card,"auto_pitch","打撃時の自動投球","打撃時にCPU投球を自動で開始します。")
	var guides := settings_card(controls,"打撃ガイド・振動","Web版と同じ操作・ガイド設定。")
	add_control_toggle(guides,"timing_guide","タイミングリング","リングが縮むとスイング可能な時間に近づきます。")
	add_control_toggle(guides,"arrival_guide","到達位置のガイド","到達位置の目安を表示します。")
	add_control_toggle(guides,"show_trace","前の投球位置を表示","次の投球前に表示。未通過の球は予測と明記します。")
	add_control_toggle(guides,"vibration","振動","打撃の手応えと得点時の振動を有効にします。")
	add_control_toggle(guides,"timing_haptic","タイミングの短い振動","打撃可能な時間に入ったとき1回だけ振動します。")
	add_control_toggle(guides,"batting_assist","打撃アシスト","Web v323と同じく投球の中盤から終盤だけ0.76倍に減速します。")
	add_control_toggle(guides,"timing_sound","タイミング音","スイング可能な時間に短い音で知らせます。")
	add_control_toggle(guides,"audio_cues","判定・打球の音響ガイド","ストライク・ボール・打球・アウトなどを短い音で知らせます。")
	add_control_toggle(guides,"manual_running","手動走塁","走者を選択して進塁・帰塁を操作します。")
	var display := settings_card(controls,"画面表示","端末の表示領域に合わせてHUDと操作ボタンを調整します。")
	add_control_percent(display,"hud_scale","スコア・選手情報",75,120,5)
	add_control_percent(display,"controls_scale","操作ボタン",75,120,5)
	var sound := settings_card(controls,"音響・球場演出","音量は全体音量を基準に各音を調整します。")
	add_control_toggle(sound,"sound_enabled","試合の音","効果音・観客・アナウンスをまとめてON/OFFします。")
	add_control_percent(sound,"sound_volume","全体音量")
	add_control_percent(sound,"crowd_volume","観客・歓声音量")
	add_control_toggle(sound,"stadium_dj","球場アナウンス","打者紹介・打席結果・試合終了を場内放送します。")
	add_control_toggle(sound,"tts","ホームラン英語音声","球場アナウンスをOFFにしていてもホームラン音声を再生します。")
	add_control_percent(sound,"dj_volume","アナウンス音量")
	add_control_toggle(sound,"character_voice","キャラクター専用ボイス","対応するオリジナル球団のキャラクターボイスを再生します。")
	add_control_percent(sound,"character_volume","キャラクターボイス音量")
	add_control_percent(sound,"cheer_volume","応援音量")
	add_control_percent(sound,"results_volume","勝利時の歓声音量")
	add_control_percent(sound,"overlap_volume","相手の応援と重なるとき")
	var tempo := settings_card(controls,"プレイ速度","倍速でも投球・打球の記録と物理計算の刻みは変えません。")
	add_speed_toggle(tempo,"field_speed","打球後を2倍速")
	add_speed_toggle(tempo,"defense_speed","自動守備を2倍速")
	control_status = MenuUI.line("保存して適用、または戻る（破棄）",20)
	controls.add_child(control_status)
	refresh_control_preview()
	control_dialog.add_footer("保存して閉じる",save_control_settings,true)
	push_page(control_dialog)

func add_control_toggle(parent: VBoxContainer,key: String,title: String,detail: String) -> void:
	var toggle := CheckButton.new()
	toggle.name = "Control_"+key
	toggle.text = title
	toggle.button_pressed = bool(options_data[key])
	toggle.custom_minimum_size.y = 76
	toggle.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	toggle.add_theme_font_size_override("font_size",24)
	parent.add_child(toggle)
	toggle.toggled.connect(store_toggle.bind(key))
	var hint := MenuUI.line(detail,20)
	hint.add_theme_color_override("font_color",Color("#526d80"))
	parent.add_child(hint)

func add_speed_toggle(parent: VBoxContainer,key: String,title: String) -> void:
	var toggle := CheckButton.new()
	toggle.name = "Control_"+key
	toggle.text = title
	toggle.button_pressed = ControlSettings.speed_steps(options_data,key)==2
	toggle.custom_minimum_size.y = 76
	toggle.add_theme_font_size_override("font_size",24)
	parent.add_child(toggle)
	toggle.toggled.connect(func(value: bool): options_data[key] = 2 if value else 1)

func store_toggle(value: bool, key: String) -> void:
	options_data[key] = value
	refresh_control_preview()

func refresh_control_preview() -> void:
	if not is_instance_valid(control_preview):
		return
	control_preview.set_options(options_data)
	control_preview_caption.text = "%s親指  →  照準：%s %.0f px / 上 %.0f px" % [
		"左" if bool(options_data["left_handed"]) else "右",
		"右" if bool(options_data["left_handed"]) else "左",
		float(options_data["shift"]),float(options_data["lift"])]

func add_offset_slider(parent: VBoxContainer, key: String, caption: String, maximum: float) -> void:
	var value_label := MenuUI.line("%s  %.0f px" % [caption, options_data[key]],23)
	parent.add_child(value_label)
	var slider := HSlider.new()
	slider.name = "Control_"+key
	slider.min_value = 0
	slider.max_value = maximum
	slider.step = 4
	slider.value = float(options_data[key])
	slider.custom_minimum_size.y = 64
	parent.add_child(slider)
	slider.value_changed.connect(func(value: float):
		options_data[key] = value
		value_label.text = "%s  %.0f px" % [caption,value]
		refresh_control_preview()
	)

func add_control_percent(parent: VBoxContainer,key: String,caption: String,minimum: int=0,maximum: int=100,step: int=5) -> void:
	var value_label := MenuUI.line("%s  %d%%" % [caption,int(options_data[key])],22)
	parent.add_child(value_label)
	var slider := HSlider.new()
	slider.name = "Control_"+key
	slider.min_value = minimum
	slider.max_value = maximum
	slider.step = step
	slider.value = float(options_data[key])
	slider.custom_minimum_size.y = 64
	parent.add_child(slider)
	slider.value_changed.connect(func(value: float):
		options_data[key] = roundi(value)
		value_label.text = "%s  %d%%" % [caption,roundi(value)]
	)

func save_control_settings() -> void:
	if ControlSettings.save(options_data):
		close_page()
	else:
		control_status.text = "操作設定の保存に失敗しました。再試行してください。"

# In-tree full-screen modal, not a platform Window/AcceptDialog.
# Header and footer remain visible even when the settings list scrolls.
func open_graphics_settings() -> void:
	if is_instance_valid(graphics_dialog):
		return
	graphics_data = GraphicsSettings.read()
	graphics_selectors.clear()
	previous_quit_on_back = get_tree().quit_on_go_back
	get_tree().quit_on_go_back = false
	graphics_dialog = Control.new()
	graphics_dialog.name = "GraphicsSettingsOverlay"
	graphics_dialog.z_index = 100
	graphics_dialog.theme = MenuUI.preflight_theme()
	graphics_dialog.mouse_filter = Control.MOUSE_FILTER_STOP
	add_child(graphics_dialog)
	graphics_dialog.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var shade := ColorRect.new()
	shade.color = Color("#15334d70")
	shade.mouse_filter = Control.MOUSE_FILTER_STOP
	graphics_dialog.add_child(shade)
	shade.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var margin := MarginContainer.new()
	margin.name = "GraphicsSafeArea"
	graphics_dialog.add_child(margin)
	margin.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	MenuUI.safe_margins(margin,20)
	graphics_dialog.resized.connect(func(): MenuUI.safe_margins(margin,20))
	var panel := PanelContainer.new()
	panel.add_theme_stylebox_override("panel",VisualTheme.style(Color("#eef5fa"),Color("#c9dbe8"),18,16))
	margin.add_child(panel)
	var column := VBoxContainer.new()
	column.add_theme_constant_override("separation",12)
	panel.add_child(column)
	var header := HBoxContainer.new()
	column.add_child(header)
	var title_label := label("画面表示",27)
	title_label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	title_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_LEFT
	header.add_child(title_label)
	graphics_close_button = Button.new()
	graphics_close_button.text = "閉じる ×"
	graphics_close_button.custom_minimum_size = Vector2(130,64)
	header.add_child(graphics_close_button)
	graphics_close_button.pressed.connect(close_graphics_settings)
	graphics_scroll = TouchScroll.new()
	graphics_scroll.name = "SettingsScroll"
	graphics_scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	graphics_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	column.add_child(graphics_scroll)
	var body := VBoxContainer.new()
	body.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	body.add_theme_constant_override("separation",8)
	graphics_scroll.add_child(body)
	add_graphics_option(body,"quality","描画品質",GraphicsSettings.QUALITY)
	add_graphics_option(body,"fps","フレームレート",["30 FPS","60 FPS"])
	graphics_status = label("保存して適用、または戻る（変更を破棄）",19)
	graphics_status.add_theme_color_override("font_color",Color("#42637d"))
	graphics_status.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	column.add_child(graphics_status)
	var footer := HBoxContainer.new()
	footer.add_theme_constant_override("separation",12)
	column.add_child(footer)
	graphics_cancel_button = Button.new()
	graphics_cancel_button.text = "戻る"
	graphics_cancel_button.custom_minimum_size.y = 76
	graphics_cancel_button.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	footer.add_child(graphics_cancel_button)
	graphics_cancel_button.pressed.connect(close_graphics_settings)
	graphics_save_button = Button.new()
	graphics_save_button.text = "保存して閉じる"
	graphics_save_button.custom_minimum_size.y = 76
	graphics_save_button.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	MenuUI.primary(graphics_save_button)
	footer.add_child(graphics_save_button)
	graphics_save_button.pressed.connect(save_graphics_settings)

func add_graphics_option(body: VBoxContainer,key: String,caption: String,values: Array) -> void:
	var heading := label(caption,22)
	heading.horizontal_alignment = HORIZONTAL_ALIGNMENT_LEFT
	body.add_child(heading)
	var selector := OptionButton.new()
	selector.custom_minimum_size.y = 60
	selector.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	selector.fit_to_longest_item = false
	for value in values:
		selector.add_item(str(value))
	selector.select((0 if int(graphics_data[key]) == 30 else 1) if key == "fps" else int(graphics_data[key]))
	body.add_child(selector)
	graphics_selectors[key] = selector
	selector.item_selected.connect(func(i: int): graphics_data[key] = (30 if i == 0 else 60) if key == "fps" else i)

func save_graphics_settings() -> void:
	if not is_instance_valid(graphics_dialog):
		return
	if GraphicsSettings.save(graphics_data):
		GraphicsSettings.apply(get_viewport(),graphics_data)
		close_graphics_settings()
	else:
		graphics_status.text = "保存できませんでした。再試行するか、戻るを押してください。"

func close_graphics_settings() -> void:
	if not is_instance_valid(graphics_dialog):
		return
	for selector in graphics_selectors.values():
		if is_instance_valid(selector):
			selector.get_popup().hide()
	graphics_dialog.hide()
	graphics_dialog.queue_free()
	graphics_dialog = null
	graphics_selectors.clear()
	refresh_park_summary()
	refresh_settings_summary()
	# Defer restoration so the Android back notification cannot quit the app.
	restore_back_policy.call_deferred()

func restore_back_policy() -> void:
	if not is_instance_valid(graphics_dialog) and is_inside_tree():
		get_tree().quit_on_go_back = previous_quit_on_back if pages.is_empty() else false

func handle_graphics_back() -> bool:
	if not is_instance_valid(graphics_dialog):
		return false
	for selector in graphics_selectors.values():
		if is_instance_valid(selector) and selector.get_popup().visible:
			selector.get_popup().hide()
			return true
	close_graphics_settings()
	return true

func handle_menu_back() -> bool:
	if is_instance_valid(loading_overlay):
		if loading_failed:
			close_loading()
		return true
	if handle_graphics_back():
		return true
	if pages.is_empty():
		return false
	for node in pages.back().find_children("*","OptionButton",true,false):
		var selector := node as OptionButton
		if selector.get_popup().visible:
			selector.get_popup().hide()
			return true
	close_page()
	return true

func _notification(what: int) -> void:
	if what == NOTIFICATION_WM_GO_BACK_REQUEST:
		handle_menu_back()

func _unhandled_key_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo and event.keycode == KEY_ESCAPE:
		if handle_menu_back():
			get_viewport().set_input_as_handled()

func _exit_tree() -> void:
	if get_tree()!=null:
		get_tree().quit_on_go_back = home_back_policy

# Preserve the original six internal IDs for old saves and regression fixtures.
# New exhibition starts on the actual CPBL catalog, never the aliases.
func default_setup_club(side: int) -> int:
	var real := ImportedCatalog.clubs_for(setup_catalog,"cpbl")
	if real.size()>=2:
		return int(real[side]["slot"])+Clubs.CLUBS.size()
	return 1 if side==0 else 0

func club_selector(prefix: String, selected: int) -> OptionButton:
	var selector := OptionButton.new()
	selector.fit_to_longest_item = false
	selector.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	selector.custom_minimum_size.y = 58
	selector.add_theme_font_size_override("font_size",22)
	for id in range(Clubs.CLUBS.size()):
		selector.add_item(prefix+" / "+str(Clubs.CLUBS[id][1]),id)
	for club in setup_catalog.get("clubs",[])+setup_staging.get("clubs",[]):
		selector.add_item(prefix+" / "+str(club["meta"]["name"]),int(club["slot"])+Clubs.CLUBS.size())
	selector.select(selector.get_item_index(selected))
	return selector

func avoid_duplicate(changed: OptionButton, other: OptionButton) -> void:
	if changed.get_selected_id()==other.get_selected_id():
		var id := changed.get_selected_id()
		if id<6:
			other.select((changed.selected+1)%Clubs.CLUBS.size())
		else:
			for offset in range(1,changed.item_count):
				var candidate := (changed.selected+offset)%changed.item_count
				if changed.get_item_id(candidate)>=6:
					other.select(candidate)
					break

func sync_roster_draft() -> void:
	var selected: Array[int] = [away_club.get_selected_id(),home_club.get_selected_id()]
	for side in range(2):
		if draft_clubs[side] != selected[side] or draft_batting[side].is_empty() or draft_pitching[side].is_empty():
			draft_clubs[side] = selected[side]
			draft_batting[side] = LineupStore.get_order(selected[side],false)
			draft_pitching[side] = LineupStore.get_order(selected[side],true)


func open_roster(pitchers_first: bool=false) -> void:
	if is_instance_valid(roster_dialog):
		return
	roster_pitchers_first = pitchers_first
	sync_roster_draft()
	roster_dialog = make_page("オーダー編成")
	roster_dialog.use_match_preflight("オーダー編成",true)
	roster_swap_slot = -1
	roster_pending_id = -1
	roster_focus_id = int(draft_batting[roster_side][0])
	roster_tab = 0
	roster_fixed = RosterUI.fixed_panel(roster_dialog.shell,Color("#c9f1fb"),Color("#56bcd6"))
	roster_fixed.name = "LineupLivePreview"
	var body: VBoxContainer = roster_dialog.body
	roster_status = RosterUI.caption("選手を2人タップ、またはつまみをドラッグして交換",20,Color("#185c87"))
	roster_status.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	roster_content = VBoxContainer.new()
	roster_content.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	roster_content.add_theme_constant_override("separation",10)
	body.add_child(roster_content)
	render_roster()
	push_page(roster_dialog)


func render_roster() -> void:
	if not is_instance_valid(roster_dialog) or not is_instance_valid(roster_content):
		return
	var old_offsets: Array[int] = []
	for list in roster_lists:
		if is_instance_valid(list):
			old_offsets.append(list.scroll_vertical)
	roster_lists.clear()
	if roster_status.get_parent()==roster_content:
		roster_content.remove_child(roster_status)
	RosterUI.clear(roster_content)
	roster_slot_buttons.clear()
	var club := draft_clubs[roster_side]
	update_roster_preview()
	var team_row := HBoxContainer.new()
	roster_content.add_child(team_row)
	var team_header := RosterUI.club_header(str(Clubs.display_row(club)[0]),setup_club_logo(club))
	team_header.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	team_row.add_child(team_header)
	var team_switch := MenuUI.button("相手チーム" if roster_side==0 else "自チーム",switch_roster_side,19,true)
	team_switch.custom_minimum_size.x = 126
	team_row.add_child(team_switch)
	roster_content.add_child(roster_status)
	if roster_tab==1 or roster_tab==2:
		roster_content.add_child(MenuUI.button("オーダー編成に戻る",select_roster_tab.bind(0),22,true))
		if roster_tab==1:
			render_defense(club)
		else:
			render_reserves(club)
		return
	if roster_pitchers_first:
		add_roster_section(club,true)
	var board := HBoxContainer.new()
	board.name = "WebLineupBoard"
	board.add_theme_constant_override("separation",7)
	roster_content.add_child(board)
	var starters: Array = draft_batting[roster_side]
	var bench: Array[int] = reserve_ids(club,false)
	for side in range(2):
		var column := PanelContainer.new()
		column.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		column.size_flags_stretch_ratio = 1.23 if side==0 else 1.0
		column.add_theme_stylebox_override("panel",VisualTheme.style(Color("#edfbff"),Color("#24b4d0"),22,5))
		board.add_child(column)
		var stack := VBoxContainer.new()
		stack.add_theme_constant_override("separation",7)
		column.add_child(stack)
		var header := PanelContainer.new()
		header.add_theme_stylebox_override("panel",Broadcast.gloss("blue",Vector2(300,56)))
		stack.add_child(header)
		var heading := RosterUI.caption("スタメン" if side==0 else "控え  %d人" % bench.size(),23,Color.WHITE,true)
		heading.custom_minimum_size.y = 56
		heading.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		header.add_child(heading)
		var list := TouchScroll.new() as ScrollContainer
		list.name = "StarterList" if side==0 else "BenchList"
		list.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
		list.custom_minimum_size.y = clampf(get_viewport_rect().size.y*0.47,390,800)
		stack.add_child(list)
		roster_lists.append(list)
		var rows := VBoxContainer.new()
		rows.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		rows.add_theme_constant_override("separation",5)
		list.add_child(rows)
		var ids: Array = starters if side==0 else bench
		for index in range(ids.size()):
			var id := int(ids[index])
			var profile := Rosters.player(club,id)
			var position := Rosters.assigned_position(club,starters,id) if side==0 else str(profile.get("pos","DH"))
			var item := HBoxContainer.new()
			item.add_theme_constant_override("separation",3)
			rows.add_child(item)
			var grip := RosterGrip.new()
			grip.text = ("%d ⠿" % (index+1)) if side==0 else "⠿"
			grip.custom_minimum_size = Vector2(56 if side==0 else 40,82)
			grip.setup(id,roster_player_drop,roster_can_drop,true,str(profile["name"]))
			grip.pressed.connect(roster_player_tap.bind(id))
			item.add_child(grip)
			var card := RosterGrip.new()
			card.name = "LineupPlayer"+str(id)
			card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
			card.custom_minimum_size.y = 82
			card.setup(id,roster_player_drop,roster_can_drop,false,str(profile["name"]))
			card.pressed.connect(roster_player_tap.bind(id))
			card.set_meta("lineup_id",id)
			card.set_meta("lineup_starter",side==0)
			item.add_child(card)
			RosterUI.lineup_card(card,profile,position,id==roster_pending_id)
			if side==0:
				roster_slot_buttons.append(card)
				var pos := RosterUI.position_badge(position)
				pos.custom_minimum_size.x = 48
				item.add_child(pos)
		if side<old_offsets.size():
			list.set_deferred("scroll_vertical",old_offsets[side])
	if not roster_pitchers_first:
		add_roster_section(club,true)
	var actions := HBoxContainer.new()
	roster_content.add_child(actions)
	for idx in range(2):
		var label_text: String = ["守備配置を確認","控え一覧を確認"][idx]
		var button := MenuUI.button(label_text,select_roster_tab.bind(idx+1),20,true)
		button.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		actions.add_child(button)

func switch_roster_side() -> void:
	roster_side = 1-roster_side
	roster_pending_id = -1
	roster_swap_slot = -1
	roster_focus_id = int(draft_batting[roster_side][0])
	render_roster()

func update_roster_preview() -> void:
	if not is_instance_valid(roster_fixed):
		return
	RosterUI.clear(roster_fixed)
	var club := draft_clubs[roster_side]
	if roster_focus_id<0 or roster_focus_id>=Rosters.players(club).size():
		roster_focus_id = int(draft_batting[roster_side][0])
	var profile := Rosters.player(club,roster_focus_id)
	var stack := VBoxContainer.new()
	stack.add_theme_constant_override("separation",6)
	roster_fixed.add_child(stack)
	var identity := HBoxContainer.new()
	stack.add_child(identity)
	var logo := RosterUI.logo(setup_club_logo(club),44)
	identity.add_child(logo)
	identity.add_child(RosterUI.face(profile))
	var name_label := RosterUI.caption(str(profile["name"]),28,Color("#153f67"),true)
	name_label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	identity.add_child(name_label)
	var hand := "左打" if profile.get("hand")=="L" else ("両打" if profile.get("hand")=="S" else "右打")
	identity.add_child(RosterUI.caption("%s #%s・%s" % [RosterUI.condition_text(profile),profile["no"],hand],18,Color("#385c77"),true))
	var pos := HBoxContainer.new()
	stack.add_child(pos)
	pos.add_child(RosterUI.caption("守備位置",18,Color("#45677e"),true))
	pos.add_child(RosterUI.position_badge(Rosters.assigned_position(club,draft_batting[roster_side],roster_focus_id) if roster_focus_id in draft_batting[roster_side] else "控"))
	pos.add_child(RosterUI.caption("本職",18,Color("#45677e"),true))
	pos.add_child(RosterUI.position_badge(str(profile.get("pos","DH"))))
	stack.add_child(RosterUI.metrics(profile,false,true))
	var detail := MenuUI.button("選手詳細",open_roster_detail.bind(profile,false),18,true)
	detail.custom_minimum_size.y = 42
	stack.add_child(detail)

func roster_can_drop(first: int,second: int) -> bool:
	var order: Array = draft_batting[roster_side]
	var count := Rosters.players(draft_clubs[roster_side]).size()
	return first!=second and first>=0 and first<count and second>=0 and second<count and (first in order or second in order)

func roster_player_tap(id: int) -> void:
	roster_focus_id = id
	if roster_pending_id<0:
		roster_pending_id = id
		roster_status.text = "交換する選手をタップ"
	elif roster_pending_id==id:
		roster_pending_id = -1
		roster_status.text = "選手を2人タップ、またはつまみをドラッグして交換"
	elif roster_can_drop(roster_pending_id,id):
		roster_player_drop(roster_pending_id,id)
		return
	else:
		roster_pending_id = id
		roster_status.text = "スタメンの交換先をタップ"
	render_roster()

func roster_player_drop(first: int,second: int) -> void:
	if not roster_can_drop(first,second):
		return
	var order: Array = draft_batting[roster_side]
	var previous := order.duplicate()
	var a := order.find(first)
	var b := order.find(second)
	if a>=0 and b>=0:
		order[a] = second
		order[b] = first
	elif a>=0:
		order[a] = second
	else:
		order[b] = first
	if not LineupStore.save_order(draft_clubs[roster_side],order,draft_pitching[roster_side]):
		order.assign(previous)
		roster_status.text = "保存できませんでした。交換を取り消しました。"
	else:
		roster_status.text = "選手を交換しました"
	roster_pending_id = -1
	roster_swap_slot = -1
	roster_focus_id = second
	render_roster()

func add_roster_section(club: int,pitching: bool) -> void:
	var heading := label("投手  /  先発・優先救援3枠" if pitching else "打順  /  野手%d人から9人選択" % Rosters.players(club).size(),25)
	heading.name = "RosterPitchingHeading" if pitching else "RosterBattingHeading"
	heading.add_theme_color_override("font_color",Color("#176ca8"))
	roster_content.add_child(heading)
	for i in range(3 if pitching else 9):
		add_roster_slot(club,i,pitching)

func add_roster_slot(club: int,slot: int,pitching: bool) -> void:
	var order: Array = draft_pitching[roster_side] if pitching else draft_batting[roster_side]
	var players := Rosters.players(club,pitching)
	var card := PanelContainer.new()
	card.add_theme_stylebox_override("panel",VisualTheme.style(Color.WHITE,Color("#d3e1ec"),10,5))
	roster_content.add_child(card)
	var card_body := VBoxContainer.new()
	card_body.add_theme_constant_override("separation",2)
	card.add_child(card_body)
	var row := HBoxContainer.new()
	card_body.add_child(row)
	var slot_label := MenuUI.button(str(slot+1)+"番" if not pitching else ["先発","救援1","救援2"][slot],roster_swap.bind(slot,pitching),21,true)
	slot_label.custom_minimum_size = Vector2(82,62)
	slot_label.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN
	if roster_swap_slot==slot and roster_swap_pitching==pitching:
		MenuUI.primary(slot_label)
	roster_slot_buttons.append(slot_label)
	row.add_child(slot_label)
	var choice := OptionButton.new()
	choice.fit_to_longest_item = false
	choice.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	choice.custom_minimum_size.y = 62
	choice.add_theme_font_size_override("font_size",22)
	for profile in players:
		choice.add_item("#%d  %s  %s/%s" % [profile["no"],profile["name"],profile.get("role",profile["pos"]),profile["hand"]])
	choice.select(int(order[slot]))
	row.add_child(choice)
	var selected: Dictionary = players[int(order[slot])]
	var detail := MenuUI.button("詳細",open_roster_detail.bind(selected,pitching),20,true)
	detail.custom_minimum_size = Vector2(82,62)
	row.add_child(detail)
	var info := label(Rosters.summary(selected,pitching)+("  ※" if not selected.get("estimates",[]).is_empty() or bool(selected.get("provisional",false)) else ""),19)
	info.horizontal_alignment = HORIZONTAL_ALIGNMENT_LEFT
	info.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	card_body.add_child(info)
	choice.item_selected.connect(func(i: int):
		roster_swap_slot = -1
		var old := int(order[slot])
		var conflict := order.find(i)
		if conflict >= 0 and conflict != slot:
			order[conflict] = old
		order[slot] = i
		if not LineupStore.save_order(club,draft_batting[roster_side],draft_pitching[roster_side]):
			order[slot] = old
			if conflict>=0 and conflict!=slot:
				order[conflict] = i
			roster_status.text = "オーダー保存エラー（変更を取り消しました）"
		else:
			roster_status.text = "オーダーを保存しました"
		call_deferred("render_roster")
	)

func roster_swap(slot: int,pitching: bool) -> void:
	if roster_swap_slot<0 or roster_swap_pitching!=pitching:
		roster_swap_slot = slot
		roster_swap_pitching = pitching
		roster_status.text = "交換先の枠をタップ"
		render_roster()
		return
	var previous := roster_swap_slot
	roster_swap_slot = -1
	if previous==slot:
		roster_status.text = "交換をキャンセルしました"
		render_roster()
		return
	var order: Array = draft_pitching[roster_side] if pitching else draft_batting[roster_side]
	var value: int = int(order[previous])
	order[previous] = order[slot]
	order[slot] = value
	if not LineupStore.save_order(draft_clubs[roster_side],draft_batting[roster_side],draft_pitching[roster_side]):
		order[slot] = order[previous]
		order[previous] = value
		roster_status.text = "保存できませんでした。交換を取り消しました。"
	else:
		roster_status.text = "2選手の順番を交換しました"
	render_roster()

func open_roster_detail(profile: Dictionary,pitching: bool) -> void:
	if profile.has("membership_key"):
		open_imported_player_detail(profile,pitching)
		return
	var page := make_page("選手詳細")
	page.body.add_child(MenuUI.line("#%d  %s" % [profile["no"],profile["name"]],32))
	page.body.add_child(MenuUI.line(str(profile["pos"])+" / "+("左" if profile["hand"]=="L" else "右")+("投" if pitching else "打"),23))
	var entries: Array = [["制球","control"],["スタミナ","stamina"],["変化量","movement"]] if pitching else [["ミート","contact"],["パワー","power"],["走力","run"],["守備","field"],["肩力","arm"]]
	for entry in entries:
		var value := int(profile.get(entry[1],65))
		var estimated: bool = entry[1] in profile.get("estimates",[])
		page.body.add_child(MenuUI.line("%s  %s %d%s" % [entry[0],Rosters.grade(value),value," ※" if estimated else ""],24))
		var bar := ProgressBar.new()
		bar.max_value = 100
		bar.value = value
		bar.show_percentage = false
		bar.custom_minimum_size.y = 22
		page.body.add_child(bar)
	if pitching:
		for kind in Rosters.pitches(profile):
			var spec := Rosters.pitch_spec(profile,kind)
			page.body.add_child(MenuUI.line("%s  %.0f km/h  /  %s" % [kind,float(spec["speed"]),str(spec["basis"])],22))
	else:
		page.body.add_child(MenuUI.line("守備適性: "+", ".join(PackedStringArray(profile.get("positions",[profile["pos"]]))),22))
	page.body.add_child(MenuUI.line("ゲーム内固定能力。※は推定値。実際の現時点の登録・能力ではありません。",19))
	push_page(page)

func select_roster_tab(index: int) -> void:
	roster_tab = clampi(index,0,2)
	roster_swap_slot = -1
	roster_pending_id = -1
	render_roster()
	roster_dialog.scroll.set_deferred("scroll_vertical",0)

func defense_rows(club: int) -> Array[Dictionary]:
	# Read the same assignments as match.gd. No new save fields or fielding rules.
	var rows: Array[Dictionary] = []
	var assignments := Rosters.defense_order(club,draft_batting[roster_side])
	var positions := ["C","1B","3B","2B","SS","RF","CF","LF"]
	for i in range(assignments.size()):
		var profile := assignments[i]
		rows.append({"position":positions[i],"profile":profile,"suitable":positions[i] in profile["positions"] or profile["pos"]==positions[i]})
	return rows

func render_defense(club: int) -> void:
	roster_content.add_child(MenuUI.line("守備配置（自動割当）",27))
	roster_content.add_child(MenuUI.line("現在の打順から、実際の試合と同じ方法で割り当てます。守備位置を直接変更する機能は未対応です。",20))
	var pitcher_profile := Rosters.player(club,int(draft_pitching[roster_side][0]),true)
	roster_content.add_child(MenuUI.button("P  先発  "+str(pitcher_profile["name"]),open_roster_detail.bind(pitcher_profile,true),23,true))
	var grid := GridContainer.new()
	grid.columns = 2
	grid.add_theme_constant_override("h_separation",8)
	grid.add_theme_constant_override("v_separation",8)
	roster_content.add_child(grid)
	for row in defense_rows(club):
		var profile: Dictionary = row["profile"]
		var b := MenuUI.button(str(row["position"])+"  #"+str(profile["no"])+"\n"+str(profile["name"])+"\n守備 "+Rosters.grade(int(profile["field"]))+("  適性外" if not row["suitable"] else ""),open_roster_detail.bind(profile,false),22,true)
		b.custom_minimum_size.y = 118
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		grid.add_child(b)

func reserve_ids(club: int,pitching: bool) -> Array[int]:
	var order: Array = draft_pitching[roster_side] if pitching else draft_batting[roster_side]
	var ids: Array[int] = []
	for i in range(Rosters.players(club,pitching).size()):
		if not i in order:
			ids.append(i)
	return ids

func render_reserves(club: int) -> void:
	for pitching in [false,true]:
		var ids := reserve_ids(club,pitching)
		roster_content.add_child(MenuUI.line(("控え投手" if pitching else "控え野手")+"  %d人" % ids.size(),26))
		for id in ids:
			var profile := Rosters.player(club,id,pitching)
			var b := MenuUI.button("#%d  %s  %s\n%s" % [profile["no"],profile["name"],profile["pos"],Rosters.summary(profile,pitching)],open_roster_detail.bind(profile,pitching),22,true)
			b.custom_minimum_size.y = 100
			roster_content.add_child(b)

func open_custom_editor() -> void:
	var page := make_page("カスタムエディット")
	var editor = preload("res://ui/menu_custom_editor.gd").new()
	page.body.add_child(editor)
	editor.build(ImportedCatalog.load_catalog(),ImportedCatalog.load_derived(ImportedCatalog.load_catalog()))
	push_page(page)
