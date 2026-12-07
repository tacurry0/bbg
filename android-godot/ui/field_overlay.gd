extends Control
## Render a real, camera-projected strike zone and contact cursor on the field.
const PlateView = preload("res://visual/plate_view.gd")
var camera: Camera3D
var forecast := Vector2.ZERO
var show_forecast: bool = false
var aim := Vector2(0.0, 0.94)
var cursor_radii := Vector2(0.44,0.31)
var enabled: bool = false
var strong: bool = false
var pitching: bool = false
var observed := Vector3.ZERO
var show_ball: bool = false
var progress: float = 0.0
var show_meter: bool = false
var replaying: bool = false
var pitch_path: Array[Vector3] = []
var contact_ready: bool = false
var timing_ring: bool = false
var ring_radius: float = 16.0
var previous_pitch: Vector2 = Vector2.ZERO
var show_previous: bool = false
var previous_projected: bool = false
var source_guide: bool = false
var source_guide_point := Vector2.ZERO
var source_guide_opacity: float = 0.0
var assisted_ball: bool = false
var manual_pitch_feedback := false
var pitch_target_locked := false
var pitch_released := false
var live_ball_hint := false
var live_throw_hint := false
var live_ball_world := Vector3.ZERO
var contact_flash := false
var contact_origin := Vector3.ZERO
var contact_age := 1.0
var contact_tint := Color.WHITE

func set_source_pitch_guide(visible_guide: bool,p: Vector2,alpha: float,assist: bool) -> void:
	source_guide = visible_guide
	source_guide_point = p
	source_guide_opacity = alpha
	assisted_ball = assist

# Fixed reference-pixel minimums are converted from the logical handset
# canvas to the current virtual viewport; projection scales with aspect.
func reference_pixel() -> float:
	return size.x/390.0 if size.x>0.0 else 1.0

static func timing_radius(z: float,limit: float) -> float:
	return lerpf(16.0,70.0,clampf((z-limit)/6.0,0.0,1.0))

func set_timing_guides(ring: bool,approach: float,trace: bool,point: Vector2,projected: bool) -> void:
	timing_ring = ring
	ring_radius = lerpf(16.0,70.0,clampf(approach,0.0,1.0))
	show_previous = trace
	previous_pitch = point
	previous_projected = projected
	queue_redraw()

func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE

func project(p: Vector3) -> Vector2:
	return get_global_transform_with_canvas().affine_inverse() * camera.unproject_position(p)

func update_view(cam: Camera3D, target: Vector2, on: bool, power: bool, throw_mode: bool, ball_pos: Vector3, live_pitch: bool, windup: float, preparing: bool, playback: bool, prediction: Vector2 = Vector2.ZERO, guide: bool = false,path: Array[Vector3] = [],ready: bool = false,radii: Vector2 = Vector2.ZERO) -> void:
	forecast = prediction
	show_forecast = guide
	pitch_path = path.duplicate()
	contact_ready = ready
	camera = cam
	aim = target
	enabled = on
	strong = power
	cursor_radii = radii if radii!=Vector2.ZERO else (Vector2(0.19,0.19) if power else Vector2(0.44,0.31))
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
	if is_instance_valid(camera) and (live_ball_hint or live_throw_hint or contact_flash):
		draw_live_contact()
	if not enabled or not is_instance_valid(camera) or camera.is_position_behind(Vector3(0, 0.94, 0)):
		return
	var corners: Array[Vector2] = []
	for x in [-0.216,0.216]:
		for y in [0.50,1.38]:
			corners.append(project(PlateView.point(Vector2(x,y))))
	var rect := Rect2(corners[0],Vector2.ZERO)
	for p in corners:
		rect = rect.expand(p)
	var px := reference_pixel()
	draw_rect(rect, Color(0.80,0.93,1.0,0.045))
	draw_rect(rect, Color(1,1,1,0.36), false, 1.05*px)
	var arm := minf(11.0*px,rect.size.x*0.14)
	for corner in [Vector2(0,0),Vector2(1,0),Vector2(1,1),Vector2(0,1)]:
		var pt: Vector2 = rect.position + corner * rect.size
		var d: Vector2 = Vector2.ONE - corner * 2.0
		draw_polyline(PackedVector2Array([pt+Vector2(d.x*arm,0),pt,pt+Vector2(0,d.y*arm)]),Color(1,1,1,0.9),2.2*px,true)
	for i in [1,2]:
		var x := rect.position.x + rect.size.x * float(i) / 3.0
		var y := rect.position.y + rect.size.y * float(i) / 3.0
		draw_line(Vector2(x,rect.position.y), Vector2(x,rect.end.y), Color(1,1,1,0.13),0.85*px,true)
		draw_line(Vector2(rect.position.x,y),Vector2(rect.end.x,y),Color(0.9,0.96,1.0,0.23),1,true)
	if manual_pitch_feedback and pitching:
		# One high-contrast target; the live ball is never covered by a
		# second forecast ring. Lock the target during the delivery.
		if not pitch_released:
			draw_manual_pitch_target(rect,px)
		return
	var center := project(PlateView.point(aim))
	var color := Color("#ffce96") if pitching else (Color("#ff9233") if strong else Color("#ffec47"))
	# The visible batSize excludes the Web's +.07 ball-contact padding.
	var rx := maxf(9.0*px,absf(project(PlateView.point(aim+Vector2(0.216*cursor_radii.x,0))).x-center.x))
	var ry := maxf(8.0*px,absf(project(PlateView.point(aim-Vector2(0,0.44*cursor_radii.y))).y-center.y))
	if pitching:
		rx = 11.0*px
		ry = 11.0*px
	# Match the original yellow/orange cursor and white center ticks.
	var points := PackedVector2Array()
	for i in range(64):
		var t := float(i)*TAU/64.0
		points.append(center+Vector2(cos(t)*rx,sin(t)*ry))
	draw_colored_polygon(points,Color(color.r,color.g,color.b,0.08))
	points.append(points[0])
	draw_polyline(points,Color("#18212c"),4.0,true)
	draw_polyline(points,color,2.8,true)
	if not pitching:
		var inner := PackedVector2Array()
		for point in points:
			inner.append(center+(point-center)*0.42)
		draw_polyline(inner,Color(1,0.95,0.73,0.78),1.8,true)
	for i in range(4):
		var axis := Vector2.RIGHT.rotated(float(i)*PI/2)
		draw_line(center+axis*4,center+axis*11,Color.WHITE,2.8,true)
	if show_previous:
		var pp := project(PlateView.point(previous_pitch))
		var tint := Color("#b9ddff")
		draw_circle(pp,10,Color("#081624a0"))
		if previous_projected:
			for i in range(8):
				var start := TAU*float(i)/8.0
				draw_arc(pp,13,start,start+.39,5,tint,2,true)
		else:
			draw_arc(pp,13,0,TAU,32,tint,2,true)
		var trace_text := "前球（予測）" if previous_projected else "前球"
		var trace_font := get_theme_default_font()
		var trace_width := trace_font.get_string_size(trace_text,HORIZONTAL_ALIGNMENT_LEFT,-1,18).x
		draw_string(trace_font,pp+Vector2(-trace_width*.5,-18),trace_text,HORIZONTAL_ALIGNMENT_LEFT,-1,18,tint)
	if show_forecast:
		var fp := project(PlateView.point(forecast))
		draw_circle(fp,16.0,Color("#071523b0"))
		draw_circle(fp,5.0,Color("#9feaff"))
		for i in range(16):
			var a0 := TAU*float(i)/16
			draw_arc(fp,31.0,a0,a0+0.14,3,Color("#9feaff"),2.5,true)
		var font := get_theme_default_font()
		var label := "到達予想"
		var w := font.get_string_size(label,HORIZONTAL_ALIGNMENT_LEFT,-1,19).x
		draw_rect(Rect2(fp+Vector2(-w/2-4,35),Vector2(w+8,25)),Color("#071523c9"))
		draw_string(font,fp+Vector2(-w/2,54),label,HORIZONTAL_ALIGNMENT_LEFT,-1,19,Color("#d9faff"))
	# Keep the optional slow-speed accessibility trail; at normal speed the
	# projected mesh and Web plate guide remain distinct.
	if show_ball and assisted_ball and not camera.is_position_behind(observed):
		var bp := project(observed)
		var previous := bp
		for i in range(pitch_path.size()-1,-1,-1):
			if camera.is_position_behind(pitch_path[i]):
				continue
			var point := project(pitch_path[i])
			var alpha := 0.18+0.62*float(i+1)/maxf(1.0,float(pitch_path.size()))
			draw_line(previous,point,Color(0.03,0.08,0.14,alpha),6.0,true)
			draw_line(previous,point,Color(0.65,0.94,1.0,alpha),3.0,true)
			previous = point
		var rim := Color("#a6ff70") if contact_ready else Color("#fff1a1")
		draw_circle(bp,8.0,Color("#17202c"))
		draw_circle(bp,6.0,Color("#fffdf2"))
		draw_arc(bp,13.0,0,TAU,32,Color("#081624"),5.0,true)
		draw_arc(bp,13.0,0,TAU,32,rim,2.5,true)
		if contact_ready:
			draw_arc(bp,19.0,0,TAU,32,rim,2.0,true)
		if timing_ring:
			# At normal speed do not disclose a new future course. The ring
			# follows the visible ball unless the arrival guide is enabled.
			var ring_center := project(PlateView.point(forecast)) if show_forecast else bp
			var ring_color := Color("#a6ff70") if contact_ready else Color("#fff4c6")
			draw_arc(ring_center,ring_radius,0,TAU,48,Color("#071523b0"),5,true)
			draw_arc(ring_center,ring_radius,0,TAU,48,ring_color,2.5,true)
	if source_guide and source_guide_opacity>0.0:
		var gp := project(PlateView.point(source_guide_point))
		var edge := project(PlateView.point(source_guide_point+Vector2(PlateView.BALL_RADIUS*1.25/PlateView.WIDTH_SCALE,0)))
		var r := clampf(absf(edge.x-gp.x),4.5*px,9.0*px)
		var alpha := source_guide_opacity
		draw_circle(gp,r,Color(1.0,0.965,0.918,alpha))
		draw_arc(gp,r,0,TAU,32,Color(0.337,0.216,0.216,alpha),px,true)
		for side in [-1.0,1.0]:
			var seam := PackedVector2Array()
			for i in range(13):
				var t := float(i)/12.0
				var pos := Vector2(float(side)*r*(0.37+0.94*t*(1.0-t)),r*0.82*(2.0*t-1.0))
				seam.append(gp+pos.rotated(-0.38))
			draw_polyline(seam,Color(0.718,0.243,0.227,alpha),maxf(px,r*0.17),true)
	if show_meter:
		var p := Vector2(size.x*0.25,rect.end.y+18)
		var w := size.x*0.5
		draw_rect(Rect2(p,Vector2(w,6)),Color(0.06,0.14,0.20,0.9))
		draw_rect(Rect2(p,Vector2(w*clampf(progress,0,1),6)),color)

func draw_manual_pitch_target(zone: Rect2,px: float) -> void:
	var center := project(PlateView.point(aim))
	var tint := Color("#ffda70") if pitch_target_locked else Color("#b7f9ff")
	var r := 9.0*px
	draw_circle(center,r,Color("#10233888"),true,-1,true)
	draw_arc(center,r,0.0,TAU,48,Color("#101a28"),4.5*px,true)
	draw_arc(center,r,0.0,TAU,48,tint,2.0*px,true)
	for i in range(4):
		var axis := Vector2.RIGHT.rotated(float(i)*PI/2.0)
		draw_line(center+axis*(r+2.0*px),center+axis*(r+7.0*px),Color("#101a28"),4.0*px,true)
		draw_line(center+axis*(r+2.0*px),center+axis*(r+7.0*px),tint,2.0*px,true)
	draw_circle(center,1.7*px,Color.WHITE,true,-1,true)
	if show_meter:
		var pos := Vector2(zone.position.x,zone.end.y+12.0*px)
		var h := 4.0*px
		draw_rect(Rect2(pos,Vector2(zone.size.x,h)),Color("#102338d9"))
		draw_rect(Rect2(pos,Vector2(zone.size.x*clampf(progress,0.0,1.0),h)),tint)

# Actual projected ball only. No prediction, screen-edge teleport, or
# physical radius change. The hint disappears after pickup/review/replay.
func draw_live_contact() -> void:
	var px := reference_pixel()
	if (live_ball_hint or live_throw_hint) and not camera.is_position_behind(live_ball_world):
		var center := project(live_ball_world)
		var true_radius := absf(project(live_ball_world+camera.global_transform.basis.x*PlateView.BALL_RADIUS).x-center.x)
		var min_radius := (3.6 if live_throw_hint else 3.2)*px
		if true_radius<min_radius and Rect2(Vector2.ZERO,size).grow(-min_radius*2.0).has_point(center):
			draw_circle(center,min_radius+1.2*px,Color("#102033e8"),true,-1,true)
			draw_circle(center,min_radius,Color("#fffbed"),true,-1,true)
			if live_throw_hint:
				draw_arc(center,min_radius+2.0*px,0.0,TAU,24,Color("#a9eaff"),1.0*px,true)
	if contact_flash and not camera.is_position_behind(contact_origin):
		var center := project(contact_origin)
		var u := clampf(contact_age/0.18,0.0,1.0)
		if Rect2(Vector2.ZERO,size).has_point(center):
			var tint := contact_tint
			tint.a = (1.0-u)*0.88
			var radius := lerpf(8.0,25.0,u)*px
			draw_arc(center,radius,0.0,TAU,36,tint,1.8*px,true)
			for i in range(6):
				var axis := Vector2.RIGHT.rotated(float(i)*TAU/6.0)
				draw_line(center+axis*(radius+2.0*px),center+axis*(radius+7.0*px),tint,1.7*px,true)
