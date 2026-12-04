extends Control
const MatchSave = preload("res://engine/match_save.gd")
const MatchState = preload("res://engine/match_state.gd")
const VisualTheme = preload("res://ui/visual_theme.gd")
const HeroPreview = preload("res://visual/hero_preview.gd")
var length: OptionButton
var confirm: ConfirmationDialog
var existing
var continuation: Button

func _ready() -> void:
	existing = MatchSave.load_match()
	theme = VisualTheme.make()
	var background := ColorRect.new()
	background.color = Color("#081b27")
	add_child(background)
	background.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	background.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var hero := TextureRect.new()
	hero.texture = preload("res://assets/menu_field.svg")
	hero.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	hero.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	hero.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(hero)
	hero.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var margin := MarginContainer.new()
	add_child(margin)
	margin.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	for side in ["left", "right", "top", "bottom"]:
		margin.add_theme_constant_override("margin_" + side, 44)
	var column := VBoxContainer.new()
	column.alignment = BoxContainer.ALIGNMENT_CENTER
	column.add_theme_constant_override("separation", 18)
	margin.add_child(column)
	var kicker := label("NIGHT PARK  /  ANDROID EDITION", 22)
	kicker.modulate = Color("#a8c7d9")
	column.add_child(kicker)
	var hero_player := HeroPreview.new()
	column.add_child(hero_player)
	var title := label("NIGHTBALL 2.0", 58)
	var heavy := SystemFont.new()
	heavy.font_names = PackedStringArray(["Noto Sans CJK JP","Noto Sans JP","sans-serif"])
	heavy.font_weight = 800
	title.add_theme_font_override("font",heavy)
	title.modulate = Color("#b8ff83")
	column.add_child(title)
	column.add_child(label("CHIBI BASEBALL  /  0.4.1", 22))
	var description := label("新しい球場で、野球を楽しもう。", 25)
	description.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	column.add_child(description)
	length = OptionButton.new()
	for n in [3, 5, 9]:
		length.add_item("%d回制" % n, n)
	length.select(2)
	length.custom_minimum_size.y = 72
	length.add_theme_font_size_override("font_size", 28)
	column.add_child(length)
	var play := make_button("対CPU戦を開始", new_match)
	VisualTheme.primary(play)
	column.add_child(play)
	continuation = make_button("つづきから", resume_match)
	continuation.disabled = existing == null or existing.finished
	if not continuation.disabled:
		continuation.text = "つづきから  /  %d回" % existing.inning
	column.add_child(continuation)
	column.add_child(make_button("打撃練習", practice))
	column.add_child(label("v0.4.1-dev  /  Native Godot", 20))
	confirm = ConfirmationDialog.new()
	confirm.title = "新しく試合を始めますか？"
	confirm.dialog_text = "中断した試合は上書きされます。"
	confirm.confirmed.connect(begin_match)
	add_child(confirm)

func label(value: String, font_size: int) -> Label:
	var l := Label.new()
	l.text = value
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	l.add_theme_font_size_override("font_size", font_size)
	return l

func make_button(value: String, action: Callable) -> Button:
	var b := Button.new()
	b.text = value
	b.custom_minimum_size.y = 92
	b.add_theme_font_size_override("font_size", 30)
	b.pressed.connect(action)
	return b

func new_match() -> void:
	if existing != null and not existing.finished:
		confirm.popup_centered()
	else:
		begin_match()

func begin_match() -> void:
	# Keep old file until the new match has successfully saved.
	var selected := length.get_selected_id()
	var next := MatchState.new(selected, 3)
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
