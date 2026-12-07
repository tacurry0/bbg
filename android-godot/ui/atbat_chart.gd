extends Control
const Style = preload("res://ui/broadcast_style.gd")
const CONTINUES := ["BALL","STRIKE","FOUL"]
var rows: Array[Dictionary] = []
var normal_match := false

func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE

static func current_rows(state) -> Array[Dictionary]:
	var result: Array[Dictionary] = []
	if state.finished:
		return result
	var expected := int(state.pitches)
	for i in range(state.pitch_log.size()-1,-1,-1):
		var row: Dictionary = state.pitch_log[i]
		if int(row["number"])!=expected or int(row["side"])!=state.half or int(row["inning"])!=state.inning or int(row["batter"])!=state.lineup[state.half] or not row["event"] in CONTINUES:
			break
		result.push_front(row)
		expected -= 1
		if result.size()>=12:
			break
	return result

func update_state(state) -> void:
	rows = current_rows(state)
	queue_redraw()

func word(value: String, center: Vector2, px: int, tint: Color = Color.WHITE) -> void:
	var font := Style.font()
	var w := font.get_string_size(value,HORIZONTAL_ALIGNMENT_LEFT,-1,px).x
	draw_string(font,center+Vector2(-w*0.5,(font.get_ascent(px)-font.get_descent(px))*0.5),value,HORIZONTAL_ALIGNMENT_LEFT,-1,px,tint)

func _draw() -> void:
	if size.x<1 or size.y<1:
		return
	draw_set_transform(Vector2.ZERO,0,Vector2(size.x/156.0,size.y/164.0))
	draw_style_box(Style.gloss("card",Vector2(156,164)),Rect2(0,0,156,164))
	word("打席配球",Vector2(78,19),19,Style.LIGHT)
	var zone := Rect2(46,44,64,78)
	draw_rect(zone,Color("#101e33"))
	for i in [1,2]:
		var x := zone.position.x+zone.size.x*float(i)/3.0
		var y := zone.position.y+zone.size.y*float(i)/3.0
		draw_line(Vector2(x,zone.position.y),Vector2(x,zone.end.y),Color("#395678"),1.0)
		draw_line(Vector2(zone.position.x,y),Vector2(zone.end.x,y),Color("#395678"),1.0)
	draw_rect(zone,Color("#aacded"),false,1.5)
	for i in range(rows.size()):
		var row := rows[i]
		var p := Vector2(78.0+float(row["x"])/0.216*32.0,83.0-(float(row["y"])-0.94)/0.44*39.0)
		p.x = clampf(p.x,16,140)
		p.y = clampf(p.y,34,132)
		var tint := Color("#4dffaf") if row["event"]=="BALL" else (Color("#ffe34e") if row["event"]=="STRIKE" else Color("#ff9a65"))
		var radius := 7.0 if i==rows.size()-1 else 4.0
		draw_circle(p,radius,tint,not bool(row["projected"]),1.7,true)
		if normal_match and i==rows.size()-1:
			draw_arc(p,10.0,0.0,TAU,24,Color.WHITE,1.5,true)
	if normal_match and not rows.is_empty():
		var last: Dictionary = rows.back()
		var result_label := "ボール" if last["event"]=="BALL" else ("ストライク" if last["event"]=="STRIKE" else "ファウル")
		word("前球 "+result_label,Vector2(78,147),14,Style.LIGHT)
	else:
		word("記録 %d 球" % rows.size(),Vector2(78,147),17,Style.LIGHT)
	draw_set_transform(Vector2.ZERO)
