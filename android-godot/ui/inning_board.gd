extends Control
const Style = preload("res://ui/broadcast_style.gd")
const Clubs = preload("res://engine/clubs.gd")
var cells: Array = []
var heading: Array[String] = []
var team_colors: Array[Color] = []

func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	custom_minimum_size.y = 132

func update_state(state) -> void:
	var length := maxi(int(state.scheduled_innings),int(state.inning))
	heading.clear()
	for i in range(length):
		heading.append(str(i+1))
	heading.append_array(["R","H","E"])
	cells.clear()
	team_colors.clear()
	for side in range(2):
		var row: Array[String] = [str(Clubs.display_row(state.clubs[side])[1])]
		team_colors.append(Clubs.kit(state.clubs[side],side==1)["cap"])
		for i in range(length):
			if i >= state.inning:
				row.append("—")
			elif side == 1 and i == state.inning-1 and state.half == 0:
				row.append("X" if state.finished else "—")
			else:
				row.append(str(state.line_score[side][i]))
		row.append_array([str(state.scores[side]),str(state.hits[side]),str(state.errors[side])])
		cells.append(row)
	queue_redraw()

func word(value: String, center: Vector2, px: int, tint: Color) -> void:
	var font := Style.font()
	var w := font.get_string_size(value,HORIZONTAL_ALIGNMENT_LEFT,-1,px).x
	draw_string(font,center+Vector2(-w*0.5,(font.get_ascent(px)-font.get_descent(px))*0.5),value,HORIZONTAL_ALIGNMENT_LEFT,-1,px,tint)

func _draw() -> void:
	if cells.size()!=2 or heading.is_empty() or size.x<2:
		return
	var row_h := size.y/3.0
	var team_w := 76.0
	var col_w := (size.x-team_w)/float(heading.size())
	var px := clampi(int(col_w*0.72),12,24)
	draw_rect(Rect2(Vector2.ZERO,size),Color("#06172c"))
	draw_rect(Rect2(0,0,size.x,row_h),Color("#164b82"))
	for i in range(heading.size()):
		var x := team_w+float(i)*col_w
		if i>=heading.size()-3:
			draw_rect(Rect2(x,row_h,col_w,row_h*2.0),Color("#103f6c"))
		word(heading[i],Vector2(x+col_w*0.5,row_h*0.5),px,Color("#bdeaff"))
		draw_line(Vector2(x,0),Vector2(x,size.y),Color("#365477"),1.0)
		for side in range(2):
			word(str(cells[side][i+1]),Vector2(x+col_w*0.5,row_h*(1.5+side)),px,Style.YELLOW if i==heading.size()-3 else Color.WHITE)
	for side in range(2):
		var y := row_h*float(side+1)
		draw_rect(Rect2(0,y,team_w,row_h),team_colors[side].darkened(0.25))
		var label := str(cells[side][0])
		var label_width := Style.font().get_string_size(label,HORIZONTAL_ALIGNMENT_LEFT,-1,22).x
		var label_px := clampi(int(22.0*(team_w-8.0)/maxf(label_width,1.0)),10,22)
		word(label,Vector2(team_w*0.5,y+row_h*0.5),label_px,Color.WHITE)
		draw_line(Vector2(0,y),Vector2(size.x,y),Color("#557b9c"),1.0)
	draw_rect(Rect2(Vector2.ZERO,size),Color("#9ddcff"),false,2.0)
