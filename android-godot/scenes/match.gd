extends "res://scenes/practice.gd"
## Player is the away side. Bat in the top; pitch in the bottom.
const MatchState = preload("res://engine/match_state.gd")
const FieldPlay = preload("res://engine/field_play.gd")
const MatchSave = preload("res://engine/match_save.gd")
const BASE_POS: Array[Vector3] = [
	Vector3.ZERO, Vector3(-19.4, 0, 19.4), Vector3(0, 0, 38.8),
	Vector3(19.4, 0, 19.4), Vector3.ZERO
]
const BLUE := Color("#2765a6")
const RED := Color("#bd3e56")
var state: MatchState = MatchState.new()
var field := FieldPlay.new()
var active_play: bool = false
var pitch_pending: bool = false
var cpu_decided: bool = false
var cpu_will_swing: bool = false
var cpu_aim := Vector2.ZERO
var cpu_swing_z: float = 0.0
var role_label: Label
var line_label: Label
var runner_model: Node3D
var base_models: Array[Node3D] = []
var save_failed: bool = false
var user_side: int = 0
var batter_aim := Vector2(0.0, 1.02)
var base_snapshot: Array[int] = []

func _ready() -> void:
	var restored = MatchSave.load_match()
	if restored != null:
		state = restored
	rng.randomize()
	build_field()
	build_ui()
	runner_model = player(Vector3.ZERO, RED)
	runner_model.visible = false
	for i in range(3):
		var model := player(BASE_POS[i + 1], RED)
		model.visible = false
		base_models.append(model)
	reset_field()
	refresh()
	status.text = "再開  /  %s" % VisualTheme.event_text(state.last_event) if state.pitches > 0 else "プレイボール"
	if state.finished:
		show_final()
	RenderingServer.set_default_clear_color(Color("#9abdd4"))

func batting() -> bool:
	return state.half == user_side

func build_ui() -> void:
	super.build_ui()
	var top := status.get_parent()
	role_label = label("", 23)
	top.add_child(role_label)
	top.move_child(role_label, home_button.get_index())
	home_button.text = "保存してメニューへ"
	line_label = label("", 19)
	line_label.hide()
	top.add_child(line_label)
	top.move_child(line_label, home_button.get_index())

func reset_field() -> void:
	field.reset()
	for i in range(fielders.size()):
		fielders[i].position = field.positions[i] + Vector3.UP * (0.16 if i == 0 else 0.0)
		fielders[i].rotation = Vector3(0, PI, 0)
		(fielders[i] as Athlete).pose("ready", 0.0)
		recolor(fielders[i], BLUE if batting() else RED)
	recolor(batter_model, RED if batting() else BLUE)
	catcher.set_uniform(BLUE if batting() else RED)
	recolor(runner_model, RED if batting() else BLUE)
	runner_model.visible = false
	base_snapshot = state.bases.duplicate()
	for i in range(3):
		recolor(base_models[i], RED if batting() else BLUE)
		base_models[i].position = BASE_POS[i + 1]
		base_models[i].visible = state.bases[i] != -1
	reset_camera()
	if not batting():
		# Behind-pitcher view; maintain the same aim-pad axes as batting.
		camera.position = Vector3(1.6, 2.7, 23.7)
		camera.look_at(Vector3(0, 1.0, 0))
	aim_pad.set_observed(Vector2.ZERO, false)

func recolor(model: Node3D, color: Color) -> void:
	var actor := model as Athlete
	if actor != null:
		actor.set_uniform(color)

func start() -> void:
	if state.finished or pending or active_play or pitch_pending or sim.phase == "pitch":
		return
	reset_field()
	pending = true
	elapsed = 0.0
	sim.phase = "idle"
	sim.position = BallSim.RELEASE
	ball.position = sim.position
	pitch_pending = true
	cpu_decided = false
	cpu_will_swing = false
	# Capture the pitching target at the start of the delivery.
	batter_aim = aim
	status.text = "投球準備"
	refresh()

func release_pitch() -> void:
	pending = false
	var pitch_type: String
	var target: Vector2
	if batting():
		var keys := BallSim.PITCHES.keys()
		pitch_type = str(keys[rng.randi_range(0, keys.size() - 1)])
		# Vary the count-driven zone; CPU can throw a real ball.
		var edge := 0.38 if state.strikes >= 2 else 0.30
		target = Vector2(rng.randf_range(-edge, edge), rng.randf_range(0.45, 1.48))
	else:
		pitch_type = selected_pitch()
		var spread := 0.045 + float(state.pitches % 7) * 0.002
		target = batter_aim + Vector2(rng.randfn(0, spread), rng.randfn(0, spread))
	sim.start_pitch(pitch_type, target)
	status.text = "投球  /  %s" % str(PITCH_NAMES.get(pitch_type, pitch_type)) if not batting() else "ボールを見極めよう"
	refresh()

func swing() -> void:
	if not batting() or sim.phase != "pitch" or not pitch_pending:
		return
	attempt_swing(aim, power.button_pressed)

func attempt_swing(target: Vector2, strong: bool) -> void:
	if sim.phase != "pitch":
		return
	swing_left = 0.34
	if sim.swing(target, strong):
		active_play = true
		audio.cue("hit")
		flash("NICE CONTACT" if sim.exit_kmh >= 140.0 else "CONTACT", true)
		runner_model.visible = true
		status.text = "%.1f km/h  •  %.1f deg" % [sim.exit_kmh, sim.launch_angle]
		Input.vibrate_handheld(35)
		refresh()
	else:
		audio.cue("miss")
		finish_pitch("STRIKE")

func cpu_bat() -> void:
	if batting() or sim.phase != "pitch":
		return
	if not cpu_decided and sim.position.z <= 3.2:
		cpu_decided = true
		var estimate := BallSim.predict_plate(sim.position, sim.velocity, sim.spin, sim.wind)
		cpu_aim = Vector2(estimate.x + rng.randfn(0, 0.13), estimate.y + rng.randfn(0, 0.14))
		cpu_swing_z = rng.randf_range(-0.55, 0.65)
		var looks_good := absf(cpu_aim.x) <= 0.29 and cpu_aim.y >= 0.49 and cpu_aim.y <= 1.43
		cpu_will_swing = rng.randf() < (0.80 if looks_good else (0.31 if state.strikes == 2 else 0.13))
	if cpu_decided and cpu_will_swing and sim.position.z <= cpu_swing_z:
		attempt_swing(cpu_aim, rng.randf() < 0.26)

func finish_pitch(event: String) -> void:
	if not pitch_pending:
		return
	pitch_pending = false
	active_play = false
	pending = false
	sim.phase = "done"
	state.apply(event, field.extra_advance)
	save_failed = not MatchSave.save(state)
	status.text = VisualTheme.event_text(state.last_event)
	flash(VisualTheme.event_text(state.last_event), state.last_event in ["HR", "DOUBLE", "TRIPLE", "SINGLE"])
	if state.last_event == "HR" or state.last_scored > 0:
		audio.cue("cheer")
	if state.last_scored > 0:
		status.text += "   +%d 得点" % state.last_scored
		Input.vibrate_handheld(55)
	if save_failed:
		status.text += "  /  保存エラー"
	refresh()
	if state.finished:
		show_final()

func called_pitch() -> String:
	var p: Vector3 = sim.last_plate
	return "STRIKE" if sim.crossed_plate and absf(p.x) <= 0.216 + BallSim.RADIUS and p.y >= 0.50 - BallSim.RADIUS and p.y <= 1.38 + BallSim.RADIUS else "BALL"

func show_final() -> void:
	if state.scores[0] == state.scores[1]:
		status.text = "試合終了  /  引き分け"
	else:
		status.text = "試合終了  /  " + ("勝利！" if state.scores[user_side] > state.scores[1 - user_side] else "敗戦")
	role_label.text = "HITS %d–%d  /  ERR %d–%d" % [state.hits[0], state.hits[1], state.errors[0], state.errors[1]]
	var rows: Array[String] = []
	for side in range(2):
		var values: PackedStringArray = []
		for i in range(state.inning):
			if side == 1 and i == state.inning - 1 and state.half == 0:
				values.append("X")
			else:
				values.append(str(int(state.line_score[side][i])))
		rows.append(("YOU  " if side == 0 else "CPU  ") + "  ".join(values))
	line_label.text = "\n".join(rows)
	line_label.show()
	pitch_button.disabled = true
	swing_button.disabled = true

func refresh() -> void:
	var base_text := ""
	for i in range(3):
		base_text += ("●" if state.bases[i] != -1 else "○") + " "
	hud.text = "YOU %d  —  %d CPU   |   %d回%s" % [state.scores[0], state.scores[1], state.inning, "表" if state.half == 0 else "裏"]
	stadium.update_board("%d  —  %d" % [state.scores[0], state.scores[1]], "%s %d   B%d S%d O%d" % ["TOP" if state.half == 0 else "BOT", state.inning, state.balls, state.strikes, state.outs])
	role_label.text = "%s   B%d  S%d  O%d   %s   #%d" % ["攻撃" if batting() else "守備", state.balls, state.strikes, state.outs, base_text, state.lineup[state.half] + 1]
	pitch_button.text = "投球開始" if batting() else "投げる"
	pitch_button.disabled = pending or pitch_pending or state.finished
	swing_button.disabled = not batting() or sim.phase != "pitch" or state.finished
	kind.disabled = batting() or pitch_pending
	power.disabled = not batting() or state.finished

func update_runners(dt: float) -> void:
	for i in range(fielders.size()):
		var model := fielders[i]
		var target := field.positions[i] + Vector3.UP * (0.16 if i == 0 else 0.0)
		var direction := target - model.position
		if direction.length_squared() > 0.0001:
			model.rotation.y = atan2(direction.x, direction.z)
			(model as Athlete).pose("run", visual_clock)
		else:
			(model as Athlete).pose("catch" if i == field.holder else "ready", 0.0)
		model.position = target
	var leg := clampi(int(field.runner_progress), 0, 2)
	var u := clampf(field.runner_progress - float(leg), 0.0, 1.0)
	runner_model.position = BASE_POS[leg].lerp(BASE_POS[leg + 1], u)
	var heading := BASE_POS[leg + 1] - BASE_POS[leg]
	runner_model.rotation.y = atan2(heading.x, heading.z)
	(runner_model as Athlete).pose("run", visual_clock)
	# Existing runners move conservatively after ground contact. Official
	# advancement is resolved in MatchState at the end of the play.
	for i in range(3):
		if base_snapshot[i] != -1 and sim.landed:
			var target := BASE_POS[mini(i + 2, 4)]
			base_models[i].position = base_models[i].position.move_toward(target, 7.3 * dt)
			(base_models[i] as Athlete).pose("run", visual_clock)

func _physics_process(delta: float) -> void:
	if state.finished:
		return
	if pending:
		elapsed += delta
		if elapsed >= 0.8:
			release_pitch()
	if sim.phase == "pitch":
		sim.step(delta)
		cpu_bat()
		aim_pad.set_observed(Vector2(sim.position.x, sim.position.y), batting() and sim.phase == "pitch" and sim.position.z < 6.0)
		if pitch_pending and not active_play and sim.phase == "done":
			audio.cue("mitt")
			finish_pitch(called_pitch())
	elif active_play:
		if not field.possession and sim.phase == "hit":
			sim.step(delta)
		var outcome: String = field.update(sim, delta)
		update_runners(delta)
		var p: Vector3 = field.throw_pos if field.possession else sim.position
		ball.position = p
		var point := Vector3(p.x, maxf(0.5, p.y), p.z)
		var desired := point + Vector3(0, 10.5, -18)
		camera.position = camera.position.lerp(desired, minf(delta * 3.0, 1.0))
		camera.look_at(point + Vector3(0, 0, 2))
		if not outcome.is_empty():
			if outcome == "OUT":
				audio.cue("mitt")
			finish_pitch(outcome)
	else:
		aim_pad.set_observed(Vector2.ZERO, false)
	if not active_play and not field.possession:
		ball.position = sim.position
	animate_visuals(delta, active_play)

func exit_to_menu() -> void:
	# An unfinished pitch is discarded; the last committed result is saved.
	if not MatchSave.save(state):
		status.text = "SAVE ERROR  /  RETRY"
		return
	get_tree().change_scene_to_file("res://scenes/menu.tscn")
