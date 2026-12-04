extends Node3D

const BallSim = preload("res://engine/ball_sim.gd")
const AimPad = preload("res://ui/aim_pad.gd")
const VisualStadium = preload("res://visual/stadium.gd")
const Athlete = preload("res://visual/athlete.gd")
const BallparkAudio = preload("res://visual/ballpark_audio.gd")
const VisualTheme = preload("res://ui/visual_theme.gd")
const FieldOverlay = preload("res://ui/field_overlay.gd")
const ReplayTape = preload("res://visual/replay_tape.gd")
const BallMark = preload("res://visual/ball_mark.gd")
const ControlSettings = preload("res://engine/control_settings.gd")
const FieldGesture = preload("res://ui/field_gesture.gd")
var control_options := ControlSettings.read()
var gesture := FieldGesture.new()
var top_panel: PanelContainer
var bottom_panel: PanelContainer
var action_deck: HBoxContainer
var pitch_grid: GridContainer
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
var practice_speed: float = 1.0
var last_feedback: String = ""
var last_pitch_position := Vector3.ZERO
const PITCH_NAMES := {"FAST":"ストレート","SLIDER":"スライダー","FORK":"フォーク","CURVE":"カーブ","CHANGE":"チェンジアップ","CUTTER":"カットボール"}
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
var aim := Vector2(0.0, 1.02)
var pitches: int = 0
var contacts: int = 0
var homers: int = 0
var best: float = 0.0
var rng := RandomNumberGenerator.new()
var elapsed: float = 0.0
var pending: bool = false
var follow := Vector3.ZERO
var pitcher: Node3D
var batter_model: Node3D
var fielders: Array[Node3D] = []
var bat: MeshInstance3D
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
	n.build(color, role, number)
	return n

func build_field() -> void:
	stadium = VisualStadium.new()
	add_child(stadium)
	stadium.make()
	pitcher = player(Vector3(0, 0.16, 18.44), Color("#2765a6"), "pitcher", 18)
	pitcher.rotation.y = PI
	fielders.append(pitcher)
	batter_model = player(Vector3(0.91, 0, -0.15), Color("#bd3e56"), "batter", 9)
	batter_model.rotation.y = -PI / 2
	bat = (batter_model as Athlete).bat
	catcher = player(Vector3(0, 0.0, -1.18), Color("#2765a6"), "catcher", 2) as Athlete
	catcher.pose("catch", 0.0)
	var jersey_no := 3
	for p in [Vector3(-18, 0, 26), Vector3(18, 0, 26), Vector3(-9, 0, 35), Vector3(9, 0, 35), Vector3(-42, 0, 72), Vector3(0, 0, 86), Vector3(42, 0, 72)]:
		var f := player(p, Color("#2765a6"), "fielder", jersey_no)
		jersey_no += 1
		f.rotation.y = PI
		fielders.append(f)
	ball = sphere(self, BallSim.RELEASE, BallSim.RADIUS, Color("#fff8e8"))
	BallMark.add_to(ball, BallSim.RADIUS)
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
	camera.far = 300.0
	reset_camera()
	audio = BallparkAudio.new()
	add_child(audio)

func reset_camera() -> void:
	camera.position = Vector3(0.26, 1.70, -5.65)
	camera.look_at(Vector3(0.12, 1.14, 8.5))
	camera.fov = 49.0
	follow_ready = false
	if is_instance_valid(catcher):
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
		batter_model.rotation.y = -PI / 2
		(batter_model as Athlete).pose("ready", 0.0)
		(batter_model as Athlete).face("focus")

func selected_pitch() -> String:
	return str(kind.get_item_metadata(kind.selected))

func flash(value: String, accent: bool = false) -> void:
	if not is_instance_valid(event_banner):
		return
	if banner_tween != null and banner_tween.is_valid():
		banner_tween.kill()
	event_banner.text = value
	event_banner.modulate = Color("#c5ff94") if accent else Color.WHITE
	event_banner.show()
	banner_tween = create_tween()
	banner_tween.tween_interval(0.75)
	banner_tween.tween_property(event_banner, "modulate:a", 0.0, 0.38)
	banner_tween.tween_callback(event_banner.hide)

func animate_visuals(dt: float, live_hit: bool) -> void:
	visual_clock += dt
	zone_frame.visible = false
	var p := pitcher as Athlete
	var hitter := batter_model as Athlete
	if pending:
		p.pose("windup", elapsed / 0.8)
		ball.position = p.release_point()
	elif sim.phase == "pitch":
		p.pose("throw", sim.flight_time / 0.24)
	elif not live_hit and sim.phase != "done":
		p.pose("ready", 0.0)
	if swing_left > 0:
		swing_left = maxf(0.0, swing_left - dt)
		hitter.pose("swing", 0.36 + 0.64 * (1.0 - swing_left / 0.34))
	else:
		hitter.pose("ready", 0.0)
	hitter.blink(visual_clock)
	p.blink(visual_clock)
	if catcher.visible:
		catcher.blink(visual_clock)
	if sim.phase == "pitch" or live_hit:
		var rpm_axis := sim.spin.normalized()
		if rpm_axis.length_squared() > 0.1:
			ball.rotate(rpm_axis, sim.spin.length() * dt)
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


func pitching_view() -> bool:
	return false

func update_overlay(live_hit: bool) -> void:
	if not is_instance_valid(overlay):
		return
	var on := not live_hit and not paused_play and not replay.active and (pending or sim.phase in ["idle", "pitch"] or (view_prepared and idle_for_action()))
	overlay.update_view(camera, aim, on, power.button_pressed, pitching_view(), ball.position, sim.phase == "pitch" and sim.position.z < 6.5 and not pitching_view(), elapsed / 0.8, pending, replay.active)

func begin_delivery(pitch_type: String, target: Vector2, speed_scale: float = 1.0) -> void:
	var actor := pitcher as Athlete
	actor.pose("throw", 0.0)
	sim.start_pitch(pitch_type, target, actor.release_point(), speed_scale)
	ball.position = sim.position
	practice_accum = 0.0

func swing_feedback(hit: bool) -> String:
	var timing := "ジャスト" if absf(sim.timing_ms) <= 9.0 else ("早い" if sim.timing_ms > 0.0 else "遅い")
	var offset := "芯" if sim.contact_error < 0.065 else ("近い" if sim.contact_error < 0.15 else "ずれ")
	var msg := "%s %+.0f ms  /  %s %.1f cm" % [timing, sim.timing_ms, offset, sim.contact_error * 100.0]
	if not hit and sim.miss_reason == "AIM":
		msg = "ミート位置のずれ  %.1f cm  /  %s" % [sim.contact_error*100.0, timing]
	feedback.text = msg
	last_feedback = msg
	return timing

func follow_camera(point: Vector3, dt: float) -> void:
	if not follow_ready:
		follow = point
		follow_ready = true
	follow = follow.lerp(point, 1.0 - exp(-dt * 8.0))
	var target := Vector3(follow.x, maxf(follow.y, 0.5), follow.z)
	var desired := target + Vector3(0, 8.8 + clampf(target.y * 0.20, 0, 7), -15.5)
	camera.position = camera.position.lerp(desired, 1.0 - exp(-dt * 4.3))
	camera.look_at(target + Vector3(0, 0, 1.6))
	camera.fov = lerpf(camera.fov, 51.0, 1.0 - exp(-dt * 2.0))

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
	replay_status = status.text
	status.text = "リプレイ  /  0.72×"
	replay_button.text = "停止"
	refresh_controls()
	if banner_tween != null and banner_tween.is_valid():
		banner_tween.kill()
	event_banner.text = "REPLAY"
	event_banner.modulate = Color("#dbff9d")
	event_banner.show()
	for dot in trail:
		dot.hide()

func finish_replay() -> void:
	idle_clock = 0.0
	replay_button.text = "リプレイ"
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

func build_ui() -> void:
	var canvas := CanvasLayer.new()
	add_child(canvas)
	var root := Control.new()
	canvas.add_child(root)
	root.theme = VisualTheme.make()
	root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	overlay = FieldOverlay.new()
	root.add_child(overlay)
	overlay.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var top := PanelContainer.new()
	top_panel = top
	root.add_child(top)
	top.set_anchors_and_offsets_preset(Control.PRESET_TOP_WIDE)
	top.offset_left = 18
	top.offset_right = -18
	top.offset_top = 26
	var topbox := VBoxContainer.new()
	top.add_child(topbox)
	var brand := label("NIGHTBALL  /  NIGHT PARK", 20)
	brand.modulate = VisualTheme.ACCENT
	topbox.add_child(brand)
	hud = label("", 27)
	topbox.add_child(hud)
	status = label("", 23)
	topbox.add_child(status)
	feedback = label(" ", 18)
	feedback.modulate = Color("#a8d5e6")
	topbox.add_child(feedback)
	navigation = HBoxContainer.new()
	topbox.add_child(navigation)
	home_button = button("メニュー")
	home_button.custom_minimum_size.y = 42
	home_button.add_theme_font_size_override("font_size",19)
	home_button.focus_mode = Control.FOCUS_NONE
	navigation.add_child(home_button)
	home_button.pressed.connect(exit_to_menu)
	replay_button = button("リプレイ")
	replay_button.custom_minimum_size.y = 42
	replay_button.add_theme_font_size_override("font_size",19)
	replay_button.disabled = true
	replay_button.focus_mode = Control.FOCUS_NONE
	navigation.add_child(replay_button)
	replay_button.pressed.connect(toggle_replay)
	pause_button = button("一時停止")
	pause_button.custom_minimum_size.y = 42
	pause_button.add_theme_font_size_override("font_size", 19)
	pause_button.focus_mode = Control.FOCUS_NONE
	navigation.add_child(pause_button)
	pause_button.pressed.connect(toggle_pause)
	var bottom := PanelContainer.new()
	bottom_panel = bottom
	root.add_child(bottom)
	bottom.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_WIDE)
	bottom.offset_left = 18
	bottom.offset_right = -18
	bottom.offset_top = -316
	bottom.offset_bottom = -22
	var controls := VBoxContainer.new()
	bottom.add_child(controls)
	instruction = label("画面を押して狙い、離してスイング", 19)
	controls.add_child(instruction)
	var deck := HBoxContainer.new()
	action_deck = deck
	deck.size_flags_vertical = Control.SIZE_EXPAND_FILL
	controls.add_child(deck)
	aim_pad = AimPad.new()
	aim_pad.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	aim_pad.size_flags_vertical = Control.SIZE_EXPAND_FILL
	deck.add_child(aim_pad)
	var actions := VBoxContainer.new()
	actions.custom_minimum_size.x = 228
	actions.size_flags_vertical = Control.SIZE_EXPAND_FILL
	deck.add_child(actions)
	pitch_button = button("投球開始")
	swing_button = button("スイング")
	swing_button.custom_minimum_size.y = 94
	VisualTheme.primary(swing_button)
	pitch_button.focus_mode = Control.FOCUS_NONE
	swing_button.focus_mode = Control.FOCUS_NONE
	actions.add_child(pitch_button)
	actions.add_child(swing_button)
	pitch_button.pressed.connect(start)
	swing_button.action_mode = BaseButton.ACTION_MODE_BUTTON_PRESS
	swing_button.pressed.connect(primary_action)
	aim_pad.aim_changed.connect(set_player_aim)
	if bool(control_options["left_handed"]):
		deck.move_child(actions, 0)
	var row := HBoxContainer.new()
	controls.add_child(row)
	kind = OptionButton.new()
	for key in BallSim.PITCHES.keys():
		kind.add_item(str(PITCH_NAMES.get(key, key)))
		kind.set_item_metadata(kind.item_count - 1, key)
	kind.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	kind.custom_minimum_size.y = 55
	kind.add_theme_font_size_override("font_size", 24)
	row.add_child(kind)
	kind.hide()
	pitch_grid = GridContainer.new()
	pitch_grid.columns = 3
	controls.add_child(pitch_grid)
	var pitch_group := ButtonGroup.new()
	for i in range(kind.item_count):
		var key_button := button(kind.get_item_text(i))
		key_button.toggle_mode = true
		key_button.button_group = pitch_group
		key_button.custom_minimum_size.y = 48
		key_button.add_theme_font_size_override("font_size", 20)
		key_button.focus_mode = Control.FOCUS_NONE
		pitch_grid.add_child(key_button)
		pitch_keys.append(key_button)
		key_button.pressed.connect(select_pitch_index.bind(i))
	pitch_keys[0].set_pressed_no_signal(true)
	power = CheckButton.new()
	power.text = "強振"
	power.add_theme_font_size_override("font_size", 22)
	row.add_child(power)
	power.hide()
	var batting_group := ButtonGroup.new()
	contact_button = button("ミート")
	strong_button = button("強振")
	for b in [contact_button, strong_button]:
		b.toggle_mode = true
		b.button_group = batting_group
		b.custom_minimum_size.y = 54
		b.focus_mode = Control.FOCUS_NONE
		row.add_child(b)
	contact_button.set_pressed_no_signal(true)
	contact_button.pressed.connect(func(): power.button_pressed = false)
	strong_button.pressed.connect(func(): power.button_pressed = true)
	sound_toggle = CheckButton.new()
	sound_toggle.text = "音"
	sound_toggle.button_pressed = true
	row.add_child(sound_toggle)
	sound_toggle.toggled.connect(audio.set_enabled)
	speed_select = OptionButton.new()
	speed_select.add_item("等速")
	speed_select.set_item_metadata(0,1.0)
	speed_select.add_item("80%")
	speed_select.set_item_metadata(1,0.8)
	speed_select.add_item("60%")
	speed_select.set_item_metadata(2,0.6)
	speed_select.add_theme_font_size_override("font_size",20)
	row.add_child(speed_select)
	speed_select.item_selected.connect(func(index: int): practice_speed = float(speed_select.get_item_metadata(index)))
	event_banner = label("", 53)
	event_banner.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root.add_child(event_banner)
	event_banner.set_anchors_and_offsets_preset(Control.PRESET_TOP_WIDE)
	event_banner.offset_top = 340
	event_banner.offset_bottom = 425
	event_banner.add_theme_color_override("font_outline_color", Color("#091827"))
	event_banner.add_theme_constant_override("outline_size", 12)
	event_banner.hide()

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
	ball.position = sim.position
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
	status.text = "ボールを見極めよう"
	swing_button.disabled = false
	refresh()

func swing() -> void:
	if paused_play or replay.active or sim.phase != "pitch":
		return
	swing_left = 0.34
	(batter_model as Athlete).pose("swing", 0.36)
	var hit := sim.swing(aim, power.button_pressed)
	swing_feedback(hit)
	if hit:
		(batter_model as Athlete).face("happy")
		contacts += 1
		audio.cue("hit")
		flash("NICE CONTACT" if sim.exit_kmh >= 140.0 else "CONTACT", true)
		status.text = "%.1f km/h   |   %.1f deg" % [sim.exit_kmh, sim.launch_angle]
		Input.vibrate_handheld(35)
	else:
		audio.cue("miss")
		(batter_model as Athlete).face("surprise")
		flash("SWING MISS")
		status.text = "空振り"
	swing_button.disabled = true
	refresh()

func refresh() -> void:
	hud.text = "投球 %d  打球 %d  HR %d  最長 %.1f m" % [pitches, contacts, homers, best]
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
		if elapsed >= 0.8:
			release_pitch()
	var previous: String = sim.phase
	practice_accum += delta * (practice_speed if sim.phase == "pitch" else 1.0)
	while practice_accum + 0.000001 >= BallSim.DT:
		sim.step(BallSim.DT)
		practice_accum -= BallSim.DT
	aim_pad.set_observed(Vector2(sim.position.x, sim.position.y), sim.phase == "pitch" and sim.position.z < 6.0)
	ball.position = sim.position
	if sim.phase == "hit" or previous == "hit":
		var point := Vector3(sim.position.x, maxf(0.5, sim.position.y), sim.position.z)
		follow_camera(point, delta)
	if sim.phase == "done" and not practice_result_seen:
		practice_result_seen = true
		cancel_inputs()
		idle_clock = 0.0
		if sim.result == "OVER FENCE":
			homers += 1
			(batter_model as Athlete).face("happy")
			audio.cue("cheer")
			flash("HOME RUN", true)
		elif sim.result == "TAKE":
			audio.cue("mitt")
			feedback.text = "%s  %.0f km/h" % [str(PITCH_NAMES.get(sim.pitch_name, sim.pitch_name)), sim.pitch_kmh]
		best = maxf(best, sim.distance)
		status.text = VisualTheme.event_text(sim.result) + ("   %.1f m" % sim.distance if sim.distance > 0 else "")
		stadium.update_board(sim.result, "%.1f km/h  /  %.1f m" % [sim.exit_kmh, sim.distance])
		refresh()
	animate_visuals(delta, sim.phase == "hit")
	capture_replay(delta, not pending and sim.phase == "done")

func exit_to_menu() -> void:
	get_tree().change_scene_to_file("res://scenes/menu.tscn")

func select_pitch_index(index: int) -> void:
	if paused_play or replay.active or pending or sim.phase in ["pitch", "hit"]:
		return
	kind.select(index)
	pitch_keys[index].set_pressed_no_signal(true)

func set_player_aim(value: Vector2) -> void:
	if paused_play or replay.active:
		return
	aim = Vector2(clampf(value.x, -0.55, 0.55), clampf(value.y, 0.43, 1.63))
	aim_pad.set_aim(aim)

func cancel_inputs() -> void:
	gesture.cancel()
	if is_instance_valid(aim_pad):
		aim_pad.cancel_input()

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
	pitch_button.visible = not defense
	pitch_button.disabled = locked or not idle
	swing_button.text = "投げる" if defense else "スイング"
	swing_button.disabled = locked or (not idle if defense else sim.phase != "pitch")
	contact_button.visible = not defense
	strong_button.visible = not defense
	contact_button.disabled = locked
	strong_button.disabled = locked
	# Practice also needs one-tap selection of the CPU's pitch.
	pitch_grid.visible = defense or speed_select.visible
	for b in pitch_keys:
		b.disabled = locked or not idle
	power.disabled = defense or locked
	bottom_panel.offset_top = -420 if pitch_grid.visible else -320
	instruction.text = ("画面を押してコースを狙い、離して投球" if defense else "画面を押して狙い、離してスイング") if bool(control_options["release_action"]) else "画面・パッドで狙い、右のボタンで操作"
	if bool(control_options["left_handed"]) and not bool(control_options["release_action"]):
		instruction.text = "画面・パッドで狙い、左のボタンで操作"
	if paused_play:
		instruction.text = "一時停止中"

func toggle_pause() -> void:
	cancel_inputs()
	paused_play = not paused_play
	pause_button.text = "再開" if paused_play else "一時停止"
	idle_clock = 0.0
	refresh()
	replay_button.disabled = paused_play or (not replay.active and not replay.ready())

func field_contains(point: Vector2) -> bool:
	return is_instance_valid(top_panel) and is_instance_valid(bottom_panel) and point.y > top_panel.get_global_rect().end.y and point.y < bottom_panel.get_global_rect().position.y

func field_move(point: Vector2, touch: bool) -> void:
	var adjusted := ControlSettings.adjusted(point, get_viewport().get_visible_rect().size.x, control_options, touch)
	set_player_aim(ControlSettings.screen_aim(camera, adjusted, aim))

func field_press(id: int, point: Vector2, touch: bool) -> bool:
	if not field_aim_allowed() or not field_contains(point) or not gesture.begin(id):
		return false
	prepare_input_view()
	field_move(point, touch)
	return true

func field_release(id: int, point: Vector2, touch: bool, canceled: bool = false) -> bool:
	if not gesture.owns(id):
		return false
	var valid := not canceled and field_aim_allowed()
	if valid:
		field_move(point, touch)
	if gesture.release(id, valid) and bool(control_options["release_action"]):
		primary_action()
	return true

func _input(event: InputEvent) -> void:
	if not is_instance_valid(swing_button):
		return
	var handled := false
	if event is InputEventScreenTouch:
		if event.canceled:
			handled = field_release(event.index, event.position, true, true)
		elif event.pressed:
			# Independent action thumb; pressing it invalidates a field release.
			if not swing_button.disabled and swing_button.is_visible_in_tree() and swing_button.get_global_rect().has_point(event.position):
				primary_action()
				handled = true
			else:
				handled = field_press(event.index, event.position, true)
		else:
			handled = field_release(event.index, event.position, true)
	elif event is InputEventScreenDrag and gesture.owns(event.index):
		if field_aim_allowed():
			field_move(event.position, true)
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
	if not event is InputEventKey or not event.pressed or event.echo:
		return
	if event.keycode == KEY_ESCAPE:
		toggle_pause()
		return
	if paused_play or replay.active:
		return
	if event.keycode in [KEY_SPACE, KEY_ENTER]:
		if idle_for_action() and not pitching_view():
			start()
		else:
			primary_action()
	elif event.keycode in [KEY_LEFT, KEY_RIGHT, KEY_UP, KEY_DOWN] and field_aim_allowed():
		var x := (-1.0 if event.keycode == KEY_LEFT else (1.0 if event.keycode == KEY_RIGHT else 0.0)) * (1.0 if pitching_view() else -1.0)
		var y := 1.0 if event.keycode == KEY_UP else (-1.0 if event.keycode == KEY_DOWN else 0.0)
		set_player_aim(aim + Vector2(x, y) * 0.055)

func _notification(what: int) -> void:
	if what in [NOTIFICATION_APPLICATION_FOCUS_OUT, NOTIFICATION_APPLICATION_PAUSED] and is_instance_valid(pause_button):
		cancel_inputs()
		if not paused_play:
			toggle_pause()
