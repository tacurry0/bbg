extends Control
## Native port of the original game-hud.js score cube geometry (156 x 120).
const Style = preload("res://ui/broadcast_style.gd")
var compact := false
var web_normal := false
var user_side := 0
var balls: int = 0
var strikes: int = 0
var outs: int = 0
var bases: Array[int] = [-1,-1,-1]
var inning: int = 1
var half: int = 0
var scores: Array[int] = [0,0]
var marks: Array[String] = ["F","N"]
var colors: Array[Color] = [Color("#bd3e56"),Color("#2765a6")]

func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE

func set_state(b: int,s: int,o: int,runners: Array[int]) -> void:
	balls = b
	strikes = s
	outs = o
	bases.assign(runners)
	queue_redraw()

func set_game(n: int,h: int,runs: Array[int],team_marks: Array[String],team_colors: Array[Color]) -> void:
	inning = n
	half = h
	scores.assign(runs)
	marks.assign(team_marks)
	colors.assign(team_colors)
	queue_redraw()

func polygon(vertices: Array, color: Color, edge: Color = Color("#e8f6ff"), width: float = 1.1) -> void:
	var points := PackedVector2Array()
	for p in vertices:
		points.append(Vector2(p[0],p[1]))
	draw_colored_polygon(points,color)
	points.append(points[0])
	if width > 0.0:
		draw_polyline(points,edge,width,true)

func word(value: String, center: Vector2, font_size: int, tint: Color = Color.WHITE) -> void:
	var font := Style.font()
	var w := font.get_string_size(value,HORIZONTAL_ALIGNMENT_LEFT,-1,font_size).x
	draw_string(font,center+Vector2(-w/2.0,font.get_ascent(font_size)*0.45),value,HORIZONTAL_ALIGNMENT_LEFT,-1,font_size,tint)

func compact_mark_color(tint: Color) -> Color:
	# Keep even pure white below the readable contrast threshold.
	return tint.darkened(0.68) if tint.get_luminance()>0.38 else tint

func draw_compact_mark(value: String,center: Vector2,tint: Color) -> void:
	var font := Style.font()
	var px := 18
	while px>12 and font.get_string_size(value,HORIZONTAL_ALIGNMENT_LEFT,-1,px).x>64.0:
		px -= 1
	var shown := value
	while shown.length()>1 and font.get_string_size(shown,HORIZONTAL_ALIGNMENT_LEFT,-1,px).x>64.0:
		shown = shown.substr(0,shown.length()-1)
	word(shown,center,px,compact_mark_color(tint))

func draw_compact() -> void:
	draw_set_transform(Vector2.ZERO,0,Vector2(size.x/304.0,size.y/112.0))
	draw_style_box(Style.box(Color("#0d2038ee"),Color("#86acc8"),11,0),Rect2(0,0,304,112))
	word("%d回%s" % [inning,"表" if half==0 else "裏"],Vector2(77,18),20)
	draw_line(Vector2(150,9),Vector2(150,103),Color("#49637b"),1.0,true)
	for k in range(2):
		var y := 49.0+34.0*float(k)
		# Attack indicator and YOU marker are separate from the team color.
		if k==half:
			draw_rect(Rect2(3,y-14,4,28),Style.YELLOW)
		draw_rect(Rect2(10,y-13,69,26),Color("#f1f7fc"))
		draw_compact_mark(marks[k],Vector2(44,y),colors[k])
		word("自" if k==user_side else "相",Vector2(89,y),12,Style.LIGHT)
		word(str(scores[k]),Vector2(122,y),30 if scores[k]<100 else 23,Style.YELLOW if scores[k]>scores[1-k] else Color.WHITE)
	var bags: Array[Vector2] = [Vector2(282,23),Vector2(264,10),Vector2(246,23)]
	for k in range(3):
		var p := bags[k]
		var vertices: Array = [[p.x,p.y-8],[p.x+8,p.y],[p.x,p.y+8],[p.x-8,p.y]]
		polygon(vertices,Color("#ffcf52") if bases[k]!=-1 else Color("#394b57"),Color("#d6e8f5"),1.0)
	word("走者",Vector2(183,18),15,Style.LIGHT)
	var spec: Array = [["B",balls,3,Color("#72ed8d")],["S",strikes,2,Color("#ffdf55")],["O",outs,3,Color("#ff6666")]]
	for row in range(3):
		var y := 45.0+25.0*float(row)
		word(str(spec[row][0]),Vector2(171,y),19)
		for k in range(int(spec[row][2])):
			var center := Vector2(205+25.0*float(k),y)
			draw_circle(center,8.0,spec[row][3] if k<int(spec[row][1]) else Color("#3e5266"),true,-1,true)
			draw_arc(center,8.0,0.0,TAU,24,Color("#9bb4c9"),1.0,true)
	draw_set_transform(Vector2.ZERO)

func _draw() -> void:
	if size.x < 1.0 or size.y < 1.0:
		return
	if compact:
		draw_compact()
		return
	draw_set_transform(Vector2.ZERO,0,Vector2(size.x/156.0,size.y/120.0))
	polygon([[3,29],[74,7],[153,29],[153,100],[88,120],[3,100]],Color("#00122688"),Color.TRANSPARENT,0)
	polygon([[3,25],[74,3],[153,25],[88,46]],Color("#101c2c"))
	polygon([[3,25],[88,46],[88,117],[3,96]],Color("#142e53"))
	draw_line(Vector2(3,60),Vector2(88,81),Color("#7897b7"),0.8,true)
	for k in range(2):
		var y := float(k)*35.0
		polygon([[6,29+y],[35,36+y],[35,67+y],[6,60+y]],Color("#f5f8fc"),Color("#d1e6fc"),0.55)
		if web_normal:
			var px := 18
			var font := Style.font()
			while px>8 and font.get_string_size(marks[k],HORIZONTAL_ALIGNMENT_LEFT,-1,px).x>26.0:
				px -= 1
			word(marks[k],Vector2(20,47+y),px,compact_mark_color(colors[k]))
			if k==half:
				draw_line(Vector2(4,34+y),Vector2(4,57+y),Style.YELLOW,2.0,true)
			word("自" if k==user_side else "相",Vector2(43,50+y),8,Style.LIGHT)
		else:
			word(marks[k],Vector2(20,47+y),18,colors[k])
		word(str(scores[k]),Vector2(62,56+y),21 if scores[k]>=10 else 25,Style.YELLOW if scores[k]>scores[1-k] else Color.WHITE)
	polygon([[88,46],[153,25],[153,96],[88,117]],Color("#080f1c"))
	var bags: Array = [[[136,25],[145,22],[153,25],[145,28]],[[64,5],[74,2],[86,5],[76,9]],[[10,25],[21,22],[33,25],[22,29]]]
	for k in range(3):
		polygon(bags[k],Color("#ff4d54") if bases[k] != -1 else Color.WHITE,Color("#c6d6e8"),0.7)
	word("%d%s" % [inning,"表" if half == 0 else "裏"],Vector2(80,25),20)
	var spec: Array = [["B",balls,3,Color("#8bff2c")],["S",strikes,2,Color("#ffe12b")],["O",outs,3,Color("#ff392c")]]
	for row in range(3):
		var y := 56.0+float(row)*19.0
		word(str(spec[row][0]),Vector2(99,y+5),13)
		for k in range(int(spec[row][2])):
			var c := Vector2(112+float(k)*13,y-3-float(k)*4.0)
			var lit := k < int(spec[row][1])
			var tint: Color = spec[row][3] if lit else Color("#394b57")
			var pts := PackedVector2Array()
			for n in range(24):
				var angle := TAU*float(n)/24
				pts.append(c+Vector2(cos(angle)*5.0,sin(angle)*6.5-cos(angle)*1.3))
			draw_colored_polygon(pts,tint)
			pts.append(pts[0])
			draw_polyline(pts,Color("#71818f"),0.55,true)
			if lit:
				draw_circle(c+Vector2(-1.1,-2.2),2.0,tint.lightened(0.65),true,-1,true)
	draw_set_transform(Vector2.ZERO)
