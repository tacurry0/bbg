extends RefCounted
## Shared native home / preflight surfaces. Gameplay HUD retains its own theme.
const Base = preload("res://ui/visual_theme.gd")
const Broadcast = preload("res://ui/broadcast_style.gd")
static var background_texture: Texture2D
static var light_theme: Theme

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

static func safe_margins(margin: MarginContainer) -> void:
	var insets := safe_insets(margin.get_viewport())
	for i in range(4):
		margin.add_theme_constant_override("margin_"+["left","top","right","bottom"][i],ceili(insets[i]))

static func preflight_theme() -> Theme:
	if light_theme!=null:
		return light_theme
	var t := Base.make()
	t.set_color("font_color","Label",Color("#163d5a"))
	for kind in ["Button","OptionButton","CheckButton"]:
		t.set_color("font_color",kind,Color("#183e5e"))
		t.set_color("font_hover_color",kind,Color("#075c9e"))
		t.set_color("font_pressed_color",kind,Color("#075c9e"))
		t.set_color("font_disabled_color",kind,Color("#8294a0"))
		t.set_stylebox("normal",kind,Base.style(Color.WHITE,Color("#afcbdc"),13,12))
		t.set_stylebox("hover",kind,Base.style(Color("#e8f5ff"),Color("#187ab6"),13,12))
		t.set_stylebox("pressed",kind,Base.style(Color("#d4eafd"),Color("#187ab6"),13,12))
		t.set_stylebox("disabled",kind,Base.style(Color("#e4edf3"),Color("#c8d9e4"),13,12))
	t.set_stylebox("panel","PanelContainer",Base.style(Color.WHITE,Color("#d3e1ec"),14,10))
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
	b.custom_minimum_size.y = 146
	var image := art(texture,b)
	image.modulate = Color.WHITE if enabled else Color("#a0aebd")
	image.set_offsets_preset(Control.PRESET_FULL_RECT,Control.PRESET_MODE_MINSIZE,5)
	var shade := ColorRect.new()
	shade.color = Color("#061d42a6") if enabled else Color("#071c36d9")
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
	heading.add_theme_font_override("font",Broadcast.font())
	heading.add_theme_color_override("font_color",Color.WHITE)
	copy.add_child(heading)
	var detail := line(subtitle+("  ›" if enabled else ""),21)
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
static func park_preview(data: Dictionary) -> TextureRect:
	var view := TextureRect.new()
	view.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	view.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	if data.is_empty() or not data.get("radii") is Array or data["radii"].size()!=97:
		view.texture = preload("res://assets/menu_field.svg")
		return view
	var radii: Array = data["radii"]
	var maximum := 1.0
	for value in radii:
		maximum = maxf(maximum,float(value))
	var points := PackedStringArray(["180,248"])
	var scale := 215.0/maximum
	for i in range(97):
		var angle := lerpf(-PI/4.0,PI/4.0,float(i)/96.0)
		var radius := float(radii[i])*scale
		points.append("%.2f,%.2f" % [180.0+sin(angle)*radius,248.0-cos(angle)*radius])
	var svg := '<svg xmlns="http://www.w3.org/2000/svg" width="360" height="270" viewBox="0 0 360 270"><rect width="360" height="270" rx="14" fill="#e4f1f7"/><polygon points="%s" fill="#459454" stroke="#1e6544" stroke-width="5"/><path d="M180 248L134 202 180 156 226 202Z" fill="#bd8b61" stroke="#f8f4df" stroke-width="2"/><path d="M180 233L148 201 180 169 212 201Z" fill="#73ab65"/><circle cx="180" cy="202" r="7" fill="#cf9569"/><path d="M180 248L134 202M180 248L226 202" stroke="#fff9e3" stroke-width="2"/><g fill="#fff"><rect x="176" y="244" width="8" height="8"/><rect x="130" y="198" width="8" height="8"/><rect x="176" y="152" width="8" height="8"/><rect x="222" y="198" width="8" height="8"/></g></svg>' % " ".join(points)
	var image := Image.new()
	if image.load_svg_from_string(svg)==OK:
		view.texture = ImageTexture.create_from_image(image)
	else:
		view.texture = preload("res://assets/menu_field.svg")
	return view
