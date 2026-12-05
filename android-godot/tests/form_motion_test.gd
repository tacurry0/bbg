extends SceneTree
const Forms = preload("res://visual/form_motion.gd")
const Athlete = preload("res://visual/athlete.gd")
var failed := false
func check(ok: bool,message: String) -> void:
	if not ok:
		failed = true
		push_error(message)
func _initialize() -> void:
	call_deferred("run")
func run() -> void:
	check(Forms.PITCH.size()==4 and Forms.BAT.size()==6,"source form counts")
	check(Forms.windup_seconds(true)==0.49 and Forms.windup_seconds(false)==0.70,"source delivery duration")
	for form in Forms.PITCH:
		for hand in ["R","L"]:
			var actor := Athlete.new()
			root.add_child(actor)
			actor.build(Color.BLUE,"pitcher",18)
			actor.set_player_identity(18,hand)
			actor.set_motion_profile({"pitchingForm":form})
			actor.pose("windup",1.0)
			var before := actor.release_point()
			actor.pose("throw",0.0)
			check(actor.release_point().is_finite() and before.distance_to(actor.release_point())<0.001,"continuous release "+form+hand)
			actor.free()
	for form in Forms.BAT:
		for hand in ["R","L"]:
			var actor := Athlete.new()
			root.add_child(actor)
			actor.build(Color.BLUE,"batter",18)
			actor.set_player_identity(18,hand)
			actor.set_motion_profile({"battingForm":form})
			actor.pitch_progress = 0.75
			for mode in ["ready","swing","bunt"]:
				actor.pose(mode,0.36)
				check(actor.hands[0].global_position.is_finite() and actor.hands[1].global_position.is_finite(),"finite grip "+form+hand+mode)
			actor.free()
	var runner := Athlete.new()
	root.add_child(runner)
	runner.build(Color.BLUE,"runner",18)
	runner.set_motion_profile({"id":"runner-test","run":90})
	runner.pose("slide",0.8)
	var feet_angle := runner.torso.rotation.x
	runner.pose("slide_head",0.8)
	check(feet_angle<0.0 and runner.torso.rotation.x>0.0,"distinct slides")
	runner.free()
	var defender := Athlete.new()
	root.add_child(defender)
	defender.build(Color.BLUE,"fielder",18)
	for mode in ["field_jump","field_wall","field_robbery","field_dive","field_stop","field_bobble"]:
		for u in [0.0,0.2,0.5,1.0]:
			defender.pose(mode,u)
			check(defender.hands[0].global_position.is_finite() and defender.feet[0].global_position.is_finite(),"special pose "+mode)
	defender.free()
	var celebrant := Athlete.new()
	root.add_child(celebrant)
	celebrant.build(Color.BLUE,"batter",18)
	celebrant.pose("ready",0.0)
	var grip_before := celebrant.hands[0].position
	celebrant.pose("celebrate",0.3)
	check(celebrant.expression=="happy" and celebrant.hands[0].position.distance_to(grip_before)>0.05,"batter celebration distinct from stance")
	celebrant.free()
	var replay_actor := Athlete.new()
	root.add_child(replay_actor)
	replay_actor.build(Color.BLUE,"batter",18)
	var replay_ball := Node3D.new()
	root.add_child(replay_ball)
	var replay_cam := Camera3D.new()
	root.add_child(replay_cam)
	var actors: Array[Node3D] = [replay_actor]
	var tape = preload("res://visual/replay_tape.gd").new()
	replay_actor.set_motion_profile({"battingForm":"legkick","id":"recorded"})
	replay_actor.pitch_progress = 0.72
	replay_actor.pose("ready",0.2)
	tape.begin()
	for i in range(3):
		tape.capture(0.04,replay_ball,replay_cam,actors,i==2)
	replay_actor.set_motion_profile({"battingForm":"upright","id":"live"})
	replay_actor.pitch_progress = 0.0
	check(tape.start(replay_ball,replay_cam,actors),"replay starts")
	tape.tick(0.06,replay_ball,replay_cam,actors)
	check(replay_actor.bat_form=="legkick" and absf(replay_actor.pitch_progress-0.72)<0.001,"recorded form restored")
	tape.stop(replay_ball,replay_cam,actors)
	check(replay_actor.bat_form=="upright" and replay_actor.pitch_progress==0.0,"live form restored on skip")
	var saved: Array = tape.frames.duplicate(true)
	var clip = tape.review_excerpt(0.75)
	check(clip.start(replay_ball,replay_cam,actors),"review excerpt starts independently")
	clip.speed = 0.5
	clip.tick(0.04,replay_ball,replay_cam,actors)
	clip.stop(replay_ball,replay_cam,actors)
	check(tape.frames==saved and not tape.active and replay_actor.bat_form=="upright","review skip preserves original recording and live actor")
	replay_actor.free()
	replay_ball.free()
	replay_cam.free()
	print("NIGHTBALL form motion: ","FAIL" if failed else "PASS")
	quit(1 if failed else 0)
