extends Control
const MatchSave = preload("res://engine/match_save.gd")
const MatchState = preload("res://engine/match_state.gd")
const VisualTheme = preload("res://ui/visual_theme.gd")
const Broadcast = preload("res://ui/broadcast_style.gd")
var home_scroll: ScrollContainer
var hero_art: TextureRect
const Intelligence = preload("res://engine/match_intelligence.gd")
const ControlSettings = preload("res://engine/control_settings.gd")
const GraphicsSettings = preload("res://visual/graphics_settings.gd")
var graphics_data := GraphicsSettings.read()
var graphics_dialog: Control
var graphics_scroll: ScrollContainer
var graphics_status: Label
var graphics_save_button: Button
var graphics_cancel_button: Button
var graphics_close_button: Button
var graphics_selectors: Dictionary = {}
var previous_quit_on_back: bool = true
var control_dialog: AcceptDialog
var options_data := ControlSettings.read()
const Clubs = preload("res://engine/clubs.gd")
const Rosters = preload("res://engine/rosters.gd")
var draft_clubs: Array[int] = [-1,-1]
var draft_batting: Array = [[],[]]
var draft_pitching: Array = [[],[]]
var roster_dialog: AcceptDialog
var roster_content: VBoxContainer
var roster_side: int = 0
var away_club: OptionButton
var home_club: OptionButton
var length: OptionButton
var difficulty: OptionButton
var confirm: ConfirmationDialog
var existing
var continuation: Button
var save_slot: OptionButton
const Disk = preload("res://engine/disk_store.gd")
const LineupStore = preload("res://engine/lineup_store.gd")
const Archive = preload("res://engine/match_archive.gd")

func _ready() -> void:
	for config in Disk.candidates("nightball_active_slot.json"):
		if config.get("slot") in [0,1,2]:
			MatchSave.exhibition_slot = int(config["slot"])
			break
	MatchSave.active_slot = MatchSave.exhibition_slot
	for slot in range(5):
		MatchSave.preserve_finished(slot)
	existing = MatchSave.load_match()
	theme = VisualTheme.make()
	var background := ColorRect.new()
	background.color = Color("#0879b9")
	add_child(background)
	background.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	background.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var header := PanelContainer.new()
	header.add_theme_stylebox_override("panel",Broadcast.gloss("header",Vector2(720,86)))
	add_child(header)
	header.set_anchors_and_offsets_preset(Control.PRESET_TOP_WIDE)
	header.offset_bottom = 86
	var brand_row := HBoxContainer.new()
	header.add_child(brand_row)
	var brand := TextureRect.new()
	brand.texture = preload("res://assets/nightball-logo.png")
	brand.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	brand.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	brand.custom_minimum_size = Vector2(250,64)
	brand.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	brand_row.add_child(brand)
	brand_row.add_child(label("2.0  /  ANDROID",22))
	home_scroll = ScrollContainer.new()
	add_child(home_scroll)
	home_scroll.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	home_scroll.offset_top = 86
	home_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	var margin := MarginContainer.new()
	margin.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	for side in ["left","right","top","bottom"]:
		margin.add_theme_constant_override("margin_"+side,18)
	home_scroll.add_child(margin)
	var column := VBoxContainer.new()
	column.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	column.add_theme_constant_override("separation",14)
	margin.add_child(column)
	var hero_frame := PanelContainer.new()
	hero_frame.add_theme_stylebox_override("panel",VisualTheme.style(Color("#052647"),Color("#9feeff"),16,4))
	column.add_child(hero_frame)
	var hero := Control.new()
	hero.custom_minimum_size.y = 276
	hero.clip_contents = true
	hero_frame.add_child(hero)
	hero_art = TextureRect.new()
	hero_art.texture = preload("res://assets/clubhouse-v18.webp")
	hero_art.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	hero_art.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	hero_art.mouse_filter = Control.MOUSE_FILTER_IGNORE
	hero.add_child(hero_art)
	hero_art.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var hero_title := label("PLAY\nBASEBALL",42)
	hero_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_LEFT
	hero_title.add_theme_font_override("font",Broadcast.font())
	hero_title.add_theme_color_override("font_outline_color",Color("#031b35"))
	hero_title.add_theme_constant_override("outline_size",7)
	hero_title.position = Vector2(20,58)
	hero.add_child(hero_title)
	var hero_caption := label("CLASSIC BROADCAST",19)
	hero_caption.modulate = Color("#b7edff")
	hero_caption.position = Vector2(20,18)
	hero.add_child(hero_caption)
	var hero_version := label("v0.18.8  /  NATIVE",20)
	hero_version.position = Vector2(20,220)
	hero.add_child(hero_version)
	var match_body := section(column,"PLAY  /  対CPU戦")
	save_slot = OptionButton.new()
	save_slot.custom_minimum_size.y = 60
	save_slot.add_theme_font_size_override("font_size",23)
	save_slot.fit_to_longest_item = false
	match_body.add_child(save_slot)
	update_slot_labels()
	save_slot.item_selected.connect(select_save_slot)
	var options := HBoxContainer.new()
	match_body.add_child(options)
	length = OptionButton.new()
	length.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	for n in [3,5,9]:
		length.add_item("%d回制" % n,n)
	length.select(2)
	length.custom_minimum_size.y = 64
	length.add_theme_font_size_override("font_size",26)
	options.add_child(length)
	difficulty = OptionButton.new()
	for i in range(Intelligence.DIFFICULTY.size()):
		difficulty.add_item(Intelligence.DIFFICULTY[i],i)
	difficulty.select(existing.difficulty if existing != null else 1)
	difficulty.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	difficulty.custom_minimum_size.y = 64
	difficulty.add_theme_font_size_override("font_size",25)
	options.add_child(difficulty)
	var teams := HBoxContainer.new()
	match_body.add_child(teams)
	away_club = club_selector("YOU",1)
	home_club = club_selector("CPU",0)
	teams.add_child(away_club)
	teams.add_child(home_club)
	away_club.item_selected.connect(func(_i: int): avoid_duplicate(away_club,home_club))
	home_club.item_selected.connect(func(_i: int): avoid_duplicate(home_club,away_club))
	var play := Button.new()
	play.text = "対CPU戦を開始"
	play.pressed.connect(new_match)
	play.add_theme_font_override("font",Broadcast.font())
	play.custom_minimum_size.y = 84
	play.add_theme_font_size_override("font_size",34)
	play.add_theme_stylebox_override("normal",VisualTheme.style(Color("#ffda53"),Color("#fff4b1"),16))
	play.add_theme_stylebox_override("hover",VisualTheme.style(Color("#fff19a"),Color.WHITE,16))
	play.add_theme_stylebox_override("pressed",VisualTheme.style(Color("#d5a829"),Color("#fff4b1"),16))
	play.add_theme_color_override("font_color",Broadcast.NAVY)
	play.add_theme_color_override("font_hover_color",Broadcast.NAVY)
	match_body.add_child(play)
	continuation = make_button("つづきから",resume_match)
	continuation.disabled = existing == null
	if existing != null:
		continuation.text = ("前回の試合結果  /  %d - %d" % [existing.scores[0],existing.scores[1]]) if existing.finished else ("つづきから  /  %d回  %d - %d" % [existing.inning,existing.scores[0],existing.scores[1]])
	match_body.add_child(continuation)
	var modes := section(column,"COMPETITION  /  大会・記録")
	modes.add_child(make_button("ペナントレース",open_season))
	modes.add_child(make_button("6球団総当たり大会",open_league))
	modes.add_child(make_button("試合履歴・通算成績・選手名鑑",open_records))
	var tools_body := section(column,"CLUBHOUSE  /  練習・データ")
	var training := HBoxContainer.new()
	tools_body.add_child(training)
	for b in [make_button("打撃練習",practice),make_button("選手・オーダー",open_roster)]:
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		b.add_theme_font_size_override("font_size",25)
		training.add_child(b)
	tools_body.add_child(make_button("NIGHTBALL LAB  /  試合分析",open_lab))
	var settings := HBoxContainer.new()
	column.add_child(settings)
	for b in [make_button("操作設定",open_control_settings),make_button("画質・球場",open_graphics_settings)]:
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		b.add_theme_font_size_override("font_size",25)
		settings.add_child(b)
	var footer := label("NIGHTBALL 2.0   /   GODOT 4.6",19)
	footer.modulate = Color("#d3f6ff")
	column.add_child(footer)
	confirm = ConfirmationDialog.new()
	confirm.title = "新しく試合を始めますか？"
	confirm.dialog_text = "中断した試合は上書きされます。"
	confirm.confirmed.connect(begin_match)
	add_child(confirm)

func section(parent: VBoxContainer,title: String) -> VBoxContainer:
	var panel := PanelContainer.new()
	panel.add_theme_stylebox_override("panel",VisualTheme.style(Color("#07375f"),Color("#9aebff"),17,12))
	parent.add_child(panel)
	var body := VBoxContainer.new()
	body.add_theme_constant_override("separation",9)
	panel.add_child(body)
	var heading := label(title,24)
	heading.horizontal_alignment = HORIZONTAL_ALIGNMENT_LEFT
	heading.modulate = Color("#a9eaff")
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

func update_slot_labels() -> void:
	save_slot.clear()
	for i in range(3):
		var game = MatchSave.load_slot(i)
		var caption := "空き"
		if game!=null:
			caption = "%s %d-%d %s  /  %s" % [Clubs.CLUBS[game.clubs[0]][1],game.scores[0],game.scores[1],Clubs.CLUBS[game.clubs[1]][1],"終了" if game.finished else "%d回" % game.inning]
		save_slot.add_item("セーブ%d  /  %s" % [i+1,caption],i)
	save_slot.select(MatchSave.exhibition_slot)

func select_save_slot(index: int) -> void:
	MatchSave.exhibition_slot = index
	MatchSave.active_slot = index
	Disk.write("nightball_active_slot.json",{"slot":index})
	existing = MatchSave.load_match()
	continuation.disabled = existing==null
	continuation.text = "つづきから" if existing==null else (("前回の試合結果  /  %d - %d" if existing.finished else "つづきから  /  %d - %d") % [existing.scores[0],existing.scores[1]])

func open_season() -> void:
	get_tree().set_meta("club_records_tab",4)
	get_tree().change_scene_to_file("res://scenes/club_records.tscn")

func open_league() -> void:
	get_tree().set_meta("club_records_tab",0)
	get_tree().change_scene_to_file("res://scenes/club_records.tscn")

func open_records() -> void:
	get_tree().set_meta("club_records_tab",1)
	get_tree().change_scene_to_file("res://scenes/club_records.tscn")

func new_match() -> void:
	if existing != null and not existing.finished:
		confirm.popup_centered()
	else:
		begin_match()

func begin_match() -> void:
	# Never overwrite a completed match whose history could not be committed.
	if not MatchSave.preserve_finished(MatchSave.active_slot):
		continuation.text = "履歴保存エラー / 空き容量を確認"
		return
	var selected := length.get_selected_id()
	var next := MatchState.new(selected,3)
	next.match_id = MatchSave.new_id()
	next.difficulty = difficulty.get_selected_id()
	next.clubs = [away_club.selected,home_club.selected]
	sync_roster_draft()
	next.roster_mode = true
	next.batting_order = draft_batting.duplicate(true)
	next.pitching_order = draft_pitching.duplicate(true)
	if not MatchSave.save(next):
		confirm.dialog_text = "保存できませんでした。以前の試合は保持されます。"
		confirm.hide()
		continuation.text = "保存エラー"
		return
	resume_match()

func resume_match() -> void:
	get_tree().change_scene_to_file("res://scenes/match.tscn")

func practice() -> void:
	get_tree().change_scene_to_file("res://scenes/practice.tscn")

func open_lab() -> void:
	get_tree().change_scene_to_file("res://scenes/lab.tscn")

func open_control_settings() -> void:
	if is_instance_valid(control_dialog):
		control_dialog.popup_centered()
		return
	options_data = ControlSettings.read()
	control_dialog = AcceptDialog.new()
	control_dialog.title = "操作設定"
	control_dialog.theme = theme
	control_dialog.min_size = Vector2i(540, 0)
	control_dialog.ok_button_text = "保存して閉じる"
	add_child(control_dialog)
	var controls := VBoxContainer.new()
	controls.add_theme_constant_override("separation", 12)
	control_dialog.add_child(controls)
	for spec in [["release_action","指を離して打つ・投げる"], ["left_handed","左利き（ボタン・補正を反転）"], ["auto_pitch","打撃時の自動投球"]]:
		var toggle := CheckButton.new()
		toggle.text = spec[1]
		toggle.button_pressed = bool(options_data[spec[0]])
		toggle.custom_minimum_size.y = 60
		controls.add_child(toggle)
		toggle.toggled.connect(store_toggle.bind(str(spec[0])))
	add_offset_slider(controls, "shift", "指とカーソルの横方向の差", 120.0)
	add_offset_slider(controls, "lift", "指より上に表示する量", 140.0)
	control_dialog.confirmed.connect(save_control_settings)
	control_dialog.canceled.connect(func(): control_dialog.queue_free())
	control_dialog.popup_centered()

func store_toggle(value: bool, key: String) -> void:
	options_data[key] = value

func add_offset_slider(parent: VBoxContainer, key: String, caption: String, maximum: float) -> void:
	var value_label := label("%s  %.0f" % [caption, options_data[key]], 21)
	parent.add_child(value_label)
	var slider := HSlider.new()
	slider.min_value = 0
	slider.max_value = maximum
	slider.step = 4
	slider.value = float(options_data[key])
	slider.custom_minimum_size.y = 54
	parent.add_child(slider)
	slider.value_changed.connect(func(value: float): options_data[key] = value; value_label.text = "%s  %.0f" % [caption, value])

func save_control_settings() -> void:
	if not ControlSettings.save(options_data):
		control_dialog.title = "操作設定の保存に失敗"
		control_dialog.popup_centered()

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
	graphics_dialog.mouse_filter = Control.MOUSE_FILTER_STOP
	add_child(graphics_dialog)
	graphics_dialog.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var shade := ColorRect.new()
	shade.color = Color("#061522e8")
	shade.mouse_filter = Control.MOUSE_FILTER_STOP
	graphics_dialog.add_child(shade)
	shade.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var margin := MarginContainer.new()
	graphics_dialog.add_child(margin)
	margin.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	for side in ["left","top","right","bottom"]:
		margin.add_theme_constant_override("margin_"+side,20)
	var panel := PanelContainer.new()
	panel.add_theme_stylebox_override("panel",VisualTheme.style(Color("#10283c"),Color("#6f9db7"),18,16))
	margin.add_child(panel)
	var column := VBoxContainer.new()
	column.add_theme_constant_override("separation",12)
	panel.add_child(column)
	var header := HBoxContainer.new()
	column.add_child(header)
	var title_label := label("画質・球場・打撃設定",27)
	title_label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	title_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_LEFT
	header.add_child(title_label)
	graphics_close_button = Button.new()
	graphics_close_button.text = "閉じる ×"
	graphics_close_button.custom_minimum_size = Vector2(130,64)
	header.add_child(graphics_close_button)
	graphics_close_button.pressed.connect(close_graphics_settings)
	graphics_scroll = ScrollContainer.new()
	graphics_scroll.name = "SettingsScroll"
	graphics_scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	graphics_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	column.add_child(graphics_scroll)
	var body := VBoxContainer.new()
	body.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	body.add_theme_constant_override("separation",8)
	graphics_scroll.add_child(body)
	add_graphics_option(body,"park","球場",GraphicsSettings.ParkCatalog.names())
	add_graphics_option(body,"quality","描画品質",GraphicsSettings.QUALITY)
	add_graphics_option(body,"lighting","照明",GraphicsSettings.LIGHTING)
	add_graphics_option(body,"weather","天候（描画のみ）",GraphicsSettings.WEATHER)
	add_graphics_option(body,"mascot","選手外観（描画のみ）",GraphicsSettings.MASCOTS)
	add_graphics_option(body,"fps","フレームレート",["30 FPS","60 FPS"])
	add_graphics_option(body,"batting_speed","打撃時の投球速度",GraphicsSettings.BATTING_SPEED_LABELS)
	var note := label("投球速度は打撃時だけ調整。次の試合・練習から適用します。\n45% / 65%では到達予測とタイミング目印も表示します。",20)
	note.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	body.add_child(note)
	graphics_status = label("保存して適用、または戻る（変更を破棄）",19)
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
	VisualTheme.primary(graphics_save_button)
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
	# Defer restoration so the Android back notification cannot quit the app.
	restore_back_policy.call_deferred()

func restore_back_policy() -> void:
	if not is_instance_valid(graphics_dialog) and is_inside_tree():
		get_tree().quit_on_go_back = previous_quit_on_back

func handle_graphics_back() -> bool:
	if not is_instance_valid(graphics_dialog):
		return false
	for selector in graphics_selectors.values():
		if is_instance_valid(selector) and selector.get_popup().visible:
			selector.get_popup().hide()
			return true
	close_graphics_settings()
	return true

func _notification(what: int) -> void:
	if what == NOTIFICATION_WM_GO_BACK_REQUEST:
		handle_graphics_back()

func _unhandled_key_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo and event.keycode == KEY_ESCAPE:
		if handle_graphics_back():
			get_viewport().set_input_as_handled()

func club_selector(prefix: String, selected: int) -> OptionButton:
	var selector := OptionButton.new()
	selector.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	selector.custom_minimum_size.y = 58
	selector.add_theme_font_size_override("font_size",22)
	for club in Clubs.CLUBS:
		selector.add_item(prefix+" / "+str(club[1]))
	selector.select(selected)
	return selector

func avoid_duplicate(changed: OptionButton, other: OptionButton) -> void:
	if changed.selected == other.selected:
		other.select((changed.selected+1)%Clubs.CLUBS.size())

func sync_roster_draft() -> void:
	var selected: Array[int] = [away_club.selected,home_club.selected]
	for side in range(2):
		if draft_clubs[side] != selected[side]:
			draft_clubs[side] = selected[side]
			draft_batting[side] = LineupStore.get_order(selected[side],false)
			draft_pitching[side] = LineupStore.get_order(selected[side],true)

func open_roster() -> void:
	sync_roster_draft()
	if is_instance_valid(roster_dialog):
		roster_dialog.queue_free()
	roster_dialog = AcceptDialog.new()
	roster_dialog.title = "選手・試合オーダー"
	roster_dialog.theme = theme
	roster_dialog.ok_button_text = "閉じる"
	roster_dialog.min_size = Vector2i(620,900)
	add_child(roster_dialog)
	var body := VBoxContainer.new()
	roster_dialog.add_child(body)
	var selector := OptionButton.new()
	selector.add_item("YOU / "+str(Clubs.CLUBS[draft_clubs[0]][0]))
	selector.add_item("CPU / "+str(Clubs.CLUBS[draft_clubs[1]][0]))
	selector.select(roster_side)
	selector.custom_minimum_size.y = 58
	body.add_child(selector)
	var explanation := label("球団別オーダーを端末に保存 • 2026年Web版のゲーム用能力値\n重複選択は自動で入れ替え。守備位置は自動割当。",19)
	explanation.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	body.add_child(explanation)
	var scroll := ScrollContainer.new()
	scroll.custom_minimum_size = Vector2(580,690)
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	body.add_child(scroll)
	roster_content = VBoxContainer.new()
	roster_content.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	roster_content.add_theme_constant_override("separation",10)
	scroll.add_child(roster_content)
	selector.item_selected.connect(func(i: int): roster_side=i; render_roster())
	render_roster()
	roster_dialog.popup_centered()

func render_roster() -> void:
	for child in roster_content.get_children():
		roster_content.remove_child(child)
		child.queue_free()
	var club := draft_clubs[roster_side]
	var heading := label("打順  /  野手16人から9人選択",25)
	heading.modulate = VisualTheme.ACCENT
	roster_content.add_child(heading)
	for i in range(9):
		add_roster_slot(club,i,false)
	var pitchers := label("投手  /  14人から3人選択",25)
	pitchers.modulate = VisualTheme.ACCENT
	roster_content.add_child(pitchers)
	for i in range(3):
		add_roster_slot(club,i,true)
	var note := label("能力・球速は元データの推定を含みます。\n現時点の一軍登録ではありません。\n球種は現エンジン対応の6種類のみ使用。",19)
	note.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	roster_content.add_child(note)

func add_roster_slot(club: int,slot: int,pitching: bool) -> void:
	var order: Array = draft_pitching[roster_side] if pitching else draft_batting[roster_side]
	var players := Rosters.players(club,pitching)
	var row := HBoxContainer.new()
	roster_content.add_child(row)
	var slot_label := label(str(slot+1)+"番" if not pitching else ["先発","救援1","救援2"][slot],22)
	slot_label.custom_minimum_size.x = 86
	row.add_child(slot_label)
	var choice := OptionButton.new()
	choice.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	choice.custom_minimum_size.y = 52
	choice.add_theme_font_size_override("font_size",21)
	for profile in players:
		choice.add_item("#%d  %s  %s/%s" % [profile["no"],profile["name"],profile.get("role",profile["pos"]),profile["hand"]])
	choice.select(int(order[slot]))
	row.add_child(choice)
	var selected: Dictionary = players[int(order[slot])]
	var info := label(Rosters.summary(selected,pitching),21)
	info.horizontal_alignment = HORIZONTAL_ALIGNMENT_LEFT
	info.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	roster_content.add_child(info)
	var notes: Array[String] = []
	if pitching:
		for kind in Rosters.pitches(selected):
			var spec := Rosters.pitch_spec(selected,kind)
			notes.append("%s %.0f%s" % [kind,float(spec["speed"]),"※" if "推定" in str(spec["basis"]) else ""])
	if not selected["estimates"].is_empty() or selected["provisional"]:
		notes.append("推定能力あり")
	if not notes.is_empty():
		var details := label(" / ".join(notes),18)
		details.horizontal_alignment = HORIZONTAL_ALIGNMENT_LEFT
		details.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		details.modulate = VisualTheme.PALE
		roster_content.add_child(details)
	choice.item_selected.connect(func(i: int):
		var old := int(order[slot])
		var conflict := order.find(i)
		if conflict >= 0 and conflict != slot:
			order[conflict] = old
		order[slot] = i
		if not LineupStore.save_order(club,draft_batting[roster_side],draft_pitching[roster_side]):
			roster_dialog.title = "オーダー保存エラー"
		call_deferred("render_roster")
	)
