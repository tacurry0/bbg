extends RefCounted
## Shared native home / preflight surfaces. Gameplay HUD retains its own theme.
const Base = preload("res://ui/visual_theme.gd")
const Broadcast = preload("res://ui/broadcast_style.gd")
static var background_texture: Texture2D
static var light_theme: Theme
static var menu_font: Font
static var menu_bold: Font
static var menu_icons: Dictionary = {}

static func gradient() -> Texture2D:
	if background_texture==null:
		var image := Image.new()
		image.load_svg_from_string('<svg xmlns="http://www.w3.org/2000/svg" width="180" height="320"><defs><linearGradient id="b" x2="0.5" y2="1"><stop stop-color="#00bde9"/><stop offset=".53" stop-color="#42d9f7"/><stop offset="1" stop-color="#14afe4"/></linearGradient></defs><rect width="180" height="320" fill="url(#b)"/></svg>')
		background_texture = ImageTexture.create_from_image(image)
	return background_texture

static func safe_insets(viewport: Viewport) -> Vector4:
	# Android can already supply an inset window; intersect physical screen
	# safe area with that window before converting to logical coordinates.
	var insets := Vector4.ZERO
	if OS.has_feature("android"):
		var safe := DisplayServer.get_display_safe_area()
		var window := Rect2i(DisplayServer.window_get_position(),DisplayServer.window_get_size())
		if window.size.x>0 and window.size.y>0 and safe.size.x>0 and safe.size.y>0:
			var visible := viewport.get_visible_rect().size
			var scale := visible/Vector2(window.size)
			insets = Vector4(clampf(float(safe.position.x-window.position.x)*scale.x,0,120),clampf(float(safe.position.y-window.position.y)*scale.y,0,120),clampf(float(window.end.x-safe.end.x)*scale.x,0,120),clampf(float(window.end.y-safe.end.y)*scale.y,0,120))
	return insets

static func safe_margins(margin: MarginContainer,padding: int = 0) -> void:
	var insets := safe_insets(margin.get_viewport())
	for i in range(4):
		margin.add_theme_constant_override("margin_"+["left","top","right","bottom"][i],ceili(insets[i])+padding)

# Use the same bundled Japanese sans face in Linux captures and Android.
# Source-only development can still run with the platform sans face.
static func preflight_font(bold: bool=false) -> Font:
	if menu_font==null:
		var path := "res://assets/generated/menu_font/NotoSansCJK-Regular.ttc"
		if ResourceLoader.exists(path,"FontFile"):
			menu_font = load(path) as Font
		if menu_font==null:
			var fallback := SystemFont.new()
			fallback.font_names = PackedStringArray(["Noto Sans CJK JP","Noto Sans JP","Noto Sans","Roboto","sans-serif"])
			fallback.allow_system_fallback = true
			menu_font = fallback
	if bold and menu_bold==null:
		var weight := FontVariation.new()
		weight.base_font = menu_font
		weight.variation_embolden = 0.55
		menu_bold = weight
	return menu_bold if bold else menu_font

static func preflight_icon(kind: String,color: Color=Color("#286897")) -> Texture2D:
	var key := kind+color.to_html()
	if menu_icons.has(key):
		return menu_icons[key]
	var shapes := {
		"ball": '<circle cx="16" cy="16" r="13"/><path d="M8 6Q17 16 8 26M24 6Q15 16 24 26"/>',
		"lineup": '<path d="M16 3 29 16 16 29 3 16Z M16 10v12M10 16h12"/>',
		"gear": '<circle cx="16" cy="16" r="5"/><path d="M16 2v5m0 18v5M2 16h5m18 0h5M6 6l4 4m12 12 4 4M6 26l4-4M22 10l4-4"/>'
	}
	var image := Image.new()
	var xml := '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="#%s" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">%s</svg>' % [color.to_html(false),shapes.get(kind,"")]
	if image.load_svg_from_string(xml)!=OK:
		return null
	var texture := ImageTexture.create_from_image(image)
	menu_icons[key] = texture
	return texture

static func preflight_theme() -> Theme:
	if light_theme!=null:
		return light_theme
	var t := Base.make()
	t.default_font = preflight_font()
	t.set_stylebox("panel","PopupMenu",Base.style(Color.WHITE,Color("#afcbdc"),12,8))
	t.set_stylebox("hover","PopupMenu",Base.style(Color("#dfeaf3"),Color("#dfeaf3"),8,4))
	t.set_color("font_color","PopupMenu",Color("#183e5e"))
	t.set_color("font_hover_color","PopupMenu",Color("#075c9e"))
	t.set_color("font_color","Label",Color("#163d5a"))
	for kind in ["Button","OptionButton","CheckButton"]:
		t.set_color("font_color",kind,Color("#183e5e"))
		t.set_color("font_hover_color",kind,Color("#075c9e"))
		t.set_color("font_pressed_color",kind,Color("#075c9e"))
		t.set_color("font_disabled_color",kind,Color("#8294a0"))
		t.set_color("font_focus_color",kind,Color("#183e5e"))
		t.set_stylebox("normal",kind,Base.style(Color.WHITE,Color("#afcbdc"),13,12))
		t.set_stylebox("hover",kind,Base.style(Color("#e8f5ff"),Color("#187ab6"),13,12))
		t.set_stylebox("pressed",kind,Base.style(Color("#d4eafd"),Color("#187ab6"),13,12))
		t.set_stylebox("disabled",kind,Base.style(Color("#e4edf3"),Color("#c8d9e4"),13,12))
	t.set_stylebox("panel","PanelContainer",Base.style(Color.WHITE,Color("#d3e1ec"),14,10))
	t.set_color("font_color","LineEdit",Color("#183e5e"))
	t.set_color("font_placeholder_color","LineEdit",Color("#607d92"))
	t.set_color("caret_color","LineEdit",Color("#176fae"))
	t.set_stylebox("normal","LineEdit",Base.style(Color.WHITE,Color("#afcbdc"),12,10))
	t.set_stylebox("focus","LineEdit",Base.style(Color.WHITE,Color("#187ab6"),12,10))
	t.set_stylebox("background","ProgressBar",Base.style(Color("#dce7ef"),Color("#c6d8e6"),9,0))
	t.set_stylebox("fill","ProgressBar",Base.style(Color("#187ab6"),Color("#187ab6"),9,0))
	light_theme = t
	return t

static func line(value: String,px: int = 24) -> Label:
	var label := Label.new()
	label.text = value
	label.add_theme_font_size_override("font_size",px)
	label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	return label

static func button(value: String,callback: Callable,px: int = 25,light: bool = false) -> Button:
	var b := Button.new()
	b.text = value
	b.custom_minimum_size.y = 76
	b.add_theme_font_size_override("font_size",px)
	b.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	b.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	b.focus_mode = Control.FOCUS_NONE
	if not light:
		Broadcast.button(b)
	if callback.is_valid():
		b.pressed.connect(callback)
	else:
		b.disabled = true
	return b

static func primary(b: Button) -> void:
	for state in ["normal","hover","pressed"]:
		b.add_theme_stylebox_override(state,Base.style(Color("#167dbb") if state=="normal" else Color("#0a5e98"),Color("#075388"),14,12))
		b.add_theme_color_override("font_color" if state=="normal" else "font_"+state+"_color",Color.WHITE)

static func art(texture: Texture2D,parent: Control,stretch: int = TextureRect.STRETCH_KEEP_ASPECT_COVERED) -> TextureRect:
	var view := TextureRect.new()
	view.texture = texture
	view.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	view.stretch_mode = stretch
	view.mouse_filter = Control.MOUSE_FILTER_IGNORE
	parent.add_child(view)
	view.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	return view

static func mode_card(title: String,subtitle: String,texture: Texture2D,callback: Callable,enabled: bool = true) -> Button:
	var b := button("",callback)
	b.name = "ModeCard"
	b.clip_contents = true
	b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	b.custom_minimum_size.y = 150
	b.size_flags_vertical = Control.SIZE_EXPAND_FILL
	var image := art(texture,b)
	image.modulate = Color.WHITE if enabled else Color("#a0aebd")
	image.set_offsets_preset(Control.PRESET_FULL_RECT,Control.PRESET_MODE_MINSIZE,5)
	var shade := ColorRect.new()
	shade.color = Color("#061d426f") if enabled else Color("#071c36bc")
	shade.mouse_filter = Control.MOUSE_FILTER_IGNORE
	b.add_child(shade)
	shade.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	shade.offset_left = 5
	shade.offset_right = -5
	shade.offset_top = 5
	shade.offset_bottom = -5
	var copy := VBoxContainer.new()
	copy.mouse_filter = Control.MOUSE_FILTER_IGNORE
	b.add_child(copy)
	copy.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	copy.offset_left = 16
	copy.offset_right = -16
	copy.offset_top = 18
	copy.offset_bottom = -14
	var heading := line(title,33)
	heading.mouse_filter = Control.MOUSE_FILTER_IGNORE
	heading.add_theme_font_override("font",preflight_font(true))
	heading.add_theme_color_override("font_color",Color.WHITE)
	copy.add_child(heading)
	var detail := line(subtitle+("  ›" if enabled else ""),22)
	detail.mouse_filter = Control.MOUSE_FILTER_IGNORE
	detail.add_theme_color_override("font_color",Color("#d5eeff"))
	copy.add_child(detail)
	b.disabled = not enabled
	return b

static func club_skin(b: Button,tint: Color,selected: bool) -> void:
	var edge := Color("#187ab6") if selected else tint
	for state in ["normal","hover","pressed"]:
		b.add_theme_stylebox_override(state,Base.style(Color("#e8f5ff") if selected or state!="normal" else Color.WHITE,edge,14,10))
	b.add_theme_color_override("font_color",tint.darkened(.25))
	b.add_theme_color_override("font_hover_color",tint.darkened(.25))
	b.add_theme_color_override("font_pressed_color",tint.darkened(.25))


# Schematic uses the exported source boundary when present. No fabricated
# dimensions, and no need for a second running 3D stadium renderer.
static var park_textures: Dictionary = {}

static func park_preview(data: Dictionary,indoor: bool=false) -> TextureRect:
	var view := TextureRect.new()
	view.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	view.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	var actual: bool = data.get("radii") is Array and data["radii"].size()==97
	# A generic, explicitly labeled schematic replaces the portrait poster
	# when source metadata is unavailable. Never infer real dimensions.
	var key := (str(data.get("id","generic")) if actual else "generic")+str(indoor)
	if park_textures.has(key):
		view.texture = park_textures[key]
		return view
	var radii: Array = data["radii"] if actual else []
	if not actual:
		radii.resize(97)
		radii.fill(120.0)
	var maximum := 1.0
	for value in radii:
		maximum = maxf(maximum,float(value))
	var points := PackedStringArray()
	var band_outer := PackedStringArray()
	var band_middle := PackedStringArray()
	var band_inner := PackedStringArray()
	var scale := minf(0.55,80.0/maximum)
	for i in range(31):
		var angle := -PI/4.0+float(i)*PI/60.0
		var sample := float(i)*96.0/30.0
		var lower := mini(95,int(sample))
		var radius := lerpf(float(radii[lower]),float(radii[lower+1]),sample-float(lower))*scale
		var x := sin(angle)*radius
		var y := -cos(angle)*radius
		points.append("%.2f,%.2f" % [90.0+x,98.0+y])
		band_outer.append("%.2f,%.2f" % [90.0+x*1.23,98.0+y*1.23])
		band_middle.append("%.2f,%.2f" % [90.0+x*1.15,98.0+y*1.15])
		band_inner.append("%.2f,%.2f" % [90.0+x*1.07,98.0+y*1.07])
	var ring := '<ellipse cx="90" cy="55" rx="84" ry="49" fill="#213f57" stroke="#829bad" stroke-width="2"/>' if indoor else ""
	var seating := '<polyline points="%s" stroke="#476176" stroke-width="4.4" fill="none"/><polyline points="%s" stroke="#728c9b" stroke-width="4.4" fill="none"/><polyline points="%s" stroke="#476176" stroke-width="4.4" fill="none"/>' % [" ".join(band_outer)," ".join(band_middle)," ".join(band_inner)]
	var svg := '<svg xmlns="http://www.w3.org/2000/svg" width="360" height="220" viewBox="0 0 180 110"><rect width="180" height="110" rx="8" fill="#122e48"/>%s%s<polygon points="90,98 %s" fill="#448d59" stroke="#b8d4c8" stroke-width="1.4"/><path d="M90 98 114 74 90 50 66 74Z" fill="#c89b70"/><path d="M90 92 108 74 90 56 72 74Z" fill="#448d59"/><circle cx="90" cy="74" r="3.7" fill="#c89b70"/><path d="M87 50h6v3h-6ZM66 72h4v4h-4ZM110 72h4v4h-4Z" fill="#fff"/><circle cx="90" cy="98" r="2" fill="#fff"/></svg>' % [ring,seating," ".join(points)]
	var image := Image.new()
	if image.load_svg_from_string(svg)==OK:
		view.texture = ImageTexture.create_from_image(image)
		if park_textures.size()>=48:
			park_textures.erase(park_textures.keys()[0])
		park_textures[key] = view.texture
	else:
		view.texture = preload("res://assets/menu_field.svg")
	return view

static func mini_mode(title: String,callback: Callable) -> Button:
	var enabled := callback.is_valid()
	var b := button(title if enabled else title+"\n未移植",callback,20,true)
	b.add_theme_font_override("font",Broadcast.font())
	b.custom_minimum_size.y = 72
	b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	for state in ["normal","hover","pressed"]:
		b.add_theme_stylebox_override(state,Base.style(Color("#e6faff") if state!="normal" else Color("#f7fdff"),Color("#80b9dc"),10,6))
	b.add_theme_color_override("font_color",Color("#0b4977"))
	b.add_theme_color_override("font_hover_color",Color("#0b4977"))
	b.add_theme_color_override("font_pressed_color",Color("#0b4977"))
	b.add_theme_stylebox_override("disabled",Base.style(Color("#b6d7e8"),Color("#8cbdcf"),10,6))
	b.add_theme_color_override("font_disabled_color",Color("#45657b"))
	return b

static var nav_icons: Dictionary = {}
static func nav_button(title: String,callback: Callable,index: int) -> Button:
	var b := button(title,callback,22,true)
	b.add_theme_font_override("font",Broadcast.font())
	b.custom_minimum_size.y = 88
	b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	for state in ["normal","hover","pressed"]:
		b.add_theme_stylebox_override(state,Base.style(Color("#0a4f87") if index==0 or state!="normal" else Color("#f3fcff"),Color("#62b4df"),9,4))
	b.add_theme_color_override("font_color",Color.WHITE if index==0 else Color("#0b4f7d"))
	b.add_theme_color_override("font_hover_color",Color.WHITE)
	b.add_theme_color_override("font_pressed_color",Color.WHITE)
	b.add_theme_color_override("icon_hover_color",Color.WHITE)
	b.add_theme_color_override("icon_pressed_color",Color.WHITE)
	var paths := ["M2 11L12 2 22 11M5 10V22H10V15H14V22H19V10","M2 6L8 2H16L22 6 19 12 16 10V22H8V10L5 12Z","M3 21V12M9 21V7M15 21V3M21 21V10","M7 3H17V10Q17 16 12 16Q7 16 7 10ZM7 5H2V8Q2 12 7 12M17 5H22V8Q22 12 17 12M12 16V21M6 22H18","M12 3L14 6 18 5 20 8 18 11 21 14 19 18 15 18 12 22 9 18 5 18 3 14 6 11 4 8 6 5 10 6Z M15 12A3 3 0 1 0 9 12A3 3 0 1 0 15 12"]
	if not nav_icons.has(index):
		var image := Image.new()
		var color := "#ffffff" if index==0 else "#0b4f7d"
		image.load_svg_from_string('<svg xmlns="http://www.w3.org/2000/svg" width="38" height="38" viewBox="0 0 24 24"><path d="%s" fill="none" stroke="%s" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>' % [paths[index],color])
		nav_icons[index] = ImageTexture.create_from_image(image)
	b.icon = nav_icons[index]
	b.icon_alignment = HORIZONTAL_ALIGNMENT_CENTER
	b.vertical_icon_alignment = VERTICAL_ALIGNMENT_TOP
	b.add_theme_constant_override("h_separation",4)
	return b

static func team_card(b: Button,club: Array,subtitle: String,selected: bool,matchup: bool,logo: Texture2D = null) -> void:
	for node in b.get_children():
		b.remove_child(node)
		node.queue_free()
	b.text = ""
	b.tooltip_text = str(club[0])+" / "+subtitle
	var tint := Color(club[3])
	for state in ["normal","hover","pressed"]:
		var background := tint.lerp(Color("#0a1f35"),0.88) if matchup else (Color("#e5f4ff") if selected or state!="normal" else Color.WHITE)
		if matchup and state!="normal":
			background = tint.darkened(.30)
		var edge := Color("#168bd2") if selected else (Color("#173b57") if matchup else Color("#d3e1ec"))
		var skin := Base.style(background,edge,20 if matchup else 16,6)
		if matchup:
			if subtitle.begins_with("自チーム"):
				skin.corner_radius_top_right = 0
				skin.corner_radius_bottom_right = 0
			else:
				skin.corner_radius_top_left = 0
				skin.corner_radius_bottom_left = 0
		b.add_theme_stylebox_override(state,skin)
	if not club.is_empty():
		# The source card's club-colored edge and exchange mark identify the
		# same team-picker action, rather than introducing a second button.
		var stripe := ColorRect.new()
		stripe.name = "MatchupAccent" if matchup else "ClubAccent"
		stripe.color = tint
		stripe.mouse_filter = Control.MOUSE_FILTER_IGNORE
		b.add_child(stripe)
		stripe.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_WIDE)
		stripe.offset_left = 5
		stripe.offset_right = -5
		stripe.offset_top = -6
		stripe.offset_bottom = -1
	if matchup:
		var swap := line("⇄",24)
		swap.name = "MatchupExchange"
		swap.mouse_filter = Control.MOUSE_FILTER_IGNORE
		swap.autowrap_mode = TextServer.AUTOWRAP_OFF
		swap.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		swap.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		swap.add_theme_color_override("font_color",Color("#d3edff"))
		swap.add_theme_stylebox_override("normal",Base.style(Color("#ffffff18"),Color("#ffffff33"),7,2))
		b.add_child(swap)
		swap.set_anchors_and_offsets_preset(Control.PRESET_TOP_RIGHT)
		swap.offset_left = -57
		swap.offset_right = -9
		swap.offset_top = 9
		swap.offset_bottom = 49
	var column := VBoxContainer.new()
	column.alignment = BoxContainer.ALIGNMENT_CENTER
	column.mouse_filter = Control.MOUSE_FILTER_IGNORE
	b.add_child(column)
	column.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	column.offset_left = 8
	column.offset_right = -8
	column.offset_top = 6
	column.offset_bottom = -6
	var heading := line(subtitle.split("・")[0] if matchup else subtitle,21 if matchup else 19)
	heading.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	heading.mouse_filter = Control.MOUSE_FILTER_IGNORE
	if matchup:
		heading.add_theme_font_override("font",Broadcast.font())
	heading.add_theme_color_override("font_color",Color("#d3edff") if matchup else Color("#146ca8"))
	if matchup or not subtitle.is_empty():
		column.add_child(heading)
	else:
		heading.free()
	var badge := PanelContainer.new()
	badge.custom_minimum_size = Vector2(120,120) if matchup else Vector2(94,92)
	badge.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	badge.mouse_filter = Control.MOUSE_FILTER_IGNORE
	badge.add_theme_stylebox_override("panel",Base.style(Color.WHITE,Color.WHITE,18,4))
	column.add_child(badge)
	var mark := line(str(club[2]),66 if matchup else 51)
	mark.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	mark.mouse_filter = Control.MOUSE_FILTER_IGNORE
	mark.add_theme_font_override("font",preflight_font(true))
	mark.add_theme_color_override("font_color",tint)
	if logo!=null:
		mark.free()
		var image := TextureRect.new()
		image.name = "ClubLogo"
		image.texture = logo
		image.custom_minimum_size = Vector2(102,102) if matchup else Vector2(86,84)
		image.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		image.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		image.mouse_filter = Control.MOUSE_FILTER_IGNORE
		badge.add_child(image)
	else:
		badge.add_child(mark)
	var club_name := line(str(club[1]) if matchup else str(club[0]),26 if matchup else 22)
	club_name.add_theme_font_override("font",preflight_font(true))
	club_name.max_lines_visible = 2
	club_name.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	club_name.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	if matchup:
		club_name.add_theme_font_override("font",preflight_font(true))
		club_name.autowrap_mode = TextServer.AUTOWRAP_OFF
		club_name.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	club_name.mouse_filter = Control.MOUSE_FILTER_IGNORE
	club_name.add_theme_color_override("font_color",Color.WHITE if matchup else Color("#163d5a"))
	column.add_child(club_name)
	if selected and not matchup:
		var check_mark := line("✓",22)
		check_mark.name = "ClubSelected"
		check_mark.mouse_filter = Control.MOUSE_FILTER_IGNORE
		check_mark.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		check_mark.add_theme_color_override("font_color",Color("#176fae"))
		b.add_child(check_mark)
		check_mark.set_anchors_and_offsets_preset(Control.PRESET_TOP_RIGHT)
		check_mark.offset_left = -36
		check_mark.offset_right = -6
		check_mark.offset_bottom = 32
	if matchup and subtitle.contains("・"):
		var side := line(subtitle.split("・")[1],20)
		side.name = "MatchupSide"
		side.autowrap_mode = TextServer.AUTOWRAP_OFF
		side.custom_minimum_size = Vector2(78,38)
		side.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		side.add_theme_font_override("font",preflight_font(true))
		side.mouse_filter = Control.MOUSE_FILTER_IGNORE
		side.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		side.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
		side.add_theme_color_override("font_color",Color("#e4f2ff"))
		side.add_theme_stylebox_override("normal",Base.style(Color("#ffffff18"),Color("#ffffff33"),7,6))
		column.add_child(side)
