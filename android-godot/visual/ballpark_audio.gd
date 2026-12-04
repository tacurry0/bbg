extends Node
const BAT = [preload("res://assets/audio/bat-1.mp3"), preload("res://assets/audio/bat-2.mp3")]
const MITT = [preload("res://assets/audio/mitt-1.mp3"), preload("res://assets/audio/mitt-2.mp3")]
const SWISH = preload("res://assets/audio/swish.mp3")
const CROWD = preload("res://assets/audio/crowd-bed.mp3")
const CHEER = preload("res://assets/audio/crowd-cheer.mp3")
var fx: AudioStreamPlayer
var cheer: AudioStreamPlayer
var bed: AudioStreamPlayer
var variant: int = 0
var enabled: bool = true
var tension: float = 0.0
var swell: float = 0.0

func _ready() -> void:
	fx = AudioStreamPlayer.new()
	add_child(fx)
	fx.volume_db = -7
	cheer = AudioStreamPlayer.new()
	add_child(cheer)
	cheer.stream = CHEER
	cheer.volume_db = -14
	bed = AudioStreamPlayer.new()
	add_child(bed)
	var loop := CROWD.duplicate() as AudioStreamMP3
	loop.loop = true
	bed.stream = loop
	bed.volume_db = -26
	set_process(true)
	if DisplayServer.get_name() != "headless":
		bed.play()

func set_enabled(value: bool) -> void:
	enabled = value
	if not enabled:
		fx.stop()
		cheer.stop()
		bed.stop()
	elif not bed.playing and DisplayServer.get_name() != "headless":
		bed.play()

func set_tension(value: float) -> void:
	tension = clampf(value,0.0,1.0)

func _process(delta: float) -> void:
	swell = maxf(0.0,swell-delta)
	if enabled and is_instance_valid(bed):
		var desired := -28.0+5.0*tension+3.0*minf(swell,1.0)
		bed.volume_db = lerpf(bed.volume_db,desired,1.0-exp(-delta*2.2))

func cue(event: String) -> void:
	if not enabled or DisplayServer.get_name() == "headless":
		return
	fx.volume_db = -7
	match event:
		"bunt":
			fx.stream = BAT[variant]
			fx.volume_db = -15
		"tactical":
			fx.stream = MITT[variant]
			fx.volume_db = -10
		"strikeout":
			fx.stream = SWISH
			fx.volume_db = -9
		"hit":
			fx.stream = BAT[variant]
		"mitt":
			fx.stream = MITT[variant]
		"miss":
			fx.stream = SWISH
		"cheer", "home_run":
			swell = 2.2 if event=="home_run" else 1.3
			cheer.volume_db = -9 if event=="home_run" else -15
			cheer.pitch_scale = 1.0
			cheer.play()
			return
		_:
			return
	variant = 1 - variant
	fx.pitch_scale = 1.0 if variant == 0 else 0.97
	fx.play()
