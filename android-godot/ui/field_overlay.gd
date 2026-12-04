extends Control
## Render a real, camera-projected strike zone and contact cursor on the field.
var camera: Camera3D
var aim := Vector2(0.0, 1.02)
var enabled: bool = false
var strong: bool = false
var pitching: bool = false
var observed := Vector3.ZERO
var show_ball: bool = false
var progress: float = 0.0
var show_meter: bool = false
var replaying: bool = false

func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE

func project(p: Vector3) -> Vector2:
	return get_global_transform_with_canvas().affine_inverse() * camera.unproject_position(p)

func update_view(cam: Camera3D, target: Vector2, on: bool, power: bool, throw_mode: bool, ball_pos: Vector3, live_pitch: bool, windup: float, preparing: bool, playback: bool) -> void:
	camera = cam
	aim = target
	enabled = on
	strong = power
	pitching = throw_mode
	observed = ball_pos
	show_ball = live_pitch
	progress = windup
	show_meter = preparing
	replaying = playback
	queue_redraw()

func _draw() -> void:
	if replaying:
		draw_rect(Rect2(Vector2(20, size.y * 0.31), Vector2(8, 90)), Color("#c8ee85"))
		return
	if not enabled or not is_instance_valid(camera) or camera.is_position_behind(Vector3(0, 0.94, 0)):
		return
	var a := project(Vector3(-0.216, 0.50, 0))
	var b := project(Vector3(0.216, 1.38, 0))
	var rect := Rect2(Vector2(minf(a.x,b.x),minf(a.y,b.y)),Vector2(absf(a.x-b.x),absf(a.y-b.y)))
	draw_rect(rect, Color(0.66,0.88,1.0,0.08))
	draw_rect(rect, Color(0.85,0.96,1.0,0.88), false, 2.0)
	for i in [1,2]:
		var x := rect.position.x + rect.size.x * float(i) / 3.0
		var y := rect.position.y + rect.size.y * float(i) / 3.0
		draw_line(Vector2(x,rect.position.y), Vector2(x,rect.end.y), Color(0.9,0.96,1.0,0.23), 1, true)
		draw_line(Vector2(rect.position.x,y),Vector2(rect.end.x,y),Color(0.9,0.96,1.0,0.23),1,true)
	var center := project(Vector3(aim.x,aim.y,0))
	var color := Color("#ffce74") if strong or pitching else Color("#c8ff8c")
	var rx := absf(project(Vector3(aim.x + (0.20 if strong else 0.30),aim.y,0)).x - center.x)
	var radius := clampf(rx, 12, 66)
	draw_circle(center,radius,Color(color.r,color.g,color.b,0.11))
	draw_arc(center,radius,0,TAU,48,Color("#142631"),5,true)
	draw_arc(center,radius,0,TAU,48,color,2.5,true)
	for i in range(4):
		var axis := Vector2.RIGHT.rotated(float(i)*PI/2)
		draw_line(center+axis*radius*0.56,center+axis*radius*1.14,color,2.5,true)
	if show_ball and not camera.is_position_behind(observed):
		var bp := project(observed)
		draw_arc(bp,9.0,0,TAU,24,Color(1,1,0.91,0.72),2,true)
	if show_meter:
		var p := Vector2(size.x*0.25,rect.end.y+18)
		var w := size.x*0.5
		draw_rect(Rect2(p,Vector2(w,6)),Color(0.06,0.14,0.20,0.9))
		draw_rect(Rect2(p,Vector2(w*clampf(progress,0,1),6)),color)
