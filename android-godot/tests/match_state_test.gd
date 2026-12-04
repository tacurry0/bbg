extends SceneTree
const MatchState = preload("res://engine/match_state.gd")
const BallSim = preload("res://engine/ball_sim.gd")
const FieldPlay = preload("res://engine/field_play.gd")
const Intelligence = preload("res://engine/match_intelligence.gd")
const PitchLog = preload("res://engine/pitch_log.gd")
var failures: int = 0

func check(value: bool, message: String) -> void:
	if not value:
		failures += 1
		push_error(message)

func walk(s: MatchState) -> void:
	for i in range(4):
		s.apply("BALL")

func outs(s: MatchState) -> void:
	for i in range(3):
		s.apply("OUT")

func _initialize() -> void:
	var s := MatchState.new(9)
	s.apply("FOUL")
	s.apply("FOUL")
	s.apply("FOUL")
	check(s.strikes == 2 and s.outs == 0, "two-strike foul does not strike out")
	s.apply("STRIKE")
	check(s.outs == 1 and s.lineup[0] == 1 and s.strikes == 0, "strikeout advances order")
	walk(s)
	walk(s)
	walk(s)
	walk(s)
	check(s.scores[0] == 1 and s.bases == [4, 3, 2], "bases loaded walk forces one run")
	s.apply("HR")
	check(s.scores[0] == 5 and s.bases == [-1, -1, -1], "grand slam")
	s.apply("OUT")
	s.apply("OUT")
	check(s.half == 1 and s.outs == 0 and s.inning == 1, "side changes at three outs")
	var copy := MatchState.new()
	check(copy.restore(JSON.parse_string(JSON.stringify(s.snapshot()))), "JSON restore")
	check(copy.snapshot() == s.snapshot(), "snapshot round trip")
	var bad := s.snapshot()
	bad["bases"] = [0, 1, 99]
	check(not copy.restore(bad), "invalid bases rejected")
	s = MatchState.new(1, 1)
	outs(s)
	outs(s)
	check(s.inning == 2 and not s.finished, "extra inning")
	outs(s)
	outs(s)
	check(s.finished and s.scores == [0, 0], "extra inning cap draw")
	check(not s.apply("HR"), "finished game rejects input")
	s = MatchState.new(1)
	outs(s)
	s.apply("HR")
	check(s.finished and s.scores[1] == 1, "walk-off home run")
	s = MatchState.new(1)
	s.apply("HR")
	outs(s)
	s.apply("HR")
	walk(s)
	walk(s)
	walk(s)
	s.apply("HR")
	check(s.finished and s.scores[1] == 5, "walk-off grand slam scores all runs")
	s = MatchState.new(2)
	outs(s)
	s.apply("HR")
	outs(s)
	outs(s)
	check(s.finished and s.half == 0, "home lead skips final bottom")
	s = MatchState.new(1)
	outs(s)
	s.apply("TRIPLE")
	s.apply("SINGLE")
	check(s.finished and s.scores[1] == 1, "walk-off single")
	var field := FieldPlay.new()
	var ball := BallSim.new()
	field.reset()
	ball.phase = "hit"
	ball.result = "OVER FENCE"
	check(field.update(ball, BallSim.DT) == "HR", "over fence maps to home run")
	field.reset()
	ball.result = "FOUL"
	check(field.update(ball, BallSim.DT) == "FOUL", "foul is not fielded")
	field.reset()
	ball.phase = "hit"
	ball.result = "IN PLAY"
	ball.landed = true
	ball.position = Vector3(-18, BallSim.RADIUS, 26)
	ball.velocity = Vector3.ZERO
	for i in range(600):
		var result := field.update(ball, BallSim.DT)
		if not result.is_empty():
			break
	check(field.outcome == "OUT", "near infielder ground ball reaches first before runner")
	var tactical := MatchState.new(3)
	tactical.difficulty = 2
	tactical.apply("STRIKE")
	check(tactical.pitcher_pitches == [0, 1], "pitch count assigned to defending team")
	check(not tactical.relieve(1), "cannot relieve mid at-bat")
	tactical.apply("OUT")
	check(tactical.relieve(1) and tactical.pitcher_slots[1] == 1 and tactical.pitcher_pitches[1] == 0, "relief resets pitcher workload")
	check(Intelligence.speed_scale(1.0) < Intelligence.speed_scale(0.0), "fatigue reduces speed")
	check(Intelligence.control_spread(1.0) > Intelligence.control_spread(0.0), "fatigue reduces control")
	tactical.apply("SINGLE")
	var row := {"inning":1,"balls":0,"strikes":0,"outs":1,"kind":"FAST","kmh":148.0,"x":0.0,"y":0.94,"projected":true,"swing":true,"exit":140.0,"angle":20.0,"direction":0.0,"distance":80.0}
	check(tactical.record_pitch(row), "record committed pitch")
	check(not tactical.record_pitch(row), "duplicate pitch rejected")
	var summary := PitchLog.summarize(tactical.pitch_log)
	check(summary["hits"] == 1 and summary["contacts"] == 1 and summary["zones"][4] == 1, "LAB summarizes committed contact")
	var restored := MatchState.new()
	check(restored.restore(JSON.parse_string(JSON.stringify(tactical.snapshot()))), "v0.5 JSON restore")
	check(restored.snapshot() == tactical.snapshot(), "v0.5 snapshot round trip")
	var legacy := tactical.snapshot()
	for key in ["difficulty", "pitcher_slots", "pitcher_pitches", "pitch_log"]:
		legacy.erase(key)
	check(restored.restore(legacy) and restored.pitch_log.is_empty() and restored.difficulty == 1, "legacy saves migrate without invented records")
	var invalid := tactical.snapshot()
	invalid["pitch_log"][0]["side"] = 7
	check(not restored.restore(invalid), "invalid pitch log rejected")
	var tactics := MatchState.new(3)
	tactics.apply("SINGLE")
	tactics.apply("BALL")
	var pitch_count := tactics.pitches
	var batter_slot := tactics.lineup[0]
	check(tactics.commit_steal(0,true) and tactics.bases==[-1,0,-1] and tactics.steals[0]==1 and tactics.pitches==pitch_count and tactics.balls==1 and tactics.lineup[0]==batter_slot,"steal moves runner without an extra pitch or PA")
	check(not tactics.commit_steal(0,true),"empty origin rejected")
	check(tactics.commit_steal(1,false) and tactics.outs==1 and tactics.caught_stealing[0]==1,"caught stealing records one out")
	check(restored.restore(tactics.snapshot()) and restored.snapshot()==tactics.snapshot(),"tactics stats roundtrip")
	var old := tactics.snapshot()
	old.erase("steals")
	old.erase("caught_stealing")
	check(restored.restore(old) and restored.steals==[0,0],"legacy save tactical defaults")
	tactics = MatchState.new(3)
	tactics.apply("SINGLE")
	check(tactics.apply("SAC",false,-1,1) and tactics.bases==[-1,0,-1] and tactics.outs==1 and tactics.hits[0]==1,"sacrifice advances runner without a hit")
	tactics = MatchState.new(3)
	tactics.apply("SINGLE")
	tactics.apply("SINGLE")
	check(tactics.apply("FORCE_OUT",false,2) and tactics.bases==[2,1,-1] and tactics.outs==1 and tactics.hits[0]==2,"third-base force removes only forced runner")
	check(not tactics.apply("FORCE_OUT",false,3),"unforced home rejected")
	tactics = MatchState.new(3)
	tactics.apply("SINGLE")
	check(tactics.apply("FC_SAFE",false,1) and tactics.bases==[1,0,-1] and tactics.hits[0]==1,"fielder choice safe is not a hit")
	field.reset()
	field.configure_tactics(1,[0,-1,-1],[7.3,7.3,7.3],true,1)
	check(field.positions[1].z<FieldPlay.STARTS[1].z and field.run_limit==1 and field.throw_choice==1,"shift changes actual starting positions and forced throw")
	check(not field.set_throw_choice(3) and field.set_run_limit(2),"invalid force blocked and manual advancement enabled")
	field.runner_progress = 1.2
	check(not field.set_run_limit(1),"cannot stop on a base already passed")
	field.reset()
	field.configure_tactics(0,[0,-1,-1],[7.3,7.3,7.3],false,1)
	ball.phase = "done"
	ball.result = "FAIR BALL"
	ball.landed = true
	ball.position = Vector3(-9,BallSim.RADIUS,35)
	for i in range(1000):
		if not field.update(ball,BallSim.DT).is_empty():
			break
	check(field.outcome in ["FORCE_OUT","FC_SAFE"] and field.selected_throw==1 and field.throw_target==Vector3(0,0,38.8),"manual force throw resolves at selected second base")
	print("NIGHTBALL match tests: ", "PASS" if failures == 0 else "FAIL")
	quit(0 if failures == 0 else 1)
