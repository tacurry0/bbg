extends SceneTree
## Live production-scene diagnostic, not an injected adjudicated-outcome test.
## Neutral ratings, both batting sides scripted, fixed pitch targets and inputs.
const Match = preload("res://scenes/match.gd")
const State = preload("res://engine/match_state.gd")
const Sim = preload("res://engine/ball_sim.gd")
const Graphics = preload("res://visual/graphics_settings.gd")
const WebPitch = preload("res://engine/web_pitch_model.gd")
var failed := false
var game: Match

func _initialize() -> void:
	call_deferred("run")

func require(ok: bool,message: String) -> void:
	if not ok:
		failed = true
		push_error(message)

func world(p: Vector3) -> Array:
	# Web convention: positive horizontal coordinate points toward first base.
	return [-p.x,p.z,p.y]

func snapshot_counts() -> Dictionary:
	return {"scores":game.state.scores.duplicate(),"inning":game.state.inning,"half":game.state.half,"outs":game.state.outs,"balls":game.state.balls,"strikes":game.state.strikes,"bases":game.state.bases.map(func(slot): return slot>=0),"finished":game.state.finished}

# Compare actual live fielding profiles, not just nominal roster ratings.
func field_conditions() -> Array:
	var result: Array = []
	for i in [0,8,1,3,4,2,7,6,5]:
		result.append([game.field.defender_skill[i],game.field.defender_run_ratings[i],game.field.source_arm_ratings[i],game.field.defender_speeds[i],game.field.defender_arms[i],game.field.defender_reach[i],game.field.catch_reach(i),game.field.reaction_time(i)])
	return result

func field_sample() -> Dictionary:
	var field = game.field
	var runners: Array = [field.runner_progress,null,null,null]
	for i in range(3):
		if field.occupied[i]>=0:
			runners[i+1] = field.base_progress[i]
	var defenders: Array = []
	for i in [0,8,1,3,4,2,7,6,5]:
		var pos: Vector3 = field.positions[i]
		defenders.append([-pos.x,pos.z,field.move_speeds[i]])
	var order := [0,8,1,3,4,2,7,6,5]
	return {"t":field.elapsed,"ball":world(field.throw_pos if field.possession else game.sim.position),"runners":runners,"fielders":defenders,"chaser":order.find(field.target),"holder":order.find(field.holder) if field.possession else -1,"receiver":order.find(field.receiver) if field.possession and field.throw_duration>0.0 else -1,"secured":field.possession,"throwing":field.possession and field.throw_duration>0.0,"landed":game.sim.landed}

func input_for(index: int) -> Dictionary:
	# Each half begins with four genuinely taken outside pitches, followed
	# by three varied swings, then deliberately late/off-target swings.
	if index<4:
		return {"kind":"take","target":Vector2(0,1.35),"aim":Vector2.ZERO,"u":1.0,"power":false}
	if index==4:
		return {"kind":"ground","target":Vector2.ZERO,"aim":Vector2(0.09,-0.18),"u":1.0,"power":false}
	if index==5:
		return {"kind":"fly","target":Vector2.ZERO,"aim":Vector2(-0.08,0.20),"u":1.0,"power":true}
	if index==6:
		return {"kind":"liner","target":Vector2(0.25,0),"aim":Vector2(0.28,0.02),"u":1.065,"power":false}
	return {"kind":"miss","target":Vector2.ZERO,"aim":Vector2(1.45,0),"u":1.0,"power":false}

func physical(logical: Vector2) -> Vector2:
	return Vector2(logical.x*Sim.ZONE_HALF_WIDTH,Sim.ZONE_CENTER_Y-logical.y*Sim.ZONE_HALF_HEIGHT)

func run() -> void:
	Graphics.override_options = {"park":2,"quality":0,"fps":60,"weather":0,"batting_speed":2}
	game = load("res://scenes/match.tscn").instantiate()
	root.add_child(game)
	game.set_physics_process(false)
	for i in range(3):
		await process_frame
	game.state = State.new(1,0)
	game.state.match_id = "0123456789abcdef0123456789abcdef"
	game.state.gameplay_difficulty = 1
	game.state.challenges_left = [0,0]
	game.state.base_challenges_left = [0,0]
	game.control_options["auto_pitch"] = false
	game.control_options["field_speed"] = 1
	game.control_options["defense_speed"] = 1
	game.control_options["vibration"] = false
	game.practice_speed = 1.0
	game.manual_run = false
	game.rng.seed = 421
	game.pending = false
	game.pitch_pending = false
	game.active_play = false
	game.half_wait = false
	game.result_wait_left = 0.0
	game.sim.phase = "idle"
	# Quick CI deliberately omits generated venue GLBs/metadata. Its visual
	# fallback is 110 m generic turf, not Tokyo Dome. Match the source surface
	# independently of graphics; these diagnostic balls never approach a wall.
	if game.stadium.park_data.is_empty():
		game.stadium.park_data = {"id":"tokyo-dome","theme":"dome","indoor":true}
	game.reset_field()
	require(Sim.Park.surface(game.sim.park_data,Vector3.ZERO).is_equal_approx(Vector2(1.13,1.10)),"Tokyo Dome diagnostic uses Web artificial turf")
	print("LIVE_MATCH_PARK "+JSON.stringify({"id":"tokyo-dome","surface":"artificial","roll":1.13,"bounce":1.10,"fallback_geometry":not game.stadium.using_web_geometry,"field_skill":0.0,"rating":65}))
	game.refresh()
	var sequence := 0
	var half_index := 0
	var previous_half := -1
	var contacts := 0
	var with_runners := 0
	while not game.state.finished and sequence<80 and not failed:
		# Finish the real result lock, then acknowledge an actual half break.
		for frame in range(180):
			if game.result_wait_left<=0.0:
				break
			game._physics_process(Sim.DT)
		if game.state.half!=previous_half:
			previous_half = game.state.half
			half_index = 0
		game.user_side = game.state.half
		game.state.user_side = game.user_side
		game.auto_defense = false
		if game.half_wait:
			game.start()
		game.power.set_pressed_no_signal(false)
		game.bunt_button.set_pressed_no_signal(false)
		var command := input_for(half_index)
		var before := snapshot_counts()
		var id := "%d:%d:%d" % [game.state.inning,game.state.half,half_index]
		var prior_pitches := game.state.pitches
		game.start()
		# The source fixture has no CPU level. Match its reaction clock,
		# without changing production difficulty or the saved ID.
		game.field.source_field_skill = 0.0
		require(absf(game.field.reaction_time(0)-0.20)<0.000001 and absf(game.field.reaction_time(6)-0.625)<0.000001,"Web pitcher and outfielder reaction conditions "+id)
		require(absf(game.field.defender_speeds[0]-6.72816)<0.000001 and absf(game.field.defender_arms[0]-31.96)<0.000001,"Web pitcher speed and arm "+id)
		require(game.pending and game.pitch_pending,"live fixture did not start "+id)
		if failed:
			break
		# Inject the identical source pitch target and midpoint velocity draw,
		# not the result. Match still handles contact, field play and scoring.
		game.pending = false
		var delivery := WebPitch.delivery_spec(game.active_pitcher,"fast",game.web_pitch_fatigue(1-game.state.half),0.5,900.0)
		var target := physical(command["target"])
		game.begin_delivery("FAST",target,1.0,0.0,1.0,false,900.0,delivery)
		game.planned_plate = target
		var pitch_ms := game.sim.pitch_duration*1000.0
		var samples: Array = []
		var hit: Dictionary = {}
		var seconds := 0.0
		var u := float(command["u"])
		# Exact source-progress input, independent of renderer frame rate.
		var until := game.sim.pitch_duration*u
		while game.sim.flight_time<until-0.000000001 and game.sim.phase=="pitch":
			game.sim.step(minf(Sim.DT,until-game.sim.flight_time))
		seconds = until
		if command["kind"]!="take":
			game.attempt_swing(physical(command["aim"]),bool(command["power"]))
			if game.active_play:
				contacts += 1
				if game.state.bases.any(func(slot): return slot>=0):
					with_runners += 1
				hit = {"kmh":game.sim.exit_kmh,"launch":game.sim.launch_angle,"spray":rad_to_deg(atan2(-game.sim.velocity.x,game.sim.velocity.z)),"back":game.sim.hit_back_rpm,"side":game.sim.hit_side_rpm}
				hit["raw"] = {"kmh":game.sim.exit_kmh,"launch":game.sim.launch_angle,"spray":rad_to_deg(atan2(-game.sim.velocity.x,game.sim.velocity.z))}
				hit["field_conditions"] = field_conditions()
				samples.append(field_sample())
		var next_sample := 0.25
		for frame in range(3600):
			if game.state.pitches>prior_pitches:
				break
			game._physics_process(Sim.DT)
			seconds += Sim.DT
			if not hit.is_empty() and game.field.elapsed+0.000001>=next_sample:
				samples.append(field_sample())
				next_sample += 0.25
		require(game.state.pitches==prior_pitches+1 and game.state.pitch_log.size()==game.state.pitches,"one committed pitch/log required "+id)
		if failed:
			break
		var row: Dictionary = game.state.pitch_log.back()
		var field_result := {}
		if not hit.is_empty():
			samples.append(field_sample())
			var throws: Array = []
			for bag in game.field.throw_history:
				throws.append(null if bag<0 else bag+1)
			field_result = {"t":game.field.elapsed,"catch":game.field.catch_action,"pickup_t":game.field.pickup_time,"throws":throws,"throw_arrivals":game.field.source_throw_arrivals.duplicate(true),"sound_events":game.field.source_sound_events.duplicate(true),"outcome":game.field.outcome,"runner":game.field.runner_progress,"ball":world(game.field.throw_pos if game.field.possession else game.sim.position)}
		print("LIVE_MATCH "+JSON.stringify({"id":id,"input":command["kind"],"before":before,"after":snapshot_counts(),"event":row["event"],"pitch_ms":pitch_ms,"elapsed":seconds,"hit":hit,"field":field_result,"samples":samples}))
		sequence += 1
		half_index += 1
	require(game.state.finished and previous_half==1 and sequence>0 and contacts>=2 and with_runners>=1,"live match reaches final with batted balls and existing runners")
	print("LIVE_MATCH_END "+JSON.stringify({"finished":game.state.finished,"pitches":sequence,"contacts":contacts,"with_runners":with_runners,"scores":game.state.scores}))
	game.free()
	Graphics.override_options.clear()
	quit(1 if failed else 0)
