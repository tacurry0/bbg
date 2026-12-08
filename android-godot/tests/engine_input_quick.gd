extends SceneTree
const Rosters = preload("res://engine/rosters.gd")
const Practice = preload("res://scenes/practice.gd")
const Match = preload("res://scenes/match.gd")
const State = preload("res://engine/match_state.gd")
const PitchLog = preload("res://engine/pitch_log.gd")
const Box = preload("res://engine/box_score.gd")
const Sim = preload("res://engine/ball_sim.gd")
const Controls = preload("res://engine/control_settings.gd")
const Graphics = preload("res://visual/graphics_settings.gd")
const Overlay = preload("res://ui/field_overlay.gd")
const Plate = preload("res://visual/plate_view.gd")
const LiveCamera = preload("res://visual/field_camera.gd")
var failed := false

class PitchParityRng:
	var value: int
	func _init(seed_value: int) -> void:
		value = seed_value
	func next() -> float:
		value = (1664525*value+1013904223) & 0xffffffff
		return float(value)/4294967296.0

func test_web_cpu_pitch() -> void:
	var model = preload("res://engine/match_intelligence.gd")
	var parsed: Variant = JSON.parse_string(FileAccess.get_file_as_string("res://tests/m06_cpu_pitch_cases.json"))
	check(parsed is Array and parsed.size()==10,"M06 shared source fixtures")
	if not parsed is Array:
		return
	for row in parsed:
		for seed_value in range(1,33):
			var draw := PitchParityRng.new(seed_value*7919)
			var plan: Dictionary = model.web_cpu_pitch_plan(draw.next,row)
			var target: Vector2 = plan["target"]
			check(str(plan["kind"]).to_lower() in row["kinds"] and is_finite(target.x) and is_finite(target.y),"M06 valid repertoire and course")
			print("CPU_PITCH_PARITY "+JSON.stringify({"id":str(row["id"])+":"+str(seed_value),"kind":str(plan["kind"]).to_lower(),"x":target.x,"y":target.y}))
	check(is_equal_approx(model.web_pitch_workload([{"side":0,"pitcher_id":2,"kind":"FORK"},{"side":1,"pitcher_id":2,"kind":"FAST"}],0,2,2),3.85),"M06 workload uses known pitch cost and legacy fallback")
	check(is_equal_approx(model.web_pitch_fatigue(40.0,70.0,false),0.48),"M06 source CPU workload fatigue")
	check(is_equal_approx(model.web_pitch_fatigue(40.0,70.0,true),36.0/70.0),"M06 source player stamina consumption")
	check(model.web_cpu_profile(Rosters.player(0,0)).get("stats",{}).get("pa",0)==440,"M06 legacy identity matched source discipline")
	var mgr: Dictionary = model.web_manager_for("owls")
	check(bool(model.web_relief_decision(mgr,{"role":"SP","pitches":80,"stamina":70})["change"]),"M06 manager relief workload")
	check(str(model.web_relief_decision(mgr,{"role":"RP","inning":9,"total":9,"lead":2,"has_closer":true})["prefer"])=="CP","M06 manager closer selection")

func test_normal_results() -> void:
	var state := State.new(3,0)
	state.half = 0
	state.add_run(0)
	check(not state.lead_decision.is_empty() and int(state.lead_decision["side"])==0,"Web decision records first go-ahead run")
	state.half = 1
	state.add_run(0)
	check(state.lead_decision.is_empty(),"Web decision clears when score returns to tie")
	state.half = 0
	state.add_run(0)
	state.finished = true
	check(state.scores==[2,1] and state.result_decision().get("side",-1)==0,"Web decision restores final winner")
	var bat := Box.blank(false)
	bat["pa"]=3
	bat["ab"]=3
	bat["h"]=3
	bat["rbi"]=3
	bat["r"]=1
	state.batting_book[0]["0"]=bat
	var heroes := state.result_heroes()
	check(not heroes.is_empty() and int(heroes[0]["id"])==0 and is_equal_approx(float(heroes[0]["score"]),9.5),"Web hero score formula")
	check(state.result_interview(0).get("role","")=="打者","Web winning-side hero interview")
	var draw := State.new(3,0)
	draw.scores=[1,1]
	draw.finished=true
	check(draw.result_decision().is_empty() and draw.result_interview(0).is_empty(),"draw has no winner or interview")

func _initialize() -> void:
	call_deferred("run")

func check(ok: bool,message: String) -> void:
	if not ok:
		failed = true
		push_error(message)

func settle() -> void:
	for i in range(3):
		await process_frame

func field_point(scene: Practice) -> Vector2:
	var bounds := root.get_visible_rect()
	for y in range(10,90,5):
		for x in range(10,90,5):
			var p := bounds.position+bounds.size*Vector2(float(x)/100.0,float(y)/100.0)
			if scene.field_contains(p):
				return p
	return Vector2(-1,-1)

func prepare_hit(scene: Match,speed: int) -> void:
	scene.state = State.new(3,3)
	# Both runs represent the same fixture; saving otherwise assigns random IDs.
	scene.state.match_id = "0123456789abcdef0123456789abcdef"
	scene.pending = false
	scene.pitch_pending = false
	scene.active_play = false
	scene.half_wait = false
	scene.auto_defense = false
	scene.result_wait_left = 0.0
	scene.sim.phase = "idle"
	scene.control_options["field_speed"] = speed
	scene.reset_field()
	scene.refresh()
	scene.rng.seed = 421
	scene.start()
	check(scene.pending and scene.pitch_pending,"fixture starts a new delivery")
	scene.release_pitch()
	# Normal-match contact uses the pitch clock. Advance the real simulation
	# to the plate so its clock, position and crossing record stay consistent.
	scene.sim.step(scene.sim.pitch_duration)
	check(scene.sim.phase=="pitch" and scene.sim.crossed_plate and is_equal_approx(scene.sim.pitch_progress(),1.0),"live fixture reaches plate")
	scene.attempt_swing(scene.sim.pitch_target,false)

func test_m06_staff_and_match() -> void:
	var staff := State.new(3,3)
	staff.roster_mode = true
	staff.pitching_order[1] = Rosters.expanded_pitching_staff(staff.clubs[1],[2,0,1])
	check(staff.pitcher_staff_size(1)==Rosters.players(staff.clubs[1],true).size(),"all registered arms in new match")
	check(staff.pitching_order[1].slice(0,3)==[2,0,1],"preferred starter and relief order retained")
	for slot in range(1,5):
		check(staff.apply("SINGLE"),"expanded staff pitch")
		check(staff.relieve(1,staff.pitcher_staff_size(1)-1),"select any unused arm")
		check(staff.pitcher_slots[1]==slot,"used prefix advances once")
		check(not staff.relieve(1,0),"used pitcher cannot return")
		var restored := State.new()
		check(restored.restore(staff.snapshot()) and restored.pitching_order==staff.pitching_order and restored.pitcher_slots==staff.pitcher_slots,"expanded staff save restore")
	check(staff.apply("HR"),"inherited runners score after expanded bullpen")
	var legacy := State.new()
	legacy.difficulty = 4
	var legacy_data := legacy.snapshot()
	legacy_data.erase("gameplay_difficulty")
	var copy := State.new()
	check(copy.restore(legacy_data) and copy.gameplay_tier()==2 and copy.pitcher_staff_size(0)==3,"old save retains three arms and prior operation tier")
	for cpu in range(6):
		for gameplay in range(3):
			copy.difficulty = cpu
			copy.gameplay_difficulty = gameplay
			var restored := State.new()
			check(restored.restore(copy.snapshot()) and restored.difficulty==cpu and restored.gameplay_tier()==gameplay,"independent CPU and operation tiers")
	var game := State.new(3,3)
	var halves: Array = [["BALL","BALL","BALL","BALL","HR","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE"],["STRIKE","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE"],["STRIKE","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE"],["HR","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE"],["STRIKE","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE"],["STRIKE","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE"]]
	for events in halves:
		for event in events:
			check(game.apply(event),"continuous adjudicated match pitch")
			print("MATCH_SEQUENCE "+JSON.stringify({"id":str(game.pitches),"scores":game.scores,"inning":game.inning,"half":game.half,"outs":game.outs,"balls":game.balls,"strikes":game.strikes,"bases":game.bases.map(func(slot): return slot>=0),"finished":game.finished}))
	check(game.finished and game.scores==[2,1],"continuous match final score")

func run() -> void:
	test_normal_results()
	test_m06_staff_and_match()
	test_web_cpu_pitch()
	Graphics.override_options = {"park":0,"quality":0,"fps":60,"batting_speed":0}
	var defaults := Controls.read()
	check(Controls.speed_steps({}, "field_speed")==1 and Controls.speed_steps({"field_speed":7},"field_speed")==1,"legacy and invalid tempo default to 1")
	check(bool(defaults["timing_guide"]) and bool(defaults["arrival_guide"]),"legacy assist stays visible")
	check(Overlay.timing_radius(7,1)>Overlay.timing_radius(3,1) and is_equal_approx(Overlay.timing_radius(1,1),16),"ring closes at actual timing threshold")
	var practice: Practice = load("res://scenes/practice.tscn").instantiate()
	root.add_child(practice)
	practice.set_physics_process(false)
	await settle()
	practice.control_options["auto_pitch"] = false
	practice.control_options["release_action"] = true
	practice.control_options["vibration"] = false
	practice.toggle_pad(true)
	var point := field_point(practice)
	check(point.x>=0,"unblocked field point")
	check(practice.field_press(1,point,true) and not practice.aim_pad.input_enabled,"field pointer owns aim")
	check(not practice.field_press(2,point,true),"second field pointer rejected")
	check(not practice.field_release(2,point,true),"second pointer cannot release")
	check(practice.field_release(1,point,true,true) and practice.aim_pad.input_enabled,"cancel releases pad lock")
	practice.aim_pad.finger = 4
	check(not practice.field_press(5,point,true),"pad pointer excludes field")
	practice.cancel_inputs()
	check(not practice.aim_pad.input_active(),"cancel clears both input paths")
	practice.toggle_pad(false)
	practice.start()
	practice.release_pitch()
	practice.sim.step(practice.sim.pitch_duration*0.95)
	practice.update_timing_cue()
	check(practice.timing_cue_sent,"assisted timing cue")
	practice.update_overlay(false)
	check(practice.overlay.timing_ring and practice.overlay.show_forecast,"assisted ring and forecast")
	practice.control_options["timing_guide"] = false
	practice.control_options["arrival_guide"] = false
	practice.update_overlay(false)
	check(not practice.overlay.timing_ring and not practice.overlay.show_forecast,"guide switches independent of pitch speed")
	practice.control_options["release_action"] = false
	var target := practice.camera.unproject_position(Plate.point(practice.sim.pitch_target))
	practice.gesture.begin(7)
	practice.field_release(7,target,false)
	check(practice.sim.phase=="pitch" and practice.contacts==0,"button-only release does not swing")
	practice.control_options["release_action"] = true
	practice.gesture.begin(8)
	practice.field_release(8,target,false)
	check(practice.sim.phase=="hit" and practice.contacts==1,"assisted release makes one real contact")
	check(not practice.field_release(8,target,false),"duplicate release ignored")
	practice.remember_pitch()
	check(practice.previous_pitch_valid and practice.previous_pitch_projected,"unobserved plate crossing labelled projected")
	practice.free()
	var game: Match = load("res://scenes/match.tscn").instantiate()
	root.add_child(game)
	game.set_physics_process(false)
	await settle()
	game.control_options["auto_pitch"] = false
	game.control_options["vibration"] = false
	game.pending = false
	game.pitch_pending = false
	game.active_play = false
	game.sim.phase = "idle"
	game.result_wait_left = 0.2
	game.refresh()
	check(not game.idle_for_action(),"Web result phase blocks immediate next action")
	check(game.pitch_button.disabled,"result phase locks next pitch button")
	game.start()
	check(not game.pending and not game.pitch_pending,"result phase rejects direct delivery")
	for result_frame in range(180):
		if game.result_wait_left<=0.0:
			break
		game._physics_process(Sim.DT)
	check(game.result_wait_left<=0.0 and game.idle_for_action(),"result phase ends on the simulation clock")
	check(not game.pitch_button.disabled,"next pitch button unlocks after result phase")
	prepare_hit(game,1)
	check(game.active_play and game.sim.phase=="hit","deterministic live play")
	if game.normal_match_hud:
		var contact_snapshot: Dictionary = game.state.snapshot()
		var contact_position: Vector3 = game.sim.position
		var contact_velocity: Vector3 = game.sim.velocity
		check(game.contact_pose_advanced and is_equal_approx(game.batter_model.pose_time,0.62),"actual contact begins visible follow-through")
		check(game.status.text.contains("km/h") and game.status.text.contains("%+.0f°" % game.sim.launch_angle) and game.feedback.text.contains(" / "),"normal contact displays actual speed, launch and readable quality")
		check(game.overlay.live_ball_hint and game.overlay.contact_flash and game.overlay.live_ball_world.is_equal_approx(game.render_ball_position()),"contact marker starts at real ball")
		check(game.contact_description(0.0,false)=="ゴロ" and game.contact_description(15.0,false)=="ライナー" and game.contact_description(42.0,false)=="フライ" and game.contact_description(1.0,true)=="バント","real launch classes")
		game.update_overlay(false)
		check(not game.overlay.live_ball_hint and not game.overlay.contact_flash,"no stale marker outside live play")
		game.update_overlay(true)
		check(game.state.snapshot()==contact_snapshot and game.sim.position==contact_position and game.sim.velocity==contact_velocity,"contact presentation never advances or mutates play")
	var neutral_matchup: Dictionary = game.effective_batter()
	check(float(neutral_matchup["contact"])==61.0 and float(neutral_matchup["power"])==63.0,"live neutral players use Web same-hand matchup")
	var ground_camera := LiveCamera.live_frame(Vector3.ZERO,0.5,{"launch":0.0},{})
	check((ground_camera["position"] as Vector3).is_equal_approx(Vector3(-8,16,-11.44)) and (ground_camera["target"] as Vector3).is_equal_approx(Vector3(0,0,2)) and float(ground_camera["fov"])==56.0,"Web ground ball camera composition")
	var landscape_camera := LiveCamera.live_frame(Vector3.ZERO,1.5,{"launch":0.0},{})
	check(float(landscape_camera["fov"])==47.0,"Web landscape camera FOV")
	var aerial_camera := LiveCamera.live_frame(Vector3(-10,12,45),0.5,{"launch":43.0,"landing":Vector3(-18,0,75),"max_travel":45.0},{"id":"tokyo-dome"})
	check(bool(aerial_camera["outfield"]) and bool(aerial_camera["fit_landing"]) and float(aerial_camera["fov"])==60.0,"Web aerial ball and landing framing")
	var live_shot := LiveCamera.advance_live({},Vector3(-30,12,55),0.5,Sim.DT,{"launch":43.0,"landing":Vector3(-30,0,75),"max_travel":55.0},{})
	check((live_shot["position"] as Vector3).is_finite() and (live_shot["target"] as Vector3).is_finite(),"finite Web camera motion on first field frame")
	# The source splits exactly at the catch; the remaining fraction is
	# processed on the receiving player's recovery clock.
	var substep: float = game.field.source_step_size(Sim.DT,true,0.003)
	check(absf(substep-0.003)<0.000000001 and absf(game.field.source_step_size(Sim.DT-substep,false,0.0)-(Sim.DT-0.003))<0.000000001,"Web throw arrival splits the fixed step")
	var animated = game.field_actor(3)
	var style: Dictionary = animated.gait
	check(absf(animated.Forms.source_cycle(1.0,style,1.0)-(12.0*float(style["cadence"])+float(style["phase"])))<0.000001,"Web gait cadence")
	check(absf(animated.Forms.action_envelope(0.24,0.48)-1.0)<0.000001 and animated.Forms.action_envelope(0.48,0.48)==0.0,"Web slide envelope")
	var lift: float = animated.pose_source_fielder(0.5,false,0.0,{"action":"pickup","age":0.15,"holding":true,"distance":0.0,"pickup_style":"routine"})
	check(is_finite(lift) and animated.current_pose=="field_low" and absf(animated.torso.rotation.x-0.59)<0.000001,"Web pickup posture at action peak")
	animated.pose_source_fielder(0.5,false,0.0,{"receiving":true,"receive_ready":1.0})
	check(animated.current_pose=="field_high","receiving glove raised before throw arrives")
	animated.pose_source_fielder(0.5,false,0.0,{"holding":true,"throwing":true,"release":0.5,"throw_style":"sidearm"})
	check(animated.current_pose=="field_throw","throw pose follows release clock")
	var source_arc: Vector3 = game.field.source_return_position(Vector3(0,1.65,10),Vector3(0,0,50),0.5,65.0)
	check(source_arc.is_equal_approx(Vector3(0,4.45,30)),"Web return arc follows actual throw length")
	var read_fixture = preload("res://engine/field_play.gd").new()
	read_fixture.reset()
	read_fixture.configure_tactics(0,[0,-1,-1],[7.32,7.32,7.32],false,-1,0)
	read_fixture.runner_progress = 0.65
	read_fixture.base_progress[0] = 1.65
	read_fixture.retire_source_force(1)
	check(read_fixture.source_retired_mask==1 and not read_fixture.source_force_active(1) and read_fixture.source_force_active(0) and read_fixture.outcome.is_empty(),"source force freezes only retired runner; batter continues")
	read_fixture.holder = 3
	read_fixture.positions[3] = Vector3(0,0,38.8)
	read_fixture.chase_source_runner(Sim.DT)
	check(read_fixture.positions[3].distance_to(Vector3(0,0,38.8))>0.0 and read_fixture.outcome.is_empty(),"secured fielder pursues live batter instead of freezing on second")
	var legs = preload("res://engine/field_play.gd").new()
	legs.reset()
	legs.configure_tactics(0,[0,-1,-1],[7.32,7.32,7.32],false,-1,0)
	legs.runner_progress = 0.999
	legs.base_progress[0] = 2.0
	legs.base_targets[0] = 3
	legs.source_batter_next = 2
	legs.source_touched[1] = 2
	legs.source_furthest[1] = 2
	var leg_ball := Sim.new()
	leg_ball.landed = true
	legs.move_source_runners(leg_ball,Sim.DT)
	check(is_equal_approx(legs.runner_progress,1.0) and legs.source_touched[0]==1 and legs.source_batter_target==2,"queued second leg starts only after touching first")
	legs.runner_progress = 1.8
	legs.source_batter_target = 1
	legs.source_furthest[0] = 2
	legs.move_source_runners(leg_ball,Sim.DT)
	check(legs.runner_progress<1.8 and not legs.source_force_active(0),"return movement preserves force cancellation after base touch")
	legs.positions[3] = legs.runner_world(legs.runner_progress)
	check(legs.source_tag_ready(0,3),"tag checks physical runner distance between bases")
	legs.retire_source_runner(0,"tag",1)
	check(legs.source_retired_batter and legs.source_result_for(legs.out_timeline)=="DOUBLE" and str(legs.out_timeline[0]["kind"])=="tag","tag after reaching second preserves double")
	var held_force_fixture = preload("res://engine/field_play.gd").new()
	held_force_fixture.reset()
	held_force_fixture.configure_tactics(0,[0,-1,-1],[7.32,7.32,7.32],false,-1,0)
	held_force_fixture.runner_progress = 0.5
	held_force_fixture.base_progress[0] = 1.994
	held_force_fixture.possession = true
	held_force_fixture.holder = 3
	held_force_fixture.source_bag = 1
	held_force_fixture.positions[3] = Vector3(0,0,38.8)
	held_force_fixture.move_source_runners(leg_ball,Sim.DT)
	check(held_force_fixture.source_retired_mask==1 and held_force_fixture.base_progress[0]<2.0 and held_force_fixture.source_touched[1]==1,"held force bag retires runner before touch")
	for i in range(40):
		game._physics_process(Sim.DT)
	var ball_position: Vector3 = game.sim.position
	var elapsed: float = game.field.elapsed
	var progress: float = game.field.runner_progress
	for i in range(3000):
		if not game.active_play:
			break
		game._physics_process(Sim.DT)
	var normal: Dictionary = game.state.snapshot()
	check(not game.active_play and game.state.pitches==1 and game.state.pitch_log.size()==1,"normal play commits once")
	check(not game.overlay.live_ball_hint and not game.overlay.contact_flash,"contact marker clears after play")
	check(game.result_wait_left>0.0,"live result enters timed presentation")
	for result_frame in range(180):
		if game.result_wait_left<=0.0:
			break
		game._physics_process(Sim.DT)
	check(game.result_wait_left<=0.0 and game.state.snapshot()==normal,"result phase completes without duplicate scoring")
	prepare_hit(game,2)
	check(game.active_play and game.sim.phase=="hit","2x fixture starts independent live play")
	for i in range(20):
		game._physics_process(Sim.DT)
	check(game.sim.position.is_equal_approx(ball_position) and is_equal_approx(game.field.elapsed,elapsed) and is_equal_approx(game.field.runner_progress,progress),"2x equals two fixed steps")
	for i in range(1500):
		if not game.active_play:
			break
		game._physics_process(Sim.DT)
	check(game.state.snapshot()==normal,"2x commits identical score and pitch record")
	var motion_before: Dictionary = game.state.snapshot()
	game.stop_cinematic()
	var original_camera: Transform3D = game.camera.transform
	var original_fov: float = game.camera.fov
	game.begin_cinematic(Vector3(12,8,-12),Vector3(0,1,12),1.1)
	game.tick_cinematic(0.3)
	game.tick_cinematic(0.3)
	game.stop_cinematic()
	check(game.camera.transform.is_equal_approx(original_camera) and is_equal_approx(game.camera.fov,original_fov),"cinematic skip restores camera")
	check(game.state.snapshot()==motion_before,"cinematic leaves entire match snapshot unchanged")
	check(game.replay.ready(),"completed play tape ready")
	game.toggle_replay()
	check(game.replay.active,"completed play replay starts")
	game.tick_replay(0.08)
	game.toggle_replay()
	check(not game.replay.active and game.state.snapshot()==motion_before,"normal replay skip leaves score and pitch log unchanged")
	for i in range(3):
		game.state.apply("OUT")
	game.half_wait = false
	game.reset_field()
	game.refresh()
	game.control_options["defense_speed"] = 2
	game.set_auto_defense(true)
	check(game.live_speed_steps()==2 and game.tempo_key()=="defense_speed" and not game.field_aim_allowed(),"auto defense uses separate speed and locks aim")
	game.set_auto_defense(false)
	var shifts = preload("res://engine/tactics.gd")
	check(shifts.available_alignments([-1,-1,-1],0)==[0,1,2,3],"empty bases speed alignment")
	check(shifts.available_alignments([0,-1,-1],1)==[0,1,2,4],"double play alignment")
	check(shifts.available_alignments([0,-1,-1],2)==[0,1,2,5],"two outs outfield-in alignment")
	game.field.reset()
	game.field.configure_tactics(4,[0,-1,-1],[7.3,7.3,7.3],false,-1,1)
	check(game.field.alignment==4 and is_equal_approx(game.field.positions[3].x,-12.0*0.52),"middle infield moves for double play")
	game.field.configure_tactics(5,[-1,0,-1],[7.3,7.3,7.3],false,-1,2)
	check(game.field.alignment==5 and is_equal_approx(game.field.positions[6].z,78.0),"outfield moves forward")
	game.field.configure_tactics(4,[-1,-1,-1],[7.3,7.3,7.3],false,-1,2)
	check(game.field.alignment==0,"invalid alignment falls back")
	game.active_play = true
	game.field.configure_tactics(0,[-1,-1,-1],[7.3,7.3,7.3],false,-1)
	game.select_throw_base(0)
	check(game.field.throw_choice==0 and game.throw_choice==0,"direct first base reservation")
	game.select_throw_base(1)
	check(game.field.throw_choice==0,"non-force destination does not replace reservation")
	game.field.possession = true
	game.select_throw_base(0)
	check(game.field.throw_choice==0,"possession retains reservation")
	game.active_play = false
	game.field.possession = false
	check(game.live_speed_steps()==1 and game.tempo_key()=="field_speed","manual defense pitch remains normal")
	var map_script = preload("res://ui/runner_map.gd")
	check(map_script.point(1.5).is_equal_approx(Vector2(140,60)),"runner diamond interpolates first to second")
	check(map_script.point(4.0).is_equal_approx(Vector2(100,180)),"runner diamond home")
	check(map_script.swipe_destination(1.0,Vector2(-60,-60))==2,"swipe first toward second")
	check(map_script.swipe_destination(1.5,Vector2(60,60))==1,"swipe return to first")
	check(map_script.swipe_destination(1.0,Vector2(2,2))==-1,"short swipe ignored")
	check(map_script.swipe_destination(3.0,Vector2(60,60))==4,"third to home swipe")
	# Contact starts a forced runner before the first bounce, but an unforced
	# runner on a ground ball waits. The first movement tick accelerates.
	var contact_field = preload("res://engine/field_play.gd").new()
	contact_field.reset()
	contact_field.configure_tactics(0,[0,-1,2],[7.3,7.3,7.3],false,-1,0)
	var contact_ball := Sim.new()
	contact_ball.start_pitch("FAST",Vector2(0,Sim.ZONE_CENTER_Y))
	check(contact_ball.web_bunt(0.0),"contact runner ground setup")
	contact_field.update(contact_ball,Sim.DT)
	check(not contact_ball.landed and contact_field.base_progress[0]>1.0 and is_equal_approx(contact_field.base_progress[2],3.0),"contact force moves before bounce; unforced waits")
	var mover = preload("res://engine/field_play.gd").new()
	mover.reset()
	var origin: Vector3 = mover.positions[1]
	var destination: Vector3 = origin+Vector3(10,0,0)
	mover.move_fielder(1,destination,7.0,Sim.DT)
	var first_speed: float = (35.0+65.0*0.18)*Sim.DT
	check(absf(mover.move_speeds[1]-first_speed)<0.00001 and absf(mover.positions[1].distance_to(origin)-first_speed*Sim.DT)<0.00001,"Web fielder first tick acceleration")
	mover.move_fielder(1,destination,7.0,Sim.DT)
	check(mover.move_speeds[1]>first_speed and mover.move_speeds[1]<7.0,"Web fielder second tick acceleration")
	mover.move_fielder(1,origin,7.0,Sim.DT)
	check(mover.move_speeds[1]<first_speed*3.0,"Web fielder direction-change braking")
	mover.reset()
	check(is_zero_approx(mover.move_speeds[1]),"fielder velocity resets each play")
	game.field.reset()
	game.field.configure_tactics(0,[0,1,-1],[5.4,8.85,7.3],false,-1)
	game.sim.landed = true
	game.field.update(game.sim,0.1)
	check(game.field.base_progress[0]>1.0 and game.field.base_progress[1]-2.0>game.field.base_progress[0]-1.0 and game.field.base_progress[2]==3.0,"occupied runners progress independently at fixed tick")
	game.field.reset()
	check(game.field.base_progress==[1.0,2.0,3.0],"runner progress resets between plays")
	game.field.reset()
	game.field.configure_tactics(0,[-1,-1,2],[7.3,7.3,7.3],true,-1)
	check(game.field.command_existing_runner(3,3),"unforced runner can hold third")
	check(game.field.command_existing_runner(3,4),"third runner can target home")
	game.field.base_progress[2] = 4.0
	var scoring := State.new(3,3)
	scoring.bases = [-1,-1,2]
	check(scoring.apply("SINGLE",false,-1,0,game.field.completed_runner_destinations(1)) and scoring.scores[0]==1 and scoring.bases[0]==0,"manual completed home scores once")
	var held := State.new(3,3)
	held.bases = [-1,-1,2]
	check(held.apply("SINGLE",false,-1,0,[-1,-1,3]) and held.scores[0]==0 and held.bases[2]==2,"manual hold prevents automatic score")
	game.field.reset()
	game.field.configure_tactics(0,[1,2,-1],[7.3,7.3,7.3],true,-1)
	game.field.base_progress = [2.2,2.4,3.0]
	game.field.base_targets = [3,2,4]
	game.sim.landed = true
	game.field.update(game.sim,0.1)
	check(game.field.base_progress[1]>=game.field.base_progress[0]+0.039,"returning lead runner cannot cross trailing runner")
	game.field.reset()
	game.field.configure_tactics(0,[-1,2,3],[7.3,7.3,7.3],true,-1)
	var selection: Array[int] = [0,2,3]
	check(game.field.command_group(selection,true)==3 and game.field.base_targets[1]==3 and game.field.base_targets[2]==4,"group advance sends adjacent commands")
	game.field.reset()
	game.field.configure_tactics(0,[-1,-1,-1],[7.3,7.3,7.3],true,-1)
	game.field.runner_progress = 3.0
	game.field.possession = true
	check(game.field.set_run_limit(4),"manual batter can target home during throw")
	game.field.reset()
	game.field.configure_tactics(0,[-1,-1,2],[7.3,7.3,7.3],true,-1)
	game.field.possession = true
	check(game.field.command_existing_runner(3,3),"existing runner may return during throw")
	game.field.reset()
	game.field.configure_tactics(0,[1,-1,-1],[7.3,7.3,7.3],false,1,0)
	game.field.possession = true
	game.field.selected_throw = 1
	check(game.field.queue_relay(0) and game.field.queued_throw==0,"second to first relay reservation")
	check(not game.field.queue_relay(2),"unsupported relay rejected")
	game.field.reset()
	game.field.configure_tactics(0,[-1,1,2],[7.3,7.3,7.3],false,-1,2)
	check(game.field.set_throw_choice(2),"nonforce third base target allowed")
	check(game.field.tag_contact(2.98,3) and not game.field.tag_contact(2.5,3) and not game.field.tag_contact(3.0,3),"tag requires runner off bag and within reach")
	game.field.tag_out_slot = 1
	game.field.arrival = 5.0
	game.field.home_crossed_at[2] = 4.9
	check(game.field.runs_before_tag()==4,"prior crossing counted")
	game.field.home_crossed_at[2] = 5.0
	check(game.field.runs_before_tag()==0,"simultaneous crossing not counted")
	var timed := State.new(3,3)
	timed.bases = [-1,1,2]
	timed.outs = 2
	check(timed.apply("OUT",false,-1,0,[],1,4) and timed.scores[0]==1 and timed.half==1,"run before nonforce third out counts")
	var force := State.new(3,3)
	force.bases = [1,2,3]
	force.outs = 2
	check(force.apply("FORCE_OUT",false,1) and force.scores[0]==0,"third force cancels runs")
	game.field.reset()
	game.field.configure_tactics(0,[1,2,3],[7.3,7.3,7.3],false,3,0)
	game.field.possession = true
	game.field.selected_throw = 3
	check(game.field.queue_relay(2) and game.field.queued_throw==2,"home to third force relay")
	check(game.field.queue_relay(1) and game.field.queue_relay(0),"home to second or first relay")
	check(not game.field.queue_relay(3),"same bag relay rejected")
	check(game.field.runner_world(1.5).is_equal_approx(Vector3(-9.7,0,29.1)),"runner chase uses field coordinates")
	check(game.field.runner_off_bag(1.5) and not game.field.runner_off_bag(2.0),"safe bag not taggable")
	var multi := State.new(3,3)
	multi.bases = [1,2,3]
	multi.outs = 1
	check(multi.apply("OUT",false,-1,0,[],-1,0,6,false) and multi.half==1 and multi.scores[0]==0,"two force outs end inning with no run")
	var relay_safe := State.new(3,3)
	relay_safe.bases = [1,2,3]
	check(relay_safe.apply("OUT",false,-1,0,[],-1,0,4,true) and relay_safe.outs==2 and relay_safe.bases==[1,2,-1],"force then batter out recorded once")
	game.field.reset()
	game.field.configure_tactics(0,[-1,1,-1],[7.3,7.3,7.3],true,-1,2)
	game.field.possession = true
	game.field.selected_throw = 2
	game.field.base_progress[1] = 2.5
	check(game.field.queue_relay(1),"nonforce runner rundown return throw")
	game.field.begin_rundown_throw(1,1)
	check(game.field.rundown_slot==1 and game.field.selected_throw==1 and game.field.throw_history==[1],"rundown retains original runner identity")
	check(game.field.command_existing_runner(2,2),"runner can return during rundown")
	check(game.field.queue_relay(2),"rundown forward throw")
	game.field.base_progress[1] = 2.0
	check(not game.field.can_rundown_throw(2),"safe runner ends rundown")
	game.field.reset()
	var original: Vector3 = game.field.positions[1]
	check(game.field.adjust_fielder(1,Vector2(2,0)) and game.field.positions[1].is_equal_approx(original+Vector3(2,0,0)),"individual fielder nudge")
	check(not game.field.adjust_fielder(0,Vector2(2,0)) and not game.field.adjust_fielder(1,Vector2(200,0)),"invalid position rejected")
	game.field.elapsed = 1.0
	check(not game.field.adjust_fielder(1,Vector2(2,0)),"live positioning rejected")
	game.field.record_retirement(2,"tag")
	game.field.record_retirement(2,"tag")
	game.field.elapsed = 2.0
	game.field.record_retirement(0,"force")
	check(game.field.out_timeline.size()==2 and game.field.out_timeline[1]["time"]==2.0,"retirement timeline ordered and deduplicated")
	game.field.reset()
	game.field.configure_tactics(0,[-1,1,2],[7.3,7.3,7.3],true,-1,1)
	game.field.possession = true
	game.field.selected_throw = 2
	game.field.base_progress = [1.0,2.6,3.5]
	check(game.field.queue_relay(3),"switch to different unforced runner")
	game.field.elapsed = 5.0
	check(game.field.finish_tag(1,1)=="" and game.field.tag_mask==2 and game.field.rundown_slot==2,"first tag retained during switch")
	game.field.elapsed = 6.0
	check(game.field.finish_tag(2,2)=="OUT" and game.field.tag_mask==6 and game.field.out_timeline.size()==2,"second tag ends play")
	var tags := State.new(3,3)
	tags.bases = [-1,1,2]
	tags.outs = 1
	check(tags.apply("OUT",false,-1,0,[],2,0,0,false,6) and tags.half==1 and tags.scores[0]==0,"multiple tags counted once")
	game.field.reset()
	game.field.position_limit = func(_candidate: Vector3) -> bool: return false
	check(not game.field.adjust_fielder(1,Vector2(2,0)),"venue restriction enforced")
	game.field.position_limit = Callable()
	var mixed := State.new(3,3)
	mixed.bases = [1,-1,3]
	mixed.outs = 1
	var mixed_events: Array = [{"slot":3,"kind":"tag","time":4.0},{"slot":1,"kind":"force","time":5.0}]
	check(mixed.apply_live_outs(mixed_events,[1,-1,-1,-1],[INF,INF,INF,INF]) and mixed.half==1 and mixed.scores[0]==0,"tag then force closes inning")
	check(mixed.player_stats(1,0,true)["outs"]==2,"mixed outs credited to pitcher")
	var timed_mix := State.new(3,3)
	timed_mix.bases = [1,2,3]
	timed_mix.outs = 1
	check(timed_mix.apply_live_outs([{"slot":1,"kind":"force","time":4.0},{"slot":2,"kind":"tag","time":6.0}],[1,-1,-1,4],[INF,INF,INF,5.0]) and timed_mix.scores[0]==1,"run before third tag counts after force")
	var loose := State.new(3,3)
	loose.bases = [-1,-1,3]
	check(loose.apply_loose_ball("wild_pitch") and loose.scores[0]==1 and loose.balls==1 and loose.pitches==1,"loose ball advances runner without PA")
	game.field.reset()
	game.field.defender_skill[1] = 30.0
	check(game.field.should_misfield(1,28.0,0.5),"difficult low-skill ground pickup may misfield")
	game.field.defender_skill[1] = 90.0
	check(not game.field.should_misfield(1,28.0,0.5),"high skill pickup stays clean")
	game.sim.velocity = Vector3(0,0,28)
	game.field.begin_recovery(game.sim,1)
	check(game.field.recovery_active and game.field.recovery_count==1 and game.sim.phase=="hit" and game.sim.landed and game.sim.velocity.length()<28.0,"misfield releases rolling ball")
	check(not game.field.should_misfield(1,28.0,0.5),"no repeated misfield on same play")
	var err := State.new(3,3)
	err.bases = [-1,-1,2]
	check(err.apply("ERROR",false,-1,0,[-1,-1,4]) and err.errors[1]==1 and err.hits[0]==0 and err.scores[0]==1,"error advances without hit")
	game.field.reset()
	game.field.holder = 5
	game.field.defender_skill[5] = 30.0
	game.field.defender_arms[5] = 27.0
	game.field.throw_origin = Vector3(0,1,80)
	game.field.throw_target = Vector3(-19.4,0,19.4)
	game.field.possession = true
	check(game.field.should_overthrow(),"difficult low-skill long throw")
	game.field.begin_overthrow(game.sim)
	check(not game.field.possession and game.field.recovery_active and game.field.throwing_error_actor==5 and game.sim.phase=="hit","overthrow returns ball to recovery")
	check(not game.field.should_overthrow(),"one recovery per play")
	check(game.field.loose_pitch_kind(Vector3(0.95,1,0),90)=="wild_pitch","extreme pitch classified wild")
	check(game.field.loose_pitch_kind(Vector3(0.55,1,0),40)=="passed_ball","catchable pitch missed by weak catcher")
	check(game.field.loose_pitch_kind(Vector3(0.55,1,0),90)=="","strong catcher handles pitch")
	var extra_error := State.new(3,3)
	check(extra_error.apply("ERROR",false,-1,0,[],-1,0,0,false,0,2) and extra_error.errors[1]==1 and extra_error.hits[0]==0 and extra_error.bases[1]==0,"two-base error without hit")
	game.field.reset()
	game.field.defender_skill[5] = 30.0
	check(game.field.should_drop_fly(5,20.0,0.8),"difficult fly may drop")
	game.field.defender_skill[5] = 90.0
	check(not game.field.should_drop_fly(5,20.0,0.8),"skilled fielder catches fly")
	var loose_walk := State.new(3,3)
	loose_walk.balls = 3
	loose_walk.bases = [-1,-1,2]
	check(loose_walk.apply_loose_ball("wild_pitch") and loose_walk.last_event=="WALK" and loose_walk.bases[0]==0 and loose_walk.scores[0]==1,"wild pitch ball four advances unforced runner")
	var uncaught := State.new(3,3)
	uncaught.strikes = 2
	check(uncaught.can_uncaught_third_strike() and uncaught.apply_uncaught_third_strike(true) and uncaught.bases[0]==0 and uncaught.outs==0 and uncaught.last_event=="STRIKEOUT","uncaught third strike safe preserves strikeout")
	check(uncaught.player_stats(1,0,true)["k"]==1 and uncaught.player_stats(1,0,true)["outs"]==0,"strikeout without pitcher out")
	uncaught.strikes = 2
	check(not uncaught.can_uncaught_third_strike(),"occupied first with fewer than two outs blocks uncaught third strike")
	uncaught.outs = 2
	check(uncaught.can_uncaught_third_strike() and uncaught.apply_uncaught_third_strike(false) and uncaught.half==1,"two out uncaught strike can end inning")
	var identity := Rosters.player(0,0)
	check(Rosters.profile_id(0,identity)==0,"roster profile resolves stable index")
	check(Rosters.profile_id(0,{"no":999})==-1,"unknown roster profile rejected")
	game.loose_recovery_event = "STRIKE"
	game.loose_run_pressed = false
	game.loose_throw_pressed = false
	game.primary_action()
	check(game.loose_run_pressed or game.loose_throw_pressed,"uncaught third strike primary command")
	game.loose_recovery_event = ""
	var defense_log = preload("res://engine/pitch_log.gd")
	var totals: Dictionary = defense_log.empty_defense_totals()
	defense_log.accumulate_defense(totals,{"event":"ERROR","defense_play":{"error_player":1,"error_pitcher":true}})
	defense_log.accumulate_defense(totals,{"event":"ERROR","defense_play":{"error_player":1,"error_pitcher":false}})
	check(totals["errors"]["1"]==1 and totals["pitcher_errors"]["1"]==1,"pitcher and fielder errors separated")
	var old_book: Array = [{"errors":{"1":2},"wild_pitches":{},"passed_balls":{}},{"errors":{},"wild_pitches":{},"passed_balls":{}}]
	check(defense_log.normalize_defense_book(old_book)[0]["legacy_errors"]["1"]==2,"ambiguous legacy errors retained")
	var ibb := State.new(3,3)
	ibb.bases = [1,2,3]
	check(ibb.apply_intentional_walk() and ibb.pitches==0 and ibb.scores[0]==1 and ibb.last_event=="WALK","intentional walk scores forced runner without pitch")
	check(ibb.player_stats(0,0,false)["bb"]==1 and ibb.player_stats(1,0,true)["pitches"]==0,"intentional walk stats")
	var no_pitch := State.new(1,2)
	for i in range(12):
		check(no_pitch.apply_intentional_walk(),"repeated intentional walk")
	var resumed := State.new()
	check(resumed.restore(no_pitch.snapshot()) and resumed.intentional_walks==12 and resumed.pitches==0 and resumed.scores==no_pitch.scores,"intentional walk save restore")
	var extra_game := State.new(1,2)
	extra_game.user_side = 1
	extra_game.tiebreak = true
	extra_game.half = 1
	extra_game.next_half()
	check(extra_game.inning==2 and extra_game.half==0 and extra_game.bases[1]==8,"extra inning automatic runner")
	var extra_resume := State.new()
	check(extra_resume.restore(extra_game.snapshot()) and extra_resume.user_side==1 and extra_resume.tiebreak,"home side and tiebreak saved")
	var inherited := State.new(3,3)
	check(inherited.apply("SINGLE") and inherited.relieve(1),"inherited runner setup")
	check(inherited.apply("HR"),"inherited runner scores")
	check(inherited.player_stats(1,0,true)["r"]==1 and inherited.player_stats(1,1,true)["r"]==1,"runs charged to original pitcher")
	check(inherited.player_stats(1,0,true)["er"]==1 and inherited.player_stats(1,1,true)["er"]==1,"earned runs follow responsible pitcher")
	var inherited_resume := State.new()
	check(inherited_resume.restore(inherited.snapshot()) and inherited_resume.player_stats(1,0,true)["er"]==1,"earned runs saved")
	var automatic := State.new(1,2)
	automatic.tiebreak = true
	automatic.half = 1
	automatic.next_half()
	check(automatic.apply("DOUBLE") and automatic.player_stats(1,0,true)["r"]==1 and automatic.player_stats(1,0,true)["er"]==0,"automatic runner unearned")
	var passed := State.new(3,3)
	check(passed.apply("SINGLE") and passed.apply_loose_ball("passed_ball"),"passed ball advances runner")
	check(passed.apply("HR") and passed.player_stats(1,0,true)["er"]==2,"later home run restores earned status")
	var inherited_force := State.new(3,3)
	check(inherited_force.apply("SINGLE") and inherited_force.relieve(1),"force responsibility setup")
	check(inherited_force.apply("FORCE_OUT",false,1),"force replaces runner")
	check(inherited_force.apply("HR") and inherited_force.player_stats(1,0,true)["r"]==1,"force replacement retains original responsibility")
	var abs_rules = preload("res://engine/abs_review.gd")
	check(abs_rules.truth(Vector3(0,0.9,0),true)=="STRIKE" and abs_rules.truth(Vector3(1,0.9,0),true)=="BALL","ABS plate geometry")
	var review := State.new(3,3)
	review.strikes = 2
	check(review.resolve_abs_review(0,"STRIKE","BALL")=="BALL" and review.challenges_left[0]==2,"successful challenge retained")
	check(review.apply("BALL") and review.pitches==1 and review.strikes==2 and review.balls==1,"corrected call applied once")
	check(review.resolve_abs_review(0,"STRIKE","STRIKE")=="STRIKE" and review.challenges_left[0]==1,"failed challenge consumed")
	check(review.apply("STRIKE") and review.player_stats(1,0,true)["k"]==1,"confirmed strikeout recorded once")
	var review_restore := State.new()
	check(review_restore.restore(review.snapshot()) and review_restore.challenges_left[0]==1 and review_restore.challenge_wins[0]==1 and review_restore.challenge_losses[0]==1,"challenge state saved")
	check(review_restore.review_history.size()==2,"ABS history persisted")
	review_restore.umpire_profile = 4
	var saved_umpire := State.new()
	check(saved_umpire.restore(review_restore.snapshot()) and saved_umpire.umpire_profile==4,"umpire profile persisted")
	var duplicate_review := State.new()
	check(duplicate_review.resolve_abs_review(0,"STRIKE","BALL")=="BALL" and duplicate_review.resolve_abs_review(0,"STRIKE","BALL")=="","one challenge per pitch")
	for profile in range(5):
		check(abs_rules.umpire(Vector3(0,0.94,0),true,7,profile)=="STRIKE" and abs_rules.umpire(Vector3(1,0.94,0),true,7,profile)=="BALL","obvious call unchanged")
	check(not abs_rules.cpu_challenges(Vector3(1,0.94,0),"BALL","BALL",1,2,2,3,2),"CPU ignores obvious call")
	var pending := State.new(3,3)
	pending.pending_review = {"pitch":1,"call":"STRIKE","truth":"BALL","reviewed":false,"kind":"fast","x":0.3,"y":0.9,"kmh":145.0,"flight":0.5,"roll":0.2,"steal":-1}
	var pending_restored := State.new()
	check(pending_restored.restore(pending.snapshot()) and pending_restored.pending_review["call"]=="STRIKE" and pending_restored.pitches==0,"pending ABS save")
	check(pending_restored.resolve_abs_review(0,"STRIKE","BALL")=="BALL","pending review correction")
	pending_restored.pending_review["call"] = "BALL"
	pending_restored.pending_review["reviewed"] = true
	var reviewed_restored := State.new()
	check(reviewed_restored.restore(pending_restored.snapshot()) and reviewed_restored.challenge_wins[0]==1,"reviewed pending survives save")
	check(reviewed_restored.resolve_abs_review(0,"STRIKE","BALL")=="","pending review cannot duplicate")
	check(reviewed_restored.apply("BALL") and reviewed_restored.pitches==1,"resumed corrected pitch once")
	reviewed_restored.pending_review.clear()
	check(reviewed_restored.resolve_base_review(0,false,true,2) and reviewed_restored.base_challenges_left[0]==2,"base overturn retains request")
	check(not reviewed_restored.resolve_base_review(0,false,false,2) and reviewed_restored.base_challenges_left[0]==1,"base upheld consumes request")
	var base_pending := State.new(3,3)
	check(base_pending.apply("SINGLE"),"base review runner setup")
	var safe_candidate := State.new()
	var out_candidate := State.new()
	check(safe_candidate.restore(base_pending.snapshot()) and out_candidate.restore(base_pending.snapshot()),"base alternatives start from same state")
	check(safe_candidate.commit_steal(0,true) and out_candidate.commit_steal(0,false),"base review alternatives")
	check(base_pending.prepare_base_review(0,2,false,true,safe_candidate.snapshot(),out_candidate.snapshot()),"prepare base request")
	var base_resume := State.new()
	check(base_resume.restore(base_pending.snapshot()) and not base_resume.pending_base_review.is_empty(),"base request restored")
	check(base_resume.commit_base_review(true) and base_resume.bases[1]==0 and base_resume.outs==0 and base_resume.steals[0]==1 and base_resume.base_challenges_left[0]==2,"base request overturn applies once")
	check(not base_resume.commit_base_review(true),"base request not applied twice")
	var cpu_levels = preload("res://engine/match_intelligence.gd")
	check(cpu_levels.DIFFICULTY.size()==6,"six Web CPU difficulties")
	var skill_expected := [-0.42,0.18,0.55,0.80,1.0,1.50]
	for rank in range(cpu_levels.CPU_LEVEL_ORDER.size()):
		var id: int = cpu_levels.CPU_LEVEL_ORDER[rank]
		check(is_equal_approx(cpu_levels.web_cpu_skill(id),skill_expected[rank]),"Web CPU skill in display order")
		var level_state := State.new()
		level_state.difficulty = id
		var level_copy := State.new()
		check(level_copy.restore(level_state.snapshot()) and level_copy.difficulty==id,"all six difficulty IDs round trip")
	check(cpu_levels.legacy_tier(5)==1 and cpu_levels.web_gameplay_base_ms(5)==900.0,"normal CPU ID does not trigger high native tactics or pro pitch speed")
	var old_roster := State.new()
	old_roster.roster_mode = true
	old_roster.clubs = [0,1]
	old_roster.pitching_order = [[2,0,1],[2,1,0]]
	var old_copy := State.new()
	check(old_copy.restore(old_roster.snapshot()) and old_copy.pitching_order==old_roster.pitching_order,"repertoire adapter retains saved pitcher slot indices")
	check("SPLIT" in Rosters.pitches(old_copy.pitcher_profile(0,0)) and old_copy.pitcher_id(0,0)==2,"source split restored for same saved player")
	check(is_equal_approx(float(Rosters.web_pitcher_profile(Rosters.player(0,0,true)).get("velocityEvidence",{}).get("fastMax",0.0)),154.1),"source measured fastball maximum retained")
	var discipline := cpu_levels.web_cpu_discipline({"stats":{"pa":100,"bb":10,"so":20}})
	check(absf(float(discipline["walk"])-0.0933333333)<0.0001 and absf(float(discipline["strikeout"])-0.1911111111)<0.0001,"Web v323 sample-shrunk batter discipline")
	var swing_odds := cpu_levels.web_cpu_swing_odds({"balls":0,"strikes":0,"edge":0.2,"is_strike":true,"walk":0.085,"contact":65.0,"repeat":0,"location_repeat":0,"break_amount":0.0,"skill":0.55})
	check(absf(swing_odds-(0.40-0.085*0.38+0.55*0.16))<0.0001,"Web v323 count and skill swing odds")
	var cpu_aim_error := cpu_levels.web_cpu_aim_error(65.0,0.18,0.20,148.0,0,0,0.55)
	var expected_cpu_aim_error := (0.35+15.0*0.004+0.02*0.75+0.17*0.20+3.0*0.004)*(1.0-0.55*0.47)
	check(absf(cpu_aim_error-expected_cpu_aim_error)<0.0001,"Web v323 skill-aware aim error applies only final multiplier")
	check(cpu_levels.web_cpu_aim_error(65.0,0.18,0.20,148.0,0,0,1.50)<cpu_aim_error,"Web ultimate CPU aim has smaller error")
	var manager := cpu_levels.web_manager_for("owls")
	var tactics := cpu_levels.web_manager_tactics(manager,{"balls":0,"strikes":0,"outs":0,"outs_needed":3,"inning":3,"total":3,"lead":0,"bases":[0,-1,-1],"run":65.0,"contact":65.0,"power":60.0})
	check(float(tactics["bunt"])>0.0 and float(tactics["bunt"])<=0.65 and float(manager["power_mul"])>0.0,"Web club manager bunt and power personality")
	var bunt_rng := RandomNumberGenerator.new()
	var bunt_counts := {"sacrifice":0,"buntout":0,"buntsingle":0}
	for i in range(10000):
		bunt_rng.seed = i+1
		var result := cpu_levels.web_bunt_result(bunt_rng)
		bunt_counts[result] = int(bunt_counts[result])+1
	check(absf(float(bunt_counts["sacrifice"])/10000.0-0.90)<0.02 and absf(float(bunt_counts["buntout"])/10000.0-0.05)<0.015 and absf(float(bunt_counts["buntsingle"])/10000.0-0.05)<0.015,"Web v323 90/5/5 bunt result distribution")
	var source_pitch := {"number":1,"side":0,"batter":0,"pitcher":0,"inning":1,"balls":0,"strikes":0,"outs":0,"x":0.0,"y":0.94,"kmh":140.0,"exit":0.0,"angle":0.0,"direction":0.0,"distance":0.0,"projected":false,"swing":false,"kind":"FAST","event":"BALL","target_x":0.1,"target_y":-0.2}
	var normalized_pitch := PitchLog.normalize(source_pitch)
	check(is_equal_approx(float(normalized_pitch.get("target_x",9.0)),0.1) and is_equal_approx(float(normalized_pitch.get("target_y",9.0)),-0.2),"pitch log preserves source target coordinates")
	var high := State.new(3,3)
	high.difficulty = 4
	var high_restore := State.new()
	check(high_restore.restore(high.snapshot()) and high_restore.difficulty==4,"ultimate CPU difficulty persisted")
	var r0 := RandomNumberGenerator.new()
	var r4 := RandomNumberGenerator.new()
	r0.seed = 200
	r4.seed = 200
	var low_error := 0.0
	var high_error := 0.0
	for i in range(60):
		low_error += Vector2(cpu_levels.cpu_batter(r0,Vector2(0.1,0.9),1,0)["aim"]).distance_to(Vector2(0.1,0.9))
		high_error += Vector2(cpu_levels.cpu_batter(r4,Vector2(0.1,0.9),1,4)["aim"]).distance_to(Vector2(0.1,0.9))
	check(high_error<low_error,"ultimate aim more accurate")
	var scout := cpu_levels.scouting([{"side":0,"batter_id":3,"kind":"FORK","event":"STRIKE","swing":true},{"side":1,"batter_id":3,"kind":"FAST","event":"HR","swing":true}],0,3)
	check(cpu_levels.weakness(scout,"FORK")>1.0 and cpu_levels.weakness(scout,"FAST")==1.0,"scouting isolates batting side")
	check(cpu_levels.alignment([0,-1,-1],0,2,3,0,1.0,4)==4,"double play alignment")
	check(cpu_levels.should_relieve(0.51,3,0.7,true,4),"pressure relief")
	check(cpu_levels.should_steal(0.9,0,0,2,3,4,0.0),"fast runner steal decision")
	check(not cpu_levels.should_steal(0.4,0,0,2,3,4,0.0),"avoid low probability steal")
	var course_data := [{"side":0,"batter_id":3,"kind":"FORK","event":"STRIKE","swing":true,"x":-0.16,"y":0.65,"balls":1,"strikes":2},{"side":1,"batter_id":3,"kind":"FAST","event":"HR","swing":true,"x":-0.16,"y":0.65}]
	var courses := cpu_levels.course_scouting(course_data,0,3,1,2,"FORK")
	check(courses[6]>0.3 and courses[0]==0.0,"count course scouting")
	check(cpu_levels.substitution_gain({"run":50},{"run":85},"PR")==35.0,"pinch runner improvement")
	var prev_aim := INF
	for level in range(5):
		var comparison := RandomNumberGenerator.new()
		comparison.seed = 803
		var aim_error := 0.0
		for trial in range(240):
			var result := cpu_levels.cpu_batter(comparison,Vector2(0.1,0.9),trial%3,level)
			aim_error += Vector2(result["aim"]).distance_to(Vector2(0.1,0.9))
		check(aim_error<prev_aim,"difficulty comparative aim")
		prev_aim = aim_error
	var advances := cpu_levels.runner_destinations([0,1,-1],[8.8,5.4,7.0],1,7.0,0,4)
	check(advances[0]>=2 and advances[1]>advances[0] and advances[2]==-1,"runner specific legal advancement")
	check(cpu_levels.return_decision(1.2,1,1.5,7.0,false) and not cpu_levels.return_decision(1.2,1,1.5,7.0,true),"forced runner cannot return")
	for level in range(5):
		var finished_count := 0
		var pitches_total := 0
		for seed_index in range(4):
			var simulated := State.new(3,2)
			simulated.difficulty = level
			var random := RandomNumberGenerator.new()
			random.seed = 9000+seed_index
			for turn in range(1200):
				if simulated.finished:
					break
				var event := cpu_levels.simulate_event(random,simulated.balls,simulated.strikes,level if simulated.half==0 else 1,1 if simulated.half==0 else level)
				check(simulated.apply(event),"simulation legal event")
				var used := {}
				for slot in simulated.bases:
					if slot>=0:
						check(not used.has(slot),"simulation unique runner")
						used[slot] = true
				if turn%37==0:
					var copy := State.new()
					check(copy.restore(simulated.snapshot()),"simulation snapshot valid")
			check(simulated.finished,"simulation reaches final")
			finished_count += int(simulated.finished)
			pitches_total += simulated.pitches
		print("CPU level ",level," games=",finished_count," pitches=",pitches_total)
	var bench_test := State.new(3,2)
	bench_test.roster_mode = true
	var bench := bench_test.bench_candidates(0)
	if not bench.is_empty():
		var old_id := bench_test.batter_id(0,0)
		check(bench_test.substitute(0,0,bench[0],"PH"),"CPU legal pinch hitter")
		check(not old_id in bench_test.bench_candidates(0),"retired player cannot reenter")
		check(bench_test.apply("SINGLE"),"pinch hitter reaches base")
		var runners := bench_test.bench_candidates(0)
		if not runners.is_empty():
			check(bench_test.substitute(0,0,runners[0],"PR"),"CPU legal pinch runner")
		var bench_copy := State.new()
		check(bench_copy.restore(bench_test.snapshot()),"substitution snapshot")
	var parity_case := State.new(3,2)
	for i in range(4):
		check(parity_case.apply("BALL"),"parity walk pitch")
	check(parity_case.bases[0]==0 and parity_case.balls==0,"parity walk boundary")
	check(parity_case.apply("HR") and parity_case.scores[0]==2,"parity two run home run")
	for i in range(9):
		check(parity_case.apply("STRIKE"),"parity strike pitch")
	check(parity_case.half==1 and parity_case.outs==0 and parity_case.pitches==14,"parity side change")
	print("PARITY_RULES ",JSON.stringify({"id":"walk_hr_k","runs":parity_case.scores[0],"pitches":parity_case.pitches,"half":parity_case.half,"outs":parity_case.outs}))
	var mixed_charge := State.new(3,3)
	check(mixed_charge.apply("SINGLE") and mixed_charge.relieve(1),"mixed inherited setup")
	check(mixed_charge.apply_live_outs([{"slot":1,"kind":"force","time":1.0}],[1,-1,-1,-1],[0.0,0.0,0.0,0.0]),"mixed force replaces runner")
	check(mixed_charge.apply("HR") and mixed_charge.player_stats(1,0,true)["r"]==1,"mixed inherited run charged")
	for spec in [{"id":"grand_slam","events":["SINGLE","SINGLE","SINGLE","HR"]},{"id":"double_play","events":["SINGLE","DOUBLE_PLAY"]},{"id":"sacrifice","events":["SINGLE","SAC"]},{"id":"walkoff","events":["HR"]},{"id":"runner_advance","events":["SINGLE","SINGLE","DOUBLE"]}]:
		var fixture := State.new(3,3)
		if spec["id"]=="walkoff":
			fixture.half = 1
			fixture.inning = fixture.scheduled_innings
			fixture.ensure_line()
		var side := fixture.half
		for event in spec["events"]:
			check(fixture.apply(event,false,1,1 if event=="SAC" else 0),"parity "+str(spec["id"])+" "+event)
		print("PARITY_RULES ",JSON.stringify({"id":spec["id"],"runs":fixture.scores[side],"pitches":fixture.pitches,"outs":fixture.outs,"bases":fixture.bases.map(func(slot): return slot>=0),"finished":fixture.finished}))
	var error_inning := State.new(3,3)
	check(error_inning.apply("ERROR") and error_inning.apply("OUT") and error_inning.apply("OUT"),"virtual third out")
	check(error_inning.apply("HR") and error_inning.player_stats(1,0,true)["r"]==2 and error_inning.player_stats(1,0,true)["er"]==0,"virtual third out excludes later runs")
	var debt_test := State.new(3,3)
	check(debt_test.apply("SINGLE") and debt_test.apply("ERROR") and debt_test.apply("DOUBLE"),"error advance debt")
	check(debt_test.player_stats(1,0,true)["er_unknown"]==1,"error-assisted run kept uncertain")
	var archive_rules = preload("res://engine/match_archive.gd")
	check(archive_rules.era_text(27,3,0)=="3.00" and archive_rules.era_text(0,0,0)=="—" and archive_rules.era_text(27,3,1)=="—","career ERA unknown handling")
	var provisional := State.new(3,3)
	check(provisional.apply("DOUBLE") and provisional.apply_loose_ball("passed_ball") and provisional.apply_loose_ball("passed_ball"),"passed ball provisional score")
	check(provisional.player_stats(1,0,true)["er_unknown"]==1,"provisional score recorded")
	var provisional_copy := State.new()
	check(provisional_copy.restore(provisional.snapshot()),"virtual pending saved")
	check(provisional_copy.apply("DOUBLE") and provisional_copy.player_stats(1,0,true)["er"]==1 and provisional_copy.player_stats(1,0,true)["er_unknown"]==0,"later clean hit reconstructs score")
	var arms := State.new(3,3)
	check(arms.apply("SINGLE") and arms.relieve(1) and arms.apply("SINGLE") and arms.relieve(1),"three pitcher setup")
	check(arms.apply("HR"),"three pitcher scoring")
	for id in range(3):
		check(arms.player_stats(1,id,true)["r"]==1 and arms.player_stats(1,id,true)["er"]==1,"three pitcher earned attribution")
	var closed_virtual := State.new(3,3)
	check(closed_virtual.apply("DOUBLE") and closed_virtual.apply_loose_ball("passed_ball") and closed_virtual.apply_loose_ball("passed_ball"),"virtual run setup")
	check(closed_virtual.apply("OUT") and closed_virtual.apply("OUT") and closed_virtual.apply("OUT"),"virtual inning closed")
	check(closed_virtual.virtual_pending_runs.is_empty() and closed_virtual.player_stats(1,0,true)["er_unknown"]==0,"unresolved run not reassigned in next half")
	var double_review := State.new(3,3)
	check(double_review.apply("SINGLE"),"combined review runner")
	double_review.strikes = 2
	check(double_review.resolve_abs_review(0,"STRIKE","BALL")=="BALL" and double_review.apply("BALL"),"combined ABS avoids strikeout")
	var safe_review := State.new()
	var out_review := State.new()
	check(safe_review.restore(double_review.snapshot()) and out_review.restore(double_review.snapshot()),"combined review branches")
	check(safe_review.commit_steal(0,true) and out_review.commit_steal(0,false),"combined steal branches")
	check(double_review.prepare_base_review(0,2,false,true,safe_review.snapshot(),out_review.snapshot()),"combined base review pending")
	var combined := State.new()
	check(combined.restore(double_review.snapshot()) and combined.commit_base_review(true),"combined review restored")
	check(combined.pitches==2 and combined.strikes==2 and combined.bases[1]==0 and combined.challenge_wins[0]==1 and combined.base_challenges_left[0]==2,"combined review counts once")
	var virtual_error := State.new(3,3)
	check(virtual_error.apply("ERROR") and virtual_error.apply("OUT") and virtual_error.apply("OUT") and virtual_error.apply("HR"),"virtual inning third out excludes homer")
	check(virtual_error.player_stats(1,0,true)["er"]==0,"virtual third out no earned runs")
	var review_declined := State.new(3,3)
	check(review_declined.apply("SINGLE"),"declined review setup")
	var decline_safe := State.new()
	var decline_out := State.new()
	check(decline_safe.restore(review_declined.snapshot()) and decline_out.restore(review_declined.snapshot()),"decline branches")
	check(decline_safe.commit_steal(0,true) and decline_out.commit_steal(0,false),"decline outcomes")
	check(review_declined.prepare_base_review(0,2,false,true,decline_safe.snapshot(),decline_out.snapshot()) and review_declined.commit_base_review(false),"decline preserves original call")
	check(review_declined.outs==1 and review_declined.base_challenges_left[0]==2 and review_declined.base_review_history.is_empty(),"decline no request charge")
	var aim_test = preload("res://ui/aim_pad.gd").new()
	aim_test.size = Vector2(400,240)
	for pitching_mode in [false,true]:
		aim_test.set_pitching(pitching_mode)
		var aim_probe_target := Vector2(0.216,1.38)
		aim_test.update_aim(aim_test.plot(aim_probe_target,aim_test.grid_rect()))
		check(aim_test.aim.distance_to(aim_probe_target)<0.0001,"aim input/display inverse")
	# Input lifecycle: actual touch events, not just coordinate conversion.
	var touch_probe := InputEventScreenTouch.new()
	touch_probe.index = 0
	touch_probe.pressed = true
	touch_probe.position = aim_test.grid_rect().get_center()
	aim_test._gui_input(touch_probe)
	check(aim_test.input_active() and aim_test.aim.distance_to(Vector2(0,0.94))<0.001,"touch center input")
	var drag_probe := InputEventScreenDrag.new()
	drag_probe.index = 1
	drag_probe.position = aim_test.grid_rect().end
	var aim_before_drag: Vector2 = aim_test.aim
	aim_test._gui_input(drag_probe)
	check(aim_test.aim==aim_before_drag,"second finger ignored")
	drag_probe.index = 0
	aim_test._gui_input(drag_probe)
	check(aim_test.aim.distance_to(Vector2(0.3348,0.258))<0.001,"pitch touch drag edge")
	drag_probe.position = aim_test.grid_rect().position
	aim_test._gui_input(drag_probe)
	check(aim_test.aim.distance_to(Vector2(-0.3348,1.622))<0.001,"pitch touch opposite drag edge")
	aim_test.set_input_enabled(false)
	check(not aim_test.input_active(),"disable cancels touch")
	aim_test.free()
	var wild_third := State.new(3,3)
	wild_third.strikes = 2
	check(wild_third.apply_uncaught_third_strike(true,"wild_pitch") and wild_third.apply("HR"),"wild pitch third strike reaches")
	check(wild_third.player_stats(1,0,true)["er"]==2,"wild pitch third strike earned")
	var passed_third := State.new(3,3)
	passed_third.strikes = 2
	check(passed_third.apply_uncaught_third_strike(true,"passed_ball") and passed_third.apply("HR"),"passed third strike reaches")
	check(passed_third.player_stats(1,0,true)["er"]==1,"passed third strike runner unearned")
	var relay_review := State.new(3,3)
	check(relay_review.apply("SINGLE") and relay_review.apply("SINGLE"),"relay request setup")
	var compound_review_safe := State.new()
	var compound_review_out := State.new()
	check(compound_review_safe.restore(relay_review.snapshot()) and compound_review_out.restore(relay_review.snapshot()),"relay request branches")
	check(compound_review_safe.apply_live_outs([{"slot":2,"kind":"force","time":1.0}],[1,2,-1,-1],[0.0,0.0,0.0,0.0]),"relay safe alternative")
	check(compound_review_out.apply_live_outs([{"slot":2,"kind":"force","time":1.0},{"slot":1,"kind":"tag","time":2.0}],[1,-1,-1,-1],[0.0,0.0,0.0,0.0]),"relay tag alternative")
	check(relay_review.prepare_base_review(0,2,false,true,compound_review_safe.snapshot(),compound_review_out.snapshot()),"relay review pending")
	var compound_review_restored := State.new()
	check(compound_review_restored.restore(relay_review.snapshot()) and compound_review_restored.commit_base_review(true),"relay review restore")
	check(compound_review_restored.outs==1 and compound_review_restored.pitches==3 and compound_review_restored.bases[1]>=0,"earlier force preserved once")
	# A failed base request must preserve prior force and tag retirements, charge once.
	var upheld_compound := State.new()
	check(upheld_compound.restore(relay_review.snapshot()),"compound upheld restore")
	check(upheld_compound.commit_base_review(false),"compound original call")
	check(upheld_compound.outs==2 and upheld_compound.pitches==3 and not upheld_compound.commit_base_review(true),"compound one commit only")
	var stage341_virtual := State.new(3,3)
	check(stage341_virtual.apply("DOUBLE") and stage341_virtual.apply_loose_ball("passed_ball") and stage341_virtual.apply_loose_ball("passed_ball"),"virtual runner scored")
	check(stage341_virtual.apply("OUT") and stage341_virtual.relieve(1),"virtual runner original pitcher retained")
	check(stage341_virtual.apply("DOUBLE"),"virtual runner clean reconstruction")
	check(stage341_virtual.player_stats(1,0,true)["er"]==1 and stage341_virtual.player_stats(1,1,true)["er"]==0,"virtual reclassification preserves original pitcher")
	var stage343_relief := State.new(3,3)
	check(stage343_relief.apply("ERROR") and stage343_relief.apply("OUT") and stage343_relief.apply("OUT"),"reliever virtual outs setup")
	check(stage343_relief.relieve(1) and stage343_relief.apply("HR"),"reliever after team virtual third")
	check(stage343_relief.player_stats(1,0,true)["er"]==0 and stage343_relief.player_stats(1,1,true)["er"]==1,"relief individual earned run")
	# Exercise the real match scene request handler with a controlled completed field timeline.
	game.state = State.new(3,3)
	game.user_side = 0
	check(game.state.apply("SINGLE") and game.state.apply("SINGLE"),"scene relay setup")
	game.reset_field()
	game.field.configure_tactics(0,game.state.bases,[7.3,7.3,7.3],true,-1,0)
	game.field.runner_progress = 1.0
	game.field.base_progress[0] = 1.95
	game.field.base_progress[1] = 3.0
	game.field.selected_throw = 1
	game.field.out_timeline.assign([{"slot":2,"kind":"force","time":1.0},{"slot":1,"kind":"tag","time":2.0}])
	game.sim.pitch_name = "FAST"
	game.sim.pitch_kmh = 145.0
	game.sim.last_plate = Vector3(0,0.94,0)
	game.sim.crossed_plate = true
	game.sim.exit_kmh = 100.0
	game.sim.launch_angle = 5.0
	game.sim.distance = 20.0
	game.did_swing = true
	# Find a deterministic non-overturned initial call.
	for stage344_seed in range(100):
		game.rng.seed = stage344_seed
		if game.rng.randf()>=0.25:
			game.rng.seed = stage344_seed
			break
	var stage344_offered := game.offer_compound_request("OUT")
	check(stage344_offered and game.abs_panel.visible,"scene compound request panel")
	if stage344_offered:
		var pending_snapshot: Dictionary = game.state.snapshot()
		game.stop_review_clip()
		game.replay.begin()
		for sample in range(4):
			game.replay.capture(0.04,game.ball,game.camera,game.replay_actors(),false)
		game.begin_review_clip()
		check(game.review_clip!=null and game.review_clip.active,"pending base review clip starts")
		game.tick_review_clip(0.08)
		check(game.state.snapshot()==pending_snapshot,"review playback does not mutate pending match")
		if game.normal_match_hud:
			game.handle_game_back()
			check(game.state.snapshot()==pending_snapshot and game.abs_panel.visible and not game.paused_play,"back cannot accept a base review or mask it with pause")
			game.handle_game_focus_lost()
			var review_clock: float = game.base_review_clock
			game._physics_process(6.0)
			check(game.state.snapshot()==pending_snapshot and game.base_review_clock==review_clock,"background cannot expire pending review")
			game.handle_game_focus_gained()
		game.toggle_replay()
		check(not game.replay.active,"normal replay blocked during review")
		game.accept_abs_call()
		check(game.review_clip==null,"review clip cleared on acceptance")
		var accepted_snapshot: Dictionary = game.state.snapshot()
		game.accept_abs_call()
		check(game.state.snapshot()==accepted_snapshot,"review acceptance cannot duplicate scoring")
		check(game.state.outs==2 and game.state.pitches==3 and game.state.pending_base_review.is_empty(),"scene compound accept commits once")
	var stage345_view := State.new(3,3)
	check(stage345_view.apply("ERROR") and stage345_view.apply("OUT") and stage345_view.apply("OUT") and stage345_view.relieve(1),"pitcher diamond setup")
	check(int(stage345_view.virtual_diamond_for(0)["outs"])==3 and int(stage345_view.virtual_diamond_for(1)["outs"])==2,"independent pitcher outs")
	var stage345_copy := State.new()
	check(stage345_copy.restore(stage345_view.snapshot()) and stage345_copy.virtual_diamond_for(1)==stage345_view.virtual_diamond_for(1),"pitcher diamond restored")
	var stage346_replay := State.new(3,3)
	check(stage346_replay.apply("ERROR") and stage346_replay.apply("OUT") and stage346_replay.apply("OUT") and stage346_replay.relieve(1),"independent replay setup")
	check(stage346_replay.apply("DOUBLE"),"independent replay hit")
	check(stage346_replay.replay_virtual_runner(0,2)==2 and stage346_replay.replay_virtual_runner(1,2)==4,"independent replay diverges after relief")
	var stage346_restore := State.new()
	check(stage346_restore.restore(stage346_replay.snapshot()) and stage346_restore.replay_virtual_runner(1,2)==4,"independent replay saved")
	var stage347_scoring := State.new(3,3)
	check(stage347_scoring.apply("DOUBLE") and stage347_scoring.apply_loose_ball("passed_ball") and stage347_scoring.apply_loose_ball("passed_ball"),"replay score setup")
	check(stage347_scoring.player_stats(1,0,true)["er_unknown"]==1,"replay pending run")
	var stage347_saved := State.new()
	check(stage347_saved.restore(stage347_scoring.snapshot()),"replay anchor restored")
	check(stage347_saved.apply("DOUBLE") and stage347_saved.player_stats(1,0,true)["er"]==1 and stage347_saved.player_stats(1,0,true)["er_unknown"]==0,"replay settles actual earned run")
	var stage348_loose := State.new(3,3)
	check(stage348_loose.apply("DOUBLE") and stage348_loose.apply_loose_ball("passed_ball") and stage348_loose.apply_loose_ball("passed_ball"),"loose event replay setup")
	check(stage348_loose.virtual_events.back()["kind"]=="passed_ball" and stage348_loose.player_stats(1,0,true)["er_unknown"]==1,"passed ball replay excludes earned advancement")
	var stage348_saved := State.new()
	check(stage348_saved.restore(stage348_loose.snapshot()),"loose replay persisted")
	check(stage348_saved.apply("HR") and stage348_saved.player_stats(1,0,true)["er_unknown"]==0,"loose replay clean hit settles")
	# Exercise live flight/runner integration before the real scene review handler.
	game.state = State.new(3,3)
	game.user_side = 0
	check(game.state.apply("SINGLE") and game.state.apply("SINGLE"),"physical review setup")
	game.reset_field()
	game.field.configure_tactics(0,game.state.bases,[7.3,7.3,7.3],true,-1,0)
	game.field.possession = true
	game.field.selected_throw = 2
	game.field.base_progress = [1.95,2.95,3.0]
	game.field.runner_progress = 1.0
	game.field.begin_throw(Vector3(-19.4,0,19.4),1)
	var stage349_time := game.field.elapsed
	game.field.update(game.sim,0.1)
	check(game.field.elapsed>stage349_time and game.field.throw_time>0.0,"physical throw and runner clock advanced")
	var stage349_views := game.state.virtual_runner_states()
	check(stage349_views.has("0") and stage349_views["0"]["bases"].size()==3,"virtual runner views available")
	game.state = State.new(3,3)
	game.user_side = 0
	check(game.state.apply("SINGLE") and game.state.apply("SINGLE"),"physical relay setup")
	game.reset_field()
	game.field.configure_tactics(0,game.state.bases,[7.3,7.3,7.3],true,2,0)
	game.field.possession = true
	game.field.selected_throw = 2
	game.field.runner_progress = 1.0
	game.field.base_progress = [1.1,2.1,3.0]
	game.field.base_targets = [2,3,4]
	game.sim.landed = true
	game.field.begin_throw(game.field.runner_world(3.0),1)
	check(game.field.queue_relay(1),"physical relay queued")
	var second_cover_before := minf(game.field.positions[3].distance_to(Vector3(0,0,38.8)),game.field.positions[4].distance_to(Vector3(0,0,38.8)))
	var stage350_result := ""
	for stage350_frame in range(600):
		stage350_result = game.field.update(game.sim,1.0/120.0)
		if not stage350_result.is_empty():
			break
	print("DIRECTED_RELAY outcome=",stage350_result," events=",JSON.stringify(game.field.out_timeline)," runners=",game.field.base_progress," elapsed=",game.field.elapsed," receiver=",game.field.receiver," release=",game.field.throw_release," flight=",game.field.throw_duration)
	check(game.field.out_timeline.size()==2 and stage350_result=="OUT","physical relay two retirements")
	check(minf(game.field.positions[3].distance_to(Vector3(0,0,38.8)),game.field.positions[4].distance_to(Vector3(0,0,38.8)))<second_cover_before,"next forced bag covered during relay")
	# Both actual retirement timestamps must increase, and the runner
	# retired at third must not advance during the second throw.
	if game.field.out_timeline.size()==2:
		var first_out: Dictionary = game.field.out_timeline[0]
		var second_out: Dictionary = game.field.out_timeline[1]
		check(int(first_out["bag"])==3 and int(second_out["bag"])==2 and float(first_out["time"])<float(second_out["time"]),"actual third-to-second retirement order")
		check(is_equal_approx(game.field.base_progress[1],float(first_out["progress"])),"retired runner stops on first throw")
		print("PHYSICAL_RELAY margin=",game.field.base_progress[0]-2.0," arrival=",game.field.arrival)
	# Same two throws, but first-base runner has a large head start.
	# Only the third-base force can be recorded when second is reached first.
	game.reset_field()
	game.field.configure_tactics(0,game.state.bases,[7.3,7.3,7.3],true,2,0)
	game.field.possession = true
	game.field.selected_throw = 2
	game.field.runner_progress = 1.0
	game.field.base_progress = [1.78,2.1,3.0]
	game.field.base_targets = [2,3,4]
	game.sim.landed = true
	game.field.begin_throw(game.field.runner_world(3.0),1)
	check(game.field.queue_relay(1),"late relay queued")
	for stage350_late_frame in range(600):
		if not game.field.update(game.sim,1.0/120.0).is_empty():
			break
	check(game.field.out_timeline.size()==1 and game.field.relay_force_mask==2 and game.field.base_progress[0]>=1.99999,"runner arriving first is safe on the second throw")
	var stage351_award := State.new(3,3)
	check(stage351_award.apply("SINGLE") and stage351_award.apply_intentional_walk(),"active-only replay award setup")
	check(int(stage351_award.virtual_events.back()["force_masks"].get("0",0))==1,"active-only force award recorded")
	check(stage351_award.replay_virtual_runner(0,1,stage351_award.virtual_events.size()-1)==2,"active-only force replay")
	var stage351_wild := State.new(3,3)
	check(stage351_wild.apply("SINGLE") and stage351_wild.apply_loose_ball("wild_pitch"),"active-only wild pitch setup")
	check(stage351_wild.replay_virtual_runner(0,1,stage351_wild.virtual_events.size()-1)==2,"active-only wild pitch replay")
	# Drive the real non-force tag branch without injecting a retirement timeline.
	game.state = State.new(3,3)
	game.user_side = 0
	check(game.state.apply("DOUBLE"),"physical tag setup")
	game.reset_field()
	game.field.configure_tactics(0,game.state.bases,[7.3,7.3,7.3],true,2,0)
	game.field.possession = true
	game.field.selected_throw = 2
	game.field.runner_progress = 1.0
	game.field.base_progress = [1.0,2.97,3.0]
	game.field.base_targets = [2,3,4]
	game.sim.landed = false
	game.field.begin_throw(game.field.runner_world(3.0),1)
	game.field.positions[game.field.receiver] = game.field.runner_world(3.0)
	var stage352_result := ""
	for stage352_frame in range(600):
		stage352_result = game.field.update(game.sim,1.0/120.0)
		if not stage352_result.is_empty():
			break
	check(stage352_result=="OUT" and game.field.out_timeline.size()==1,"physical non-force retirement")
	if game.field.out_timeline.size()==1:
		check(game.field.out_timeline[0]["kind"]=="tag" and int(game.field.out_timeline[0]["bag"])==3,"physical tag evidence")
		game.sim.pitch_name = "FAST"
		game.sim.pitch_kmh = 145.0
		game.sim.last_plate = Vector3(0,0.94,0)
		game.sim.crossed_plate = true
		game.sim.exit_kmh = 100.0
		game.sim.launch_angle = 5.0
		game.sim.distance = 20.0
		game.did_swing = true
		for stage352_seed in range(100):
			game.rng.seed = stage352_seed
			if game.rng.randf()>=0.25:
				game.rng.seed = stage352_seed
				break
		var stage352_offered := game.offer_compound_request(stage352_result)
		check(stage352_offered,"physical tag review offered")
		if stage352_offered:
			game.request_abs_challenge()
			check(game.state.outs==1 and game.state.pitches==2 and game.state.pending_base_review.is_empty(),"physical tag review commits once")
	var stage353_pickoff := State.new(3,3)
	check(stage353_pickoff.apply("SINGLE") and stage353_pickoff.commit_pickoff("PICKOFF_ERROR"),"pickoff error replay setup")
	check(int(stage353_pickoff.virtual_positions.get(str(int(stage353_pickoff.runner_responsibility["0"]["runner_id"])),-1))==1,"pickoff error not clean advancement")
	check(stage353_pickoff.apply("DOUBLE") and stage353_pickoff.player_stats(1,0,true)["er_unknown"]==1,"pickoff error run held for reconstruction")
	check(stage353_pickoff.apply("SINGLE") and stage353_pickoff.player_stats(1,0,true)["er"]>=1,"pickoff error run reconstructed")
	var stage353_steal := State.new(3,3)
	check(stage353_steal.apply("SINGLE") and stage353_steal.commit_steal(0,true),"runner specific steal event")
	check(stage353_steal.replay_virtual_runner(0,1,stage353_steal.virtual_events.size()-1,0)==2 and stage353_steal.replay_virtual_runner(0,1,stage353_steal.virtual_events.size()-1,1)==1,"steal replay isolates runner")
	var stage353_copy := State.new()
	check(stage353_copy.restore(stage353_steal.snapshot()),"steal event snapshot")
	var stage354_ids := State.new(3,3)
	check(stage354_ids.apply("SINGLE"),"runner identity setup")
	var stage354_first := int(stage354_ids.runner_responsibility["0"]["runner_id"])
	check(stage354_ids.commit_steal(0,true),"runner identity steal")
	var stage354_event := stage354_ids.virtual_events.size()-1
	check(stage354_ids.replay_virtual_runner(0,1,stage354_event,-1,stage354_first)==2,"matching identity replays")
	check(stage354_ids.replay_virtual_runner(0,1,stage354_event,-1,stage354_first+1)==1,"different identity excluded")
	var stage354_copy := State.new()
	check(stage354_copy.restore(stage354_ids.snapshot()),"identity snapshot restore")
	check(stage354_copy.apply("SINGLE") and int(stage354_copy.runner_responsibility["1"]["runner_id"])>stage354_first,"identity sequence restored")
	var stage355 := State.new(3,3)
	check(stage355.apply("SINGLE"),"identity transition setup")
	var stage355_id := int(stage355.runner_responsibility["0"]["runner_id"])
	check(stage355.apply("DOUBLE"),"identity transition hit")
	var stage355_event: Dictionary = stage355.virtual_events.back()
	check(stage355_event["transitions"].has(str(stage355_id)),"hit transition tied to identity")
	check(int(stage355_event["transitions"][str(stage355_id)]["to"])==3,"hit transition destination")
	check(stage355.replay_virtual_runner(0,1,stage355.virtual_events.size()-1,-1,stage355_id)==3,"identity transition replay")
	var stage355_copy := State.new()
	check(stage355_copy.restore(stage355.snapshot()),"identity transition save")
	check(stage355_copy.replay_virtual_runner(0,1,stage355_copy.virtual_events.size()-1,-1,stage355_id)==3,"identity transition restored")
	var stage356 := State.new(3,3)
	check(stage356.apply("SINGLE") and stage356.apply("DOUBLE"),"direct position setup")
	var stage356_id := int(stage356.runner_responsibility["0"]["runner_id"])
	check(int(stage356.virtual_positions.get(str(stage356_id),-1))==3,"direct virtual position")
	var stage356_copy := State.new()
	check(stage356_copy.restore(stage356.snapshot()),"direct position restore")
	check(int(stage356_copy.virtual_positions.get(str(stage356_id),-1))==3,"direct position persisted")
	var stage356_out := State.new(3,3)
	check(stage356_out.apply("SINGLE") and stage356_out.apply("SINGLE"),"compound identity setup")
	var stage356_retired := int(stage356_out.runner_responsibility["0"]["runner_id"])
	check(stage356_out.apply_live_outs([{"slot":2,"kind":"force","time":1.0}],[1,2,-1,-1],[0.0,0.0,0.0,0.0]),"compound identity retirement")
	check(int(stage356_out.virtual_positions.get(str(stage356_retired),-1))==0,"compound retired identity removed")
	var stage357 := State.new(3,3)
	check(stage357.apply("DOUBLE"),"direct entry setup")
	var stage357_id := int(stage357.runner_responsibility["0"]["runner_id"])
	check(int(stage357.virtual_positions.get(str(stage357_id),-1))==2,"direct entry second base")
	check(stage357.apply_loose_ball("passed_ball") and stage357.apply_loose_ball("passed_ball"),"direct pending setup")
	check(int(stage357.virtual_positions.get(str(stage357_id),-1))==2 and stage357.player_stats(1,0,true)["er_unknown"]==1,"passed ball leaves direct position")
	check(stage357.apply("DOUBLE") and stage357.player_stats(1,0,true)["er"]==1,"direct pending earned run")
	var stage358 := State.new(3,3)
	check(stage358.apply("SINGLE") and stage358.apply_loose_ball("passed_ball"),"legacy migration setup")
	var stage358_old := stage358.snapshot()
	stage358_old.erase("virtual_positions")
	stage358_old["passed_ball_debt"] = {"0":1}
	var stage358_copy := State.new()
	check(stage358_copy.restore(stage358_old),"legacy debt migration")
	var stage358_id := str(int(stage358_copy.runner_responsibility["0"]["runner_id"]))
	check(int(stage358_copy.virtual_positions.get(stage358_id,-1))==1 and not stage358_copy.snapshot().has("passed_ball_debt"),"legacy debt converted only at load")
	check(stage358_copy.apply("DOUBLE") and stage358_copy.player_stats(1,0,true)["er_unknown"]==1,"migrated position drives scoring")
	# Final boundary audit: inherited liability through a physical-play transaction,
	# then persist and score both surviving runners against the responsible arms.
	var final_boundary := State.new(3,3)
	check(final_boundary.apply("SINGLE") and final_boundary.relieve(1) and final_boundary.apply("SINGLE"),"final boundary inherited runners")
	var final_retired := str(int(final_boundary.runner_responsibility["0"]["runner_id"]))
	check(final_boundary.apply_live_outs([{"slot":2,"kind":"force","time":1.0}],[1,2,-1,-1],[0.0,0.0,0.0,0.0]),"final boundary compound force")
	check(int(final_boundary.virtual_positions.get(final_retired,-1))==0,"final boundary retired identity")
	var final_resume := State.new()
	check(final_resume.restore(final_boundary.snapshot()),"final boundary save restore")
	check(final_resume.apply("HR"),"final boundary subsequent scoring")
	check(final_resume.player_stats(1,0,true)["r"]==1 and final_resume.player_stats(1,1,true)["r"]==2,"final boundary pitcher run responsibility")
	check(final_resume.player_stats(1,0,true)["er"]==1 and final_resume.player_stats(1,1,true)["er"]==2,"final boundary earned responsibility")
	game.free()
	Graphics.override_options.clear()
	print("NIGHTBALL engine quick: ","FAIL" if failed else "PASS")
	quit(1 if failed else 0)
