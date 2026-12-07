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
# Web-style ring on the normal match's free aiming side. Its pills occupy
# non-overlapping perimeter cells; the selected arrow retains its exact angle.
const NORMAL_RING_SIZE := Vector2(450,252)
const NORMAL_RING_CENTER := Vector2(225,126)
const NORMAL_RING_SLOTS: Array[Vector2] = [Vector2(225,32),Vector2(377,32),Vector2(377,126),Vector2(377,220),Vector2(225,220),Vector2(73,220),Vector2(73,126),Vector2(73,32)]
var compact_angles: Dictionary = {}
var compact_levels: Dictionary = {}
var normal_directional := false
var ring_positions: Dictionary = {}
var ring_arrows: Dictionary = {}
var show_selected := true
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
	update_state(selected,interactive,show_selected)

func set_normal_directional(value: bool) -> void:
	if normal_directional==value:
		return
	normal_directional = value
	update_state(selected,interactive,show_selected)

func ring_active() -> bool:
	return compact and normal_directional and not available.is_empty() and available.size()<=NORMAL_RING_SLOTS.size()

# Stable assignment depends on repertoire and true directions, not selection.
# The central compass displays the exact selected break, while the outer
# pills are allowed to occupy a nearby free sector to avoid collisions.
func compute_ring_positions() -> Dictionary:
	var result := {}
	var unused: Array[Vector2] = NORMAL_RING_SLOTS.duplicate()
	for id in ids:
		if not id in available:
			continue
		var theta := float(compact_angles.get(id,-PI*0.5 if id=="FAST" else PI*0.5))
		var best := 0
		var best_cost := INF
		for i in range(unused.size()):
			var angle := (unused[i]-NORMAL_RING_CENTER).angle()
			var cost := absf(angle_difference(angle,theta))
			if cost<best_cost:
				best = i
				best_cost = cost
		result[id] = unused.pop_at(best)
	return result

# Web v323 draws a marker for every available pitch. Start at the true
# break angle, spread crowded arrows within 35 degrees, retain the actual
# direction of each arrowhead, and never encode CPU selection in the deck.
func compute_ring_arrows() -> Dictionary:
	var result := {}
	for id in ids:
		if not ring_positions.has(id):
			continue
		var theta := float(compact_angles.get(id,-PI*0.5 if id=="FAST" else PI*0.5))
		var best := NORMAL_RING_CENTER+Vector2.from_angle(theta)*43.0
		var best_cost := INF
		for radius in [43.0,52.0,61.0]:
			for drift in [0.0,0.18,-0.18,0.35,-0.35,0.52,-0.52,0.61,-0.61]:
				var candidate := NORMAL_RING_CENTER+Vector2.from_angle(theta+float(drift))*float(radius)
				var cost := absf(float(drift))*35.0+absf(float(radius)-43.0)*0.4
				for other in result.values():
					var gap := candidate.distance_to(Vector2(other))
					cost += maxf(0.0,25.0-gap)*100.0
				if cost<best_cost:
					best_cost = cost
					best = candidate
		result[id] = best
	return result

func compact_dimensions() -> Vector2:
	if ring_active():
		return NORMAL_RING_SIZE
	var count := 0
	for key in keys:
		if key.visible:
			count += 1
	return Vector2(450.0,66.0*maxi(1,ceili(float(count)/3.0))-4.0)

func set_repertoire(repertoire: Array[String],throws_left: bool = false) -> void:
	available = repertoire.duplicate()
	lefty = throws_left
	update_state(selected,interactive,show_selected)

func pick(index: int) -> void:
	if index<0 or index>=ids.size() or not interactive or not keys[index].visible or keys[index].disabled:
		return
	chosen.emit(index)

func update_state(index: int, can_choose: bool, show_selection: bool = true) -> void:
	selected = index
	interactive = can_choose
	show_selected = show_selection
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
	ring_positions = compute_ring_positions() if ring_active() else {}
	ring_arrows = compute_ring_arrows() if ring_active() else {}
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
			keys[i].position = Vector2(ring_positions[ids[i]])-Vector2(73,31) if ring_positions.has(ids[i]) else Vector2(float(visible_index%3)*152.0,float(floori(float(visible_index)/3.0))*66.0)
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

func draw_normal_ring() -> void:
	var center := NORMAL_RING_CENTER
	draw_circle(center+Vector2(0,2),25,Color("#09243eaa"),true,-1,true)
	draw_circle(center,23,Color("#65aee9"),true,-1,true)
	draw_circle(center,20,Color("#fff9ee"),true,-1,true)
	draw_arc(center+Vector2(-14,0),16,-1.02,1.02,20,Color("#d05c62"),2,true)
	draw_arc(center+Vector2(14,0),16,PI-1.02,PI+1.02,20,Color("#d05c62"),2,true)
	var font := Style.font()
	for id in ring_arrows:
		var theta := float(compact_angles.get(id,-PI*0.5))
		var direction := Vector2.from_angle(theta)
		var origin := Vector2(ring_arrows[id])
		var cross := direction.orthogonal()
		var arrow := PackedVector2Array([origin-direction*11-cross*7,origin+direction*2-cross*7,origin+direction*2-cross*12,origin+direction*15,origin+direction*2+cross*12,origin+direction*2+cross*7,origin-direction*11+cross*7])
		var chosen_now: bool = show_selected and selected>=0 and selected<ids.size() and ids[selected]==str(id)
		draw_colored_polygon(arrow,Color("#8cdcff") if chosen_now else Color("#267ed2"))
		arrow.append(arrow[0])
		draw_polyline(arrow,Color("#e4f7ff"),1.2,true)
		var level := str(compact_levels.get(id,1))
		var width := font.get_string_size(level,HORIZONTAL_ALIGNMENT_LEFT,-1,13).x
		draw_string(font,origin+Vector2(-width*0.5,5),level,HORIZONTAL_ALIGNMENT_LEFT,-1,13,Color("#073663") if chosen_now else Color.WHITE)

func _draw() -> void:
	if compact:
		if ring_active():
			draw_normal_ring()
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
