extends SceneTree
const MatchState = preload("res://engine/match_state.gd")
const BallSim = preload("res://engine/ball_sim.gd")
const FieldPlay = preload("res://engine/field_play.gd")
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
	print("NIGHTBALL match tests: ", "PASS" if failures == 0 else "FAIL")
	quit(0 if failures == 0 else 1)
