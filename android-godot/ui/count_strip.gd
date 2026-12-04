extends Control
var balls: int = 0
var strikes: int = 0
var outs: int = 0
var bases: Array[int] = [-1,-1,-1]

func _ready() -> void:
	custom_minimum_size = Vector2(0, 52)
	mouse_filter = Control.MOUSE_FILTER_IGNORE

func set_state(b: int,s: int,o: int,runners: Array[int]) -> void:
	balls = b
	strikes = s
	outs = o
	bases.assign(runners)
	queue_redraw()

func _draw() -> void:
	var font := get_theme_default_font()
	var x := 14.0
	for spec in [["B",balls,3,Color("#7bdbb0")],["S",strikes,2,Color("#f0c86e")],["O",outs,2,Color("#f17982")]]:
		draw_string(font,Vector2(x,32),str(spec[0]),HORIZONTAL_ALIGNMENT_LEFT,-1,22,Color("#c2d2de"))
		x += 29
		for j in range(int(spec[2])):
			draw_circle(Vector2(x,25),9.2,spec[3] if j < int(spec[1]) else Color("#314b60"))
			x += 25
		x += 12
	var anchor := Vector2(size.x-58,29)
	for i in range(3):
		var c: Vector2 = anchor + [Vector2(23,0),Vector2(0,-18),Vector2(-23,0)][i]
		var points := PackedVector2Array([c+Vector2(0,-11),c+Vector2(11,0),c+Vector2(0,11),c+Vector2(-11,0)])
		draw_colored_polygon(points,Color("#f4cc75") if bases[i] != -1 else Color("#344c61"))
		var border := points.duplicate()
		border.append(points[0])
		draw_polyline(border,Color("#a2bacb"),1.3,true)
