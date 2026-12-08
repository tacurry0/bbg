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
# Real Web v323 at 720x1472: deck 528x464, pills 192x76.
# Web CSS geometry is authored at 2x (720px comparison canvas).
const NORMAL_RING_SIZE := Vector2(528,464)
const NORMAL_PILL_SIZE := Vector2(192,76)
const NORMAL_RING_MAX_PITCHES := 8
var normal_ring_size := Vector2(528,408)
var normal_ring_center := Vector2(264,220)
var ring_source_fallback := false
var ring_layout_key := ""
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
	return compact and normal_directional and not available.is_empty() and available.size()<=NORMAL_RING_MAX_PITCHES

# Stable assignment depends on repertoire and true directions, not selection.
# The central compass displays the exact selected break, while the outer
# pills are allowed to occupy a nearby free sector to avoid collisions.
# Source: Web v323 app.js renderPitchDirections() lines 5371-5505.
# Work in CSS units, then scale the resulting geometry 2x for native.
func clamp_ring_drift(point: Vector2,center: Vector2,theta: float) -> Vector2:
	var delta := point-center
	var distance := delta.length()
	if distance<=0.000001:
		return point
	var drift := angle_difference(theta,delta.angle())
	if absf(drift)>0.61:
		return center+Vector2.from_angle(theta+signf(drift)*0.61)*distance
	return point

func clears_pills(point: Vector2,id: String,pills: Dictionary,gap: float) -> bool:
	for other_id in pills:
		if str(other_id)==id:
			continue
		var other := Vector2(pills[other_id])
		if absf(other.x-point.x)<96.0+gap and absf(other.y-point.y)<38.0+gap:
			return false
	return true

func repair_pill(id: String,center: Vector2,height: float,theta: float,pills: Dictionary,min_drift: float,max_drift: float,gap: float,flip_penalty: float) -> Dictionary:
	var best := Vector2.ZERO
	var cost := INF
	var drift := min_drift
	while drift<=max_drift:
		for radius in range(70,101,4):
			var point := center+Vector2.from_angle(theta+drift)*float(radius)
			if point.x<48.0 or point.x>216.0 or point.y<19.0 or point.y>height-19.0:
				continue
			if not clears_pills(point,id,pills,gap):
				continue
			var candidate_cost := absf(wrapf(drift,-PI,PI))*57.3+absf(float(radius)-80.0)*0.5
			if signf(sin(theta+drift))!=signf(sin(theta)):
				candidate_cost += flip_penalty
			if candidate_cost<cost:
				best = point
				cost = candidate_cost
		drift += 0.035
	return {"point":best,"cost":cost}

func source_ring_layout(height: float) -> Dictionary:
	var center := Vector2(132.0,height*0.5+8.0)
	var roster: Array[String] = available.duplicate()
	var angles: Dictionary = {}
	var arrows: Dictionary = {}
	for id in roster:
		var theta := float(compact_angles.get(id,-PI*0.5 if id=="FAST" else PI*0.5))
		angles[id] = theta
		arrows[id] = center+Vector2.from_angle(theta)*41.0
	for iteration in range(240):
		var moved := false
		for i in range(roster.size()):
			for j in range(i+1,roster.size()):
				var a := Vector2(arrows[roster[i]])
				var b := Vector2(arrows[roster[j]])
				var delta := b-a
				var distance := delta.length()
				if distance<29.0:
					if distance<0.01:
						delta = Vector2.DOWN
						distance = 1.0
					var push := delta/distance*(29.0-distance)*0.5
					arrows[roster[i]] = a-push
					arrows[roster[j]] = b+push
					moved = true
		for id in roster:
			var delta := Vector2(arrows[id])-center
			var distance := delta.length()
			if distance<=0.000001:
				distance = 1.0
			var point := center+delta/distance*clampf(distance,35.0,62.0)
			point = point.clamp(Vector2(14,14),Vector2(250,height-14.0))
			arrows[id] = clamp_ring_drift(point,center,float(angles[id]))
		if not moved:
			break
	var pills: Dictionary = {}
	for id in roster:
		var delta := Vector2(arrows[id])-center
		pills[id] = center+delta.normalized()*80.0
	for iteration in range(300):
		var moved := false
		for i in range(roster.size()):
			for j in range(i+1,roster.size()):
				var a := Vector2(pills[roster[i]])
				var b := Vector2(pills[roster[j]])
				var delta := b-a
				var distance := delta.length()
				if distance<0.01:
					delta = Vector2.DOWN
					distance = 1.0
				var direction := delta/distance
				var need := 114.0*absf(direction.x)+56.0*absf(direction.y)
				if distance<need:
					var push := direction*(need-distance)*0.5
					pills[roster[i]] = a-push
					pills[roster[j]] = b+push
					moved = true
		for id in roster:
			var point := Vector2(pills[id]).clamp(Vector2(48,19),Vector2(216,height-19.0))
			var delta := point-center
			var distance := delta.length()
			if distance>0.000001 and distance<76.0:
				point = center+delta/distance*76.0
			elif distance>100.0:
				point = center+delta/distance*100.0
			pills[id] = clamp_ring_drift(point,center,float(angles[id]))
		if not moved:
			break
	for id in roster:
		if clears_pills(Vector2(pills[id]),id,pills,1.0):
			continue
		var result := repair_pill(id,center,height,float(angles[id]),pills,-0.61,0.611,7.0,0.0)
		if float(result["cost"])==INF:
			result = repair_pill(id,center,height,float(angles[id]),pills,-0.61,0.611,1.0,0.0)
		if float(result["cost"])==INF:
			result = repair_pill(id,center,height,float(angles[id]),pills,-PI,PI,1.0,25.0)
		if float(result["cost"])<INF:
			pills[id] = Vector2(result["point"])
	var worst := INF
	for i in range(roster.size()):
		for j in range(i+1,roster.size()):
			var delta := Vector2(pills[roster[j]])-Vector2(pills[roster[i]])
			worst = minf(worst,maxf(absf(delta.x)-96.0,absf(delta.y)-38.0))
	return {"height":height,"center":center,"arrows":arrows,"pills":pills,"worst":worst}

func source_layout_safe(layout: Dictionary) -> bool:
	var center := Vector2(layout["center"])
	var height := float(layout["height"])
	var pills: Dictionary = layout["pills"]
	if float(layout["worst"])<0.0:
		return false
	var frame := Rect2(0,0,264,height)
	var ball := Rect2(center-Vector2(19,19),Vector2(38,38))
	for id in pills:
		var bounds := Rect2(Vector2(pills[id])-Vector2(48,19),Vector2(96,38))
		if not frame.grow(0.01).encloses(bounds) or bounds.intersects(ball):
			return false
	return true

func compute_ring_positions() -> Dictionary:
	if available.size()==4 and ["FAST","SLIDER","CURVE","CHANGE"].all(func(id: String): return available.has(id)):
		normal_ring_size = NORMAL_RING_SIZE
		normal_ring_center = Vector2(264,248)
		ring_source_fallback = false
		ring_arrows.clear()
		var web_positions := {
			"FAST":Vector2(272,81),
			"SLIDER":Vector2(96,248),
			"CURVE":Vector2(429,333),
			"CHANGE":Vector2(227,425)
		}
		var exact: Dictionary = {}
		for id in available:
			var theta := float(compact_angles.get(id,-PI*0.5 if id=="FAST" else PI*0.5))
			ring_arrows[id] = normal_ring_center+Vector2.from_angle(theta)*82.0
			exact[id] = web_positions[id]
		return exact
	var layout := source_ring_layout(204.0)
	if float(layout["worst"])<2.0 or not source_layout_safe(layout):
		layout = source_ring_layout(232.0)
	ring_source_fallback = not source_layout_safe(layout)
	normal_ring_size = Vector2(528,float(layout["height"])*2.0)
	normal_ring_center = Vector2(layout["center"])*2.0
	ring_arrows.clear()
	var result: Dictionary = {}
	var source_arrows: Dictionary = layout["arrows"]
	var source_pills: Dictionary = layout["pills"]
	for id in available:
		ring_arrows[id] = Vector2(source_arrows[id])*2.0
		result[id] = Vector2(source_pills[id])*2.0
	if ring_source_fallback:
		# Native safety repair: every pill remains fully reachable, even for
		# atypical 8-pitch repertoires that cannot fit the source relaxation.
		var free_slots: Array[Vector2] = [Vector2(96,40),Vector2(432,40),Vector2(96,140),Vector2(432,140),Vector2(96,340),Vector2(432,340),Vector2(96,424),Vector2(432,424)]
		normal_ring_size = NORMAL_RING_SIZE
		normal_ring_center = Vector2(264,248)
		for id in available:
			var theta := float(compact_angles.get(id,-PI*0.5 if id=="FAST" else PI*0.5))
			var best := 0
			var cost := INF
			for i in range(free_slots.size()):
				var distance := absf(angle_difference(theta,(free_slots[i]-normal_ring_center).angle()))
				if distance<cost:
					best = i
					cost = distance
			result[id] = free_slots.pop_at(best)
			ring_arrows[id] = normal_ring_center+Vector2.from_angle(theta)*82.0
	return result

func compute_ring_arrows() -> Dictionary:
	return ring_arrows

func compact_dimensions() -> Vector2:
	if ring_active():
		return normal_ring_size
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
	var layout_key := str(available)+str(compact_angles) if ring_active() else ""
	if layout_key!=ring_layout_key:
		ring_layout_key = layout_key
		ring_positions = compute_ring_positions() if ring_active() else {}
		ring_arrows = compute_ring_arrows() if ring_active() else {}
	var visible_index := 0
	for i in range(keys.size()):
		if not keys[i].visible:
			continue
		if compact:
			var base_name: String = NAMES[ids[i]]
			var cue := str(compact_cues.get(ids[i],""))
			var ring := ring_positions.has(ids[i])
			keys[i].text = base_name if ring else base_name+("\n"+cue if not cue.is_empty() else "")
			var px := clampi(floori((174.0 if ring else 134.0)/maxf(1.0,float(base_name.length()))),16,25 if ring else (19 if not cue.is_empty() else 23))
			keys[i].add_theme_font_size_override("font_size",px)
			keys[i].autowrap_mode = TextServer.AUTOWRAP_OFF if ring else TextServer.AUTOWRAP_WORD_SMART
			keys[i].text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
			keys[i].tooltip_text = base_name+(" / "+cue if not cue.is_empty() else "")
			keys[i].position = Vector2(ring_positions[ids[i]])-NORMAL_PILL_SIZE*0.5 if ring else Vector2(float(visible_index%3)*152.0,float(floori(float(visible_index)/3.0))*66.0)
			keys[i].size = NORMAL_PILL_SIZE if ring else Vector2(146,62)
			# Resize can regenerate the disabled skin; keep opponent repertoire readable.
			if not show_selection:
				keys[i].add_theme_stylebox_override("disabled",Style.gloss("blue",keys[i].size))
				keys[i].add_theme_color_override("font_disabled_color",Color.WHITE)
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
	var center := normal_ring_center
	draw_circle(center+Vector2(0,4),38,Color("#09243eaa"),true,-1,true)
	draw_circle(center,36,Color("#65aee9"),true,-1,true)
	draw_circle(center,32,Color("#fff9ee"),true,-1,true)
	draw_arc(center+Vector2(-23,0),26,-1.02,1.02,24,Color("#d05c62"),3,true)
	draw_arc(center+Vector2(23,0),26,PI-1.02,PI+1.02,24,Color("#d05c62"),3,true)
	var font := Style.font()
	for id in ring_arrows:
		var origin := Vector2(ring_arrows[id])
		var direction := Vector2.UP if str(id)=="FAST" else (origin-center).normalized()
		var cross := direction.orthogonal()
		var arrow := PackedVector2Array([origin-direction*28-cross*14.56,origin+direction*1.12-cross*14.56,origin+direction*1.12-cross*26.88,origin+direction*26.88,origin+direction*1.12+cross*26.88,origin+direction*1.12+cross*14.56,origin-direction*28+cross*14.56])
		var chosen_now: bool = show_selected and selected>=0 and selected<ids.size() and ids[selected]==str(id)
		draw_colored_polygon(arrow,Color("#8cdcff") if chosen_now else Color("#267ed2"))
		arrow.append(arrow[0])
		draw_polyline(arrow,Color("#e4f7ff"),1.2,true)
		if str(id)!="FAST":
			var level := str(compact_levels.get(id,1))
			var width := font.get_string_size(level,HORIZONTAL_ALIGNMENT_LEFT,-1,24).x
			draw_string(font,origin+Vector2(-width*0.5,8),level,HORIZONTAL_ALIGNMENT_LEFT,-1,24,Color("#073663") if chosen_now else Color.WHITE)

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
