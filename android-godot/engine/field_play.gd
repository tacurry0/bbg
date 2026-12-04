extends RefCounted
## Auto-defense prototype: positions and ball flight determine the outcome.
## Rules remain in match_state. The renderer only reads positions.
const BallSim = preload("res://engine/ball_sim.gd")
const Tactics = preload("res://engine/tactics.gd")
const STARTS: Array[Vector3] = [
	Vector3(0, 0, 18.44), Vector3(-18, 0, 26), Vector3(18, 0, 26),
	Vector3(-9, 0, 35), Vector3(9, 0, 35),
	Vector3(-42, 0, 72), Vector3(0, 0, 86), Vector3(42, 0, 72)
]
const RUN_SPEED: float = 7.3
const FIRST := Vector3(-19.4, 0, 19.4)
var runner_speed: float = RUN_SPEED
var defender_speeds: Array[float] = [7.1,7.1,7.1,7.1,7.1,7.8,7.8,7.8]
var defender_arms: Array[float] = [32.0,32.0,32.0,32.0,32.0,32.0,32.0,32.0]
var defender_reach: Array[float] = [1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0]
var positions: Array[Vector3] = []
var target: int = -1
var elapsed: float = 0.0
var possession: bool = false
var holder: int = -1
var throw_pos := Vector3.ZERO
var throw_time: float = 0.0
var throw_duration: float = 0.0
var throw_origin := Vector3.ZERO
var throw_target := FIRST
var safe_bases: int = 1
var arrival: float = 0.0
var outcome: String = ""
var runner_progress: float = 0.0
var extra_advance: bool = false
var pickup_time: float = 0.0
var alignment: int = 0
var throw_choice: int = -1
var selected_throw: int = -1
var receiver: int = -1
var run_limit: int = 3
var manual_running: bool = false
var occupied: Array[int] = [-1,-1,-1]
var runner_times: Array[float] = [0.0,0.0,0.0]

func reset() -> void:
	positions.assign(STARTS)
	target = -1
	elapsed = 0.0
	possession = false
	holder = -1
	throw_time = 0.0
	throw_duration = 0.0
	arrival = 0.0
	outcome = ""
	runner_progress = 0.0
	extra_advance = false
	pickup_time = 0.0
	safe_bases = 1
	throw_target = FIRST
	predict_timer = 0.0
	predicted = Vector3.ZERO
	alignment = 0
	throw_choice = -1
	selected_throw = -1
	receiver = -1
	run_limit = 3
	manual_running = false
	occupied = [-1,-1,-1]
	runner_times = [0.0,0.0,0.0]

func configure(runner: float, profiles: Array[Dictionary]) -> void:
	runner_speed = clampf(runner,5.4,8.85)
	for i in range(8):
		var profile: Dictionary = profiles[i] if i < profiles.size() else {}
		var speed := 7.8 if i >= 5 else 7.1
		defender_speeds[i] = clampf(speed+(float(profile.get("run",65))-65.0)*0.035,5.4,9.0)
		defender_arms[i] = clampf(32.0+(float(profile.get("arm",65))-65.0)*0.16,25.0,37.6)
		defender_reach[i] = clampf(1.0+(float(profile.get("field",65))-65.0)*0.005,0.8,1.18)

func configure_tactics(shift: int, bases: Array[int], speeds: Array[float], manual: bool, choice: int) -> void:
	occupied.assign(bases)
	for i in range(3):
		runner_times[i] = 0.08+24.8/clampf(speeds[i],5.4,8.85)
	manual_running = manual
	run_limit = 1 if manual else 3
	set_alignment(shift)
	set_throw_choice(choice)

func set_alignment(shift: int) -> void:
	if elapsed>0.0 or possession:
		return
	alignment = clampi(shift,0,3)
	positions.assign(STARTS)
	match alignment:
		1:
			for i in range(1,5):
				positions[i].z -= 5.0
				positions[i].x *= 0.90
		2:
			for i in range(5,8):
				positions[i].z += 8.0
				positions[i].x *= 1.08
		3:
			for i in range(1,5):
				positions[i].z -= 2.8
			positions[1].x = -16.0
			positions[2].x = 16.0

func set_throw_choice(choice: int) -> bool:
	if possession or not outcome.is_empty() or (choice!=-1 and not Tactics.forced(occupied,choice)):
		return false
	throw_choice = choice
	return true

func set_run_limit(limit: int) -> bool:
	if not manual_running or possession or not outcome.is_empty():
		return false
	if limit<1 or limit>3 or float(limit)+0.001<runner_progress:
		return false
	run_limit = limit
	return true

func pick_receiver(destination: Vector3, excluded: int) -> int:
	var best := INF
	var result := -1
	for i in range(1,positions.size()):
		if i==excluded:
			continue
		var eta := positions[i].distance_to(destination)/defender_speeds[i]
		if eta<best:
			best = eta
			result = i
	return result

func sacrifice_mask() -> int:
	if not possession or outcome!="OUT" or selected_throw>0:
		return 0
	var mask := 0
	for i in range(2,-1,-1):
		if occupied[i]>=0 and runner_times[i]<=arrival and (i==2 or occupied[i+1]<0 or (mask & (1<<(i+1)))!=0):
			mask |= 1<<i
	return mask

func select(target_pos: Vector3) -> int:
	var index := 0
	var best := INF
	for i in range(positions.size()):
		var eta := positions[i].distance_to(target_pos) / defender_speeds[i]
		if eta < best:
			best = eta
			index = i
	return index

func predict_ground(ball: BallSim) -> Vector3:
	# Predict the interception point using the SAME integrator, not a preset
	# fly-ball arc. Bounded prediction horizon keeps mobile CPU cost down.
	var p: Vector3 = ball.position
	var v: Vector3 = ball.velocity
	if ball.landed:
		return Vector3(p.x + v.x * 0.35, 0, p.z + v.z * 0.35)
	for i in range(480):
		v += BallSim.acceleration(v, ball.spin, ball.wind) * (1.0 / 60.0)
		p += v * (1.0 / 60.0)
		if p.y <= 0.8 or Vector2(p.x, p.z).length() > 110.0:
			break
	return Vector3(p.x, 0, p.z)

var predicted := Vector3.ZERO
var predict_timer: float = 0.0

func update(ball: BallSim, dt: float) -> String:
	if not outcome.is_empty():
		return outcome
	elapsed += dt
	runner_progress = minf(float(run_limit), maxf(0.0, elapsed - 0.22) * runner_speed / 27.44)
	if possession:
		runner_progress = minf(runner_progress,float(safe_bases))
		throw_time += dt
		if receiver>=0:
			positions[receiver] = positions[receiver].move_toward(throw_target,defender_speeds[receiver]*dt)
		var u := clampf((throw_time-0.23)/maxf(throw_duration,0.01),0.0,1.0)
		throw_pos = throw_origin.lerp(throw_target+Vector3.UP*0.9,u)+Vector3.UP*sin(u*PI)*1.2
		if u>=1.0:
			# Manual force throw requires a covering fielder. At most 1.5 s
			# waiting for cover; an uncovered base cannot be an out.
			var covered := receiver<0 or positions[receiver].distance_to(throw_target)<=0.35
			if selected_throw>=0 and not covered and throw_time<0.23+throw_duration+1.5:
				return ""
			arrival = elapsed
			var first_time := 0.22+27.44/runner_speed
			if selected_throw>0:
				outcome = "FORCE_OUT" if covered and arrival+0.04<runner_times[selected_throw-1] else "FC_SAFE"
			elif covered and (selected_throw==0 or safe_bases==1) and arrival+0.04<first_time:
				outcome = "OUT"
			else:
				if selected_throw==0:
					safe_bases = clampi(int(floorf(maxf(0.0,arrival-0.22)*runner_speed/27.44)),1,run_limit)
				outcome = ["SINGLE","DOUBLE","TRIPLE"][safe_bases-1]
				extra_advance = arrival>5.2
		return outcome
	if ball.result == "OVER FENCE":
		outcome = "HR"
		return outcome
	if ball.result == "FOUL":
		outcome = "FOUL"
		return outcome
	predict_timer -= dt
	if predict_timer <= 0.0 or target < 0:
		predict_timer = 0.16
		predicted = predict_ground(ball)
		target = select(predicted)
	# First baseman covers first; if he fields it another infielder covers.
	var destination: Vector3 = FIRST if throw_choice<0 else Tactics.BASES[throw_choice]
	var cover := (2 if target==1 else 1) if throw_choice<0 else pick_receiver(destination,target)
	if cover>=0:
		positions[cover] = positions[cover].move_toward(destination,defender_speeds[cover]*dt)
	if elapsed >= 0.18:
		var pursuit := Vector3(ball.position.x, 0, ball.position.z) if ball.landed else predicted
		positions[target] = positions[target].move_toward(pursuit, defender_speeds[target]*dt)
	var ground := Vector3(ball.position.x, 0, ball.position.z)
	var gap := positions[target].distance_to(ground)
	var fair: bool = ground.z >= absf(ground.x)
	if fair and not ball.landed and ball.velocity.y < 0 and ball.position.y >= 0.07 and ball.position.y <= 2.12 and gap <= 1.05*defender_reach[target]:
		outcome = "OUT"
		holder = target
		return outcome
	if fair and (ball.landed or ball.phase == "done") and gap <= 0.95*defender_reach[target] and ball.position.y <= 1.25:
		possession = true
		holder = target
		pickup_time = elapsed
		throw_origin = positions[target] + Vector3.UP * 0.95
		throw_pos = throw_origin
		selected_throw = throw_choice
		if selected_throw>=0:
			throw_target = Tactics.BASES[selected_throw]
			receiver = pick_receiver(throw_target,holder)
			safe_bases = 1 if selected_throw>0 else clampi(int(floorf(maxf(0.0,elapsed+0.23+throw_origin.distance_to(throw_target)/defender_arms[holder]-0.22)*runner_speed/27.44)),1,run_limit)
		else:
			# Existing auto choice, bounded by the user's requested batter destination.
			var destinations: Array[Vector3] = [FIRST,Vector3(0,0,38.8),Vector3(19.4,0,19.4)]
			for j in range(run_limit-1,0,-1):
				var time_to_base := 0.22+float(j+1)*27.44/runner_speed
				var time_of_throw := elapsed+0.23+throw_origin.distance_to(destinations[j])/defender_arms[holder]
				if time_to_base+0.30<time_of_throw:
					safe_bases = j+1
					break
			throw_target = destinations[safe_bases-1]
		throw_duration = maxf(0.12,throw_origin.distance_to(throw_target)/defender_arms[holder])
	if elapsed >= 18.0 and not possession:
		outcome = ["SINGLE","DOUBLE","TRIPLE"][run_limit-1] if fair else "FOUL"
	return outcome
