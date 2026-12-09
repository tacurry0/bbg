extends Button
## Drag only from the dedicated grip, keeping player cards available for
## ordinary taps and vertical scrolling. Both cards and grips accept drops.
var player_id := -1
var source_grip := false
var swap_action: Callable
var validate_action: Callable
var player_name := ""

func setup(id: int,swap: Callable,valid: Callable,grip: bool,title_text: String) -> void:
	player_id = id
	source_grip = grip
	swap_action = swap
	validate_action = valid
	player_name = title_text
	focus_mode = Control.FOCUS_NONE
	set_meta("roster_drag_handle",grip)

func _get_drag_data(_at_position: Vector2) -> Variant:
	if not source_grip:
		return null
	var ghost := Label.new()
	ghost.text = player_name
	ghost.add_theme_font_size_override("font_size",24)
	ghost.add_theme_color_override("font_color",Color("#15334d"))
	ghost.add_theme_stylebox_override("normal",preload("res://ui/visual_theme.gd").style(Color("#d1f2ff"),Color("#0879b7"),8,8))
	set_drag_preview(ghost)
	return {"lineup_player":player_id}

func _can_drop_data(_at_position: Vector2,data: Variant) -> bool:
	return data is Dictionary and data.has("lineup_player") and validate_action.is_valid() and bool(validate_action.call(int(data["lineup_player"]),player_id))

func _drop_data(_at_position: Vector2,data: Variant) -> void:
	if _can_drop_data(_at_position,data):
		# Defer the rebuild so the viewport can finish drag-end notification.
		swap_action.call_deferred(int(data["lineup_player"]),player_id)
