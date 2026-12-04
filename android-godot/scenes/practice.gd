extends Node3D

const BallSim = preload("res://engine/ball_sim.gd")
const AimPad = preload("res://ui/aim_pad.gd")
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

func player(pos: Vector3, color: Color) -> Node3D:
	var n := Node3D.new()
	add_child(n)
	n.position = pos
	box(n, Vector3(0, 0.39, 0), Vector3(0.38, 0.78, 0.29), Color("#e1e6e8"))
	box(n, Vector3(0, 1.03, 0), Vector3(0.63, 0.62, 0.37), color)
	sphere(n, Vector3(0, 1.58, 0), 0.30, Color("#d6a57f"))
	box(n, Vector3(0, 1.79, 0), Vector3(0.61, 0.14, 0.61), color)
	return n

func build_field() -> void:
	var light := DirectionalLight3D.new()
	add_child(light)
	light.rotation_degrees = Vector3(-52, -30, 0)
	light.light_energy = 1.1
	light.shadow_enabled = true
	var env := WorldEnvironment.new()
	env.environment = Environment.new()
	env.environment.background_mode = Environment.BG_COLOR
	env.environment.background_color = Color("#98b8cf")
	env.environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.environment.ambient_light_color = Color("#c9dff5")
	env.environment.ambient_light_energy = 0.75
	add_child(env)
	box(self, Vector3(0, -0.17, 51), Vector3(205, 0.32, 153), Color("#2b633e"))
	for i in range(-6, 7):
		box(self, Vector3(i * 13.0, 0.003, 52), Vector3(6.5, 0.009, 145), Color("#337347"))
	var dirt := Color("#ac7955")
	var diamond := box(self, Vector3(0, 0.019, 19.4), Vector3(27.44, 0.022, 27.44), dirt)
	diamond.rotation.y = PI / 4.0
	var inner := box(self, Vector3(0, 0.033, 19.4), Vector3(21.5, 0.01, 21.5), Color("#427b4a"))
	inner.rotation.y = PI / 4.0
	for p in [Vector3(0, 0.09, 0), Vector3(-19.4, 0.09, 19.4), Vector3(0, 0.09, 38.8), Vector3(19.4, 0.09, 19.4)]:
		var bag := box(self, p, Vector3(0.38, 0.11, 0.38), Color.WHITE)
		bag.rotation.y = PI / 4.0
	for side in [-1, 1]:
		strip(Vector3(0, 0.055, 0), Vector3(side * 77.78, 0.055, 77.78), 0.11, Color.WHITE)
	var mound := MeshInstance3D.new()
	var cyl := CylinderMesh.new()
	cyl.top_radius = 2.55
	cyl.bottom_radius = 2.8
	cyl.height = 0.16
	mound.mesh = cyl
	mound.material_override = mat(dirt)
	add_child(mound)
	mound.position = Vector3(0, 0.08, 18.44)
	for i in range(32):
		var a := lerpf(-PI / 4.0, PI / 4.0, float(i) / 32.0)
		var b := lerpf(-PI / 4.0, PI / 4.0, float(i + 1) / 32.0)
		var p := Vector3(sin(a), 1.9, cos(a)) * Vector3(110, 1, 110)
		var q := Vector3(sin(b), 1.9, cos(b)) * Vector3(110, 1, 110)
		var d := q - p
		var wall := box(self, (p + q) * 0.5, Vector3(0.45, 3.8, d.length() + 0.05), Color("#154350"))
		wall.rotation.y = atan2(d.x, d.z)
		for row in range(5):
			var t := (a + b) * 0.5
			var rad := 113.0 + row * 2.4
			var seat := box(self, Vector3(sin(t) * rad, 2.5 + row * 0.85, cos(t) * rad), Vector3(2.35, 0.8, 5.6), Color("#354c60") if row % 2 == 0 else Color("#405b70"))
			seat.rotation.y = t + PI / 2.0
	pitcher = player(Vector3(0, 0.16, 18.44), Color("#244d86"))
	fielders.append(pitcher)
	batter_model = player(Vector3(0.95, 0, -0.15), Color("#af3949"))
	bat = box(batter_model, Vector3(-0.25, 1.36, 0.12), Vector3(0.08, 0.9, 0.08), Color("#cba167"))
	bat.rotation.z = -0.72
	for p in [Vector3(-18, 0, 26), Vector3(18, 0, 26), Vector3(-9, 0, 35), Vector3(9, 0, 35), Vector3(-42, 0, 72), Vector3(0, 0, 86), Vector3(42, 0, 72)]:
		fielders.append(player(p, Color("#244d86")))
	ball = sphere(self, BallSim.RELEASE, BallSim.RADIUS, Color.WHITE)
	camera = Camera3D.new()
	add_child(camera)
	camera.current = true
	camera.fov = 44.0
	reset_camera()

func reset_camera() -> void:
	camera.position = Vector3(0, 1.8, -5.0)
	camera.look_at(Vector3(0, 1.0, 17.0))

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
	root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var top := PanelContainer.new()
	root.add_child(top)
	top.set_anchors_and_offsets_preset(Control.PRESET_TOP_WIDE)
	top.offset_left = 18
	top.offset_right = -18
	top.offset_top = 38
	var topbox := VBoxContainer.new()
	top.add_child(topbox)
	topbox.add_child(label("NIGHTBALL  /  ENGINE 2.0", 26))
	hud = label("", 23)
	topbox.add_child(hud)
	status = label("", 25)
	topbox.add_child(status)
	home_button = button("MENU")
	home_button.custom_minimum_size.y = 52
	home_button.focus_mode = Control.FOCUS_NONE
	topbox.add_child(home_button)
	home_button.pressed.connect(exit_to_menu)
	var bottom := PanelContainer.new()
	root.add_child(bottom)
	bottom.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_WIDE)
	bottom.offset_left = 18
	bottom.offset_right = -18
	bottom.offset_top = -430
	bottom.offset_bottom = -30
	var controls := VBoxContainer.new()
	bottom.add_child(controls)
	controls.add_child(label("AIM  /  DRAG THE CURSOR", 22))
	aim_pad = AimPad.new()
	aim_pad.size_flags_vertical = Control.SIZE_EXPAND_FILL
	controls.add_child(aim_pad)
	aim_pad.aim_changed.connect(func(v: Vector2): aim = v)
	var row := HBoxContainer.new()
	controls.add_child(row)
	kind = OptionButton.new()
	for key in BallSim.PITCHES.keys():
		kind.add_item(key)
	kind.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	kind.custom_minimum_size.y = 60
	kind.add_theme_font_size_override("font_size", 24)
	row.add_child(kind)
	power = CheckButton.new()
	power.text = "POWER"
	power.add_theme_font_size_override("font_size", 22)
	row.add_child(power)
	var actions := HBoxContainer.new()
	controls.add_child(actions)
	pitch_button = button("NEXT PITCH")
	swing_button = button("SWING")
	pitch_button.focus_mode = Control.FOCUS_NONE
	swing_button.focus_mode = Control.FOCUS_NONE
	actions.add_child(pitch_button)
	actions.add_child(swing_button)
	pitch_button.pressed.connect(start)
	swing_button.pressed.connect(swing)

func start() -> void:
	if pending or sim.phase == "pitch" or sim.phase == "hit":
		return
	reset_camera()
	pending = true
	elapsed = 0.0
	sim.phase = "idle"
	sim.position = BallSim.RELEASE
	status.text = "GET READY"
	pitch_button.disabled = true
	swing_button.disabled = true

func release_pitch() -> void:
	pending = false
	var target := Vector2(rng.randf_range(-0.28, 0.28), rng.randf_range(0.72, 1.34))
	sim.start_pitch(kind.get_item_text(kind.selected), target)
	pitches += 1
	status.text = "TRACK THE BALL"
	swing_button.disabled = false
	refresh()

func swing() -> void:
	if sim.phase != "pitch":
		return
	swing_left = 0.25
	if sim.swing(aim, power.button_pressed):
		contacts += 1
		status.text = "%.1f km/h   |   %.1f deg" % [sim.exit_kmh, sim.launch_angle]
		Input.vibrate_handheld(35)
	else:
		status.text = "SWING AND MISS"
	swing_button.disabled = true
	refresh()

func refresh() -> void:
	hud.text = "PITCHES %d   CONTACT %d   HR %d   BEST %.1f m" % [pitches, contacts, homers, best]
	if not pending:
		pitch_button.disabled = sim.phase == "pitch" or sim.phase == "hit"
		swing_button.disabled = sim.phase != "pitch"
	if sim.phase == "idle" and not pending:
		status.text = "PRACTICE  /  NEXT PITCH"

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
		best = maxf(best, sim.distance)
		status.text = sim.result + ("   %.1f m" % sim.distance if sim.distance > 0 else "")
		refresh()
	if swing_left > 0:
		swing_left = maxf(0.0, swing_left - delta)
		bat.rotation.z = -0.72 + sin((1.0 - swing_left / 0.25) * PI) * 2.4
	else:
		bat.rotation.z = -0.72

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
