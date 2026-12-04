extends Node3D

const BallSim = preload("res://engine/ball_sim.gd")
const AimPad = preload("res://ui/aim_pad.gd")
const VisualStadium = preload("res://visual/stadium.gd")
const Athlete = preload("res://visual/athlete.gd")
const BallparkAudio = preload("res://visual/ballpark_audio.gd")
const VisualTheme = preload("res://ui/visual_theme.gd")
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

func player(pos: Vector3, color: Color, role: String = "fielder") -> Node3D:
	var n := Athlete.new()
	add_child(n)
	n.position = pos
	n.build(color, role)
	return n

func build_field() -> void:
	stadium = VisualStadium.new()
	add_child(stadium)
	stadium.make()
	pitcher = player(Vector3(0, 0.16, 18.44), Color("#2765a6"), "pitcher")
	pitcher.rotation.y = PI
	fielders.append(pitcher)
	batter_model = player(Vector3(0.91, 0, -0.15), Color("#bd3e56"), "batter")
	batter_model.rotation.y = -PI / 2
	bat = (batter_model as Athlete).bat
	catcher = player(Vector3(0, 0.0, -1.18), Color("#2765a6"), "catcher") as Athlete
	catcher.scale = Vector3(1, 0.74, 1)
	catcher.pose("catch", 0.0)
	for p in [Vector3(-18, 0, 26), Vector3(18, 0, 26), Vector3(-9, 0, 35), Vector3(9, 0, 35), Vector3(-42, 0, 72), Vector3(0, 0, 86), Vector3(42, 0, 72)]:
		var f := player(p, Color("#2765a6"))
		f.rotation.y = PI
		fielders.append(f)
	ball = sphere(self, BallSim.RELEASE, BallSim.RADIUS, Color("#fff8e8"))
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
	camera.position = Vector3(0.02, 1.76, -5.6)
	camera.look_at(Vector3(0, 1.32, 17.0))
	camera.fov = 43.0
	if is_instance_valid(zone_frame):
		zone_frame.show()
	for dot in trail:
		dot.hide()
	trail_cursor = 0
	trail_time = 0.0
	if is_instance_valid(pitcher):
		pitcher.rotation.y = PI
		(pitcher as Athlete).pose("ready", 0.0)
	if is_instance_valid(batter_model):
		batter_model.rotation.y = -PI / 2
		(batter_model as Athlete).pose("ready", 0.0)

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
	zone_frame.visible = not live_hit and (pending or sim.phase == "pitch" or sim.phase == "idle")
	var p := pitcher as Athlete
	var hitter := batter_model as Athlete
	if pending:
		p.pose("windup", elapsed / 0.8)
	elif sim.phase == "pitch":
		p.pose("throw", sim.flight_time / 0.24)
	elif not live_hit:
		p.pose("ready", 0.0)
	if swing_left > 0:
		swing_left = maxf(0.0, swing_left - dt)
		hitter.pose("swing", 1.0 - swing_left / 0.34)
	else:
		hitter.pose("ready", 0.0)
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
	var top := PanelContainer.new()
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
	home_button = button("メニューへ")
	home_button.custom_minimum_size.y = 42
	home_button.focus_mode = Control.FOCUS_NONE
	topbox.add_child(home_button)
	home_button.pressed.connect(exit_to_menu)
	var bottom := PanelContainer.new()
	root.add_child(bottom)
	bottom.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_WIDE)
	bottom.offset_left = 18
	bottom.offset_right = -18
	bottom.offset_top = -390
	bottom.offset_bottom = -22
	var controls := VBoxContainer.new()
	bottom.add_child(controls)
	controls.add_child(label("カーソルを動かして狙う", 19))
	aim_pad = AimPad.new()
	aim_pad.size_flags_vertical = Control.SIZE_EXPAND_FILL
	controls.add_child(aim_pad)
	aim_pad.aim_changed.connect(func(v: Vector2): aim = v)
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
	power = CheckButton.new()
	power.text = "強振"
	power.add_theme_font_size_override("font_size", 22)
	row.add_child(power)
	sound_toggle = CheckButton.new()
	sound_toggle.text = "音"
	sound_toggle.button_pressed = true
	row.add_child(sound_toggle)
	sound_toggle.toggled.connect(audio.set_enabled)
	var actions := HBoxContainer.new()
	controls.add_child(actions)
	pitch_button = button("投球開始")
	swing_button = button("スイング")
	VisualTheme.primary(swing_button)
	pitch_button.focus_mode = Control.FOCUS_NONE
	swing_button.focus_mode = Control.FOCUS_NONE
	actions.add_child(pitch_button)
	actions.add_child(swing_button)
	pitch_button.pressed.connect(start)
	swing_button.pressed.connect(swing)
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
	if pending or sim.phase == "pitch" or sim.phase == "hit":
		return
	reset_camera()
	pending = true
	elapsed = 0.0
	sim.phase = "idle"
	sim.position = BallSim.RELEASE
	status.text = "投球準備"
	pitch_button.disabled = true
	swing_button.disabled = true

func release_pitch() -> void:
	pending = false
	var target := Vector2(rng.randf_range(-0.28, 0.28), rng.randf_range(0.72, 1.34))
	sim.start_pitch(selected_pitch(), target)
	pitches += 1
	status.text = "ボールを見極めよう"
	swing_button.disabled = false
	refresh()

func swing() -> void:
	if sim.phase != "pitch":
		return
	swing_left = 0.34
	if sim.swing(aim, power.button_pressed):
		contacts += 1
		audio.cue("hit")
		flash("NICE CONTACT" if sim.exit_kmh >= 140.0 else "CONTACT", true)
		status.text = "%.1f km/h   |   %.1f deg" % [sim.exit_kmh, sim.launch_angle]
		Input.vibrate_handheld(35)
	else:
		audio.cue("miss")
		flash("SWING MISS")
		status.text = "空振り"
	swing_button.disabled = true
	refresh()

func refresh() -> void:
	hud.text = "投球 %d  打球 %d  HR %d  最長 %.1f m" % [pitches, contacts, homers, best]
	if not pending:
		pitch_button.disabled = sim.phase == "pitch" or sim.phase == "hit"
		swing_button.disabled = sim.phase != "pitch"
	if sim.phase == "idle" and not pending:
		status.text = "打撃練習  /  投球開始をタップ"

func _physics_process(delta: float) -> void:
	if pending:
		elapsed += delta
		if elapsed >= 0.8:
			release_pitch()
	var previous: String = sim.phase
	sim.step(delta)
	aim_pad.set_observed(Vector2(sim.position.x, sim.position.y), sim.phase == "pitch" and sim.position.z < 6.0)
	ball.position = sim.position
	if sim.phase == "hit" or previous == "hit":
		var point := Vector3(sim.position.x, maxf(0.5, sim.position.y), sim.position.z)
		var desired := point + Vector3(0, 6.5, -12)
		camera.position = camera.position.lerp(desired, minf(delta * 3.0, 1.0))
		camera.look_at(point + Vector3(0, 0, 2))
	if previous != "done" and sim.phase == "done":
		if sim.result == "OVER FENCE":
			homers += 1
			audio.cue("cheer")
			flash("HOME RUN", true)
		elif previous == "pitch":
			audio.cue("mitt")
		best = maxf(best, sim.distance)
		status.text = VisualTheme.event_text(sim.result) + ("   %.1f m" % sim.distance if sim.distance > 0 else "")
		stadium.update_board(sim.result, "%.1f km/h  /  %.1f m" % [sim.exit_kmh, sim.distance])
		refresh()
	animate_visuals(delta, sim.phase == "hit")

func exit_to_menu() -> void:
	get_tree().change_scene_to_file("res://scenes/menu.tscn")

func _input(event: InputEvent) -> void:
	# The swing is a separate thumb target even while a finger holds the aim pad.
	if event is InputEventScreenTouch and event.pressed and is_instance_valid(swing_button):
		if swing_button.is_visible_in_tree() and not swing_button.disabled and swing_button.get_global_rect().has_point(event.position):
			swing()
			get_viewport().set_input_as_handled()

func _unhandled_key_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo:
		if event.keycode == KEY_SPACE:
			swing()
		elif event.keycode == KEY_ENTER:
			start()
