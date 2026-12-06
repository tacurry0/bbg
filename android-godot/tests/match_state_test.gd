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
	var legacy_seed_state := MatchState.new()
	var old_seed_snapshot := legacy_seed_state.snapshot()
	old_seed_snapshot.erase("condition_seed")
	check(legacy_seed_state.restore(old_seed_snapshot),"legacy save without condition seed")
	check(legacy_seed_state.condition_seed_for(0).is_empty() and legacy_seed_state.condition_seed_for(1).is_empty(),"legacy sides remain neutral")
	var forged_seed_snapshot := legacy_seed_state.snapshot()
	forged_seed_snapshot["condition_seed"] = "fixture/legacy"
	check(not MatchState.new().restore(forged_seed_snapshot),"legacy-only seeded snapshot rejected")
	check(MatchState.valid_condition_seed("fixture/2026/001"),"valid fixture identity")
	check(not MatchState.valid_condition_seed(" leading") and not MatchState.valid_condition_seed("a\nb") and not MatchState.valid_condition_seed("x".repeat(257)),"invalid fixture identity rejected")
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
	tactics = MatchState.new(3)
	tactics.apply("SINGLE")
	tactics.apply("DOUBLE")
	tactics.apply("SINGLE")
	var dp_pitches := tactics.pitches
	check(tactics.apply("DOUBLE_PLAY",false,1) and tactics.outs==2 and tactics.bases[0]==-1 and tactics.pitches==dp_pitches+1,"two outs, one pitch, no phantom runner on double play")
	check(not tactics.apply("DOUBLE_PLAY",false,1),"invalid double play rejected")
	tactics = MatchState.new(1)
	outs(tactics)
	tactics.apply("TRIPLE")
	check(tactics.apply("SF") and tactics.finished and tactics.scores[1]==1 and tactics.hits[1]==1,"walk-off sacrifice fly")
	tactics = MatchState.new(3)
	tactics.apply("TRIPLE")
	tactics.apply("OUT")
	check(tactics.apply("TAG_DOUBLE") and tactics.half==1 and tactics.scores[0]==0,"tag-up third out no run")
	tactics = MatchState.new(3)
	tactics.apply("SINGLE")
	tactics.apply("BALL")
	var pk := tactics.pitches
	var slot := tactics.lineup[0]
	check(tactics.commit_pickoff("PICKOFF_SAFE") and not tactics.can_pickoff(),"one pickoff per pitch")
	check(tactics.pitches==pk and tactics.balls==1 and tactics.lineup[0]==slot,"pickoff not a pitch or PA")
	check(restored.restore(tactics.snapshot()) and not restored.can_pickoff(),"pickoff limit survives reload")
	tactics.apply("STRIKE")
	check(tactics.commit_pickoff("PICKOFF_ERROR") and tactics.bases==[-1,0,-1] and tactics.errors[1]==1,"pickoff error advances runner")
	field.reset()
	field.configure_tactics(0,[0,-1,-1],[7.3,7.3,7.3],false,1,0)
	ball.phase = "done"
	ball.result = "FAIR BALL"
	ball.landed = true
	ball.position = Vector3(-9,BallSim.RADIUS,35)
	ball.velocity = Vector3.ZERO
	for i in range(1100):
		if not field.update(ball,BallSim.DT).is_empty():
			break
	print("RELAY_REGRESSION outcome=",field.outcome," stage=",field.relay_stage," elapsed=",field.elapsed," arrival=",field.arrival," release=",field.throw_release," flight=",field.throw_duration," receiver=",field.receiver," batter=",field.runner_progress," runner1=",field.base_progress[0])
	check(field.outcome=="DOUBLE_PLAY" and field.relay_stage==1 and field.throw_target==FieldPlay.FIRST,"two real throws complete second-to-first relay")
	# Same source hold equation, both an early cover and a late cover.
	check(is_equal_approx(FieldPlay.source_cover_release(0.1,0.5,0.23,1.2),0.23),"ready cover adds no release delay")
	check(is_equal_approx(FieldPlay.source_cover_release(1.0,0.3,0.23,1.2),0.79),"cover delay occurs before release")
	check(is_equal_approx(FieldPlay.source_cover_release(8.0,0.3,0.23,1.2),1.43),"infield release delay is bounded")
	field.reset()
	field.configure_tactics(0,[0,-1,-1],[7.3,7.3,7.3],false,1,0)
	# Force an unreachable cover. The ball must arrive and resolve even
	# though no fielder can touch the bag: no artificial post-flight delay.
	for actor in FieldPlay.COVER[1]:
		field.positions[actor] = Vector3(80,0,80)
	field.selected_throw = 1
	field.possession = true
	field.positions[1] = Vector3(-23,0,24)
	field.begin_throw(Vector3(0,0,38.8),1)
	check(not field.self_cover and field.throw_release<=FieldPlay.BASE_THROW_RELEASE+1.20+0.000001,"late cover uses bounded throw, not a frozen arrival")
	var expected_arrival := field.throw_release+field.throw_duration
	for i in range(1100):
		if not field.update(ball,BallSim.DT).is_empty():
			break
	check(field.outcome=="FC_SAFE" and absf(field.arrival-expected_arrival)<=BallSim.DT+0.000001,"unreachable cover resolves safe at physical arrival")
	check(not field.receiver_on_bag(field.receiver,field.throw_target),"late cover never records a phantom force")
	field.reset()
	field.configure_tactics(0,[-1,-1,0],[7.3,7.3,7.3],false,-1,0,0)
	ball.phase = "hit"
	ball.result = "IN PLAY"
	ball.landed = false
	ball.position = Vector3(0,1.4,86)
	ball.velocity = Vector3(0,-2,0)
	for i in range(1200):
		if not field.update(ball,BallSim.DT).is_empty():
			break
	check(field.outcome=="SF" and field.tag_attempt and field.tag_progress>=1.0,"deep catch and tag-up scores after live throw")
	field.reset()
	field.configure_tactics(0,[-1,-1,0],[7.3,7.3,5.4],false,-1,0,1)
	ball.position = Vector3(-42,1.4,72)
	for i in range(1200):
		if not field.update(ball,BallSim.DT).is_empty():
			break
	check(field.outcome=="TAG_DOUBLE" and field.tag_attempt,"risky tag-up can be thrown out")
	field.reset()
	field.configure_tactics(0,[-1,-1,-1],[7.3,7.3,7.3],true,-1)
	field.elapsed = 5.0
	field.runner_progress = 1.3
	field.run_limit = 2
	check(field.request_return() and field.run_limit==1 and field.returning,"return to last touched base")
	ball.position = Vector3(0,15,85)
	ball.velocity = Vector3(0,2,8)
	field.update(ball,BallSim.DT)
	check(field.runner_progress<1.3 and field.runner_progress>1.0,"return progresses continuously")
	# A hit and a non-force third out can coexist; only runners who crossed
	# before that tag score. A force third out cancels even earlier runs.
	var tag_score := MatchState.new(3)
	for i in range(3):
		tag_score.apply("SINGLE")
	tag_score.outs = 2
	check(tag_score.apply_live_outs([{"slot":1,"kind":"tag","time":3.0}],[1,-1,4,4],[INF,INF,3.1,2.9],"SINGLE"),"hit and third-out tag commit together")
	check(tag_score.scores[0]==1 and tag_score.hits[0]==4 and tag_score.last_event=="SINGLE" and tag_score.last_scored==1,"only run before tag counts, hit retained")
	var force_score := MatchState.new(3)
	for i in range(3):
		force_score.apply("SINGLE")
	force_score.outs = 2
	check(force_score.apply_live_outs([{"slot":1,"kind":"force","time":3.0}],[0,-1,3,4],[INF,INF,INF,2.9],"FORCE_OUT"),"third force accepts actual unfinished runner positions")
	check(force_score.scores[0]==0 and force_score.last_event=="FORCE_OUT","third force cancels all runs")
	var book := MatchState.new(3)
	book.roster_mode = true
	book.apply("SINGLE")
	check(book.record_pitch(row),"first roster pitch records identity")
	check(book.substitute(0,0,9,"PR") and book.bases[0]==0 and book.batter_id(0,0)==9,"pinch runner keeps base slot and changes player")
	check(book.substitute(0,1,10,"PH") and not book.substitute(0,1,0,"PH"),"pinch hitter and no re-entry")
	book.apply("HR")
	check(book.record_pitch(row),"substitute pitch records identity")
	check(book.pitch_log[0]["batter_id"]==0 and book.pitch_log[1]["batter_id"]==10,"prior log identity unchanged")
	check(book.player_stats(0,0,false)["h"]==1 and book.player_stats(0,0,false)["r"]==0 and book.player_stats(0,9,false)["r"]==1 and book.player_stats(0,10,false)["rbi"]==2,"separate batting and runner attribution")
	check(book.player_stats(1,0,true)["pitches"]==2 and book.player_stats(1,0,true)["r"]==2,"pitcher box score")
	check(book.substitute(1,0,9,"DEF"),"defensive replacement")
	check(not book.substitute(0,2,9,"PH"),"active player cannot substitute twice")
	check(restored.restore(JSON.parse_string(JSON.stringify(book.snapshot()))) and restored.snapshot()==book.snapshot(),"bench and box score roundtrip")
	var legacy_book := book.snapshot()
	for key in ["batting_book","pitching_book","stats_from_pitch","retired"]:
		legacy_book.erase(key)
	check(restored.restore(legacy_book) and restored.stats_from_pitch==book.pitches and restored.player_stats(0,0,false)["h"]==0,"legacy stats explicitly partial")
	var invalid_book := book.snapshot()
	invalid_book["retired"][0].append(9)
	check(not restored.restore(invalid_book),"active retired collision rejected")
	book.apply("OUT")
	book.apply("OUT")
	book.apply("OUT")
	check(book.player_stats(1,0,true)["outs"]==3 and book.half==1,"third out credited before side change")
	print("NIGHTBALL match tests: ", "PASS" if failures == 0 else "FAIL")
	quit(0 if failures == 0 else 1)
