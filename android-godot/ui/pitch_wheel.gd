extends Control
## Six collision-free pill positions; arrow angles come from the engine spin.
const Sim = preload("res://engine/ball_sim.gd")
const Style = preload("res://ui/broadcast_style.gd")
const NAMES := {"FAST":"ストレート","SLIDER":"スライダー","FORK":"フォーク","CURVE":"カーブ","CHANGE":"チェンジ","CUTTER":"カット"}
const SLOTS := {"FAST":Vector2(170,27),"CUTTER":Vector2(251,82),"SLIDER":Vector2(251,220),"CURVE":Vector2(170,275),"FORK":Vector2(89,220),"CHANGE":Vector2(89,82)}
const CENTER := Vector2(170,151)
var keys: Array[Button] = []
var ids: Array[String] = []
var interactive: bool = true
var selected: int = 0
var available: Array[String] = []
var lefty: bool = false
signal chosen(index: int)

func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	custom_minimum_size = Vector2(340, 306)
	var group := ButtonGroup.new()
	for key in Sim.PITCHES.keys():
		var id := str(key)
		ids.append(id)
		var b := Button.new()
		b.text = NAMES[id]
		b.toggle_mode = true
		b.button_group = group
		b.add_theme_font_size_override("font_size", 19)
		Style.button(b, true)
		add_child(b)
		b.position = SLOTS[id] - Vector2(76,24)
		b.size = Vector2(152,48)
		keys.append(b)
		b.pressed.connect(pick.bind(keys.size() - 1))
	update_state(0, true, false)

func set_repertoire(repertoire: Array[String],throws_left: bool = false) -> void:
	available = repertoire.duplicate()
	lefty = throws_left
	update_state(selected,interactive)

func pick(index: int) -> void:
	if not interactive or (not available.is_empty() and not ids[index] in available):
		return
	chosen.emit(index)

func update_state(index: int, can_choose: bool, show_selection: bool = true) -> void:
	selected = index
	interactive = can_choose
	for i in range(keys.size()):
		var permitted := available.is_empty() or ids[i] in available
		keys[i].disabled = not can_choose or not permitted
		keys[i].modulate = Color.WHITE if permitted else Color(0.55,0.60,0.65,0.50)
		keys[i].mouse_filter = Control.MOUSE_FILTER_STOP if can_choose and permitted else Control.MOUSE_FILTER_IGNORE
		keys[i].set_pressed_no_signal(show_selection and i == index)
		if not show_selection:
			keys[i].add_theme_stylebox_override("disabled", Style.box(Color("#155fa9"), Style.LIGHT, 22, 3))
		else:
			keys[i].add_theme_stylebox_override("disabled", Style.box(Color("#16395c"), Color("#6385a3"), 22, 3))
	queue_redraw()

func _draw() -> void:
	# White baseball and seams, no enclosing panel.
	draw_circle(CENTER + Vector2(0,3), 25, Color("#09243e88"), true, -1, true)
	draw_circle(CENTER, 24, Color("#fff9ee"), true, -1, true)
	draw_arc(CENTER+Vector2(-15,0),18,-1.02,1.02,20,Color("#d05c62"),2.2,true)
	draw_arc(CENTER+Vector2(15,0),18,PI-1.02,PI+1.02,20,Color("#d05c62"),2.2,true)
	for id in ids:
		var radial: Vector2 = (SLOTS[id] - CENTER).normalized()
		var origin := CENTER + radial * 49.0
		var spin: Vector3 = Sim.PITCHES[id]["spin"]
		if not available.is_empty() and not id in available:
			continue
		var axis := Vector2.UP if id == "FAST" else Vector2(-spin.y if lefty else spin.y,-spin.x).normalized()
		var across := axis.orthogonal()
		var tint := Color("#9fe2ff") if interactive and ids[selected] == id else Color("#368de0")
		var points := PackedVector2Array([origin-axis*16-across*7,origin+axis*2-across*7,origin+axis*2-across*13,origin+axis*17,origin+axis*2+across*13,origin+axis*2+across*7,origin-axis*16+across*7])
		draw_colored_polygon(points,tint)
		var edge := points.duplicate()
		edge.append(points[0])
		draw_polyline(edge, Color("#cbeaff"),1.3,true)
