extends Control
const Style = preload("res://ui/broadcast_style.gd")
const Rosters = preload("res://engine/rosters.gd")
const POS := {"P":"投","C":"捕","1B":"一","2B":"二","3B":"三","SS":"遊","LF":"左","CF":"中","RF":"右","DH":"指","OF":"外","IF":"内"}
var compact := false
var web_normal := false
var profile: Dictionary = {}
var order: String = "1"
var is_pitcher: bool = false
var stamina: float = 1.0
var use_ratings: bool = false
var condition_level := 0
const CONDITION_COLORS: Array[Color] = [Color("#8b9cba"),Color("#72baf1"),Color("#ffcf75"),Color("#ff9564"),Color("#f48bcf")]

func condition_text() -> String:
	return ["絶不調","不調","普通","好調","絶好調"][clampi(condition_level+2,0,4)]

func draw_condition_face(center: Vector2) -> void:
	var level := clampi(condition_level,-2,2)
	draw_circle(center,10.0,Color("#071423"),true,-1,true)
	draw_circle(center,9.0,CONDITION_COLORS[level+2],true,-1,true)
	draw_circle(center+Vector2(-3,-2),1.3,Color("#18202c"),true,-1,true)
	draw_circle(center+Vector2(3,-2),1.3,Color("#18202c"),true,-1,true)
	if level<0:
		draw_arc(center+Vector2(0,5),4.0,PI+0.5,TAU-0.5,10,Color("#412a22"),1.5,true)
	elif level>0:
		draw_arc(center+Vector2(0,1),4.0,0.45,PI-0.45,10,Color("#412a22"),1.5,true)
	else:
		draw_line(center+Vector2(-3,3),center+Vector2(3,3),Color("#412a22"),1.5,true)
signal inspect_requested

func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_STOP
	tooltip_text = "タップして選手能力を表示"
	focus_mode = Control.FOCUS_NONE

func _gui_input(event: InputEvent) -> void:
	if (event is InputEventMouseButton and event.button_index==MOUSE_BUTTON_LEFT and event.pressed) or (event is InputEventScreenTouch and event.pressed):
		accept_event()
		inspect_requested.emit()

func update_player(data: Dictionary,slot: String,pitching: bool,rating_mode: bool,fresh: float = 1.0) -> void:
	profile = data
	order = slot
	is_pitcher = pitching
	use_ratings = rating_mode
	stamina = fresh
	queue_redraw()

func grade_color(g: String) -> Color:
	return Color({"S":"#ff86eb","A":"#ff4953","B":"#ff7a32","C":"#ffac29","D":"#ffe42e","E":"#37eb54","F":"#1bddff","G":"#c5d1e2"}.get(g,"#ffffff"))

func text_in(value: String, bounds: Rect2, px: int, tint: Color = Color.WHITE) -> void:
	var font := Style.font()
	var actual := px
	while actual > 12 and font.get_string_size(value,HORIZONTAL_ALIGNMENT_LEFT,-1,actual).x > bounds.size.x-4:
		actual -= 1
	var w := font.get_string_size(value,HORIZONTAL_ALIGNMENT_LEFT,-1,actual).x
	var y := bounds.position.y + (bounds.size.y+font.get_ascent(actual)-font.get_descent(actual))*0.5
	draw_string(font,Vector2(bounds.get_center().x-w*0.5,y),value,HORIZONTAL_ALIGNMENT_LEFT,-1,actual,tint)

func compact_rating_text() -> String:
	var raw_hand := str(profile.get("hand","R"))
	var hand := ("両" if raw_hand=="S" else ("左" if raw_hand=="L" else "右"))+("投" if is_pitcher else "打")
	if is_pitcher:
		var freshness := "体%d%%" % roundi(clampf(stamina,0.0,1.0)*100.0)
		return "%s 制%s %s" % [hand,Rosters.grade(int(profile.get("control",65))),freshness] if use_ratings else hand+" "+freshness
	return "ミ%s パ%s 走%s %s" % [Rosters.grade(int(profile.get("contact",65))),Rosters.grade(int(profile.get("power",65))),Rosters.grade(int(profile.get("run",65))),hand] if use_ratings else hand

# Web v323 uses a separate color-coded grade per ability. Keep the same
# numeric ratings and percent label; only change their compact presentation.
func draw_compact_ratings() -> void:
	var raw_hand := str(profile.get("hand","R"))
	var hand := ("両" if raw_hand=="S" else ("左" if raw_hand=="L" else "右"))+("投" if is_pitcher else "打")
	if not use_ratings:
		text_in(compact_rating_text(),Rect2(77,30 if is_pitcher else 34,225,24),17,Style.LIGHT)
		return
	if is_pitcher:
		var control_grade := Rosters.grade(int(profile.get("control",65)))
		var stamina_grade := Rosters.grade(roundi(float(profile.get("stamina",65))*clampf(stamina,0.0,1.0)))
		text_in(hand,Rect2(77,30,41,20),15,Style.LIGHT)
		text_in("制",Rect2(119,30,20,20),15,Style.LIGHT)
		text_in(control_grade,Rect2(139,30,20,20),17,grade_color(control_grade))
		text_in("体",Rect2(162,30,20,20),15,Style.LIGHT)
		text_in(stamina_grade,Rect2(182,30,20,20),17,grade_color(stamina_grade))
		text_in("%d%%" % roundi(clampf(stamina,0.0,1.0)*100.0),Rect2(204,30,82,20),16,Style.LIGHT)
	else:
		var labels: Array[String] = ["ミ","パ","走"]
		var attrs: Array[String] = ["contact","power","run"]
		for i in range(3):
			var x := 77.0+float(i)*54.0
			var grade := Rosters.grade(int(profile.get(attrs[i],65)))
			text_in(labels[i],Rect2(x,34,26,24),17,Style.LIGHT)
			text_in(grade,Rect2(x+25,34,25,24),19,grade_color(grade))
		text_in(hand,Rect2(241,34,55,24),17,Style.LIGHT)

func _draw() -> void:
	if profile.is_empty() or size.x < 1.0:
		return
	if compact:
		draw_set_transform(Vector2.ZERO,0,Vector2(size.x/334.0,size.y/60.0))
		draw_style_box(Style.box(Color("#0d2038e8"),Color("#86acc8"),10,0),Rect2(0,0,334,60))
		text_in("投手" if is_pitcher else order+"番",Rect2(6,2,68,30),21,Style.LIGHT)
		var position_label := str(POS.get(str(profile.get("pos","P" if is_pitcher else "DH")),"野"))
		text_in("#"+str(profile.get("no","—"))+" "+position_label,Rect2(6,31,68,26),17,Style.LIGHT)
		if is_pitcher:
			text_in(str(profile.get("name","")),Rect2(77,0,200,31),24)
			draw_compact_ratings()
			# Keep the actual stamina fraction and the Web-style control grade.
			var bar := Rect2(83,52,205,5)
			draw_rect(bar,Color("#071423"))
			var fresh := clampf(stamina,0.0,1.0)
			draw_rect(Rect2(bar.position,Vector2(bar.size.x*fresh,bar.size.y)),Color("#f5bc66") if fresh<0.38 else Color("#8be1ae"))
		else:
			text_in(str(profile.get("name","")),Rect2(77,0,200,35),25)
			draw_compact_ratings()
		draw_condition_face(Vector2(290,16))
		text_in("›",Rect2(303,4,25,52),24,Style.LIGHT)
		draw_set_transform(Vector2.ZERO)
		return
	draw_set_transform(Vector2.ZERO,0,Vector2(size.x/400.0,size.y/132.0))
	draw_style_box(Style.gloss("card",Rect2(0,0,400,132).size),Rect2(0,0,400,132))
	draw_style_box(Style.gloss("chip",Rect2(10,10,380,64).size),Rect2(10,10,380,64))
	var pos := str(profile.get("pos","P" if is_pitcher else "DH"))
	var color := "pink" if is_pitcher else ("cyan" if pos=="C" else ("green" if pos in ["LF","CF","RF","OF"] else ("purple" if pos=="DH" else "gold")))
	text_in(order,Rect2(13,10,45,36),31)
	text_in("#"+str(profile.get("no","—")),Rect2(13,46,45,24),17,Style.LIGHT)
	draw_style_box(Style.gloss(color,Rect2(62,15,229,53).size),Rect2(62,15,229,53))
	text_in(str(profile.get("name","")),Rect2(65,16,222,50),37,Color("#30202a"))
	# No invented player morale: neutral face denotes normal presentation.
	var center := Vector2(320,41)
	var face_color := CONDITION_COLORS[clampi(condition_level+2,0,4)] if web_normal else Color("#ffcd75")
	draw_circle(center+Vector2(0,2),21,Color("#00142a99"),true,-1,true)
	draw_circle(center,20,face_color,true,-1,true)
	draw_circle(center+Vector2(-6,-5),2.8,Color("#18202c"),true,-1,true)
	draw_circle(center+Vector2(6,-5),2.8,Color("#18202c"),true,-1,true)
	if web_normal and condition_level<0:
		draw_arc(center+Vector2(0,9),8,PI+0.25,TAU-0.25,16,Color("#412a22"),2.0,true)
	elif web_normal and condition_level==0:
		draw_line(center+Vector2(-6,6),center+Vector2(6,6),Color("#412a22"),2.0,true)
	else:
		draw_arc(center+Vector2(0,1),8,0.25,PI-0.25,16,Color("#412a22"),2.0,true)
	draw_style_box(Style.gloss(color,Rect2(345,15,43,53).size),Rect2(345,15,43,53))
	text_in(str(POS.get(pos,"野")),Rect2(345,15,43,53),31)
	var entries: Array = [["制球","control"],["スタミナ","stamina"]] if is_pitcher else [["ミート","contact"],["パワー","power"],["走力","run"]]
	var w := 376.0/float(entries.size())
	for k in range(entries.size()):
		var r := Rect2(12+w*float(k),80,w-3,40)
		draw_style_box(Style.gloss("chip",r.size),r)
		var grade := Rosters.grade(int(profile.get(entries[k][1],65))) if use_ratings else "—"
		if is_pitcher and k == 1 and use_ratings:
			grade = Rosters.grade(roundi(float(profile.get("stamina",65))*stamina))
		var title := str(entries[k][0])
		if web_normal and is_pitcher and k==1:
			title = "体力 %d%%" % roundi(clampf(stamina,0.0,1.0)*100.0)
		text_in(title,Rect2(r.position.x+4,r.position.y,r.size.x-38,r.size.y),22)
		text_in(grade,Rect2(r.end.x-36,r.position.y,32,r.size.y),32,grade_color(grade))
	draw_set_transform(Vector2.ZERO)
