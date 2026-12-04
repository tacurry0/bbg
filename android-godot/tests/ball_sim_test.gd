extends SceneTree
const Sim = preload("res://engine/ball_sim.gd")
var failures: int = 0

func check(condition: bool, message: String) -> void:
	if not condition:
		failures += 1
		push_error(message)

func _initialize() -> void:
	for kind in Sim.PITCHES.keys():
		var ball := Sim.new()
		var target := Vector2(0.18, 1.12)
		ball.start_pitch(kind, target)
		for i in range(240):
			ball.step()
			if ball.phase == "done":
				break
		check(ball.crossed_plate, kind + " crosses plate")
		check(Vector2(ball.last_plate.x, ball.last_plate.y).distance_to(target) < 0.03, kind + " target accuracy")
		check(ball.result == "TAKE", kind + " ends")
	var a := Sim.new()
	var b := Sim.new()
	a.start_pitch("FAST", Vector2(0, 1.0))
	b.start_pitch("FAST", Vector2(0, 1.0))
	for i in range(80):
		a.step()
		b.step()
	check(a.position.is_equal_approx(b.position), "repeatable physics")
	a.start_pitch("FAST", Vector2(0, 1.0))
	check(not a.swing(Vector2(0, 1.0)), "early swing misses")
	a.start_pitch("FAST", Vector2(0, 1.0))
	while a.position.z > 0.25 and a.phase == "pitch":
		a.step()
	check(a.swing(Vector2(a.position.x, a.position.y), true), "centered swing hits")
	check(a.exit_kmh > 140.0, "centered swing produces hard contact")
	for i in range(2000):
		a.step()
		if a.phase == "done":
			break
	check(a.phase == "done", "batted ball terminates")
	check(a.distance > 1.0, "batted ball distance recorded")
	a.start_pitch("FAST",Vector2(0,1.0))
	while a.position.z>0.25 and a.phase=="pitch":
		a.step()
	check(a.bunt(Vector2(a.position.x,a.position.y)) and a.exit_kmh<60.0 and a.phase=="hit","bunt is separate low-energy contact")
	for i in range(1600):
		a.step()
		if a.phase=="done":
			break
	check(a.landed and a.result=="FAIR BALL","centered bunt becomes a fair ground ball")
	print("NIGHTBALL physics tests: ", "PASS" if failures == 0 else "FAIL")
	quit(0 if failures == 0 else 1)
