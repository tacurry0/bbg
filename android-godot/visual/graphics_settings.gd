extends RefCounted
const PATH := "user://nightball_graphics.cfg"
const ParkCatalog = preload("res://visual/park_catalog.gd")
const WEATHER := ["晴れ","曇り","雨"]
const MASCOTS := ["通常選手","モモンガ","もちにゃみ","もちにゃみ LIONS","まいにちみーちゃん","ヨッシースタンプ（6種）"]
const MASCOT_IDS := ["normal","momonga","mochi","mochi-lion","mie","yosi"]
const QUALITY := ["省電力","標準","高画質"]
const LIGHTING := ["ナイトゲーム","デーゲーム"]
const BATTING_SPEED_LABELS := ["ゆっくり 45%（推奨）","ややゆっくり 65%","等速 100%"]
const BATTING_RATES := [0.45,0.65,1.0]

static func batting_rate(options: Dictionary) -> float:
	return float(BATTING_RATES[clampi(int(options.get("batting_speed",0)),0,2)])
static var override_options: Dictionary = {}

static func read() -> Dictionary:
	if not override_options.is_empty():
		var overridden := override_options.duplicate()
		return {"park":0,"quality":1,"lighting":0,"fps":60,"weather":0,"mascot":0,"batting_speed":0}.merged(overridden,true)
	var config := ConfigFile.new()
	config.load(PATH)
	return {
		"park": clampi(int(config.get_value("graphics","park",0)),0,ParkCatalog.names().size()-1),
		"weather":clampi(int(config.get_value("graphics","weather",0)),0,2),
		"mascot":clampi(int(config.get_value("graphics","mascot",0)),0,MASCOTS.size()-1),
		"quality": clampi(int(config.get_value("graphics","quality",1)),0,2),
		"lighting": clampi(int(config.get_value("graphics","lighting",0)),0,1),
		"fps": 30 if int(config.get_value("graphics","fps",60)) == 30 else 60,
		"batting_speed": clampi(int(config.get_value("graphics","batting_speed",0)),0,2)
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

static func mascot_kind(index: int,no: int) -> String:
	var kind: String = MASCOT_IDS[clampi(index,0,MASCOT_IDS.size()-1)]
	if kind=="yosi":
		return "yosi-"+["rabbit","bear","cat","pig","dog","chick"][posmod(no,6)]
	return kind
