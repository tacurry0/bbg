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
var master_volume := 1.0
var crowd_volume := 1.0
var normal_options: Dictionary = {}
var guide_voice: AudioStreamPlayer
var guide_cache: Dictionary = {}
var extra_cache: Dictionary = {}
var pa: AudioStreamPlayer
var pa_left := 0.0
var pa_pack := ""
var pa_clips: Dictionary = {}
var pa_queue: Array[Dictionary] = []
var character: AudioStreamPlayer
var cheer_music: AudioStreamPlayer
var result_music: AudioStreamPlayer
const EXTRA := "res://assets/audio/web-normal/"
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
	for unused in range(5):
		var extra := AudioStreamPlayer.new()
		add_child(extra)
		match unused:
			0: guide_voice = extra
			1: pa = extra
			2: character = extra
			3: cheer_music = extra
			4: result_music = extra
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
		for extra in [guide_voice,pa,character,cheer_music,result_music]:
			extra.stop()
		pa_queue.clear()
		pa_left = 0.0
		live_pending.clear()
		for voice in live_voices:
			voice.stop()
		cheer.stop()
		bed.stop()
	elif not bed.playing and DisplayServer.get_name() != "headless":
		bed.play()

func gain_db(value: float) -> float:
	return linear_to_db(maxf(0.0001,value))

func level(key: String) -> float:
	return clampf(float(normal_options.get(key,100))/100.0,0.0,1.0)

func apply_normal_settings(options: Dictionary) -> void:
	normal_options = options.duplicate(true)
	master_volume = level("sound_volume")
	crowd_volume = level("crowd_volume")
	bed.volume_db = -26.0+gain_db(master_volume*crowd_volume)
	cheer.volume_db = -14.0+gain_db(master_volume*crowd_volume)
	pa.volume_db = -8.0+gain_db(master_volume*level("dj_volume"))
	character.volume_db = -8.0+gain_db(master_volume*level("character_volume"))
	cheer_music.volume_db = -18.0+gain_db(master_volume*level("cheer_volume"))
	result_music.volume_db = -14.0+gain_db(master_volume*level("results_volume"))
	if not bool(options.get("stadium_dj",false)) and not bool(options.get("tts",false)):
		pa.stop()
		pa_queue.clear()
		pa_left = 0.0
	if not bool(options.get("character_voice",false)):
		character.stop()
	if master_volume<=0.0:
		fx.stop()
		guide_voice.stop()
		for voice in live_voices:
			voice.stop()

func guide_cue(event: String) -> void:
	if not enabled or master_volume<=0.0 or DisplayServer.get_name()=="headless":
		return
	if not guide_cache.has(event):
		var patterns := {"STRIKE":[[880,0.0,0.08]],"BALL":[[392,0.0,0.09]],"FOUL":[[587,0.0,0.055],[587,0.085,0.055]],"HIT":[[659,0.0,0.06],[988,0.075,0.09]],"HR":[[659,0.0,0.06],[880,0.075,0.06],[1319,0.15,0.11]],"OUT":[[523,0.0,0.06],[330,0.075,0.1]],"SAFE":[[784,0.0,0.06],[1047,0.075,0.09]],"timing":[[880,0.0,0.08]]}
		var pattern: Array = patterns.get(event,patterns["OUT"])
		var wave := AudioStreamWAV.new()
		wave.format = AudioStreamWAV.FORMAT_16_BITS
		wave.mix_rate = 22050
		var samples := PackedByteArray()
		var count := 6615
		samples.resize(count*2)
		for i in range(count):
			var t := float(i)/22050.0
			var amplitude := 0.0
			for part in pattern:
				var age := t-float(part[1])
				var duration := float(part[2])
				if age>=0.0 and age<duration:
					amplitude += sin(TAU*float(part[0])*age)*minf(1.0,age*240.0)*minf(1.0,(duration-age)*240.0)*4500.0
			samples.encode_s16(i*2,roundi(amplitude))
		wave.data = samples
		guide_cache[event] = wave
	guide_voice.stream = guide_cache[event]
	guide_voice.volume_db = -9.0+gain_db(master_volume)
	guide_voice.play()

func play_extra(player: AudioStreamPlayer,name: String,volume: float) -> void:
	if not enabled or master_volume<=0.0 or volume<=0.0 or DisplayServer.get_name()=="headless":
		return
	var path := EXTRA+name+".mp3"
	if not extra_cache.has(name):
		if not ResourceLoader.exists(path):
			return
		extra_cache[name] = load(path) as AudioStream
	player.stream = extra_cache[name] as AudioStream
	if player.stream==null:
		return
	player.volume_db = -10.0+gain_db(master_volume*volume)
	player.play()

func announce(clip: String,force_hr: bool=false,pack: String="common") -> void:
	if not enabled or master_volume<=0.0 or level("dj_volume")<=0.0 or DisplayServer.get_name()=="headless":
		return
	if not bool(normal_options.get("stadium_dj",false)) and not (force_hr and bool(normal_options.get("tts",false))):
		return
	if pa_queue.size()<5:
		pa_queue.append({"clip":clip,"pack":pack})

func tick_announcements(delta: float) -> void:
	if not enabled:
		return
	if pa_left>0.0:
		pa_left -= delta
		if pa_left>0.0:
			return
		pa.stop()
	if pa_queue.is_empty():
		return
	var item: Dictionary = pa_queue.pop_front()
	var pack := str(item["pack"])
	if pack!=pa_pack:
		pa_pack = ""
		var meta := EXTRA+"dj/"+pack+".json"
		if not FileAccess.file_exists(meta) or not ResourceLoader.exists(EXTRA+"dj/"+pack+".mp3"):
			return
		var decoded: Variant = JSON.parse_string(FileAccess.get_file_as_string(meta))
		if not decoded is Dictionary or not decoded.get("clips") is Dictionary:
			return
		pa_clips = decoded["clips"]
		pa.stream = load(EXTRA+"dj/"+pack+".mp3") as AudioStream
		pa_pack = pack
	var clip: Variant = pa_clips.get(str(item["clip"]))
	if clip is Array and clip.size()==2 and pa.stream!=null:
		pa.volume_db = -8.0+gain_db(master_volume*level("dj_volume"))
		pa_left = float(clip[1])
		pa.play(float(clip[0]))

func normal_event(event: String,club: String,opponent_cheer: bool=false) -> void:
	if bool(normal_options.get("audio_cues",false)):
		var cue_kind := "HIT" if event in ["SINGLE","DOUBLE","TRIPLE"] else ("OUT" if event in ["STRIKEOUT","DOUBLE_PLAY","FORCE_OUT","SF","SAC"] else event)
		guide_cue(cue_kind)
	if event=="HR":
		announce("hr",true)
	elif event in ["SINGLE","DOUBLE","TRIPLE","STRIKEOUT","WALK","OUT"]:
		announce("result-"+event.to_lower())
	if club=="custom-team-momonga" and bool(normal_options.get("character_voice",false)):
		var voice := "momonga-score" if event=="HR" else ("momonga-praise" if event in ["SINGLE","DOUBLE","TRIPLE"] else ("momonga-out" if event in ["OUT","STRIKEOUT","DOUBLE_PLAY"] else ""))
		if not voice.is_empty():
			play_extra(character,voice,level("character_volume"))
	if event in ["HR","SINGLE","DOUBLE","TRIPLE"]:
		var music := "momonga-cheer" if club=="custom-team-momonga" else ("ctbc-brothers-hit" if club=="cpbl-brothers" else ("npb-taiko" if club.begins_with("npb-") else ""))
		if not music.is_empty():
			play_extra(cheer_music,music,level("cheer_volume")*(level("overlap_volume") if opponent_cheer else 1.0))

func normal_final(won: bool) -> void:
	announce("final")
	if won and enabled and master_volume>0.0 and level("results_volume")>0.0:
		cheer.stop()
		cheer.volume_db = -7.0+gain_db(master_volume*level("results_volume")*crowd_volume)
		cheer.play()

func set_tension(value: float) -> void:
	tension = clampf(value,0.0,1.0)

func _process(delta: float) -> void:
	swell = maxf(0.0,swell-delta)
	tick_announcements(delta)
	for i in range(live_pending.size()-1,-1,-1):
		live_pending[i]["left"] = float(live_pending[i]["left"])-delta
		if float(live_pending[i]["left"])<=0.0:
			play_live_voice(live_pending[i]["spec"])
			live_pending.remove_at(i)
	if enabled and is_instance_valid(bed):
		var desired := -28.0+5.0*tension+3.0*minf(swell,1.0)+gain_db(master_volume*crowd_volume)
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
			cheer.volume_db = (-9.0 if event=="home_run" else -15.0)+gain_db(master_volume*crowd_volume)
			cheer.pitch_scale = 1.0
			cheer.play()
			return
		_:
			return
	fx.volume_db += gain_db(master_volume)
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
	voice.volume_db = linear_to_db(float(spec["gain"])*0.78*0.82)+gain_db(master_volume)
	voice.pitch_scale = float(spec["rate"])*(live_rng.randf_range(0.975,1.025) if sample in ["mitt","swish"] else 1.0)
	voice.play()
