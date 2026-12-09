extends RefCounted
## Shared preflight card components; colors and structure from Web v323
## pregame.css and match-ui.css. Real ratings only, no synthesized values.
const UI = preload("res://ui/menu_ui.gd")
const VisualTheme = preload("res://ui/visual_theme.gd")
const Broadcast = preload("res://ui/broadcast_style.gd")
const Rosters = preload("res://engine/rosters.gd")
const POS := {"P":"投","C":"捕","1B":"一","2B":"二","3B":"三","SS":"遊","LF":"左","CF":"中","RF":"右","DH":"指"}
static var face_cache: Dictionary = {}

static func clear(parent: Control) -> void:
	for child in parent.get_children():
		parent.remove_child(child)
		child.queue_free()

static func caption(value: String,px: int,color: Color=Color("#15334d"),bold: bool=false) -> Label:
	var l := UI.line(value,px)
	l.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN
	l.autowrap_mode = TextServer.AUTOWRAP_OFF
	l.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	l.add_theme_color_override("font_color",color)
	if bold:
		l.add_theme_font_override("font",UI.preflight_font(true))
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return l

static func fixed_panel(shell: VBoxContainer,fill: Color,border: Color) -> PanelContainer:
	var panel := PanelContainer.new()
	panel.add_theme_stylebox_override("panel",VisualTheme.style(fill,border,0,14))
	shell.add_child(panel)
	shell.move_child(panel,1)
	return panel

static func logo(texture: Texture2D,width: int) -> TextureRect:
	var view := TextureRect.new()
	view.texture = texture
	view.custom_minimum_size = Vector2(width,width)
	view.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	view.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	view.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return view

static func club_header(name_text: String,texture: Texture2D) -> PanelContainer:
	var panel := PanelContainer.new()
	panel.add_theme_stylebox_override("panel",VisualTheme.style(Color.WHITE,Color("#d5e2ed"),12,12))
	var row := HBoxContainer.new()
	panel.add_child(row)
	row.add_child(logo(texture,54))
	var l := caption(name_text,25,Color("#15334d"),true)
	l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	row.add_child(l)
	return panel

static func grade_color(grade: String) -> Color:
	return Color({"S":"#ed77df","A":"#ef596a","B":"#f2a34d","C":"#ead951","D":"#79cf82","E":"#63c7ee","F":"#8d9db3","G":"#abb6c4"}.get(grade,"#ffffff"))

static func condition_level(profile: Dictionary) -> int:
	# Same source profile and default seed as configured_match. No UI-only random form.
	return clampi(roundi(Rosters.condition_for(profile)),-2,2)

static func condition_text(profile: Dictionary) -> String:
	return ["絶不調","不調","普通","好調","絶好調"][condition_level(profile)+2]

static func face(profile: Dictionary) -> TextureRect:
	var level := condition_level(profile)
	if not face_cache.has(level):
		var color: String = ["#5465df","#53c6ec","#ffd35e","#ff9361","#f66bc3"][level+2]
		var mouth: String = '<path d="M11 20 Q16 14 21 20" fill="none"/>' if level<0 else ('<path d="M11 17 Q16 26 21 17" fill="none"/>' if level>0 else '<path d="M12 19 H20" fill="none"/>')
		if level==2:
			mouth = '<path d="M9 15 H23 Q22 25 16 25 Q10 25 9 15Z" fill="#172736"/>'
		var svg := '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 32 32"><circle cx="16" cy="16" r="15" fill="%s" stroke="#172736" stroke-width="1"/><g stroke="#172736" stroke-width="1.5" stroke-linecap="round"><circle cx="11.5" cy="10.8" r="1.1" fill="#172736"/><circle cx="20.5" cy="10.8" r="1.1" fill="#172736"/>%s</g></svg>' % [color,mouth]
		var image := Image.new()
		if image.load_svg_from_string(svg)==OK:
			face_cache[level] = ImageTexture.create_from_image(image)
	var view := logo(face_cache.get(level) as Texture2D,39)
	view.name = "ConditionFace"
	view.tooltip_text = condition_text(profile)
	return view

static func metrics(profile: Dictionary,pitching: bool,large: bool=false) -> HBoxContainer:
	var row := HBoxContainer.new()
	row.mouse_filter = Control.MOUSE_FILTER_IGNORE
	row.add_theme_constant_override("separation",5)
	var fields: Array = [["制球","control"],["スタミナ","stamina"],["変化量","movement"]] if pitching else [["ミート","contact"],["パワー","power"],["走力","run"],["守備","field"],["肩","arm"]]
	if pitching and large:
		fields.push_front(["球速","velocity"])
	for field in fields:
		var tile := PanelContainer.new()
		tile.name = "Metric_"+str(field[1])
		tile.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		tile.mouse_filter = Control.MOUSE_FILTER_IGNORE
		tile.add_theme_stylebox_override("panel",VisualTheme.style(Color("#f4faff") if large else Color("#eaf2f7"),Color("#d5e2ed"),7,4))
		row.add_child(tile)
		var v: BoxContainer = VBoxContainer.new() if large else HBoxContainer.new()
		v.mouse_filter = Control.MOUSE_FILTER_IGNORE
		v.add_theme_constant_override("separation",1)
		tile.add_child(v)
		var title_label := caption(str(field[0]),17 if large else 16,Color("#416782"),true)
		title_label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		title_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		v.add_child(title_label)
		var n := roundi(float(profile.get(field[1],0)))
		var figures := HBoxContainer.new()
		figures.mouse_filter = Control.MOUSE_FILTER_IGNORE
		figures.alignment = BoxContainer.ALIGNMENT_CENTER
		figures.add_theme_constant_override("separation",4)
		v.add_child(figures)
		if field[1]!="velocity":
			var grade := Rosters.grade(n)
			figures.add_child(caption(grade,31 if large else 23,grade_color(grade),true))
		figures.add_child(caption("%d km/h" % n if field[1]=="velocity" else str(n),24 if large else 18,Color("#123d60"),true))
	return row

static func rank_badge(value: int) -> PanelContainer:
	var panel := PanelContainer.new()
	panel.custom_minimum_size = Vector2(42,42)
	panel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	panel.add_theme_stylebox_override("panel",VisualTheme.style(Color("#183a59"),Color("#183a59"),9,2))
	var grade := Rosters.grade(value)
	var l := caption(grade,31,grade_color(grade),true)
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	panel.add_child(l)
	return panel

static func pitcher_row(button: Button,profile: Dictionary,selected: bool) -> void:
	var stack := VBoxContainer.new()
	stack.mouse_filter = Control.MOUSE_FILTER_IGNORE
	stack.add_theme_constant_override("separation",5)
	button.add_child(stack)
	stack.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	stack.offset_left=10
	stack.offset_right=-10
	stack.offset_top=10
	stack.offset_bottom=-10
	var row := HBoxContainer.new()
	row.mouse_filter = Control.MOUSE_FILTER_IGNORE
	row.add_theme_constant_override("separation",7)
	stack.add_child(row)
	var no := caption(str(profile["no"]),25,Color("#4b7a9b"),true)
	no.name = "Starter_no"
	no.custom_minimum_size.x = 44
	no.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	row.add_child(no)
	var identity := VBoxContainer.new()
	identity.mouse_filter = Control.MOUSE_FILTER_IGNORE
	identity.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	identity.add_theme_constant_override("separation",2)
	row.add_child(identity)
	var name_label := caption(str(profile["name"]),27,Color("#15334d"),true)
	name_label.name = "Starter_name"
	name_label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	identity.add_child(name_label)
	var hand := "左投" if profile.get("hand")=="L" else "右投"
	identity.add_child(caption(hand+"・"+str({"SP":"先発","RP":"中継ぎ","CP":"抑え"}.get(profile.get("role","SP"),"先発")),18,Color("#607f96")))
	row.add_child(face(profile))
	var speed := caption("%d km/h" % roundi(float(profile["velocity"])),25,Color("#15334d"),true)
	speed.name = "Starter_speed"
	speed.custom_minimum_size.x=110
	row.add_child(speed)
	var rank := rank_badge(Rosters.overall(profile,true))
	rank.name = "Starter_grade"
	row.add_child(rank)
	var check := caption("✓" if selected else "",27,Color("#176fae"),true)
	check.name = "Starter_check"
	check.custom_minimum_size.x = 28
	row.add_child(check)
	stack.add_child(metrics(profile,true,false))

static func position_tone(position: String) -> String:
	if position=="P":
		return "pink"
	if position=="C":
		return "cyan"
	if position in ["LF","CF","RF","OF"]:
		return "green"
	if position=="DH":
		return "purple"
	return "gold"

static func position_badge(position: String) -> PanelContainer:
	var panel := PanelContainer.new()
	panel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	panel.custom_minimum_size.y=40
	panel.add_theme_stylebox_override("panel",Broadcast.gloss(position_tone(position),Vector2(60,72)))
	var l := caption(str(POS.get(position,position)),26,Color("#15334d"),true)
	l.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	l.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
	panel.add_child(l)
	return panel

static func lineup_card(button: Button,profile: Dictionary,position: String,selected: bool) -> void:
	for key in ["normal","hover","pressed"]:
		button.add_theme_stylebox_override(key,Broadcast.gloss(position_tone(position),Vector2(230,82)) if not selected else Broadcast.gloss("active",Vector2(230,82)))
	var row := HBoxContainer.new()
	row.mouse_filter = Control.MOUSE_FILTER_IGNORE
	row.add_theme_constant_override("separation",4)
	button.add_child(row)
	row.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	row.offset_left=8
	row.offset_right=-8
	row.add_child(rank_badge(Rosters.overall(profile,false)))
	var l := caption(str(profile["name"]),23,Color("#163d5a"),true)
	l.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	row.add_child(l)
	var icon := face(profile)
	icon.custom_minimum_size=Vector2(33,33)
	row.add_child(icon)
