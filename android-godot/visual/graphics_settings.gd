extends RefCounted
const PATH := "user://nightball_graphics.cfg"
const PARKS := ["NIGHT PARK","洲際球場スタイル","東京ドームスタイル"]
const QUALITY := ["省電力","標準","高画質"]
const LIGHTING := ["ナイトゲーム","デーゲーム"]
static var override_options: Dictionary = {}

static func read() -> Dictionary:
	if not override_options.is_empty():
		return override_options.duplicate()
	var config := ConfigFile.new()
	config.load(PATH)
	return {
		"park": clampi(int(config.get_value("graphics","park",0)),0,2),
		"quality": clampi(int(config.get_value("graphics","quality",1)),0,2),
		"lighting": clampi(int(config.get_value("graphics","lighting",0)),0,1),
		"fps": 30 if int(config.get_value("graphics","fps",60)) == 30 else 60
	}

static func save(options: Dictionary) -> bool:
	var config := ConfigFile.new()
	for key in options:
		config.set_value("graphics",key,options[key])
	return config.save(PATH) == OK

static func apply(view: Viewport, options: Dictionary) -> void:
	var quality := int(options["quality"])
	view.msaa_3d = Viewport.MSAA_DISABLED if quality == 0 else (Viewport.MSAA_2X if quality == 1 else Viewport.MSAA_4X)
	# Bilinear 3D resolution only; native HUD and input coordinates stay full-resolution.
	view.scaling_3d_scale = 0.80 if quality==0 else 1.0
	Engine.max_fps = int(options["fps"])
