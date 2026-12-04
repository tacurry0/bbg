extends Control
var balls: int = 0
var strikes: int = 0
var outs: int = 0
var bases: Array[int] = [-1,-1,-1]

func _ready() -> void:
	custom_minimum_size = Vector2(0,96)
	mouse_filter = Control.MOUSE_FILTER_IGNORE

func set_state(b: int,s: int,o: int,runners: Array[int]) -> void:
	balls = b
	strikes = s
	outs = o
	bases.assign(runners)
	queue_redraw()

func _draw() -> void:
	var font := get_theme_default_font()
	for i in range(3):
		var spec: Array = [["B",balls,3,Color("#8dff42")],["S",strikes,2,Color("#ffde28")],["O",outs,2,Color("#ff4a51")]][i]
		var y := 17.0 + i*30.0
		draw_string(font,Vector2(7,y+8),str(spec[0]),HORIZONTAL_ALIGNMENT_LEFT,-1,21,Color.WHITE)
		for j in range(int(spec[2])):
			var c := Vector2(39+j*27,y)
			draw_circle(c,10,Color("#324e67"),true,-1,true)
			draw_circle(c,8,spec[3] if j < int(spec[1]) else Color("#182c41"),true,-1,true)
	var anchor := Vector2(size.x-52,49)
	for i in range(3):
		var c: Vector2 = anchor + [Vector2(24,0),Vector2(0,-24),Vector2(-24,0)][i]
		var points := PackedVector2Array([c+Vector2(0,-15),c+Vector2(15,0),c+Vector2(0,15),c+Vector2(-15,0)])
		draw_colored_polygon(points,Color("#ff4854") if bases[i] != -1 else Color("#f2f7ff"))
		var border := points.duplicate()
		border.append(points[0])
		draw_polyline(border,Color("#80b5ed"),2,true)
