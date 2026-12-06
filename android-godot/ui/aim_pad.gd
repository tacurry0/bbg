extends Control
const Controls = preload("res://engine/control_settings.gd")
signal aim_changed(aim: Vector2)
var aim := Controls.AIM_CENTER
var finger: int = -1
var mouse_drag: bool = false
var input_enabled: bool = true
var observed: Vector2 = Vector2.ZERO
var show_observed: bool = false
var pitching: bool = false

func set_aim(value: Vector2) -> void:
	aim = value
	queue_redraw()

func cancel_input() -> void:
	finger = -1
	mouse_drag = false

func input_active() -> bool:
	return finger>=0 or mouse_drag

func set_input_enabled(value: bool) -> void:
	input_enabled = value
	if not value:
		cancel_input()

func set_pitching(value: bool) -> void:
	pitching = value
	queue_redraw()

func set_observed(value: Vector2, visible_now: bool) -> void:
	observed = value
	show_observed = visible_now
	queue_redraw()

func grid_rect() -> Rect2:
	var available := size - Vector2(36, 30)
	var width := minf(available.x, available.y * 1.18)
	return Rect2(Vector2((size.x-width)*0.5,15),Vector2(width,available.y))

func plot(value: Vector2, grid: Rect2) -> Vector2:
	var uv := (value-Controls.AIM_MIN)/(Controls.AIM_MAX-Controls.AIM_MIN)
	return grid.position + Vector2(uv.x if pitching else 1.0-uv.x,1.0-uv.y) * grid.size

func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_STOP
	custom_minimum_size = Vector2(0.0, 144.0)
	queue_redraw()

func _draw() -> void:
	var rect := Rect2(Vector2(8.0, 8.0), size - Vector2(16.0, 16.0))
	draw_style_box(_panel(), rect)
	var grid := grid_rect()
	for i in range(1, 3):
		var fraction := float(i) / 3.0
		draw_line(Vector2(grid.position.x + grid.size.x * fraction, grid.position.y), Vector2(grid.position.x + grid.size.x * fraction, grid.end.y), Color("#52717c"), 1.0)
		draw_line(Vector2(grid.position.x, grid.position.y + grid.size.y * fraction), Vector2(grid.end.x, grid.position.y + grid.size.y * fraction), Color("#52717c"), 1.0)
	var p := plot(aim, grid)
	var zone_min := plot(Vector2(0.216, 1.38), grid)
	var zone_max := plot(Vector2(-0.216, 0.50), grid)
	var zone := Rect2(Vector2(minf(zone_min.x,zone_max.x),zone_min.y),Vector2(absf(zone_max.x-zone_min.x),zone_max.y-zone_min.y))
	draw_rect(zone, Color(0.50,0.75,0.85,0.10))
	draw_rect(zone, Color("#79bad0"), false, 2.0)
	if show_observed and observed==Controls.clamp_aim(observed):
		draw_circle(plot(observed, grid), 13.0, Color(0.96, 1.0, 0.92, 0.20))
		draw_circle(plot(observed, grid), 6.0, Color.WHITE)
	draw_arc(p, 26.0, 0.0, TAU, 40, Color("#b8ff83"), 3.0, true)
	draw_line(p - Vector2(30.0, 0.0), p + Vector2(30.0, 0.0), Color("#b8ff83"), 2.0)
	draw_line(p - Vector2(0.0, 30.0), p + Vector2(0.0, 30.0), Color("#b8ff83"), 2.0)

func _panel() -> StyleBoxFlat:
	var style := StyleBoxFlat.new()
	style.bg_color = Color("#0b1f32")
	style.set_corner_radius_all(16)
	style.set_border_width_all(1)
	style.border_color = Color("#3b6273")
	return style

func update_aim(p: Vector2) -> void:
	var grid := grid_rect()
	if grid.size.x <= 0.0 or grid.size.y <= 0.0:
		return
	var uv := (p - grid.position) / grid.size
	var axis := clampf(uv.x, 0.0, 1.0)
	aim = Vector2(lerpf(Controls.AIM_MIN.x,Controls.AIM_MAX.x,axis if pitching else 1.0-axis),lerpf(Controls.AIM_MAX.y,Controls.AIM_MIN.y,clampf(uv.y,0,1)))
	aim_changed.emit(aim)
	queue_redraw()

func _gui_input(event: InputEvent) -> void:
	if not input_enabled:
		accept_event()
		return
	if event is InputEventScreenTouch:
		if event.canceled:
			if finger == event.index:
				finger = -1
			return
		if event.pressed and finger == -1 and not mouse_drag:
			finger = event.index
			update_aim(event.position)
			accept_event()
		elif not event.pressed and finger == event.index:
			finger = -1
			accept_event()
	elif event is InputEventScreenDrag and event.index == finger:
		update_aim(event.position)
		accept_event()
	elif event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT and finger == -1 and event.device != InputEvent.DEVICE_ID_EMULATION:
		mouse_drag = event.pressed
		if mouse_drag:
			update_aim(event.position)
		accept_event()
	elif event is InputEventMouseMotion and mouse_drag and finger == -1 and event.device != InputEvent.DEVICE_ID_EMULATION:
		update_aim(event.position)
		accept_event()
