extends Control
## Six collision-free pill positions; arrow angles come from the engine spin.
const Sim = preload("res://engine/ball_sim.gd")
const Style = preload("res://ui/broadcast_style.gd")
const NAMES := {"FAST":"ストレート","SLIDER":"スライダー","FORK":"フォーク","CURVE":"カーブ","CHANGE":"チェンジ","CUTTER":"カット","SINKER":"シンカー","SHOOT":"シュート","SPLIT":"スプリット","VSLIDER":"縦スライダー","SLOWCURVE":"スローカーブ","KNUCKLE":"ナックル","TWOSEAM":"ツーシーム","SWEEPER":"スイーパー","KNUCKLECURVE":"ナックルカーブ","SLURVE":"スラーブ","POWERCURVE":"パワーカーブ","SCREW":"スクリュー","ONESEAM":"ワンシーム","PALM":"パーム","SLOWBALL":"スローボール"}
const SLOTS := {"FAST":Vector2(256,39),"CUTTER":Vector2(426,181),"SLIDER":Vector2(96,181),"CURVE":Vector2(426,283),"FORK":Vector2(256,368),"CHANGE":Vector2(96,283)}
const CENTER := Vector2(256,218)
var keys: Array[Button] = []
var ids: Array[String] = []
var compact := false
var compact_cues: Dictionary = {}
var interactive: bool = true
var selected: int = 0
var available: Array[String] = []
var lefty: bool = false
signal chosen(index: int)

func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	custom_minimum_size = Vector2(522,408)
	var group := ButtonGroup.new()
	for key in Sim.PITCHES.keys():
		var id := str(key)
		ids.append(id)
		var b := Button.new()
		b.text = NAMES[id]
		b.toggle_mode = true
		b.button_group = group
		b.add_theme_font_size_override("font_size", 25)
		Style.button(b, true)
		add_child(b)
		b.position = SLOTS.get(id,Vector2.ZERO) - Vector2(91,36)
		b.size = Vector2(182,72)
		keys.append(b)
		b.pressed.connect(pick.bind(keys.size() - 1))
	update_state(0, true, false)

func set_compact(value: bool) -> void:
	compact = value
	custom_minimum_size = Vector2.ZERO if compact else Vector2(522,408)
	update_state(selected,interactive)

func compact_dimensions() -> Vector2:
	var count := 0
	for key in keys:
		if key.visible:
			count += 1
	return Vector2(450.0,66.0*maxi(1,ceili(float(count)/3.0))-4.0)

func set_repertoire(repertoire: Array[String],throws_left: bool = false) -> void:
	available = repertoire.duplicate()
	lefty = throws_left
	update_state(selected,interactive)

func pick(index: int) -> void:
	if index<0 or index>=ids.size() or not interactive or not keys[index].visible or keys[index].disabled:
		return
	chosen.emit(index)

func update_state(index: int, can_choose: bool, show_selection: bool = true) -> void:
	selected = index
	interactive = can_choose
	for i in range(keys.size()):
		var permitted := ids[i] in SLOTS if available.is_empty() else ids[i] in available
		keys[i].disabled = not can_choose or not permitted
		keys[i].visible = permitted
		keys[i].modulate = Color.WHITE
		keys[i].mouse_filter = Control.MOUSE_FILTER_STOP if can_choose and permitted else Control.MOUSE_FILTER_IGNORE
		keys[i].set_pressed_no_signal(show_selection and i == index)
		if not show_selection:
			keys[i].add_theme_stylebox_override("disabled", Style.gloss("blue",keys[i].size))
			keys[i].add_theme_color_override("font_disabled_color",Color.WHITE)
		else:
			keys[i].add_theme_stylebox_override("disabled",Style.gloss("active" if i == index else "blue",keys[i].size))
			keys[i].add_theme_color_override("font_disabled_color",Style.NAVY if i == index else Color.WHITE)
	var expanded := false
	for id in available:
		if not SLOTS.has(id):
			expanded = true
	var visible_index := 0
	for i in range(keys.size()):
		if not keys[i].visible:
			continue
		if compact:
			var base_name: String = NAMES[ids[i]]
			var cue := str(compact_cues.get(ids[i],""))
			keys[i].text = base_name+("\n"+cue if not cue.is_empty() else "")
			var px := clampi(floori(134.0/maxf(1.0,float(base_name.length()))),16,19 if not cue.is_empty() else 23)
			keys[i].add_theme_font_size_override("font_size",px)
			keys[i].autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
			keys[i].text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
			keys[i].tooltip_text = base_name+(" / "+cue if not cue.is_empty() else "")
			keys[i].position = Vector2(float(visible_index%3)*152.0,float(floori(float(visible_index)/3.0))*66.0)
			keys[i].size = Vector2(146,62)
		elif expanded:
			keys[i].text = NAMES[ids[i]]
			keys[i].position = Vector2(8+float(visible_index%3)*170,8+float(floori(float(visible_index)/3.0))*55)
			keys[i].size = Vector2(162,51)
			keys[i].add_theme_font_size_override("font_size",18)
		else:
			keys[i].text = NAMES[ids[i]]
			keys[i].position = SLOTS.get(ids[i],Vector2.ZERO)-Vector2(91,36)
			keys[i].size = Vector2(182,72)
			keys[i].add_theme_font_size_override("font_size",25)
		visible_index+=1
	queue_redraw()

func _draw() -> void:
	if compact:
		return
	for id in available:
		if not SLOTS.has(id):
			return
	# White baseball and seams, no enclosing panel.
	draw_circle(CENTER + Vector2(0,3), 39, Color("#09243e88"), true, -1, true)
	draw_circle(CENTER,38,Color("#1c7fe0"),true,-1,true)
	draw_circle(CENTER,34,Color("#fff9ee"),true,-1,true)
	draw_arc(CENTER+Vector2(-24,0),28,-1.02,1.02,24,Color("#d05c62"),3,true)
	draw_arc(CENTER+Vector2(24,0),28,PI-1.02,PI+1.02,24,Color("#d05c62"),3,true)
	for id in ids:
		if not SLOTS.has(id):
			continue
		var radial: Vector2 = (SLOTS[id] - CENTER).normalized()
		var origin := CENTER + radial * 70.0
		var spin: Vector3 = Sim.PITCHES[id]["spin"]
		if not available.is_empty() and not id in available:
			continue
		var axis := Vector2.UP if id == "FAST" else Vector2(-spin.y if lefty else spin.y,-spin.x).normalized()
		var across := axis.orthogonal()
		var tint := Color("#9fe2ff") if interactive and ids[selected] == id else Color("#368de0")
		var points := PackedVector2Array([origin-axis*21-across*10,origin+axis*2-across*10,origin+axis*2-across*18,origin+axis*24,origin+axis*2+across*18,origin+axis*2+across*10,origin-axis*21+across*10])
		draw_colored_polygon(points,tint)
		var edge := points.duplicate()
		edge.append(points[0])
		draw_polyline(edge, Color("#cbeaff"),1.3,true)
