extends Node3D

const BallSim = preload("res://engine/ball_sim.gd")
const AimPad = preload("res://ui/aim_pad.gd")
const VisualStadium = preload("res://visual/stadium.gd")
const PlateView = preload("res://visual/plate_view.gd")
const BattingParkCatalog = preload("res://visual/park_catalog.gd")
const FieldCamera = preload("res://visual/field_camera.gd")
const GraphicsSettings = preload("res://visual/graphics_settings.gd")
var graphics_options := GraphicsSettings.read()
const Athlete = preload("res://visual/athlete.gd")
const BallparkAudio = preload("res://visual/ballpark_audio.gd")
const VisualTheme = preload("res://ui/visual_theme.gd")
const FieldOverlay = preload("res://ui/field_overlay.gd")
const ReplayTape = preload("res://visual/replay_tape.gd")
const BallMark = preload("res://visual/ball_mark.gd")
const ControlSettings = preload("res://engine/control_settings.gd")
const FieldGesture = preload("res://ui/field_gesture.gd")
const BroadcastStyle = preload("res://ui/broadcast_style.gd")
const PitchWheel = preload("res://ui/pitch_wheel.gd")
const HighlightCard = preload("res://ui/highlight_card.gd")
var highlight: HighlightCard
var angle_button: Button
var hud_root: Control
var hud_canvas: Control
var previous_game_back: bool = true
const MenuChrome = preload("res://ui/menu_ui.gd")
var score_body: VBoxContainer
var pitcher_body: VBoxContainer
var batter_body: VBoxContainer
var batter_name: Label
var pitcher_name: Label
var pitcher_detail: Label
var batter_detail: Label
var speed_value: Label
var pitch_caption: Label
var pad_toggle: Button
var pad_open: bool = false
var batting_actions: VBoxContainer
var left_handed: bool = false
var block_controls: Array[Control] = []
var control_options := ControlSettings.read()
var gesture := FieldGesture.new()
var top_panel: PanelContainer
var bottom_panel: PanelContainer
var action_deck: HBoxContainer
var pitch_grid: PitchWheel
var pitch_keys: Array[Button] = []
var instruction: Label
var pause_button: Button
var contact_button: Button
var strong_button: Button
var paused_play: bool = false
var idle_clock: float = 0.0
var view_prepared: bool = true
var practice_result_seen: bool = false
var overlay: FieldOverlay
var replay := ReplayTape.new()
var replay_button: Button
var navigation: HBoxContainer
var feedback: Label
var replay_status: String = ""
var follow_ready: bool = false
var practice_accum: float = 0.0
var speed_select: OptionButton
var practice_speed: float = GraphicsSettings.batting_rate(graphics_options)
var pitch_destination := Vector2.ZERO
var pitch_path: Array[Vector3] = []
var pitch_path_clock: float = 0.0
var last_feedback: String = ""
var last_pitch_position := Vector3.ZERO
var timing_cue_sent: bool = false
var previous_pitch_valid: bool = false
var previous_pitch_point := Vector2.ZERO
var previous_pitch_projected: bool = false
var tempo_button: Button
var action_touch: int = -1
const PITCH_NAMES := {"FAST":"ストレート","SLIDER":"スライダー","FORK":"フォーク","CURVE":"カーブ","CHANGE":"チェンジアップ","CUTTER":"カットボール","SINKER":"シンカー","SHOOT":"シュート","SPLIT":"スプリット","VSLIDER":"縦スライダー","SLOWCURVE":"スローカーブ","KNUCKLE":"ナックル","TWOSEAM":"ツーシーム","SWEEPER":"スイーパー","KNUCKLECURVE":"ナックルカーブ","SLURVE":"スラーブ","POWERCURVE":"パワーカーブ","SCREW":"スクリュー","ONESEAM":"ワンシーム","PALM":"パーム","SLOWBALL":"スローボール"}
var stadium: VisualStadium
var audio: BallparkAudio
var catcher: Athlete
var zone_frame: Node3D
var trail: Array[MeshInstance3D] = []
var trail_time: float = 0.0
var trail_cursor: int = 0
var visual_clock: float = 0.0
var event_banner: Label
var banner_tween: Tween
var sound_toggle: CheckButton
var sim := BallSim.new()
var ball: MeshInstance3D
var camera: Camera3D
var hud: Label
var status: Label
var home_button: Button
var pitch_button: Button
var swing_button: Button
var kind: OptionButton
var power: CheckButton
var aim_pad: AimPad
var aim := ControlSettings.AIM_CENTER
var pitches: int = 0
var contacts: int = 0
var homers: int = 0
var best: float = 0.0
var rng := RandomNumberGenerator.new()
var elapsed: float = 0.0
var pending: bool = false
var follow := Vector3.ZERO
var live_camera_state: Dictionary = {}
var live_camera_landing := Vector3.INF
var live_camera_depth := 0.0
var pitcher: Node3D
var batter_model: Node3D
var fielders: Array[Node3D] = []
var bat: MeshInstance3D
const SWING_DURATION := 0.58
var swing_left: float = 0.0

func _ready() -> void:
	rng.randomize()
	build_field()
	build_ui()
	refresh()
	RenderingServer.set_default_clear_color(Color("#9abdd4"))

func mat(color: Color) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = color
	m.roughness = 0.85
	return m

func box(parent: Node3D, pos: Vector3, dimensions: Vector3, color: Color) -> MeshInstance3D:
	var instance := MeshInstance3D.new()
	var mesh := BoxMesh.new()
	mesh.size = dimensions
	instance.mesh = mesh
	instance.material_override = mat(color)
	parent.add_child(instance)
	instance.position = pos
	return instance

func sphere(parent: Node3D, pos: Vector3, radius: float, color: Color) -> MeshInstance3D:
	var instance := MeshInstance3D.new()
	var mesh := SphereMesh.new()
	mesh.radius = radius
	mesh.height = radius * 2.0
	instance.mesh = mesh
	instance.material_override = mat(color)
	parent.add_child(instance)
	instance.position = pos
	return instance

func strip(a: Vector3, b: Vector3, width: float, color: Color) -> void:
	var d := b - a
	var m := box(self, (a + b) * 0.5, Vector3(width, 0.014, d.length()), color)
	m.rotation.y = atan2(d.x, d.z)

func player(pos: Vector3, color: Color, role: String = "fielder", number: int = 7) -> Node3D:
	var n := Athlete.new()
	add_child(n)
	n.position = pos
	n.visual_quality = int(graphics_options["quality"])
	n.web_match_visual = bool(graphics_options.get("normal_match_visual",false))
	n.build(color,role,number)
	# Match the Web silhouette without changing base distances or the rule engine.
	n.scale = Vector3.ONE*Athlete.canonical_scale(role)
	var appearance := int(graphics_options.get("mascot",0))
	if appearance>0:
		n.set_mascot(GraphicsSettings.mascot_kind(appearance,number))
	return n

func build_field() -> void:
	stadium = VisualStadium.new()
	add_child(stadium)
	GraphicsSettings.apply(get_viewport(),graphics_options)
	stadium.make(graphics_options)
	sim.configure_park(stadium.park_data,stadium.effective_weather==2)
	pitcher = player(Vector3(0, 0.16, 18.44), Color("#2765a6"), "pitcher", 18)
	pitcher.rotation.y = PI
	fielders.append(pitcher)
	batter_model = player(Vector3(1.23,0,-0.25), Color("#bd3e56"), "batter", 9)
	batter_model.rotation.y = -0.65
	bat = (batter_model as Athlete).bat
	catcher = player(Vector3(0, 0.0, -1.18), Color("#2765a6"), "catcher", 2) as Athlete
	catcher.pose("catch", 0.0)
	var jersey_no := 3
	for p in [Vector3(-18, 0, 26), Vector3(18, 0, 26), Vector3(-9, 0, 35), Vector3(9, 0, 35), Vector3(-42, 0, 72), Vector3(0, 0, 86), Vector3(42, 0, 72)]:
		var f := player(stadium.map_point(p), Color("#2765a6"), "fielder", jersey_no)
		jersey_no += 1
		f.rotation.y = PI
		fielders.append(f)
	ball = sphere(self, BallSim.RELEASE,.078,Color("#fff8e8"))
	BallMark.add_to(ball,.078)
	var bm := ball.material_override as StandardMaterial3D
	bm.emission_enabled = true
	bm.emission = Color("#fff8e8")
	bm.emission_energy_multiplier = 0.2
	for i in range(14):
		var dot := sphere(self, Vector3.ZERO, 0.029, Color("#d6ffd4"))
		var dm := dot.material_override as StandardMaterial3D
		dm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		dot.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		dot.visible = false
		trail.append(dot)
	zone_frame = Node3D.new()
	add_child(zone_frame)
	var zone_color := Color("#cee8de")
	for x in [-0.216, 0.216]:
		box(zone_frame, Vector3(x, 0.94, 0.0), Vector3(0.009, 0.88, 0.009), zone_color)
	for y in [0.50, 1.38]:
		box(zone_frame, Vector3(0, y, 0), Vector3(0.432, 0.009, 0.009), zone_color)
	camera = Camera3D.new()
	add_child(camera)
	camera.current = true
	camera.fov = 43.0
	camera.far = 750.0
	reset_camera()
	audio = BallparkAudio.new()
	add_child(audio)

func frame_batter() -> void:
	if not is_instance_valid(batter_model):
		return
	var viewport_size := get_viewport().get_visible_rect().size
	var fit := clampf((viewport_size.x/maxf(1.0,viewport_size.y))/(720.0/1472.0),0.76,1.0)
	var actor := batter_model as Athlete
	actor.show()
	var lefty := actor.handedness == "L"
	actor.scale = Vector3.ONE*1.24*fit
	actor.position.x = (-1.24 if lefty else 1.24)*fit
	actor.rotation.y = 0.65 if lefty else -0.65
	actor.pose("ready",0.0)
	# Check actual projected head geometry, not the empty corners of a
	# bounding box. Keep camera, plate, ball and input transforms fixed.
	if actor.mascot_kind=="normal" and is_instance_valid(camera):
		var original := actor.position.x
		var target := original if lefty else 1.65*fit
		# At most a small inward fallback if the original position clips.
		var inward := original*.90
		for i in range(8):
			actor.position.x = lerpf(target,inward,float(i)/7.0)
			if batter_head_in_frame(actor,viewport_size.x):
				break
			actor.position.x = original

func batter_head_in_frame(actor: Athlete,width: float) -> bool:
	if not is_instance_valid(camera) or width<=0.0:
		return false
	var margin := width*.015
	var face := actor.head.get_child(0) as MeshInstance3D
	for mesh in [face,actor.helmet_shell]:
		if not is_instance_valid(mesh):
			return false
		var part := mesh as MeshInstance3D
		var transform := part.global_transform
		for surface_index in range(part.mesh.get_surface_count()):
			var arrays := part.mesh.surface_get_arrays(surface_index)
			var vertices: PackedVector3Array = arrays[Mesh.ARRAY_VERTEX]
			for vertex in vertices:
				var point := transform*vertex
				if camera.is_position_behind(point):
					return false
				var x := camera.unproject_position(point).x
				if x<margin or x>width-margin:
					return false
	return true

func reset_camera() -> void:
	camera.position = PlateView.CAMERA_POSITION
	camera.look_at(PlateView.CAMERA_TARGET)
	camera.keep_aspect = Camera3D.KEEP_HEIGHT
	camera.near = 0.8
	camera.far = 750.0
	camera.fov = PlateView.camera_fov(str(stadium.park_data.get("id",BattingParkCatalog.id(int(graphics_options.get("park",0))))))
	follow_ready = false
	live_camera_state.clear()
	live_camera_landing = Vector3.INF
	live_camera_depth = 0.0
	swing_left = 0.0
	if is_instance_valid(catcher):
		# Catcher is physically behind the plate but would occlude the classic camera.
		catcher.hide()
	if is_instance_valid(aim_pad):
		aim_pad.set_pitching(false)
	if is_instance_valid(zone_frame):
		zone_frame.hide()
	for dot in trail:
		dot.hide()
	trail_cursor = 0
	trail_time = 0.0
	if is_instance_valid(pitcher):
		pitcher.rotation.y = PI
		(pitcher as Athlete).pose("ready", 0.0)
		(pitcher as Athlete).face("normal")
	if is_instance_valid(batter_model):
		frame_batter()
		(batter_model as Athlete).face("focus")

func selected_pitch() -> String:
	return str(kind.get_item_metadata(kind.selected))

func flash(value: String, accent: bool = false) -> void:
	if not is_instance_valid(event_banner):
		return
	if banner_tween != null and banner_tween.is_valid():
		banner_tween.kill()
	event_banner.text = value
	event_banner.modulate = Color.WHITE
	event_banner.add_theme_color_override("font_color",BroadcastStyle.YELLOW if accent else Color.WHITE)
	event_banner.show()
	banner_tween = create_tween()
	banner_tween.tween_interval(0.75)
	banner_tween.tween_property(event_banner, "modulate:a", 0.0, 0.38)
	banner_tween.tween_callback(event_banner.hide)

func swing_start_phase() -> float:
	return 0.36

func animate_visuals(dt: float, live_hit: bool) -> void:
	visual_clock += dt
	zone_frame.visible = false
	var p := pitcher as Athlete
	var hitter := batter_model as Athlete
	if pending:
		p.pose("windup", elapsed / Athlete.Forms.windup_seconds(p.from_set))
		ball.position = p.release_point()
	elif sim.phase == "pitch":
		p.pose("throw", sim.flight_time / 0.24)
	elif not live_hit and p.current_pose == "throw" and p.pose_time < 2.0:
		p.pose("throw",minf(2.0,p.pose_time+dt/0.24))
	elif not live_hit and sim.phase != "done":
		p.pose("ready", visual_clock)
	hitter.pitch_progress = clampf(sim.flight_time/maxf(0.001,sim.pitch_duration),0.0,1.0) if sim.phase=="pitch" else 0.0
	if visual_bunt():
		swing_left = maxf(0.0,swing_left-dt)
		hitter.pose("bunt",visual_clock)
	elif swing_left > 0:
		swing_left = maxf(0.0,swing_left-dt)
		var age := SWING_DURATION-swing_left
		var swing_phase := lerpf(swing_start_phase(),1.0,clampf(age/0.26,0.0,1.0)) if age<0.26 else 1.0+clampf((age-0.26)/(SWING_DURATION-0.26),0.0,1.0)
		hitter.pose("swing",swing_phase)
	else:
		hitter.pose("ready",visual_clock)
	hitter.blink(visual_clock)
	p.blink(visual_clock)
	if catcher.visible:
		catcher.blink(visual_clock)
	if sim.phase == "pitch" or live_hit:
		var rpm_axis := sim.spin.normalized()
		if rpm_axis.length_squared() > 0.1:
			ball.rotate(rpm_axis, sim.spin.length() * dt)
	# Source pitch grows only near the plate, independently of assistance.
	var assisted_pitch := sim.phase=="pitch" and not pitching_view() and batting_rate()<0.99
	ball.scale = Vector3.ONE*(PlateView.pitch_scale(sim.pitch_progress()) if sim.phase=="pitch" else 1.0)
	if assisted_pitch:
		pitch_path_clock += dt
		if pitch_path.is_empty() or pitch_path_clock>=0.065:
			pitch_path_clock = 0.0
			pitch_path.append(ball.position)
			if pitch_path.size()>8:
				pitch_path.pop_front()
	else:
		pitch_path.clear()
		pitch_path_clock = 0.0
	update_overlay(live_hit)
	if live_hit:
		trail_time += dt
		if trail_time >= 0.038:
			trail_time = 0.0
			var dot := trail[trail_cursor]
			dot.position = ball.position
			dot.visible = true
			trail_cursor = (trail_cursor + 1) % trail.size()
	else:
		for dot in trail:
			dot.hide()
		trail_cursor = 0
		trail_time = 0.0


func visual_bunt() -> bool:
	return false

func pitching_view() -> bool:
	return false

func forecast_aim() -> Vector2:
	return pitch_destination if sim.phase=="pitch" else aim

# Advance the existing SI simulation at a slower playback rate only for
# human batting. Spin, target, recorded km/h and fielding physics stay intact.
func batting_rate() -> float:
	return 1.0 if pitching_view() else practice_speed

func batting_timing_limit() -> float:
	return 2.0 if not pitching_view() and batting_rate()<=0.5 else (1.55 if not pitching_view() and batting_rate()<0.99 else 1.05)

func step_pitch_for_player(delta: float) -> void:
	practice_accum += delta*batting_rate()
	while practice_accum+0.000001>=BallSim.DT and sim.phase=="pitch":
		sim.step(BallSim.DT)
		practice_accum -= BallSim.DT
		update_timing_cue()

func vibrate_feedback(milliseconds: int) -> void:
	if bool(control_options.get("vibration",true)) and DisplayServer.get_name()!="headless":
		Input.vibrate_handheld(milliseconds)

# Practice has no selected matchup profile: retain neutral rating and use the
# same standard Web clock/ellipse as the ordinary match, not a widened z window.
func timing_cue_in_window() -> bool:
	return absf(sim.web_timing_offset())<=BallSim.web_timing_window(1)

func timing_guide_approach() -> float:
	return (-sim.web_timing_offset()-BallSim.web_timing_window(1))/(6.0/BallSim.RELEASE.z)

func timing_guide_visible() -> bool:
	return sim.web_timing_offset()<=BallSim.web_timing_window(1) and timing_guide_approach()<=1.0

func batting_cursor_radii() -> Vector2:
	return BallSim.web_bat_radii(65.0,power.button_pressed)

func update_timing_cue() -> void:
	if timing_cue_sent or pitching_view() or sim.phase!="pitch":
		return
	if timing_cue_in_window():
		timing_cue_sent = true
		if bool(control_options.get("timing_haptic",true)):
			vibrate_feedback(12)

func remember_pitch() -> void:
	if pitching_view():
		return
	previous_pitch_valid = true
	previous_pitch_projected = not sim.crossed_plate
	previous_pitch_point = Vector2(sim.last_plate.x,sim.last_plate.y) if sim.crossed_plate else pitch_destination

func tempo_key() -> String:
	return "field_speed"

func field_speed_steps() -> int:
	return ControlSettings.speed_steps(control_options,"field_speed")

func update_tempo_button() -> void:
	if is_instance_valid(tempo_button):
		tempo_button.text = "自動守備 ×%d" % ControlSettings.speed_steps(control_options,tempo_key()) if tempo_key()=="defense_speed" else "打球後 ×%d" % field_speed_steps()

func cycle_live_tempo() -> void:
	if replay.active:
		return
	var key := tempo_key()
	var old: int = ControlSettings.speed_steps(control_options,key)
	control_options[key] = 1 if old==2 else 2
	if not ControlSettings.save(control_options):
		control_options[key] = old
		status.text = "速度設定を保存できませんでした"
	update_tempo_button()

func render_ball_position() -> Vector3:
	if sim.phase in ["pitch","miss"]:
		var actor := pitcher as Athlete
		return PlateView.pitch_visual(sim.pitch_id,sim.pitch_progress(),BallSim.logical_pitch_point(sim.pitch_target),sim.pitch_bend,actor.pitch_form,actor.handedness=="L")
	# Batted-ball physics and existing field mapping remain unchanged.
	return stadium.map_point(sim.position) if is_instance_valid(stadium) else sim.position

func update_overlay(live_hit: bool) -> void:
	if not is_instance_valid(overlay):
		return
	var on := not live_hit and not paused_play and not replay.active and (pending or sim.phase in ["idle", "pitch"] or (view_prepared and idle_for_action()))
	var live_pitch := sim.phase=="pitch" and not pitching_view()
	var guided := live_pitch and batting_rate()<0.99 and bool(control_options.get("arrival_guide",true))
	var contact_ready := live_pitch and timing_cue_in_window()
	var ring := live_pitch and bool(control_options.get("timing_guide",true)) and timing_guide_visible()
	var trace := previous_pitch_valid and bool(control_options.get("show_trace",true)) and not pitching_view() and view_prepared and idle_for_action()
	overlay.set_timing_guides(ring,timing_guide_approach(),trace,previous_pitch_point,previous_pitch_projected)
	var guide_u := sim.pitch_progress()
	var guide_logical := PlateView.guide_logical(BallSim.logical_pitch_point(sim.pitch_target),sim.pitch_bend,guide_u)
	var source_point := Vector2(guide_logical.x*BallSim.ZONE_HALF_WIDTH,BallSim.ZONE_CENTER_Y-guide_logical.y*BallSim.ZONE_HALF_HEIGHT)
	overlay.set_source_pitch_guide(live_pitch and bool(control_options.get("timing_guide",true)),source_point,PlateView.guide_alpha(guide_u),guided)
	overlay.update_view(camera,aim,on,power.button_pressed,pitching_view(),ball.position,live_pitch,elapsed/0.8,pending,replay.active,forecast_aim(),pitching_view() or guided,pitch_path,contact_ready,batting_cursor_radii())

func begin_delivery(pitch_type: String,target: Vector2,speed_scale: float = 1.0,base_kmh: float = 0.0,break_scale: float = 1.0,lefty: bool = false, base_ms: float = 900.0,source_delivery: Dictionary = {}) -> void:
	if is_instance_valid(highlight):
		highlight.dismiss()
	var actor := pitcher as Athlete
	actor.pose("throw", 0.0)
	sim.start_pitch(pitch_type,target,actor.release_point(),speed_scale,base_kmh,break_scale,lefty,base_ms,source_delivery)
	var projected := sim.projected_plate()
	pitch_destination = Vector2(projected.x,projected.y)
	ball.position = render_ball_position()
	ball.scale = Vector3.ONE
	pitch_path.clear()
	pitch_path_clock = 0.0
	practice_accum = 0.0
	timing_cue_sent = false

func swing_feedback(hit: bool) -> String:
	var timing := "ジャスト" if absf(sim.timing_ms) <= 9.0 else ("早い" if sim.timing_ms > 0.0 else "遅い")
	var offset := "芯" if sim.contact_error < 0.065 else ("近い" if sim.contact_error < 0.15 else "ずれ")
	var msg := "%s %+.0f ms  /  %s %.1f cm" % [timing, sim.timing_ms, offset, sim.contact_error * 100.0]
	if not hit and sim.miss_reason == "AIM":
		msg = "ミート位置のずれ  %.1f cm  /  %s" % [sim.contact_error*100.0, timing]
	feedback.text = msg
	last_feedback = msg
	return timing

func follow_camera(point: Vector3,dt: float,destination: Vector3 = Vector3.INF,context: Dictionary = {}) -> void:
	if not follow_ready:
		follow_ready = true
		live_camera_state.clear()
		live_camera_depth = 0.0
		live_camera_landing = context.get("landing",Vector3.INF)
		if not live_camera_landing.is_finite() and sim.phase=="hit":
			var prediction: BallSim = sim.flight_copy()
			for frame in range(1920):
				if prediction.landed or prediction.phase!="hit":
					break
				prediction.step(BallSim.DT)
			live_camera_landing = Vector3(prediction.position.x,0.0,prediction.position.z)
	live_camera_depth = maxf(live_camera_depth,Vector2(point.x,point.z).length())
	var data := context.duplicate()
	data["landing"] = live_camera_landing
	data["max_travel"] = maxf(live_camera_depth,float(data.get("max_travel",0.0)))
	data["launch"] = sim.launch_angle
	data["trajectory"] = "ground" if sim.launch_angle<8.0 else ("liner" if sim.launch_angle<=22.0 else ("blooper" if sim.launch_angle>=36.0 and Vector2(live_camera_landing.x,live_camera_landing.z).length()<75.0 else "fly"))
	data["returning"] = bool(data.get("returning",false)) or sim.landed or sim.bounced_wall
	data["wall"] = sim.bounced_wall
	data["over_fence"] = sim.result=="OVER FENCE"
	data["destination"] = destination
	data["forward_speed"] = float(data.get("forward_speed",sim.velocity.z))
	data["foul"] = sim.fair_status=="foul" or (live_camera_landing.is_finite() and not BallSim.fair_position(live_camera_landing))
	data["tokyo_mesh"] = stadium.using_web_geometry
	var park: Dictionary = stadium.park_data.duplicate()
	if not park.has("id"):
		park["id"] = BattingParkCatalog.id(int(graphics_options.get("park",0)))
	var size := get_viewport().get_visible_rect().size
	live_camera_state = FieldCamera.advance_live(live_camera_state,point,maxf(0.01,size.x/maxf(1.0,size.y)),dt,data,park)
	camera.position = live_camera_state["position"]
	var target: Vector3 = live_camera_state["target"]
	var direction := target-camera.position
	if direction.length_squared()>0.001 and Vector2(direction.x,direction.z).length_squared()>0.0001:
		camera.look_at(target)
	camera.fov = float(live_camera_state["fov"])


func replay_actors() -> Array[Node3D]:
	var actors: Array[Node3D] = []
	actors.assign(fielders)
	actors.append(batter_model)
	actors.append(catcher)
	return actors

func begin_recording() -> void:
	replay.begin()
	replay.capture(0.0, ball, camera, replay_actors())
	replay_button.disabled = true

func capture_replay(dt: float, finished: bool) -> void:
	if replay.recording:
		replay.capture(dt, ball, camera, replay_actors(), finished)
		if finished:
			replay_button.disabled = not replay.ready()

func toggle_replay() -> void:
	if paused_play:
		return
	cancel_inputs()
	idle_clock = 0.0
	if replay.active:
		replay.stop(ball,camera,replay_actors())
		finish_replay()
		return
	if not replay.start(ball,camera,replay_actors()):
		return
	highlight.dismiss()
	angle_button.text = "別角度"
	angle_button.show()
	replay_status = status.text
	status.text = "リプレイ  /  0.72×"
	replay_button.text = "停止"
	refresh_controls()
	if banner_tween != null and banner_tween.is_valid():
		banner_tween.kill()
	event_banner.text = "REPLAY"
	event_banner.modulate = Color.WHITE
	event_banner.add_theme_color_override("font_color",BroadcastStyle.LIGHT)
	event_banner.show()
	for dot in trail:
		dot.hide()

func finish_replay() -> void:
	angle_button.hide()
	idle_clock = 0.0
	replay_button.text = "再生"
	status.text = replay_status
	event_banner.hide()
	refresh()
	update_overlay(false)

func tick_replay(dt: float) -> bool:
	if not replay.active:
		return false
	if not replay.tick(dt,ball,camera,replay_actors()):
		finish_replay()
	else:
		update_overlay(false)
	return true

func label(text: String, font_size: int) -> Label:
	var l := Label.new()
	l.text = text
	l.add_theme_font_size_override("font_size", font_size)
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	return l

func button(text: String) -> Button:
	var b := Button.new()
	b.text = text
	b.custom_minimum_size = Vector2(0, 76)
	b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	b.add_theme_font_size_override("font_size", 25)
	return b

func small_button(text: String, height: int = 48, font_size: int = 20) -> Button:
	var b := button(text)
	b.custom_minimum_size.y = height
	b.add_theme_font_size_override("font_size", font_size)
	BroadcastStyle.button(b,true)
	return b

func hud_label(text: String, font_size: int, color: Color = Color.WHITE) -> Label:
	var l := label(text, font_size)
	l.modulate = color
	l.add_theme_font_override("font",BroadcastStyle.font())
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	l.add_theme_color_override("font_outline_color", Color("#04142c"))
	l.add_theme_constant_override("outline_size", 3)
	return l

func build_ui() -> void:
	var canvas := CanvasLayer.new()
	add_child(canvas)
	# Keep the field overlay on the full camera viewport. Scale only the
	# broadcast controls into the safe area so input projection stays intact.
	hud_canvas = Control.new()
	canvas.add_child(hud_canvas)
	hud_canvas.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	hud_canvas.mouse_filter = Control.MOUSE_FILTER_IGNORE
	overlay = FieldOverlay.new()
	hud_canvas.add_child(overlay)
	overlay.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	hud_root = Control.new()
	hud_canvas.add_child(hud_root)
	hud_root.theme = VisualTheme.make()
	hud_root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	previous_game_back = get_tree().quit_on_go_back
	get_tree().quit_on_go_back = false
	hud_canvas.resized.connect(layout_hud)
	layout_hud()
	left_handed = bool(control_options["left_handed"])
	top_panel = PanelContainer.new()
	top_panel.add_theme_stylebox_override("panel", BroadcastStyle.gloss("header",Vector2(720,86)))
	hud_root.add_child(top_panel)
	top_panel.set_anchors_and_offsets_preset(Control.PRESET_TOP_WIDE)
	top_panel.offset_bottom = 86
	var bar := HBoxContainer.new()
	bar.add_theme_constant_override("separation", 7)
	top_panel.add_child(bar)
	var brand := TextureRect.new()
	brand.texture = preload("res://assets/nightball-logo.png")
	brand.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	brand.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	brand.custom_minimum_size = Vector2(100,64)
	brand.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	brand.mouse_filter = Control.MOUSE_FILTER_IGNORE
	bar.add_child(brand)
	navigation = HBoxContainer.new()
	navigation.add_theme_constant_override("separation", 5)
	bar.add_child(navigation)
	home_button = small_button("戻る", 68, 21)
	home_button.custom_minimum_size.x = 76
	navigation.add_child(home_button)
	home_button.pressed.connect(exit_to_menu)
	replay_button = small_button("再生", 68, 21)
	replay_button.custom_minimum_size.x = 76
	navigation.add_child(replay_button)
	replay_button.disabled = true
	replay_button.pressed.connect(toggle_replay)
	pause_button = small_button("停止", 68, 21)
	pause_button.custom_minimum_size.x = 76
	navigation.add_child(pause_button)
	pause_button.pressed.connect(toggle_pause)
	pad_toggle = small_button("設定", 68, 21)
	pad_toggle.custom_minimum_size.x = 76
	pad_toggle.toggle_mode = true
	navigation.add_child(pad_toggle)
	pad_toggle.toggled.connect(toggle_pad)
	block_controls.append(top_panel)
	# Independently anchored cards leave the 3D view exposed.
	score_body = BroadcastStyle.card(hud_root, Vector2.ZERO, Rect2(16, 100, 278, 200))
	hud = hud_label("PRACTICE", 25)
	score_body.add_child(hud)
	block_controls.append(score_body.get_parent() as Control)
	pitcher_body = BroadcastStyle.card(hud_root, Vector2(1,0), Rect2(-408,100,392,132))
	pitcher_name = hud_label("投手   #18", 28)
	pitcher_body.add_child(pitcher_name)
	pitcher_detail = hud_label("投球練習相手", 20, BroadcastStyle.LIGHT)
	pitcher_body.add_child(pitcher_detail)
	block_controls.append(pitcher_body.get_parent() as Control)
	batter_body = BroadcastStyle.card(hud_root, Vector2(0,1), Rect2(16,-151,392,132))
	batter_name = hud_label("打者   #9", 28)
	batter_body.add_child(batter_name)
	batter_detail = hud_label("打撃練習", 21, BroadcastStyle.LIGHT)
	batter_body.add_child(batter_detail)
	block_controls.append(batter_body.get_parent() as Control)
	var speed_body := BroadcastStyle.card(hud_root, Vector2.ONE, Rect2(-228,-147,212,128), Color("#132134f5"))
	pitch_caption = hud_label("READY", 19)
	speed_body.add_child(pitch_caption)
	speed_value = hud_label("— km/h", 36, BroadcastStyle.YELLOW)
	speed_body.add_child(speed_value)
	block_controls.append(speed_body.get_parent() as Control)
	status = hud_label("", 26)
	feedback = hud_label("", 19, Color("#c4e7ff"))
	BroadcastStyle.place(status,hud_root,Vector2(0.5,0),Rect2(-340,309,680,37))
	BroadcastStyle.place(feedback,hud_root,Vector2(0.5,0),Rect2(-340,345,680,29))
	status.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	kind = OptionButton.new()
	for key in BallSim.PITCHES.keys():
		kind.add_item(str(PITCH_NAMES.get(key,key)))
		kind.set_item_metadata(kind.item_count-1,key)
	hud_root.add_child(kind)
	kind.hide()
	pitch_grid = PitchWheel.new()
	BroadcastStyle.place(pitch_grid,hud_root,Vector2.ZERO,Rect2(16,354,522,408))
	pitch_keys.assign(pitch_grid.keys)
	pitch_grid.chosen.connect(select_pitch_index)
	power = CheckButton.new()
	hud_root.add_child(power)
	power.hide()
	# Batting switches above the speed plate, like the Web edition.
	batting_actions = VBoxContainer.new()
	batting_actions.add_theme_constant_override("separation",5)
	var action_x := 12.0 if left_handed else -198.0
	var action_anchor := Vector2(0 if left_handed else 1,1)
	BroadcastStyle.place(batting_actions,hud_root,action_anchor,Rect2(action_x,-355,186,118))
	var batting_group := ButtonGroup.new()
	contact_button = small_button("ミート",55,25)
	strong_button = small_button("強振",55,25)
	for b in [contact_button,strong_button]:
		b.toggle_mode = true
		b.button_group = batting_group
		batting_actions.add_child(b)
		block_controls.append(b)
	contact_button.set_pressed_no_signal(true)
	contact_button.pressed.connect(func(): power.button_pressed = false)
	strong_button.pressed.connect(func(): power.button_pressed = true)
	pitch_button = small_button("次の投球",62,22)
	BroadcastStyle.place(pitch_button,hud_root,Vector2(0.5,1),Rect2(-112,-219,224,62))
	pitch_button.pressed.connect(start)
	block_controls.append(pitch_button)
	swing_button = small_button("スイング",80,23)
	BroadcastStyle.place(swing_button,hud_root,action_anchor,Rect2(action_x,-225,186,72))
	# Distinguish the primary action from mode selectors without changing
	# its press/release handling or target coordinates.
	swing_button.add_theme_font_size_override("font_size",27)
	swing_button.action_mode = BaseButton.ACTION_MODE_BUTTON_PRESS
	swing_button.pressed.connect(primary_action)
	block_controls.append(swing_button)
	# The older aim pad is opt-in; a full-width control strip is never required.
	bottom_panel = PanelContainer.new()
	bottom_panel.add_theme_stylebox_override("panel",BroadcastStyle.box(Color("#082653e8"),BroadcastStyle.LIGHT))
	BroadcastStyle.place(bottom_panel,hud_root,Vector2(1 if left_handed else 0,1),Rect2(-315 if left_handed else 12,-452,303,284))
	var controls := VBoxContainer.new()
	bottom_panel.add_child(controls)
	instruction = hud_label("カーソル微調整",18)
	controls.add_child(instruction)
	action_deck = HBoxContainer.new()
	controls.add_child(action_deck)
	aim_pad = AimPad.new()
	aim_pad.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	action_deck.add_child(aim_pad)
	aim_pad.aim_changed.connect(set_player_aim)
	var row := HBoxContainer.new()
	controls.add_child(row)
	sound_toggle = CheckButton.new()
	sound_toggle.text = "音"
	sound_toggle.button_pressed = true
	sound_toggle.add_theme_font_size_override("font_size",19)
	row.add_child(sound_toggle)
	sound_toggle.toggled.connect(audio.set_enabled)
	speed_select = OptionButton.new()
	for pair in [["45%",0.45],["65%",0.65],["100%",1.0]]:
		speed_select.add_item(pair[0])
		speed_select.set_item_metadata(speed_select.item_count-1,pair[1])
	speed_select.add_theme_font_size_override("font_size",19)
	speed_select.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	row.add_child(speed_select)
	speed_select.select(clampi(int(graphics_options.get("batting_speed",0)),0,2))
	speed_select.item_selected.connect(func(index: int): practice_speed = float(speed_select.get_item_metadata(index)))
	tempo_button = small_button("打球後 ×1",50,20)
	controls.add_child(tempo_button)
	tempo_button.pressed.connect(cycle_live_tempo)
	update_tempo_button()
	bottom_panel.hide()
	block_controls.append(bottom_panel)
	event_banner = hud_label("", 39)
	event_banner.mouse_filter = Control.MOUSE_FILTER_IGNORE
	BroadcastStyle.place(event_banner,hud_root,Vector2(0.5,1),Rect2(-300,-470,600,78))
	event_banner.add_theme_stylebox_override("normal",BroadcastStyle.gloss("card",Vector2(600,78)))
	event_banner.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	event_banner.add_theme_constant_override("outline_size", 9)
	event_banner.hide()
	build_presentation()

func layout_hud() -> void:
	if not is_instance_valid(hud_root) or not is_instance_valid(hud_canvas):
		return
	var viewport_size := hud_canvas.size
	if viewport_size.x<1.0 or viewport_size.y<1.0:
		return
	var insets := MenuChrome.safe_insets(get_viewport())
	var available := Vector2(maxf(1.0,viewport_size.x-insets.x-insets.z),maxf(1.0,viewport_size.y-insets.y-insets.w))
	var factor := minf(1.0,minf(available.x/720.0,available.y/1180.0))
	hud_root.position = Vector2(insets.x,insets.y)
	hud_root.scale = Vector2.ONE*factor
	hud_root.size = available/factor

func handle_game_back() -> void:
	if not is_instance_valid(pause_button):
		return
	if pad_open:
		pad_toggle.set_pressed_no_signal(false)
		toggle_pad(false)
	else:
		toggle_pause()

func _exit_tree() -> void:
	if get_tree()!=null:
		get_tree().quit_on_go_back = previous_game_back

func build_presentation() -> void:
	highlight = HighlightCard.new()
	BroadcastStyle.place(highlight,hud_root,Vector2(0.5,0),Rect2(-252,384,504,110))
	angle_button = small_button("別角度",52,20)
	BroadcastStyle.place(angle_button,hud_root,Vector2(0,0),Rect2(16,352,150,52))
	angle_button.pressed.connect(cycle_replay_angle)
	block_controls.append(angle_button)
	angle_button.hide()

func cycle_replay_angle() -> void:
	if not replay.active:
		return
	replay.alternate_angle = not replay.alternate_angle
	angle_button.text = "通常視点" if replay.alternate_angle else "別角度"

func toggle_pad(value: bool) -> void:
	cancel_inputs()
	pad_open = value
	bottom_panel.visible = value
	# Controls are on the opposite side, so both thumbs remain usable.

func update_speed_panel() -> void:
	if sim.phase in ["pitch","hit","done"] and sim.pitch_kmh > 0.0:
		pitch_caption.text = str(PITCH_NAMES.get(sim.pitch_name,sim.pitch_name))
		speed_value.text = "%.0f km/h" % sim.pitch_kmh
	else:
		pitch_caption.text = "READY"
		speed_value.text = "— km/h"

func start() -> void:
	if paused_play or replay.active or pending or sim.phase == "pitch" or sim.phase == "hit":
		return
	reset_camera()
	idle_clock = 0.0
	view_prepared = false
	practice_result_seen = false
	pending = true
	elapsed = 0.0
	sim.phase = "idle"
	sim.position = (pitcher as Athlete).release_point()
	ball.position = render_ball_position()
	feedback.text = " "
	swing_left = 0.0
	begin_recording()
	status.text = "投球準備"
	refresh_controls()

func release_pitch() -> void:
	pending = false
	var target := Vector2(rng.randf_range(-0.28, 0.28), rng.randf_range(0.72, 1.34))
	begin_delivery(selected_pitch(), target)
	pitches += 1
	status.text = "到達予測を狙おう  /  %d%%" % roundi(batting_rate()*100.0) if batting_rate()<0.99 else "ボールを見極めよう"
	swing_button.disabled = false
	refresh()

func swing() -> void:
	if paused_play or replay.active or sim.phase != "pitch":
		return
	swing_left = SWING_DURATION
	(batter_model as Athlete).pose("swing", 0.36)
	var hit := sim.swing(aim,power.button_pressed,1.0,1.0,1.05,(batter_model as Athlete).handedness=="L",65.0,false,0.0,0.0,false,false,1,65.0,false)
	swing_feedback(hit)
	if hit:
		(batter_model as Athlete).face("happy")
		contacts += 1
		audio.cue("hit")
		flash("NICE CONTACT" if sim.exit_kmh >= 140.0 else "CONTACT", true)
		status.text = "%.1f km/h   |   %.1f deg" % [sim.exit_kmh, sim.launch_angle]
		vibrate_feedback(35)
	else:
		audio.cue("miss")
		(batter_model as Athlete).face("surprise")
		flash("SWING MISS")
		status.text = "空振り"
	swing_button.disabled = true
	refresh()

func refresh() -> void:
	hud.text = "投球 %d / HR %d" % [pitches, homers]
	batter_detail.text = "打球 %d   最長 %.1f m" % [contacts,best]
	pitcher_detail.text = "練習  /  %s" % str(PITCH_NAMES.get(selected_pitch(),selected_pitch()))
	update_speed_panel()
	refresh_controls()
	if sim.phase == "idle" and not pending:
		status.text = "打撃練習  /  自動投球" if bool(control_options["auto_pitch"]) else "打撃練習  /  投球開始をタップ"

func _physics_process(delta: float) -> void:
	if not is_instance_valid(ball) or not is_instance_valid(camera) or not is_instance_valid(aim_pad):
		return
	if paused_play:
		return
	if tick_replay(delta):
		return
	tick_auto_start(delta)
	if pending:
		elapsed += delta
		if elapsed >= Athlete.Forms.windup_seconds((pitcher as Athlete).from_set):
			release_pitch()
	var previous: String = sim.phase
	var play_delta := delta
	if sim.phase=="pitch":
		step_pitch_for_player(delta)
	elif sim.phase=="hit":
		play_delta = delta*float(field_speed_steps())
		practice_accum += play_delta
		while practice_accum+0.000001>=BallSim.DT and sim.phase=="hit":
			sim.step(BallSim.DT)
			practice_accum -= BallSim.DT
	aim_pad.set_observed(pitch_destination,sim.phase=="pitch" and batting_rate()<0.99 and bool(control_options.get("arrival_guide",true)))
	ball.position = render_ball_position()
	if sim.phase == "hit" or previous == "hit":
		var point := ball.position
		follow_camera(point,delta)
	if sim.phase == "done" and not practice_result_seen:
		practice_result_seen = true
		remember_pitch()
		cancel_inputs()
		idle_clock = 0.0
		if sim.result == "OVER FENCE":
			homers += 1
			(batter_model as Athlete).face("happy")
			audio.cue("home_run")
			stadium.celebrate(1.0)
			highlight.present("HR","HOME RUN","%.1f m  /  %.0f km/h" % [sim.distance,sim.exit_kmh],BroadcastStyle.YELLOW,1.5)
			flash("HOME RUN",true)
		elif sim.result == "TAKE":
			audio.cue("mitt")
			feedback.text = "%s  %.0f km/h" % [str(PITCH_NAMES.get(sim.pitch_name, sim.pitch_name)), sim.pitch_kmh]
		best = maxf(best, sim.distance)
		status.text = VisualTheme.event_text(sim.result) + ("   %.1f m" % sim.distance if sim.distance > 0 else "")
		stadium.update_board(sim.result, "%.1f km/h  /  %.1f m" % [sim.exit_kmh, sim.distance])
		refresh()
	animate_visuals(play_delta, sim.phase == "hit")
	capture_replay(play_delta, not pending and sim.phase == "done")

func exit_to_menu() -> void:
	get_tree().change_scene_to_file("res://scenes/menu.tscn")

func select_pitch_index(index: int) -> void:
	if paused_play or replay.active or pending or sim.phase in ["pitch", "hit"]:
		return
	kind.select(index)
	pitch_grid.update_state(index,true)
	update_speed_panel()

func set_player_aim(value: Vector2) -> void:
	if paused_play or replay.active:
		return
	aim = ControlSettings.clamp_aim(value)
	aim_pad.set_aim(aim)

func cancel_inputs() -> void:
	gesture.cancel()
	if is_instance_valid(aim_pad):
		aim_pad.cancel_input()
		aim_pad.set_input_enabled(true)

func field_aim_allowed() -> bool:
	return not paused_play and not replay.active and sim.phase != "hit"

func idle_for_action() -> bool:
	return not pending and sim.phase in ["idle", "done"]

func auto_should_start() -> bool:
	return bool(control_options["auto_pitch"])

func prepare_input_view() -> void:
	if view_prepared or not idle_for_action():
		return
	reset_camera()
	ball.position = (pitcher as Athlete).release_point()
	view_prepared = true

func tick_auto_start(delta: float) -> void:
	if not idle_for_action() or not field_aim_allowed():
		idle_clock = 0.0
		return
	idle_clock += delta
	# Give the last result and replay time to be read before resetting.
	if idle_clock >= 0.65:
		prepare_input_view()
	if auto_should_start() and idle_clock >= 1.8:
		start()

func primary_action() -> void:
	if paused_play or replay.active:
		return
	cancel_inputs()
	if pitching_view():
		if idle_for_action():
			start()
	elif sim.phase == "pitch":
		swing()

func refresh_controls() -> void:
	var defense := pitching_view()
	var locked := paused_play or replay.active
	var idle := idle_for_action()
	var live_hit := sim.phase == "hit"
	pitch_button.visible = not defense and not bool(control_options["auto_pitch"]) and idle
	pitch_button.disabled = locked or not idle
	swing_button.text = "投げる" if defense else "スイング"
	swing_button.visible = not live_hit and not replay.active
	swing_button.disabled = locked or (not idle if defense else sim.phase != "pitch")
	batting_actions.visible = not defense and not live_hit and not replay.active
	contact_button.disabled = locked
	strong_button.disabled = locked
	var practice := speed_select.visible
	pitch_grid.visible = not live_hit and not replay.active
	pitch_grid.scale = Vector2.ONE if defense or practice else Vector2(0.72,0.72)
	pitch_grid.update_state(kind.selected, not locked and idle and (defense or practice), defense or practice)
	power.disabled = defense or locked
	bottom_panel.visible = pad_open and not replay.active
	instruction.text = "コース微調整" if defense else "カーソル微調整"
	if paused_play:
		instruction.text = "一時停止中"
	update_speed_panel()

func toggle_pause() -> void:
	cancel_inputs()
	paused_play = not paused_play
	pause_button.text = "再開" if paused_play else "停止"
	idle_clock = 0.0
	refresh()
	replay_button.disabled = paused_play or (not replay.active and not replay.ready())

func field_contains(point: Vector2) -> bool:
	if not is_instance_valid(hud_root) or not hud_root.get_global_rect().has_point(point):
		return false
	for c in block_controls:
		if is_instance_valid(c) and c.is_visible_in_tree() and c.get_global_rect().has_point(point):
			return false
	# Only interactive pills block aiming, not the decorative wheel.
	if pitch_grid.is_visible_in_tree() and pitch_grid.interactive:
		for b in pitch_keys:
			if b.is_visible_in_tree() and not b.disabled and b.get_global_rect().has_point(point):
				return false
	return true

func field_move(point: Vector2, touch: bool) -> void:
	var viewport_width := get_viewport().get_visible_rect().size.x
	var dpi := float(DisplayServer.screen_get_dpi()) if OS.get_name()=="Android" else 0.0
	var window_width := float(DisplayServer.window_get_size().x)
	var adjusted := ControlSettings.adjusted(point,viewport_width,control_options,touch,window_width,dpi)
	set_player_aim(ControlSettings.screen_aim(camera, adjusted, aim))

func field_press(id: int, point: Vector2, touch: bool) -> bool:
	if action_touch>=0 or aim_pad.input_active() or not field_aim_allowed() or not field_contains(point) or not gesture.begin(id):
		return false
	aim_pad.set_input_enabled(false)
	prepare_input_view()
	field_move(point, touch)
	return true

func field_release(id: int, point: Vector2, touch: bool, canceled: bool = false) -> bool:
	if not gesture.owns(id):
		return false
	var valid := not canceled and field_aim_allowed()
	if valid:
		field_move(point, touch)
	var fire := gesture.release(id,valid)
	aim_pad.set_input_enabled(true)
	if fire and bool(control_options["release_action"]):
		primary_action()
	return true

func _input(event: InputEvent) -> void:
	if not is_instance_valid(swing_button):
		return
	# A focused HUD button must not consume gameplay keys before the scene.
	# Keep action key repeat suppressed while allowing repeated aim movement.
	if event is InputEventKey and event.keycode in [KEY_SPACE,KEY_ENTER,KEY_LEFT,KEY_RIGHT,KEY_UP,KEY_DOWN] and field_aim_allowed():
		_unhandled_key_input(event)
		get_viewport().set_input_as_handled()
		return
	var handled := false
	if event is InputEventScreenTouch:
		if event.index==action_touch:
			# Consume the complete action-button gesture, including its up.
			if event.canceled or not event.pressed:
				action_touch = -1
			handled = true
		elif event.canceled:
			handled = field_release(event.index,event.position,true,true)
		elif event.pressed:
			if not swing_button.disabled and swing_button.is_visible_in_tree() and swing_button.get_global_rect().has_point(event.position):
				if action_touch<0:
					action_touch = event.index
					primary_action()
				handled = true
			else:
				handled = field_press(event.index,event.position,true)
		else:
			handled = field_release(event.index,event.position,true)
	elif event is InputEventScreenDrag:
		if event.index==action_touch:
			handled = true
		elif gesture.owns(event.index):
			if field_aim_allowed():
				field_move(event.position,true)
			handled = true
	elif event is InputEventMouseButton and event.device != InputEvent.DEVICE_ID_EMULATION and event.button_index == MOUSE_BUTTON_LEFT:
		handled = field_press(FieldGesture.MOUSE, event.position, false) if event.pressed else field_release(FieldGesture.MOUSE, event.position, false)
	elif event is InputEventMouseMotion and event.device != InputEvent.DEVICE_ID_EMULATION and gesture.owns(FieldGesture.MOUSE):
		if field_aim_allowed():
			field_move(event.position, false)
		handled = true
	if handled:
		get_viewport().set_input_as_handled()

func _unhandled_key_input(event: InputEvent) -> void:
	if not event is InputEventKey or not event.pressed:
		return
	if event.keycode == KEY_ESCAPE:
		if not event.echo:
			handle_game_back()
		get_viewport().set_input_as_handled()
		return
	if paused_play or replay.active:
		return
	if event.keycode in [KEY_SPACE, KEY_ENTER]:
		if event.echo:
			get_viewport().set_input_as_handled()
			return
		if idle_for_action() and not pitching_view():
			start()
		else:
			primary_action()
		get_viewport().set_input_as_handled()
	elif event.keycode in [KEY_LEFT, KEY_RIGHT, KEY_UP, KEY_DOWN] and field_aim_allowed():
		# Presentation mapping now matches the Web logical screen directions.
		var x := -1.0 if event.keycode == KEY_LEFT else (1.0 if event.keycode == KEY_RIGHT else 0.0)
		var y := 1.0 if event.keycode == KEY_UP else (-1.0 if event.keycode == KEY_DOWN else 0.0)
		set_player_aim(aim + Vector2(x, y) * ControlSettings.KEY_AIM_STEP)
		get_viewport().set_input_as_handled()

func _notification(what: int) -> void:
	if what==NOTIFICATION_WM_GO_BACK_REQUEST:
		handle_game_back()
		return
	if what in [NOTIFICATION_APPLICATION_FOCUS_OUT, NOTIFICATION_APPLICATION_PAUSED] and is_instance_valid(pause_button):
		handle_game_focus_lost()
	elif what in [NOTIFICATION_APPLICATION_FOCUS_IN, NOTIFICATION_APPLICATION_RESUMED] and is_instance_valid(pause_button):
		handle_game_focus_gained()

func handle_game_focus_lost() -> void:
	action_touch = -1
	cancel_inputs()
	if not paused_play:
		toggle_pause()

func handle_game_focus_gained() -> void:
	pass
