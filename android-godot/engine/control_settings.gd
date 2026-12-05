extends RefCounted
const PATH := "user://nightball_controls.cfg"
const PlateView = preload("res://visual/plate_view.gd")

static func read() -> Dictionary:
	var cfg := ConfigFile.new()
	cfg.load(PATH)
	return {
		"left_handed": bool(cfg.get_value("controls", "left_handed", false)),
		"shift": clampf(float(cfg.get_value("controls", "shift", 64.0)), 0.0, 120.0),
		"lift": clampf(float(cfg.get_value("controls", "lift", 80.0)), 0.0, 140.0),
		"auto_pitch": bool(cfg.get_value("controls", "auto_pitch", true)),
		"release_action": bool(cfg.get_value("controls", "release_action", true)),
		"timing_guide": bool(cfg.get_value("controls","timing_guide",true)),
		"arrival_guide": bool(cfg.get_value("controls","arrival_guide",true)),
		"show_trace": bool(cfg.get_value("controls","show_trace",true)),
		"vibration": bool(cfg.get_value("controls","vibration",true)),
		"timing_haptic": bool(cfg.get_value("controls","timing_haptic",true)),
		"field_speed": speed_steps({"field_speed":cfg.get_value("controls","field_speed",1)},"field_speed"),
		"defense_speed": speed_steps({"defense_speed":cfg.get_value("controls","defense_speed",1)},"defense_speed")
	}

static func save(options: Dictionary) -> bool:
	var cfg := ConfigFile.new()
	for key in options:
		cfg.set_value("controls", key, options[key])
	return cfg.save(PATH) == OK

# Never multiply the integration timestep; callers run 1 or 2 ordinary steps.
static func speed_steps(options: Dictionary,key: String) -> int:
	return 2 if int(options.get(key,1))==2 else 1

static func adjusted(point: Vector2, viewport_width: float, options: Dictionary, touch: bool) -> Vector2:
	if not touch:
		return point
	var ratio := viewport_width / 390.0
	var sign_x := 1.0 if bool(options["left_handed"]) else -1.0
	return point + Vector2(float(options["shift"]) * sign_x, -float(options["lift"])) * ratio

static func screen_aim(camera: Camera3D, point: Vector2, previous: Vector2) -> Vector2:
	# Both pitcher and batter use the same reversible classic presentation plane.
	var origin := camera.project_ray_origin(point)
	var direction := camera.project_ray_normal(point)
	if absf(direction.z) < 0.0001:
		return previous
	var t := (PlateView.PLANE_Z-origin.z)/direction.z
	if t <= 0.0:
		return previous
	var target := PlateView.physical(origin+direction*t)
	return Vector2(clampf(target.x,-0.55,0.55),clampf(target.y,0.43,1.63))
