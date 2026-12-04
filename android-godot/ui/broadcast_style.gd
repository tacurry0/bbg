extends RefCounted
## Classic NIGHTBALL broadcast chrome, kept separate from menu/LAB theme.
const BLUE := Color("#1768c4")
const LIGHT := Color("#a8ddff")
const NAVY := Color("#082653")
const YELLOW := Color("#ffe436")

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

static func button(b: Button, pill: bool = false) -> void:
	var radius := 22 if pill else 9
	b.add_theme_stylebox_override("normal", box(Color("#155fa9"), LIGHT, radius, 3))
	b.add_theme_stylebox_override("hover", box(Color("#288bdc"), Color.WHITE, radius, 3))
	b.add_theme_stylebox_override("pressed", box(Color("#97d8ff"), Color.WHITE, radius, 3))
	b.add_theme_stylebox_override("disabled", box(Color("#16395c"), Color("#6385a3"), radius, 3))
	b.add_theme_color_override("font_color", Color.WHITE)
	b.add_theme_color_override("font_hover_color", Color.WHITE)
	b.add_theme_color_override("font_pressed_color", NAVY)
	b.add_theme_color_override("font_disabled_color", Color("#a2b6ca"))
	b.add_theme_color_override("font_outline_color", Color("#092b50"))
	b.add_theme_constant_override("outline_size", 1)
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
	panel.add_theme_stylebox_override("panel", box(tint, LIGHT))
	place(panel, parent, anchors, bounds)
	var body := VBoxContainer.new()
	body.add_theme_constant_override("separation", 3)
	panel.add_child(body)
	return body
