extends RefCounted
## Classic NIGHTBALL broadcast chrome, kept separate from menu/LAB theme.
const BLUE := Color("#1768c4")
const LIGHT := Color("#a8ddff")
const NAVY := Color("#082653")
const YELLOW := Color("#ffe436")
static var cached: Dictionary = {}
static var heavy_font: SystemFont

static func box(fill: Color, edge: Color, radius: int = 12, pad: int = 6) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color = fill
	s.border_color = edge
	s.set_border_width_all(2)
	s.set_corner_radius_all(radius)
	s.content_margin_left = pad
	s.content_margin_right = pad
	s.content_margin_top = pad
	s.content_margin_bottom = pad
	s.shadow_color = Color(0.0, 0.05, 0.16, 0.48)
	s.shadow_size = 3
	s.shadow_offset = Vector2(0, 3)
	return s

static func font() -> SystemFont:
	if heavy_font == null:
		heavy_font = SystemFont.new()
		heavy_font.font_names = PackedStringArray(["Noto Sans CJK JP","Noto Sans JP","Noto Sans","sans-serif"])
		heavy_font.font_weight = 800
	return heavy_font

# Nine-slice SVG textures reproduce the original CSS gradients and inset edge.
# Cache once, independent of the number of controls and screen refreshes.
static func gloss(kind: String) -> StyleBoxTexture:
	if cached.has(kind):
		return cached[kind]
	var palette: Array = {
		"blue":["#64b4f5","#1768c4","#0d4f9e","#b2e0ff","#407ed4"],
		"active":["#e4f6ff","#7cc0ff","#3f96ec","#ffffff","#91d0ff"],
		"disabled":["#315575","#183650","#10263f","#64819e","#34526d"],
		"dark":["#205792","#061d42","#03264f","#a2dcff","#266caf"],
		"card":["#0a3e79","#020f2a","#0b2761","#8feaff","#087cf2"],
		"chip":["#194d88","#051631","#082341","#2a75c0","#1a5796"],
		"pink":["#fba8c6","#ff6498","#ce365f","#ffbacb","#e96c9b"],
		"gold":["#ffe498","#ffbf40","#ce7e06","#ffdf83","#e0ab39"],
		"green":["#c0ff79","#80e631","#43b914","#c3ff8a","#6fb339"],
		"cyan":["#8ae6ff","#46bdff","#1780cc","#9ee7ff","#39a3e0"],
		"purple":["#ebd7ff","#b886ff","#7949cb","#e1c6ff","#9f77cb"],
		"header":["#073980","#062443","#075ac6","#37b2ff","#1b69b7"]
	}.get(kind,["#64b4f5","#1768c4","#0d4f9e","#b2e0ff","#407ed4"])
	var card: bool = kind == "card"
	var radius := 23 if card else (9 if kind in ["chip","pink","gold","green","cyan","purple"] else (1 if kind == "header" else 39))
	var svg := '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="80" viewBox="0 0 240 80"><defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="%s"/><stop offset=".58" stop-color="%s"/><stop offset="1" stop-color="%s"/></linearGradient></defs><rect x="3" y="5" width="234" height="73" rx="%d" fill="#00142c" opacity=".6"/><rect x="2" y="2" width="236" height="74" rx="%d" fill="url(#g)" stroke="%s" stroke-width="%d"/><rect x="6" y="6" width="228" height="66" rx="%d" fill="none" stroke="%s" stroke-width="2" opacity=".9"/></svg>' % [palette[0],palette[1],palette[2],radius,radius,palette[3],5 if card else 2,maxi(0,radius-4),palette[4]]
	var image := Image.new()
	image.load_svg_from_string(svg)
	var style := StyleBoxTexture.new()
	style.texture = ImageTexture.create_from_image(image)
	var margin := 29 if card else (12 if radius < 12 else 37)
	style.texture_margin_left = margin
	style.texture_margin_right = margin
	style.texture_margin_top = 20
	style.texture_margin_bottom = 20
	style.content_margin_left = 8
	style.content_margin_right = 8
	style.content_margin_top = 5
	style.content_margin_bottom = 5
	cached[kind] = style
	return style

static func button(b: Button, pill: bool = false) -> void:
	b.add_theme_stylebox_override("normal", gloss("blue" if pill else "dark"))
	b.add_theme_stylebox_override("hover", gloss("blue"))
	b.add_theme_stylebox_override("pressed", gloss("active"))
	b.add_theme_stylebox_override("disabled", gloss("disabled"))
	b.add_theme_font_override("font",font())
	b.add_theme_color_override("font_color", Color.WHITE)
	b.add_theme_color_override("font_hover_color", Color.WHITE)
	b.add_theme_color_override("font_pressed_color", NAVY)
	b.add_theme_color_override("font_disabled_color", Color("#b0c2d5"))
	b.focus_mode = Control.FOCUS_NONE

static func place(node: Control, parent: Control, anchors: Vector2, bounds: Rect2) -> void:
	parent.add_child(node)
	node.anchor_left = anchors.x
	node.anchor_right = anchors.x
	node.anchor_top = anchors.y
	node.anchor_bottom = anchors.y
	node.offset_left = bounds.position.x
	node.offset_top = bounds.position.y
	node.offset_right = bounds.end.x
	node.offset_bottom = bounds.end.y

static func card(parent: Control, anchors: Vector2, bounds: Rect2, tint: Color = Color("#082653f0")) -> VBoxContainer:
	var panel := PanelContainer.new()
	panel.add_theme_stylebox_override("panel", gloss("card") if tint == Color("#082653f0") else gloss("dark"))
	place(panel, parent, anchors, bounds)
	var body := VBoxContainer.new()
	body.add_theme_constant_override("separation", 3)
	panel.add_child(body)
	return body
