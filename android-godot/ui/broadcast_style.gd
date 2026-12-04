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

# Render each rounded surface at its actual aspect ratio. A previous nine-slice
# incorrectly cut through the caps of pill buttons at narrow widths.
static func gloss(kind: String, dimensions: Vector2 = Vector2(240,80)) -> StyleBoxTexture:
	var w := maxi(16,roundi(dimensions.x/4.0)*4)
	var h := maxi(16,roundi(dimensions.y/4.0)*4)
	var key := "%s:%d:%d" % [kind,w,h]
	if cached.has(key):
		return cached[key]
	var palette: Array = {
		"blue":["#65b7fa","#1669c7","#0b4c95","#b2e0ff"],
		"active":["#e3f5ff","#7cc0ff","#3f96ec","#ffffff"],
		"disabled":["#315575","#183650","#10263f","#64819e"],
		"dark":["#205792","#061d42","#03264f","#a2dcff"],
		"card":["#105292","#03142e","#0b3069","#8feaff"],
		"chip":["#194d88","#071a37","#082341","#2a75c0"],
		"pink":["#ffbed5","#ff6498","#ce365f","#ffbacb"],
		"gold":["#fff0ab","#ffbf40","#ce7e06","#ffdf83"],
		"green":["#d1ff99","#80e631","#43b914","#c3ff8a"],
		"cyan":["#a4edff","#46bdff","#1780cc","#9ee7ff"],
		"purple":["#f1e1ff","#b886ff","#7949cb","#e1c6ff"],
		"header":["#062443","#073980","#075ac6","#37b2ff"],
		"speed":["#263746","#111d2b","#080f19","#8ac8f6"]
	}.get(kind,["#65b7fa","#1669c7","#0b4c95","#b2e0ff"])
	var is_card := kind == "card"
	var radius := 0.0 if kind == "header" else (minf(24.0,float(h)*0.20) if is_card else (minf(12.0,float(h)*0.24) if kind in ["chip","pink","gold","green","cyan","purple","speed"] else minf(float(w),float(h))*0.5-3.0))
	var border := 3.0 if is_card else (1.0 if kind == "header" else 1.8)
	var angle := 'x1="0" y1="0" x2="1" y2="0"' if kind == "header" else 'x1="0" y1="0" x2="0" y2="1"'
	var svg := '<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 %d %d"><defs><linearGradient id="g" %s><stop stop-color="%s"/><stop offset=".60" stop-color="%s"/><stop offset="1" stop-color="%s"/></linearGradient><linearGradient id="shine" x2="0" y2="1"><stop stop-color="#ffffff" stop-opacity=".30"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></linearGradient></defs>' % [w,h,w,h,angle,palette[0],palette[1],palette[2]]
	if kind != "header":
		svg += '<rect x="2" y="4" width="%d" height="%d" rx="%.2f" fill="#00142c" opacity=".60"/>' % [w-4,h-4,radius]
	svg += '<rect x="1.5" y="1.5" width="%d" height="%d" rx="%.2f" fill="url(#g)" stroke="%s" stroke-width="%.1f"/>' % [w-3,h-5,radius,palette[3],border]
	if is_card:
		svg += '<rect x="6" y="6" width="%d" height="%d" rx="%.2f" fill="none" stroke="#168dff" stroke-width="2"/><rect x="9" y="9" width="%d" height="%d" rx="%.2f" fill="none" stroke="#6edaff" stroke-opacity=".5"/>' % [w-12,h-14,maxf(0,radius-5),w-18,h-20,maxf(0,radius-8)]
	elif kind != "header":
		svg += '<rect x="4" y="4" width="%d" height="%d" rx="%.2f" fill="url(#shine)"/>' % [w-8,maxi(4,roundi(h*0.42)),maxf(1.0,radius-4)]
	svg += '</svg>'
	var image := Image.new()
	if image.load_svg_from_string(svg) != OK:
		image = Image.create(8,8,false,Image.FORMAT_RGBA8)
		image.fill(Color(palette[1]))
	var style := StyleBoxTexture.new()
	style.texture = ImageTexture.create_from_image(image)
	style.content_margin_left = 8
	style.content_margin_right = 8
	style.content_margin_top = 5
	style.content_margin_bottom = 5
	if cached.size() > 200:
		cached.erase(cached.keys()[0])
	cached[key] = style
	return style

static func button_skin(b: Button,pill: bool) -> void:
	var d := Vector2(maxf(48.0,b.size.x),maxf(40.0,b.size.y))
	b.add_theme_stylebox_override("normal",gloss("blue" if pill else "dark",d))
	b.add_theme_stylebox_override("hover",gloss("blue",d))
	b.add_theme_stylebox_override("pressed",gloss("active",d))
	b.add_theme_stylebox_override("disabled",gloss("disabled",d))

static func button(b: Button, pill: bool = false) -> void:
	button_skin(b,pill)
	b.resized.connect(func(): button_skin(b,pill))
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
	panel.add_theme_stylebox_override("panel", gloss("card",bounds.size) if tint == Color("#082653f0") else gloss("speed",bounds.size))
	place(panel, parent, anchors, bounds)
	var body := VBoxContainer.new()
	body.add_theme_constant_override("separation", 3)
	panel.add_child(body)
	return body
