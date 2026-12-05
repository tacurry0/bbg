extends Control
## Visual-only equivalent of Web v323 thumbPreview(). The native engine's
## existing adjustment function is the single source of truth for offsets.
const Controls = preload("res://engine/control_settings.gd")
var options: Dictionary = {"left_handed":false,"shift":64.0,"lift":80.0}

func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	resized.connect(queue_redraw)

func set_options(value: Dictionary) -> void:
	options = value.duplicate()
	queue_redraw()

func preview_scale() -> float:
	return minf(size.x/390.0,size.y/220.0)

func preview_points() -> PackedVector2Array:
	var finger := Vector2(size.x*.5,size.y*.78)
	var delta := Controls.adjusted(Vector2.ZERO,390.0,options,true)
	return PackedVector2Array([finger,finger+delta*preview_scale()])

func _draw() -> void:
	if size.x<=0 or size.y<=0:
		return
	draw_rect(Rect2(Vector2.ZERO,size),Color("#e7f4fb"))
	draw_rect(Rect2(Vector2.ZERO,size),Color("#9bc4de"),false,2)
	var points := preview_points()
	var finger: Vector2 = points[0]
	var target: Vector2 = points[1]
	draw_line(Vector2(size.x*.5,12),Vector2(size.x*.5,size.y-12),Color("#c5dce9"),1)
	draw_line(Vector2(12,finger.y),Vector2(size.x-12,finger.y),Color("#c5dce9"),1)
	draw_line(finger,target,Color("#397fa7"),3,true)
	draw_circle(finger,19,Color("#a8cce2"))
	draw_arc(finger,19,0,TAU,48,Color("#286b96"),2,true)
	draw_circle(finger,7,Color("#286b96"))
	draw_circle(target,17,Color("#ffffffb8"))
	draw_arc(target,17,0,TAU,48,Color("#086aaf"),3,true)
	draw_line(target-Vector2(11,0),target+Vector2(11,0),Color("#086aaf"),3,true)
	draw_line(target-Vector2(0,11),target+Vector2(0,11),Color("#086aaf"),3,true)
