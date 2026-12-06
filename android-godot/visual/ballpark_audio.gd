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
var live_voices: Array[AudioStreamPlayer] = []
var live_cursor := 0
var live_mitt_variant := 0
var live_rng := RandomNumberGenerator.new()
var live_pending: Array[Dictionary] = []
var live_noise: Dictionary = {}

func _ready() -> void:
	fx = AudioStreamPlayer.new()
	add_child(fx)
	fx.volume_db = -7
	live_rng.randomize()
	for i in range(6):
		var voice := AudioStreamPlayer.new()
		add_child(voice)
		live_voices.append(voice)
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
		live_pending.clear()
		for voice in live_voices:
			voice.stop()
		cheer.stop()
		bed.stop()
	elif not bed.playing and DisplayServer.get_name() != "headless":
		bed.play()

func set_tension(value: float) -> void:
	tension = clampf(value,0.0,1.0)

func _process(delta: float) -> void:
	swell = maxf(0.0,swell-delta)
	for i in range(live_pending.size()-1,-1,-1):
		live_pending[i]["left"] = float(live_pending[i]["left"])-delta
		if float(live_pending[i]["left"])<=0.0:
			play_live_voice(live_pending[i]["spec"])
			live_pending.remove_at(i)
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


# Web v323 audio.js: distinct pickup/catch gains and delayed throw swish.
static func live_spec(kind: String) -> Dictionary:
	match kind:
		"catch": return {"gain":0.74,"rate":1.0,"delay":0.0,"sample":"mitt"}
		"pickup": return {"gain":0.38,"rate":0.93,"delay":0.0,"sample":"mitt"}
		"throw": return {"gain":0.10,"rate":2.0,"delay":0.035,"sample":"swish"}
		"bounce": return {"gain":0.28,"rate":1.0,"delay":0.0,"sample":"bounce"}
		"wall": return {"gain":0.45,"rate":1.0,"delay":0.0,"sample":"wall"}
	return {}

func noise_stream(kind: String) -> AudioStreamWAV:
	if live_noise.has(kind):
		return live_noise[kind]
	var wall := kind=="wall"
	var rate := 44100
	var count := ceili(float(rate)*(0.21 if wall else 0.115))
	var pcm := PackedByteArray()
	pcm.resize(count*2)
	var smooth := 0.0
	for i in range(count):
		smooth = 0.68*smooth+0.32*live_rng.randf_range(-1.0,1.0)
		var wave := (smooth+(sin(float(i)/rate*TAU*127.0)*0.47 if wall else 0.0))*exp(-float(i)/(rate*(0.043 if wall else 0.018)))*minf(1.0,float(i)/20.0)
		pcm.encode_s16(i*2,roundi(clampf(wave,-1.0,1.0)*32767.0))
	var stream := AudioStreamWAV.new()
	stream.format = AudioStreamWAV.FORMAT_16_BITS
	stream.mix_rate = rate
	stream.data = pcm
	live_noise[kind] = stream
	return stream

func cue_live(kind: String) -> void:
	if not enabled or DisplayServer.get_name()=="headless":
		return
	var spec := live_spec(kind)
	if spec.is_empty():
		return
	if float(spec["delay"])>0.0:
		live_pending.append({"left":spec["delay"],"spec":spec})
	else:
		play_live_voice(spec)

func play_live_voice(spec: Dictionary) -> void:
	if not enabled or live_voices.is_empty():
		return
	var voice := live_voices[live_cursor]
	live_cursor = (live_cursor+1)%live_voices.size()
	voice.stop()
	var sample := str(spec["sample"])
	if sample=="mitt":
		voice.stream = MITT[live_mitt_variant]
		live_mitt_variant = 1-live_mitt_variant
	elif sample=="swish":
		voice.stream = SWISH
	else:
		voice.stream = noise_stream(sample)
	voice.volume_db = linear_to_db(float(spec["gain"])*0.78*0.82)
	voice.pitch_scale = float(spec["rate"])*(live_rng.randf_range(0.975,1.025) if sample in ["mitt","swish"] else 1.0)
	voice.play()
