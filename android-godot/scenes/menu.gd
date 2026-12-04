extends Control
const MatchSave = preload("res://engine/match_save.gd")
const MatchState = preload("res://engine/match_state.gd")
var length: OptionButton
var confirm: ConfirmationDialog
var existing
var continuation: Button

func _ready() -> void:
	existing = MatchSave.load_match()
	var background := ColorRect.new()
	background.color = Color("#081b27")
	add_child(background)
	background.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	background.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var margin := MarginContainer.new()
	add_child(margin)
	margin.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	for side in ["left", "right", "top", "bottom"]:
		margin.add_theme_constant_override("margin_" + side, 44)
	var column := VBoxContainer.new()
	column.alignment = BoxContainer.ALIGNMENT_CENTER
	column.add_theme_constant_override("separation", 24)
	margin.add_child(column)
	var title := label("NIGHTBALL\n2.0", 82)
	title.modulate = Color("#b8ff83")
	column.add_child(title)
	column.add_child(label("ANDROID  /  ENGINE PROTOTYPE", 25))
	var description := label("3D baseball  •  CPU match  •  Batting practice", 25)
	description.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	column.add_child(description)
	length = OptionButton.new()
	for n in [3, 5, 9]:
		length.add_item("%d INNINGS" % n, n)
	length.select(2)
	length.custom_minimum_size.y = 72
	length.add_theme_font_size_override("font_size", 28)
	column.add_child(length)
	column.add_child(make_button("NEW MATCH", new_match))
	continuation = make_button("CONTINUE MATCH", resume_match)
	continuation.disabled = existing == null or existing.finished
	if not continuation.disabled:
		continuation.text = "CONTINUE  •  INNING %d" % existing.inning
	column.add_child(continuation)
	column.add_child(make_button("BATTING PRACTICE", practice))
	column.add_child(label("v0.2.0-dev  /  Native Godot", 20))
	confirm = ConfirmationDialog.new()
	confirm.title = "Start a new match?"
	confirm.dialog_text = "The unfinished match will be replaced."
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
	b.custom_minimum_size.y = 105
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
		confirm.dialog_text = "Could not save. Existing match was not replaced."
		confirm.hide()
		continuation.text = "SAVE ERROR"
		return
	resume_match()

func resume_match() -> void:
	get_tree().change_scene_to_file("res://scenes/match.tscn")

func practice() -> void:
	get_tree().change_scene_to_file("res://scenes/practice.tscn")
