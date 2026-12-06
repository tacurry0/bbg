extends RefCounted
## Auto-defense prototype: positions and ball flight determine the outcome.
## Rules remain in match_state. The renderer only reads positions.
const BallSim = preload("res://engine/ball_sim.gd")
const Tactics = preload("res://engine/tactics.gd")
# Keep persisted native IDs 0..7; append C at 8. Web x is mirrored
# in the native world (first base is negative x).
const CATCHER := 8
const STARTS: Array[Vector3] = [
	Vector3(0, 0, 18.4), Vector3(-23, 0, 24), Vector3(23, 0, 24),
	Vector3(-12, 0, 36), Vector3(13, 0, 36),
	Vector3(-45, 0, 74), Vector3(0, 0, 88), Vector3(45, 0, 74),
	Vector3(0, 0, -2)
]
const POSITION_IDS := ["P","1B","3B","2B","SS","RF","CF","LF","C"]
# Source COVER, translated without renumbering the legacy native actors.
const COVER := [[1,0,3],[3,4,0],[2,4,0],[8,0,1]]
const BAG_REACH := 0.48
const BASE_PATH := 27.44
const RUN_SPEED: float = 7.32
const FIRST := Vector3(-19.4, 0, 19.4)
var runner_speed: float = RUN_SPEED
var defender_speeds: Array[float] = [6.75705,6.75705,6.75705,6.75705,6.75705,6.88335,6.88335,6.88335,6.75705]
var defender_arms: Array[float] = [29.8,29.8,29.8,29.8,29.8,29.8,29.8,29.8,29.8]
var defender_skill: Array[float] = [65,65,65,65,65,65,65,65,65]
var throwing_error_actor := -1
var recovery_active := false
var recovery_count := 0
var error_candidate := false
var recovery_actor := -1
var error_actor := -1
var recovery_until := 0.0
var defender_reach: Array[float] = [1.31,1.31,1.31,1.31,1.31,1.31,1.31,1.31,1.31]
var positions: Array[Vector3] = []
var move_speeds: Array[float] = []
var move_directions: Array[Vector3] = []
var source_running: Array[bool] = []
var source_actions: Array[String] = []
var source_action_times: Array[float] = []
var source_pickup_styles: Array[String] = []
var source_throw_style := "overhand"
var source_throw_arrivals: Array[Dictionary] = []
var source_sound_events: Array[Dictionary] = []
var source_runner_running: Array[bool] = [false,false,false,false]
var source_slide_times: Array[float] = [-INF,-INF,-INF,-INF]
var source_slide_bases: Array[int] = [-1,-1,-1,-1]
var contact_read_initialized := false
var contact_catchable := false
var explicit_runner_commands := 0
# Match enables the source live rules; standalone field fixtures and practice
# retain their explicit throw/runner commands rather than inventing a new play.
var source_live_rules := false
var source_auto_throw := false
var source_gather_left := 0.0
var source_cutoff := false
var source_pending_outcome := ""
var source_retired_mask := 0
var source_retired_batter := false
var source_deep := false
var source_runner_read_left := 0.0
const SOURCE_ORDER := [0,8,1,3,4,2,7,6,5]
var source_starts: Array[Vector3] = []
var source_targets: Array[Vector3] = []
var source_landing := Vector3.ZERO
var source_depth := 0.0
var source_ground_until := -1.0
var source_ground_at := 0.0
var source_ground_index := -1
var source_ground_point := Vector3.ZERO
var source_batter_target := 1
var source_batter_next := -1
var source_next: Array[int] = [-1,-1,-1]
var source_retry: Array[float] = [0.0,0.0,0.0]
var source_batter_retry := 0.0
var source_touched: Array[int] = [0,1,2,3]
var source_furthest: Array[int] = [0,1,2,3]
var source_bag := -1
var source_throw_runner := -1
var source_run_risk := 0.08
var source_run_skill := NAN
var source_run_advanced := false
var source_arm_ratings: Array[float] = [65,65,65,65,65,65,65,65,65]
var target: int = -1
var elapsed: float = 0.0
var possession: bool = false
var holder: int = -1
var throw_pos := Vector3.ZERO
var throw_time: float = 0.0
# Release/gather and actual flight are independent clocks. The source
# holds the ball BEFORE release, never freezes a throw after arrival.
const BASE_THROW_RELEASE := 0.23
var throw_release: float = BASE_THROW_RELEASE
var throw_duration: float = 0.0
var throw_origin := Vector3.ZERO
var throw_target := FIRST
var safe_bases: int = 1
var cpu_tactics_level: int = 0
var cpu_runner_level: int = 0
const RunnerAI = preload("res://engine/match_intelligence.gd")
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
var inside_park: bool = false
var queued_throw: int = -1
var relay_force_mask: int = 0
var relay_first_out: bool = false
var directed_relay: bool = false
var chase_slot: int = -1
var chase_elapsed: float = 0.0
var rundown_slot: int = -1
var rundown_throws: int = 0
var throw_history: Array[int] = []
var out_timeline: Array[Dictionary] = []
var tag_out_slot: int = -1
var tag_mask: int = 0
var mixed_relay: bool = false
var batter_home_time: float = INF
var position_limit: Callable
var home_crossed_at: Array[float] = [INF,INF,INF]
var manual_running: bool = false
var occupied: Array[int] = [-1,-1,-1]
var runner_times: Array[float] = [0.0,0.0,0.0]
var base_progress: Array[float] = [1.0,2.0,3.0]
var base_targets: Array[int] = [2,3,4]
var base_speeds: Array[float] = [RUN_SPEED,RUN_SPEED,RUN_SPEED]
var outs_before: int = 2
var relay_stage: int = 0
var tag_mode: int = 0 # 0 auto, 1 aggressive, 2 hold
var tag_attempt: bool = false
var tag_start: float = 0.0
var tag_duration: float = 0.0
var tag_arrival: float = INF
var tag_progress: float = 0.0
var returning: bool = false
var self_cover: bool = false

func reset() -> void:
	positions.assign(STARTS)
	move_speeds.resize(STARTS.size())
	move_speeds.fill(0.0)
	move_directions.resize(STARTS.size())
	move_directions.fill(Vector3.ZERO)
	source_running.resize(STARTS.size())
	source_running.fill(false)
	source_actions.resize(STARTS.size())
	source_actions.fill("")
	source_action_times.resize(STARTS.size())
	source_action_times.fill(-INF)
	source_pickup_styles.resize(STARTS.size())
	source_pickup_styles.fill("routine")
	source_throw_style = "overhand"
	source_throw_arrivals.clear()
	source_sound_events.clear()
	source_runner_running.fill(false)
	source_slide_times.fill(-INF)
	source_slide_bases.fill(-1)
	contact_read_initialized = false
	contact_catchable = false
	explicit_runner_commands = 0
	source_live_rules = false
	source_auto_throw = false
	source_gather_left = 0.0
	source_cutoff = false
	source_pending_outcome = ""
	source_retired_mask = 0
	source_retired_batter = false
	source_deep = false
	source_runner_read_left = 0.0
	source_starts.clear()
	source_targets.clear()
	source_landing = Vector3.ZERO
	source_depth = 0.0
	source_ground_until = -1.0
	source_ground_at = 0.0
	source_ground_index = -1
	source_ground_point = Vector3.ZERO
	source_batter_target = 1
	source_batter_next = -1
	source_next = [-1,-1,-1]
	source_retry = [0.0,0.0,0.0]
	source_batter_retry = 0.0
	source_touched = [0,1,2,3]
	source_furthest = [0,1,2,3]
	source_bag = -1
	source_throw_runner = -1
	source_run_risk = 0.08
	source_run_skill = NAN
	source_run_advanced = false
	throwing_error_actor = -1
	recovery_active = false
	recovery_count = 0
	error_candidate = false
	recovery_actor = -1
	error_actor = -1
	recovery_until = 0.0
	target = -1
	elapsed = 0.0
	possession = false
	holder = -1
	throw_time = 0.0
	throw_release = BASE_THROW_RELEASE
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
	intercept_kind = ""
	intercept_time = 0.0
	catch_action = ""
	catch_actor = -1
	special_attempts.clear()
	alignment = 0
	throw_choice = -1
	selected_throw = -1
	receiver = -1
	run_limit = 3
	inside_park = false
	queued_throw = -1
	relay_force_mask = 0
	relay_first_out = false
	directed_relay = false
	chase_slot = -1
	chase_elapsed = 0.0
	rundown_slot = -1
	rundown_throws = 0
	throw_history.clear()
	out_timeline.clear()
	tag_out_slot = -1
	tag_mask = 0
	mixed_relay = false
	batter_home_time = INF
	home_crossed_at = [INF,INF,INF]
	manual_running = false
	occupied = [-1,-1,-1]
	runner_times = [0.0,0.0,0.0]
	base_progress = [1.0,2.0,3.0]
	base_targets = [2,3,4]
	base_speeds = [RUN_SPEED,RUN_SPEED,RUN_SPEED]
	outs_before = 2
	relay_stage = 0
	tag_mode = 0
	tag_attempt = false
	tag_start = 0.0
	tag_duration = 0.0
	tag_arrival = INF
	tag_progress = 0.0
	returning = false
	self_cover = false

func configure(runner: float, profiles: Array[Dictionary]) -> void:
	runner_speed = clampf(runner,5.4,8.85)
	for i in range(STARTS.size()):
		var profile: Dictionary = profiles[i] if i < profiles.size() else {}
		defender_skill[i] = clampf(float(profile.get("field",65)),0.0,100.0)
		defender_run_ratings[i] = clampf(float(profile.get("run",65)),0.0,100.0)
		defender_speeds[i] = source_fielder_speed(i,defender_run_ratings[i],defender_skill[i])
		source_arm_ratings[i] = float(profile.get("arm",65))
		defender_arms[i] = source_fielder_arm(source_arm_ratings[i])
		defender_conditions[i] = clampf(float(profile.get("gameCondition",profile.get("condition",0))),-2.0,2.0)
		defender_reach[i] = 0.79+defender_skill[i]*0.008

func configure_tactics(shift: int, bases: Array[int], speeds: Array[float], manual: bool, choice: int, outs: int = 2, tag: int = 0) -> void:
	outs_before = clampi(outs,0,2)
	tag_mode = clampi(tag,0,2)
	occupied.assign(bases)
	for i in range(3):
		base_speeds[i] = clampf(speeds[i],5.4,8.85)
		runner_times[i] = BASE_PATH/base_speeds[i]
	manual_running = manual
	run_limit = 1 if manual else 3
	set_alignment(shift)
	set_throw_choice(choice)

func set_alignment(shift: int) -> void:
	if elapsed>0.0 or possession:
		return
	alignment = shift if shift in Tactics.available_alignments(occupied,outs_before) else 0
	positions.assign(STARTS)
	match alignment:
		1:
			for i in range(1,5):
				positions[i].z -= 5.0
		2:
			for i in range(5,8):
				positions[i].z += 10.0
		3:
			for i in range(1,3):
				positions[i].z -= 7.0
			for i in range(3,5):
				positions[i].z -= 2.0
		4:
			for i in range(3,5):
				positions[i].x *= 0.52
				positions[i].z = minf(positions[i].z,34.0)
		5:
			for i in range(5,8):
				positions[i].z -= 10.0

static func loose_pitch_kind(plate: Vector3, catcher_skill: float) -> String:
	if absf(plate.x)>0.85 or plate.y<0.12 or plate.y>2.15:
		return "wild_pitch"
	if catcher_skill<55.0 and (absf(plate.x)>0.48 or plate.y<0.32 or plate.y>1.78):
		return "passed_ball"
	return ""

func should_misfield(index: int, speed: float, gap: float) -> bool:
	# Deterministic difficult pickups by low-skill fielders; one attempt per play.
	if recovery_count>0 or index<0 or index>=defender_skill.size():
		return false
	return defender_skill[index]<60.0 and speed>8.0 and speed+gap*8.0>18.0+defender_skill[index]*0.18

func should_overthrow() -> bool:
	return recovery_count==0 and holder>=0 and not self_cover and not tag_attempt and relay_stage==0 and rundown_slot<0 and out_timeline.is_empty() and defender_arms[holder]<30.0 and defender_skill[holder]<55.0 and throw_origin.distance_to(throw_target)>35.0

func begin_overthrow(ball: BallSim) -> void:
	throwing_error_actor = holder
	# A first-base throw that would beat the runner is a candidate for an error.
	error_candidate = selected_throw<=0 and safe_bases==1 and (runner_progress<0.999 if manual_running else elapsed+0.04<batter_eta(1))
	recovery_count += 1
	recovery_active = true
	recovery_until = elapsed+0.35
	var direction := Vector3(throw_target.x,0,throw_target.z)-Vector3(throw_origin.x,0,throw_origin.z)
	if direction.length_squared()<0.01:
		direction = Vector3(0,0,1)
	ball.position = throw_target+Vector3(0,0.04,0)
	# Preserve the actual throw direction, including foul territory.
	ball.velocity = direction.normalized()*9.0
	ball.phase = "hit"
	ball.landed = true
	ball.result = ""
	ball.flight_time = 0.0
	source_ground_until = -1.0
	source_runner_read_left = 0.0
	source_bag = -1
	possession = false
	holder = -1
	receiver = -1
	target = -1
	throw_time = 0.0
	queued_throw = -1
	predict_timer = 0.0
	if not manual_running:
		safe_bases = mini(3,safe_bases+1)

func should_drop_fly(index: int, speed: float, gap: float) -> bool:
	return recovery_count==0 and index>=0 and index<positions.size() and defender_skill[index]<50.0 and speed>12.0 and gap>0.45*defender_reach[index]

func begin_recovery(ball: BallSim, index: int, fly: bool = false) -> void:
	mark_source_action(index,"bobble")
	recovery_active = true
	recovery_count += 1
	error_actor = index
	recovery_until = elapsed+0.35
	# Only an ordinary infield grounder with a plausible first-base out is an error candidate.
	error_candidate = fly or (not is_outfielder(index) and elapsed+0.23+positions[index].distance_to(FIRST)/defender_arms[index]+0.25<batter_eta(1))
	if fly:
		ball.position.y = 0.04
	var direction := Vector3(ball.velocity.x,0,ball.velocity.z).normalized()
	if direction.length_squared()<0.01:
		direction = Vector3(0,0,1)
	ball.velocity = direction*clampf(ball.velocity.length()*0.45,3.0,13.0)
	ball.phase = "hit"
	ball.landed = true
	ball.result = ""
	target = -1
	predict_timer = 0.0

func adjust_fielder(index: int, delta: Vector2) -> bool:
	if elapsed>0.0 or possession or index<1 or index>=CATCHER:
		return false
	var candidate := positions[index]+Vector3(delta.x,0,delta.y)
	if candidate.z<absf(candidate.x)+1.0 or candidate.z<8.0 or Vector2(candidate.x,candidate.z).length()>95.0 or candidate.distance_to(STARTS[index])>25.0:
		return false
	if position_limit.is_valid() and not bool(position_limit.call(candidate)):
		return false
	positions[index] = candidate
	return true

func valid_throw_destination(choice: int) -> bool:
	return choice==0 or (choice>=1 and choice<=3 and occupied[choice-1]>=0)

func set_throw_choice(choice: int) -> bool:
	if possession or not outcome.is_empty() or (choice!=-1 and not valid_throw_destination(choice)):
		return false
	throw_choice = choice
	return true

func tag_contact(progress: float, destination: int, reach: float = 0.045) -> bool:
	# Bag contact alone cannot retire an unforced runner. Require proximity
	# to the receiver while the runner is off the bag.
	return progress<float(destination)-0.001 and progress>=float(destination)-reach

func can_rundown_throw(choice: int) -> bool:
	if not possession or tag_attempt or not outcome.is_empty() or directed_relay or rundown_throws>=4:
		return false
	var slot := rundown_slot if rundown_slot>=0 else (selected_throw-1)
	if slot<0 or slot>2 or occupied[slot]<0 or (tag_mask & (1<<slot))!=0 or Tactics.forced(occupied,slot+1):
		return false
	var progress := base_progress[slot]
	return runner_off_bag(progress) and choice>=0 and choice<=3 and choice!=selected_throw and (choice==floori(progress)-1 or choice==ceili(progress)-1)

func can_switch_tag(choice: int) -> bool:
	if not possession or tag_attempt or not outcome.is_empty() or directed_relay or rundown_throws>=4 or choice<1 or choice>3 or choice==selected_throw:
		return false
	var current := rundown_slot if rundown_slot>=0 else selected_throw-1
	var target_slot := choice-1
	return current>=0 and current<=2 and not Tactics.forced(occupied,current+1) and occupied[target_slot]>=0 and target_slot!=current and (tag_mask & (1<<target_slot))==0 and not Tactics.forced(occupied,choice) and runner_off_bag(base_progress[target_slot]) and outs_before+out_timeline.size()<3

func can_mixed_force(choice: int) -> bool:
	if not possession or tag_attempt or not outcome.is_empty() or directed_relay or choice<0 or choice>3 or choice==selected_throw or outs_before+out_timeline.size()>=3:
		return false
	var current := rundown_slot if rundown_slot>=0 else selected_throw-1
	if current<0 or current>2 or Tactics.forced(occupied,current+1) or choice>current:
		return false
	if not Tactics.forced(occupied,choice):
		return false
	for i in range(choice):
		if (tag_mask & (1<<i))!=0:
			return false
	return true

func can_queue_relay(choice: int) -> bool:
	if can_mixed_force(choice):
		return true
	if can_switch_tag(choice) or can_rundown_throw(choice):
		return true
	if not possession or tag_attempt or not outcome.is_empty() or relay_stage!=0 or outs_before>=2 or not valid_throw_destination(choice):
		return false
	if selected_throw<1 or choice==selected_throw:
		return false
	# Retiring the trailing forced runner removes the force on runners ahead.
	# Reserve any still-forced trailing destination; first is always available.
	return choice<selected_throw and Tactics.forced(occupied,selected_throw) and Tactics.forced(occupied,choice)

func queue_relay(choice: int) -> bool:
	if not can_queue_relay(choice):
		return false
	queued_throw = choice
	return true

func record_retirement(slot: int, kind: String) -> void:
	for row in out_timeline:
		if int(row["slot"])==slot:
			return
	var progress := runner_progress if slot==0 else base_progress[slot-1]
	out_timeline.append({"slot":slot,"kind":kind,"time":elapsed,"bag":selected_throw+1,"progress":progress})

func finish_tag(slot: int,actor: int) -> String:
	tag_out_slot = slot
	tag_mask |= 1<<slot
	record_retirement(slot+1,"tag")
	if actor>=0 and queued_throw>=0 and can_mixed_force(queued_throw):
		mixed_relay = true
		begin_directed_relay(actor)
		return ""
	if actor>=0 and queued_throw>=0 and can_switch_tag(queued_throw):
		begin_rundown_throw(actor,queued_throw-1)
		return ""
	outcome = "OUT"
	return outcome

func begin_rundown_throw(actor: int,slot: int) -> void:
	rundown_slot = slot
	rundown_throws += 1
	chase_slot = -1
	chase_elapsed = 0.0
	selected_throw = queued_throw
	queued_throw = -1
	throw_history.append(selected_throw)
	begin_throw(Tactics.BASES[selected_throw],actor)

func runner_world(progress: float) -> Vector3:
	var points: Array[Vector3] = [Vector3.ZERO,FIRST,Tactics.BASES[1],Tactics.BASES[2],Vector3.ZERO]
	var leg := clampi(floori(progress),0,3)
	return points[leg].lerp(points[leg+1],clampf(progress-float(leg),0.0,1.0))

func runner_off_bag(progress: float) -> bool:
	return progress<4.0 and absf(progress-roundf(progress))>0.015

# Source updateManualDefense continues moving non-throwing fielders
# toward their assigned cover targets during the flight. In the native
# directed relay, reserve the next forced bag without moving either
# participant of the current throw or awarding an out in advance.
func advance_relay_cover(dt: float) -> void:
	if queued_throw<0 or queued_throw>=COVER.size() or receiver<0 or holder<0 or not Tactics.forced(occupied,queued_throw):
		return
	if queued_throw==selected_throw or not can_queue_relay(queued_throw):
		return
	var destination: Vector3 = Tactics.BASES[queued_throw]
	var best := INF
	var actor := -1
	for i in COVER[queued_throw]:
		if i==holder or i==receiver:
			continue
		var eta := cover_eta(i,destination)
		if eta<best:
			best = eta
			actor = i
	if actor>=0:
		move_fielder(actor,destination,defender_speeds[actor],dt)

func begin_directed_relay(actor: int) -> void:
	var next := queued_throw
	queued_throw = -1
	directed_relay = true
	relay_stage = 1
	selected_throw = next
	throw_history.append(next)
	begin_throw(Tactics.BASES[next],actor)

func set_run_limit(limit: int) -> bool:
	if not manual_running or tag_attempt or not outcome.is_empty():
		return false
	if limit<1 or limit>4 or float(limit)+0.001<runner_progress:
		return false
	run_limit = limit
	returning = false
	return true

func command_existing_runner(slot: int,destination: int) -> bool:
	if not manual_running or tag_attempt or not outcome.is_empty() or slot<1 or slot>3:
		return false
	var i := slot-1
	if occupied[i]<0 or (tag_mask & (1<<i))!=0 or destination<slot or destination>4:
		return false
	if absf(float(destination)-base_progress[i])>1.001:
		return false
	# A forced runner may not stop at the occupied origin.
	if destination==slot and Tactics.forced(occupied,slot):
		return false
	base_targets[i] = destination
	explicit_runner_commands |= 1<<i
	return true

func command_group(slots: Array[int], advance: bool) -> int:
	if not manual_running or tag_attempt or not outcome.is_empty():
		return 0
	var ordered := slots.duplicate()
	ordered.sort()
	if advance:
		ordered.reverse()
	var changed := 0
	for slot in ordered:
		if slot==0:
			var destination := floori(runner_progress+0.001)+1 if advance else floori(runner_progress)
			if advance and set_run_limit(destination):
				changed += 1
			elif not advance and request_return():
				changed += 1
		elif slot>=1 and slot<=3 and occupied[slot-1]>=0:
			var progress := base_progress[slot-1]
			var destination := floori(progress+0.001)+1 if advance else ceili(progress-0.001)-1
			if command_existing_runner(slot,destination):
				changed += 1
	return changed

func live_out_destinations() -> Array[int]:
	var result: Array[int] = [-1,-1,-1,-1]
	var previous := 0
	for slot in range(4):
		if slot>0 and occupied[slot-1]<0:
			continue
		var retired := false
		for row in out_timeline:
			if int(row["slot"])==slot:
				retired = true
				break
		if retired:
			continue
		var progress := runner_progress if slot==0 else base_progress[slot-1]
		var d := maxi(maxi(slot,1),floori(progress+0.001))
		if previous<4:
			d = maxi(d,previous+1)
		else:
			d = 4
		if d>=4 and progress<3.999:
			return []
		result[slot] = mini(4,d)
		previous = result[slot]
	return result

func review_destinations(retirements: Array) -> Array[int]:
	var result: Array[int] = [-1,-1,-1,-1]
	var previous := 0
	for slot in range(4):
		if slot>0 and occupied[slot-1]<0:
			continue
		var retired := false
		for row in retirements:
			if int(row["slot"])==slot:
				retired = true
				break
		if retired:
			continue
		var progress := runner_progress if slot==0 else base_progress[slot-1]
		var d := maxi(maxi(slot,1),floori(progress+0.001))
		if d>floori(progress+0.001):
			return []
		if previous<4:
			if d<=previous:
				return []
		else:
			if d!=4:
				return []
		if d>=4 and progress<3.999:
			return []
		result[slot] = mini(4,d)
		previous = result[slot]
	return result

func live_home_times() -> Array[float]:
	return [batter_home_time,home_crossed_at[0],home_crossed_at[1],home_crossed_at[2]]

func runs_before_tag() -> int:
	var cutoff := arrival
	if outs_before+out_timeline.size()>=3 and not out_timeline.is_empty():
		cutoff = float(out_timeline.back()["time"])
	var mask := 0
	for i in range(3):
		if occupied[i]>=0 and i!=tag_out_slot and (tag_mask & (1<<i))==0 and home_crossed_at[i]<cutoff:
			mask |= 1<<i
	return mask

func completed_runner_destinations(batter_base: int) -> Array[int]:
	# Allocate leading runners first; forced minimum and unique bags are mandatory.
	var result: Array[int] = [-1,-1,-1]
	var minimum := batter_base
	for i in range(3):
		if occupied[i]>=0:
			minimum = mini(4,minimum+1) if minimum>=i+1 else i+1
			result[i] = mini(4,maxi(minimum,floori(base_progress[i]+0.001)))
			minimum = result[i]
	return result

func can_return() -> bool:
	return manual_running and not tag_attempt and outcome.is_empty() and runner_progress>1.01 and runner_progress-float(floori(runner_progress))>0.01 and not returning

func request_return() -> bool:
	if not can_return():
		return false
	run_limit = clampi(floori(runner_progress),1,3)
	returning = true
	return true

static func ordinary_air_catch(height: float,gap: float,reach: float) -> bool:
	return height>=0.07 and height<=2.12 and gap<=1.05*reach

func batter_eta(base: int) -> float:
	if not manual_running or base==1:
		return BASE_PATH*float(base)/runner_speed
	return elapsed+maxf(0.0,float(base)-runner_progress)*BASE_PATH/runner_speed

func pick_receiver(destination: Vector3, excluded: int) -> int:
	var best := INF
	var result := -1
	var bag := Tactics.BASES.find(Vector3(destination.x,0,destination.z))
	var candidates: Array = COVER[bag] if bag>=0 else range(positions.size())
	for i in candidates:
		if i==excluded or i<0 or i>=positions.size():
			continue
		var eta := cover_eta(i,destination)
		if eta<best:
			best = eta
			result = i
	return result

func sacrifice_mask() -> int:
	if not possession or outcome!="OUT" or selected_throw>0:
		return 0
	var mask := 0
	for i in range(2,-1,-1):
		if occupied[i]>=0 and (base_progress[i]>=float(i+2)-0.001 if manual_running else runner_times[i]<=arrival) and (i==2 or occupied[i+1]<0 or (mask & (1<<(i+1)))!=0):
			mask |= 1<<i
	return mask

func cpu_relay_choice(actor: int,from_bag: int) -> int:
	if cpu_tactics_level<3 or outs_before>=2 or actor<0:
		return -1
	var best := 0.10
	var choice := -1
	for bag in range(from_bag):
		if not Tactics.forced(occupied,bag):
			continue
		var cover := pick_receiver(Tactics.BASES[bag],actor)
		if cover<0:
			continue
		var eta := elapsed+planned_throw_time(actor,cover,Tactics.BASES[bag],positions[actor]+Vector3.UP*0.95)
		var runner_eta := batter_eta(1) if bag==0 else runner_times[bag-1]
		var margin := runner_eta-eta
		if margin>best:
			best = margin
			choice = bag
	return choice

func cpu_force_choice() -> int:
	if cpu_tactics_level<3 or holder<0:
		return -1
	var best := 0.07
	var choice := -1
	for bag in range(4):
		if bag>0 and not Tactics.forced(occupied,bag):
			continue
		var cover := pick_receiver(Tactics.BASES[bag],holder)
		if cover<0:
			continue
		var eta := elapsed+planned_throw_time(holder,cover,Tactics.BASES[bag],throw_origin)
		var runner_eta := batter_eta(1) if bag==0 else runner_times[bag-1]
		var margin := runner_eta-eta
		var score := margin+(0.24 if bag==3 else 0.08*float(bag))
		if margin>0.07 and score>best:
			best = score
			choice = bag
	return choice

func relay_candidate() -> bool:
	if outs_before>=2 or occupied[0]<0 or target<0 or is_outfielder(target):
		return false
	var second := Tactics.BASES[1]
	var cover := pick_receiver(second,target)
	if cover<0:
		return false
	var eta := planned_throw_time(target,cover,second,throw_origin)
	var first_cover := pick_receiver(FIRST,cover)
	if first_cover<0:
		return false
	var relay_eta := planned_throw_time(cover,first_cover,FIRST,second+Vector3.UP*0.95)
	return eta+0.05<(2.0-base_progress[0])*BASE_PATH/base_speeds[0] and eta+relay_eta+0.08<(1.0-runner_progress)*BASE_PATH/runner_speed

# Web v323 coverThrow: let the receiver move during the release and flight.
# Ground distance is used for the cover estimate, not the visible throw arc.
func cover_eta(index: int,destination: Vector3) -> float:
	if index<0 or index>=positions.size():
		return INF
	var ground := Vector3(destination.x,0.0,destination.z)
	var t := positions[index].distance_to(ground)/maxf(0.1,defender_speeds[index])
	return t+minf(0.10,t*0.16)*(1.0-clampf(move_speeds[index]/maxf(0.1,defender_speeds[index]),0.0,1.0))

# Web v323 moveFielder: accelerate, brake for the target and lose speed on
# sharp direction changes. Position remains in the native ground plane.
func move_fielder(index: int,destination: Vector3,speed: float,dt: float) -> void:
	var delta := Vector3(destination.x,0.0,destination.z)-positions[index]
	delta.y = 0.0
	var d := delta.length()
	if d<0.002:
		move_speeds[index] = 0.0
		source_running[index] = false
		return
	var unit := delta/d
	var v := move_speeds[index]
	if not move_directions[index].is_zero_approx() and move_directions[index].dot(unit)<0.15:
		v *= 0.72
	var desired := minf(speed,maxf(speed*0.56,sqrt(2.0*32.0*d)))
	v = clampf(desired,maxf(0.0,v-42.0*dt),v+(35.0+defender_run_ratings[index]*0.18)*dt)
	var step := minf(d,maxf(0.0,v)*dt)
	positions[index] += unit*step
	move_directions[index] = unit
	move_speeds[index] = 0.0 if step>=d-0.002 else v
	source_running[index] = d-step>0.10 and v>0.8

static func source_cover_release(cover_time: float,flight: float,release: float,extra_hold: float) -> float:
	return release+clampf(cover_time+0.09-release-flight,0.0,extra_hold)

func throw_release_for(actor: int,cover: int,destination: Vector3,flight: float) -> float:
	# Preserve the legacy base release for ordinary native throws; migrate
	# the source's bounded receiver-dependent hold. Special tag and
	# stationary physics probes retain their explicit flight calculations.
	var bag := Tactics.BASES.find(Vector3(destination.x,0.0,destination.z))
	if cover<0 or bag<0:
		return BASE_THROW_RELEASE
	var deep := is_outfielder(actor) or Vector2(positions[actor].x,positions[actor].z).length()>54.0
	return source_cover_release(cover_eta(cover,destination),flight,BASE_THROW_RELEASE,0.48 if deep else 1.20)

func planned_throw_time(actor: int,cover: int,destination: Vector3,origin: Vector3) -> float:
	var flight := maxf(0.12,origin.distance_to(destination)/defender_arms[actor])
	return throw_release_for(actor,cover,destination,flight)+flight

func prepare_throw_release() -> void:
	throw_release = BASE_THROW_RELEASE if self_cover else throw_release_for(holder,receiver,throw_target,throw_duration)

func setup_cover() -> void:
	# A fielder near the bag can carry the ball there instead of waiting for a throw receiver.
	self_cover = false
	if holder<0 or tag_attempt:
		return
	var carry_time := positions[holder].distance_to(throw_target)/defender_speeds[holder]
	var cover_time := INF if receiver<0 else positions[receiver].distance_to(throw_target)/defender_speeds[receiver]
	if carry_time<1.6 and carry_time+0.05<maxf(throw_duration,cover_time):
		self_cover = true
		receiver = holder
		throw_duration = maxf(0.12,carry_time)

func begin_throw(destination: Vector3, actor: int, speed_scale: float = 1.0) -> void:
	holder = actor
	throw_origin = positions[holder]+Vector3.UP*0.95
	throw_pos = throw_origin
	throw_target = destination
	receiver = pick_receiver(destination,holder)
	throw_time = 0.0
	throw_duration = maxf(0.12,throw_origin.distance_to(destination)/(defender_arms[holder]*speed_scale))
	setup_cover()
	prepare_throw_release()

func try_tag_up(ball: BallSim) -> bool:
	if tag_mode==2 or outs_before>=2 or occupied[2]<0 or not is_outfielder(target) or ball.position.z<48.0:
		return false
	var speed := base_speeds[2]
	tag_duration = 0.12+27.44/speed
	var throw_eta := 0.23+(positions[target]+Vector3.UP*0.95).length()/(defender_arms[target]*0.68)
	# Conservative automatic call; the user may opt into a risky tag-up.
	if tag_mode==0 and throw_eta<tag_duration+0.12:
		return false
	tag_attempt = true
	tag_start = elapsed
	tag_arrival = INF
	tag_progress = 0.0
	possession = true
	pickup_time = elapsed
	safe_bases = 1
	begin_throw(Vector3.ZERO,target,0.68)
	return true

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
	var copy = ball.flight_copy()
	for i in range(480):
		if copy.phase!="hit" or copy.landed:
			break
		copy.step(BallSim.DT)
	return Vector3(copy.position.x,0,copy.position.z)

var predicted := Vector3.ZERO
var intercept_kind := ""
var intercept_time := 0.0
var catch_action := ""
var catch_actor := -1
var special_attempts: Dictionary = {}
var field_seed: int = 0
var defender_run_ratings: Array[float] = [65,65,65,65,65,65,65,65,65]
var defender_conditions: Array[float] = [0,0,0,0,0,0,0,0,0]
var source_field_skill: float = 0.0

static func is_outfielder(index: int) -> bool:
	return index>=5 and index<=7

static func source_fielder_speed(index: int,run: float,rating: float) -> float:
	return (6.62+(run-70.0)*0.036+(rating-70.0)*0.025)*(1.09 if is_outfielder(index) else 1.07)

static func source_fielder_arm(rating: float) -> float:
	return 22.0+rating*0.12

static func on_bag(gap: float) -> bool:
	return gap<=BAG_REACH

static func can_receive_throw(gap: float,reach: float) -> bool:
	return gap<=clampf(reach+0.10,0.70,1.20)

func receiver_on_bag(index: int,bag: Vector3) -> bool:
	return index>=0 and index<positions.size() and can_receive_throw(positions[index].distance_to(bag),catch_reach(index)) and on_bag(positions[index].distance_to(bag))

static func catch_type(height: float,gap: float,reach: float,rating: float,special: bool = true) -> String:
	var glove := 1.85+reach*0.22
	if gap<=reach and height<=glove:
		return "catch"
	var skill := clampf((rating-25.0)/75.0,0.0,1.0) if special else 0.0
	if skill<=0.0:
		return ""
	if height>=1.55 and gap<=reach+0.25 and height<=glove+0.95*skill:
		return "jump"
	if height<=1.38 and gap<=reach+0.95*skill:
		return "dive"
	return ""

static func special_chance(rating: float,run_rating: float,difficulty: float,wet: bool,condition: float = 0.0) -> float:
	var ratings := [0.0,20.0,30.0,40.0,50.0,60.0,70.0,80.0,90.0,100.0]
	var chances := [0.02,0.02,0.05,0.10,0.20,0.30,0.45,0.60,0.75,0.82]
	rating = clampf(rating,0.0,100.0)
	var chance := 0.02
	for i in range(1,ratings.size()):
		if rating<=ratings[i]:
			chance = lerpf(chances[i-1],chances[i],(rating-ratings[i-1])/(ratings[i]-ratings[i-1]))
			break
	return clampf(chance*(0.85+0.15*clampf(run_rating/70.0,0.65,1.35))*(1.0+clampf(condition,-2.0,2.0)*0.045)*(0.84 if wet else 1.0)/maxf(0.65,difficulty),0.01,0.86)

func special_attempt(index: int,difficulty: float,wet: bool) -> bool:
	if special_attempts.has(index):
		return false
	var random := RandomNumberGenerator.new()
	random.seed = field_seed+index*7919+int(elapsed*120.0+0.5)*104729
	var success := random.randf()<special_chance(defender_skill[index],defender_run_ratings[index],difficulty,wet,defender_conditions[index])
	special_attempts[index] = success
	return success

func try_robbery(ball: BallSim) -> bool:
	if ball.pole_home_run or ball.landed or ball.velocity.y>=0.0:
		return false
	var angle := atan2(ball.position.x,ball.position.z)
	var height := BallSim.Park.height(ball.park_data,angle)
	var ground := Vector3(ball.position.x,0,ball.position.z)
	for i in range(5,8):
		var reach := catch_reach(i)
		if height>3.1 or ball.position.y<height or ball.position.y>minf(height+0.35,1.85+reach*0.22+0.9) or positions[i].distance_to(ground)>reach+0.65 or elapsed<reaction_time(i):
			continue
		if special_attempt(i,2.1,ball.wet_field):
			target = i
			holder = i
			catch_actor = i
			catch_action = "robbery"
			mark_source_action(i,"robbery")
			if not try_tag_up(ball):
				outcome = "OUT"
			return true
	return false

func catch_reach(index: int) -> float:
	return 0.58+defender_skill[index]*0.006

func chase_speed(index: int,p: Vector3) -> float:
	var start := source_starts[index] if not source_starts.is_empty() else STARTS[index]
	return defender_speeds[index]*(0.6 if not is_outfielder(index) and p.z>start.z+2.0 else (1.15 if is_outfielder(index) else 1.0))

func reaction_time(index: int) -> float:
	var reaction := maxf(0.20,(0.58 if is_outfielder(index) else 0.22)+(70.0-defender_skill[index])*0.009-defender_conditions[index]*0.018)
	return maxf(0.12,reaction*(1.0-source_field_skill*0.38))

func available_travel(index: int,p: Vector3,t: float) -> float:
	var duration := maxf(0.0,t-maxf(0.0,reaction_time(index)-elapsed))
	var speed := chase_speed(index,p)
	return speed*maxf(0.0,duration-minf(duration,0.13)*(1.0-clampf(move_speeds[index]/maxf(0.1,speed),0.0,1.0))*0.5)

func plan_intercept(ball: BallSim) -> void:
	var copy = ball.flight_copy()
	var normal: Dictionary = {}
	var special: Dictionary = {}
	var ground: Dictionary = {}
	var fallback := Vector3(ball.position.x,0,ball.position.z)
	for frame in range(1,481):
		if copy.phase=="hit":
			copy.step(BallSim.DT)
		var point: Vector3 = copy.position
		var flat := Vector3(point.x,0,point.z)
		var t := frame*BallSim.DT
		fallback = flat
		if copy.result in ["OVER FENCE","GROUND RULE DOUBLE","FOUL"]:
			break
		if frame%3!=0:
			continue
		if not BallSim.fair_position(point) and copy.fair_status!="fair" and recovery_count==0 and (copy.landed or not BallSim.Park.inside_foul(copy.park_data,point)):
			continue
		for i in range(positions.size()):
			if elapsed+t<reaction_time(i):
				continue
			var gap := maxf(0.0,positions[i].distance_to(flat)-available_travel(i,flat,t))
			if not copy.landed and copy.velocity.y<0.0 and point.y>=BallSim.RADIUS:
				var kind := catch_type(point.y,gap,catch_reach(i),defender_skill[i])
				if kind=="catch" and normal.is_empty():
					normal = {"i":i,"p":flat,"t":t,"kind":kind}
				elif kind in ["jump","dive"] and special.is_empty():
					special = {"i":i,"p":flat,"t":t,"kind":kind}
			elif copy.landed and point.y<=1.25 and gap<=0.95*defender_reach[i] and ground.is_empty():
				ground = {"i":i,"p":flat,"t":t,"kind":"ground"}
		if not normal.is_empty() or (copy.landed and not ground.is_empty()):
			break
	var best: Dictionary = normal if not normal.is_empty() else (special if not special.is_empty() else ground)
	predicted = fallback if best.is_empty() else best["p"]
	target = select(predicted) if best.is_empty() else int(best["i"])
	intercept_kind = "" if best.is_empty() else str(best["kind"])
	intercept_time = 0.0 if best.is_empty() else elapsed+float(best["t"])

var predict_timer: float = 0.0

func cpu_return_targets() -> void:
	if cpu_runner_level<3 or manual_running or not possession or tag_attempt:
		return
	var eta := maxf(0.0,throw_release+throw_duration-throw_time)
	for i in range(3):
		if occupied[i]<0 or Tactics.forced(occupied,i+1) or (tag_mask & (1<<i))!=0:
			continue
		if i>0 and occupied[i-1]>=0 and base_targets[i-1]>=i+1:
			continue
		if RunnerAI.return_decision(base_progress[i],i+1,eta,base_speeds[i],false):
			base_targets[i] = i+1


# Source coverThrow and stepReturn: horizontal arm distance, release hold,
# distance-scaled arc and the actual middle-infield cutoff.
static func source_return_position(origin: Vector3,destination: Vector3,u: float,arm: float) -> Vector3:
	var flat := Vector3(destination.x-origin.x,0.0,destination.z-origin.z)
	var length := flat.length()
	var arc := clampf(length*0.07,0.35,5.2)
	var height := 1.65+sin(u*PI)*arc
	if length>54.0 and arm<65.0:
		var q := u/0.82 if u<=0.82 else (u-0.82)/0.18
		height = lerpf(1.65,0.08,q)+sin(q*PI)*arc*0.66 if u<=0.82 else lerpf(0.08,1.65,q)+sin(q*PI)*0.28
	var p := Vector3(origin.x,0.0,origin.z)+flat*u
	p.y = height
	return p

func source_second_cover(actor: int = -1) -> int:
	if actor<0:
		actor = holder
	if actor==3:
		return 4
	if actor==4:
		return 3
	# Source chooses the opposite middle infielder from the predicted landing.
	return 3 if source_landing.x>0.0 else 4

func source_throw_plan(actor: int,destination: Vector3,candidates: Array,release: float,cutoff: bool,origin: Vector3 = Vector3.INF) -> Dictionary:
	var throw_start := positions[actor] if origin==Vector3.INF else origin
	var cover := -1
	var eta := INF
	for i in candidates:
		if i==actor:
			continue
		var t := cover_eta(i,destination)
		if t<eta:
			cover = i
			eta = t
	if cover<0:
		return {}
	var d := Vector2(destination.x-throw_start.x,destination.z-throw_start.z).length()
	var deep := is_outfielder(actor) or Vector2(throw_start.x,throw_start.z).length()>54.0
	var flight := d/(defender_arms[actor]*(0.95 if cutoff and deep else (1.02 if deep else 1.0)))
	var windup := source_cover_release(eta,flight,release,0.8 if cutoff else (0.48 if deep else 1.2))
	return {"receiver":cover,"destination":destination,"release":windup,"flight":maxf(0.001,flight),"duration":maxf(0.05,windup+flight)}

func source_runner_remaining(bag: int) -> float:
	if bag==0:
		return maxf(0.0,1.0-runner_progress)*BASE_PATH/runner_speed
	return maxf(0.0,float(bag+1)-base_progress[bag-1])*BASE_PATH/base_speeds[bag-1]

func source_runners_settled() -> bool:
	if not source_retired_batter and absf(runner_progress-float(source_batter_target))>0.00001:
		return false
	for i in range(3):
		if occupied[i]>=0 and (source_retired_mask & (1<<i))==0 and absf(base_progress[i]-float(base_targets[i]))>0.00001:
			return false
	return true

func advance_source_covers(dt: float) -> void:
	var used: Array[int] = [holder]
	if source_deep:
		var middle := source_second_cover()
		if middle!=holder:
			used.append(middle)
			if elapsed>=reaction_time(middle):
				move_fielder(middle,Tactics.BASES[1],defender_speeds[middle],dt)
			source_targets[middle] = Tactics.BASES[1]
	for bag in range(4):
		if not source_force_active(bag):
			continue
		if bag==1 and source_deep:
			continue
		var actor := -1
		var eta := INF
		for i in COVER[bag]:
			if i in used:
				continue
			var t := cover_eta(i,Tactics.BASES[bag])
			if t<eta:
				eta = t
				actor = i
		if actor>=0:
			used.append(actor)
			if elapsed>=reaction_time(actor):
				move_fielder(actor,Tactics.BASES[bag],defender_speeds[actor],dt)
			source_targets[actor] = Tactics.BASES[bag]

func plan_source_throw() -> bool:
	source_cutoff = false
	var best: Dictionary = {}
	var best_score := -INF
	var best_bag := -1
	var best_runner := -1
	var live_outs := outs_before+out_timeline.size()
	for slot in range(4):
		if not source_slot_live(slot):
			continue
		var force := source_force_active(slot)
		var progress := source_slot_progress(slot)
		var command := source_slot_command(slot)
		var moving := absf(float(command)-progress)>0.00001
		if not force and absf(progress-roundf(progress))<0.015 and not moving:
			continue
		var bag := slot if force else clampi(floori(progress) if float(command)<progress else ceili(progress),1,4)-1
		var destination: Vector3 = Tactics.BASES[bag]
		if source_bag==bag and on_bag(positions[holder].distance_to(destination)):
			continue
		var d := positions[holder].distance_to(destination)
		if source_deep and ((bag==1 and d>40.0) or (bag!=1 and d>(57.0 if force else 37.0))):
			continue
		var candidates: Array = [source_second_cover()] if bag==1 and source_deep else COVER[bag]
		var plan := source_throw_plan(holder,destination,candidates,0.62 if source_deep else (0.16 if bag==1 else 0.24),false)
		var eta := source_run_eta(slot,bag+1)
		if plan.is_empty() or not ((force and float(plan["duration"])<eta-(0.27 if source_deep else 0.035)) or (not force and moving and float(plan["duration"])<eta+0.15)):
			continue
		var score := (112.0 if force else 35.0)-float(plan["duration"])*8.5
		if force and bag==1 and slot==1 and live_outs<2 and not source_deep:
			score += 84.0
			var pivot := int(plan["receiver"])
			var relay := source_throw_plan(pivot,FIRST,COVER[0],0.18,false,Tactics.BASES[1])
			if source_slot_live(0) and not relay.is_empty() and float(plan["duration"])+0.16+float(relay["duration"])<source_runner_remaining(0)-0.04:
				score += 270.0
		if force and bag==2 and source_slot_live(1) and live_outs<2:
			score -= 42.0
		if force and bag==3 and Tactics.forced(occupied,3) and live_outs<2:
			score += 56.0
		if score>best_score or (is_equal_approx(score,best_score) and not best.is_empty() and float(plan["duration"])<float(best["duration"])):
			best_score = score
			best = plan
			best_bag = bag
			best_runner = slot
	if best.is_empty() and source_deep:
		var middle := source_second_cover()
		var candidates: Array = [3,4,0]
		candidates.erase(middle)
		var relay_point := Vector3(positions[holder].x*0.39,0.0,clampf(positions[holder].z*0.60,36.0,47.0))
		best = source_throw_plan(holder,relay_point,candidates,0.38,true)
		source_cutoff = not best.is_empty()
	if best.is_empty():
		if source_runners_settled():
			finish_source_ground()
		return false
	selected_throw = best_bag
	source_throw_runner = best_runner
	throw_history.append(best_bag)
	throw_origin = positions[holder]+Vector3.UP*1.65
	# The plan starts this tick; stepReturn moves the ball next tick.
	source_bag = -1
	throw_target = best["destination"]
	receiver = int(best["receiver"])
	throw_release = float(best["release"])
	throw_duration = float(best["flight"])
	var length := Vector2(throw_target.x-throw_origin.x,throw_target.z-throw_origin.z).length()
	source_throw_style = "bounce" if length>54.0 and source_arm_ratings[holder]<65.0 else ("crow-hop" if length>40.0 else ("sidearm" if source_pickup_styles[holder]=="backhand" else ("running" if source_pickup_styles[holder]=="charge" else "overhand")))
	throw_time = 0.0
	self_cover = false
	source_runner_read_left = 0.0
	mark_source_sound("throw")
	return true



func source_force_active(bag: int) -> bool:
	if bag==0:
		return not source_retired_batter and source_furthest[0]<1 and runner_progress<1.0-0.00001
	if source_retired_batter or not Tactics.forced(occupied,bag):
		return false
	return ((source_retired_mask | relay_force_mask | tag_mask) & ((1<<bag)-1))==0 and source_furthest[bag]<bag+1 and base_progress[bag-1]<float(bag+1)-0.00001

# Resolve ground contact from the actual retirement sequence and the
# batter's furthest touched base. A tag after a hit must not erase the hit.
func source_result_for(timeline: Array,batter_reached: int = -1) -> String:
	var reached := source_furthest[0] if batter_reached<0 else batter_reached
	var forced := false
	for row in timeline:
		if row["kind"]=="force" and int(row["slot"])>0:
			forced = true
	if forced:
		return "DOUBLE_PLAY" if timeline.size()>=2 else "FORCE_OUT"
	if reached<1:
		return "DOUBLE_PLAY" if timeline.size()>=2 else "OUT"
	return ["SINGLE","DOUBLE","TRIPLE"][clampi(reached,1,3)-1]

func source_live_destinations() -> Array[int]:
	var result: Array[int] = [-1,-1,-1,-1]
	for slot in range(4):
		if slot==0:
			if not source_retired_batter:
				result[slot] = source_touched[slot]
		elif occupied[slot-1]>=0 and (source_retired_mask & (1<<(slot-1)))==0:
			result[slot] = source_touched[slot]
	return result

func finish_source_ground() -> void:
	outcome = source_result_for(out_timeline)
	safe_bases = clampi(source_furthest[0],1,3)
	if outcome=="FORCE_OUT":
		for row in out_timeline:
			if row["kind"]=="force" and int(row["slot"])>0:
				selected_throw = int(row["bag"])-1
				break
	if error_candidate and outcome in ["SINGLE","DOUBLE","TRIPLE"] and out_timeline.is_empty():
		outcome = "ERROR"

func retire_source_runner(slot: int,kind: String,bag: int) -> void:
	if not source_slot_live(slot) or outs_before+out_timeline.size()>=3:
		return
	selected_throw = bag
	var method := "force" if slot==0 and source_furthest[0]<1 else kind
	record_retirement(slot,method)
	if slot==0:
		source_retired_batter = true
	else:
		source_retired_mask |= 1<<(slot-1)
		if method=="tag":
			tag_mask |= 1<<(slot-1)
			tag_out_slot = slot-1
	source_pending_outcome = source_result_for(out_timeline)
	if outs_before+out_timeline.size()>=3 or source_runners_settled():
		finish_source_ground()

func retire_source_force(bag: int) -> void:
	retire_source_runner(bag,"force",bag)

# The ball meeting the glove, touching a bag, and touching a runner are
# three different conditions. A tag can retire an advancing/returning
# runner without a force, but cannot retire a runner already on a bag.
func source_tag_ready(slot: int,actor: int) -> bool:
	if slot<0 or not source_slot_live(slot) or actor<0:
		return false
	var progress := source_slot_progress(slot)
	return absf(progress-roundf(progress))>0.001 and positions[actor].distance_to(runner_world(progress))<1.35

# Initial airborne plan stays fixed, just as Web planIntercepts does. The
# ground read below is a separate cached prediction on the current ball.
func start_source_contact(ball: BallSim) -> void:
	source_starts.assign(positions)
	source_targets.assign(positions)
	var copy: BallSim = ball.flight_copy()
	for frame in range(1920):
		if copy.phase!="hit" or copy.landed:
			break
		copy.step(BallSim.DT)
	source_landing = Vector3(copy.position.x,0,copy.position.z)
	plan_intercept(ball)
	contact_catchable = intercept_kind in ["catch","jump","dive"]
	if not contact_catchable:
		var best := INF
		for i in SOURCE_ORDER:
			var eta := source_field_eta(i,source_landing,chase_speed(i,source_landing),defender_reach[i])
			if eta<best:
				best = eta
				target = i
		predicted = source_landing
	contact_read_initialized = true
	if not manual_running:
		for i in range(3):
			base_targets[i] = i+2 if Tactics.forced(occupied,i+1) else i+1

func source_field_eta(index: int,destination: Vector3,speed: float,reach: float = 0.0) -> float:
	var d := maxf(0.0,positions[index].distance_to(destination)-reach)
	var time := d/maxf(0.1,speed)
	return time+minf(0.10,time*0.16)*(1.0-clampf(move_speeds[index]/maxf(0.1,speed),0.0,1.0))

func source_read_ground(ball: BallSim) -> void:
	if source_ground_index>=0 and elapsed<source_ground_until:
		return
	var copy: BallSim = ball.flight_copy()
	var best_index := -1
	var best_eta := INF
	var point := Vector3.ZERO
	var time := 0.0
	for tick in range(37):
		time = float(tick)*0.1
		point = Vector3(copy.position.x,0,copy.position.z)
		if copy.position.y<1.25 and (copy.landed or copy.bounced_wall):
			for i in SOURCE_ORDER:
				var eta := source_field_eta(i,point,chase_speed(i,point),defender_reach[i])+maxf(0.0,reaction_time(i)-elapsed)
				if eta<=time+0.04 and eta<best_eta:
					best_eta = eta
					best_index = i
		if best_index>=0:
			break
		for step in range(12):
			if copy.phase=="hit":
				copy.step(BallSim.DT)
	if best_index<0:
		point = Vector3(copy.position.x,0,copy.position.z)
		for i in SOURCE_ORDER:
			var eta := source_field_eta(i,point,chase_speed(i,point),defender_reach[i])+maxf(0.0,reaction_time(i)-elapsed)
			if eta<best_eta:
				best_eta = eta
				best_index = i
		time = maxf(3.6,best_eta)
	source_ground_point = point
	source_ground_index = best_index
	source_ground_at = elapsed+time
	source_ground_until = elapsed+0.12

func advance_source_field(ball: BallSim,dt: float) -> void:
	if elapsed<=0.20:
		return
	var down := ball.landed or ball.bounced_wall
	if down:
		source_read_ground(ball)
		target = source_ground_index
		predicted = source_ground_point
	var point := source_ground_point if down else source_landing
	var second := source_second_cover(target) if is_outfielder(target) or point.length()>54.0 else -1
	for i in SOURCE_ORDER:
		var start := source_starts[i]
		var dest := start
		if i==target:
			dest = predicted
			if not down and elapsed<reaction_time(i)+0.20 and defender_skill[i]<78.0:
				var read := clampf((78.0-defender_skill[i])/75.0,0.0,0.25)*(1.0-clampf((elapsed-reaction_time(i))/0.20,0.0,1.0))
				dest = dest.lerp(Vector3(ball.position.x,0,ball.position.z),read)
		elif i==1:
			dest = FIRST
		elif i==second:
			dest = Tactics.BASES[1]
		elif i==3 or i==4:
			dest = Vector3(point.x*0.35,0,minf(48.0,point.z*0.5))
		elif i==2 and (occupied[1]>=0 or occupied[2]>=0):
			dest = Tactics.BASES[2]
		elif i==0 and point.z>48.0:
			dest = Vector3(0,0,-3)
		elif is_outfielder(i):
			dest = start.lerp(point,0.5 if down and point.z>45.0 else 0.18)
			if is_outfielder(target) and absi(i-target)==1 and point.z>55.0:
				var side := 1.0 if start.x>point.x else -1.0
				dest = Vector3(point.x*0.72+start.x*0.28+side*(4.0 if ball.bounced_wall else 2.0),0,maxf(start.z,point.z+(3.0 if ball.bounced_wall else 7.0)))
		if position_limit.is_valid() and not bool(position_limit.call(dest)):
			dest = positions[i]
		source_targets[i] = dest
		if elapsed>reaction_time(i):
			var speed := chase_speed(i,dest) if i==target else defender_speeds[i]*(0.6 if not is_outfielder(i) and dest.z>start.z+2.0 else 1.0)
			move_fielder(i,dest,speed,dt)

func source_clear_ahead(index: int,bag: int) -> bool:
	for j in range(index+1,3):
		if occupied[j]>=0 and (source_retired_mask & (1<<j))==0 and base_progress[j]<=float(bag)+0.03 and base_targets[j]<=bag:
			return false
	return true

func source_clear_behind(index: int,bag: int) -> bool:
	if index>=0 and not source_retired_batter and runner_progress<=float(bag)+0.03 and source_batter_target>=bag:
		return false
	for j in range(index):
		if occupied[j]>=0 and (source_retired_mask & (1<<j))==0 and base_progress[j]<=float(bag)+0.03 and base_targets[j]>=bag:
			return false
	return true

# Read the real secured ball and current throw, not a fixed hit-depth lookup.
func source_secured_eta(bag: int,conservative: bool = false) -> float:
	var destination: Vector3 = Tactics.BASES[bag-1]
	var actor := holder if possession else source_ground_index
	if actor<0:
		return INF
	var origin := positions[actor] if possession else source_ground_point
	var depth := maxf(source_depth,origin.length())
	var deep := is_outfielder(actor) or origin.length()>54.0
	var beaten := absf(origin.x+origin.z*0.025)>origin.z*0.23
	var delay := maxf(0.0,source_gather_left) if possession else maxf(0.0,source_ground_at-elapsed)+(2.45 if deep and bag==2 and source_landing.length()>=57.0 else (0.88 if deep and bag==2 else (0.54 if deep else 0.24)))
	var release := 0.72 if bag==4 else (0.62 if bag==2 else 0.53)
	if possession and throw_duration>0.0 and receiver>=0:
		var remaining := maxf(0.0,throw_release+throw_duration-throw_time)
		if selected_throw==bag-1 and not source_cutoff:
			return remaining
		actor = receiver
		origin = throw_target
		deep = is_outfielder(actor) or origin.length()>54.0
		delay = remaining+0.22
		release = 0.27
	var distance := Vector2(destination.x-origin.x,destination.z-origin.z).length()
	var candidates: Array = [source_second_cover(actor)] if deep and bag==2 else COVER[bag-1]
	var plan := source_throw_plan(actor,destination,candidates,release if deep or (possession and throw_duration>0.0) else 0.24,false,origin)
	var direct := INF if plan.is_empty() else float(plan["duration"])
	if throw_duration<=0.0 and not conservative and deep and depth>=57.0 and (beaten or depth>=68.0):
		var relay_point := Vector3(origin.x*0.39,0,clampf(origin.z*0.60,36.0,47.0))
		var relay_candidates: Array = [3,4,0]
		relay_candidates.erase(actor)
		var relay := source_throw_plan(actor,relay_point,relay_candidates,0.38,true,origin)
		if not relay.is_empty():
			var onward := source_throw_plan(int(relay["receiver"]),destination,COVER[bag-1],0.27,false,relay_point)
			if not onward.is_empty():
				return delay+float(relay["duration"])+0.34+float(onward["duration"])
	return delay+minf(direct,distance/defender_speeds[actor])

func source_slot_progress(slot: int) -> float:
	return runner_progress if slot==0 else base_progress[slot-1]

func source_slot_command(slot: int) -> int:
	return source_batter_target if slot==0 else base_targets[slot-1]

func source_slot_live_or_false(slot: int) -> bool:
	return slot>=0 and slot<=3 and source_slot_live(slot)

func source_slot_live(slot: int) -> bool:
	if slot==0:
		return not source_retired_batter and runner_progress<4.0
	return occupied[slot-1]>=0 and ((source_retired_mask | tag_mask | relay_force_mask) & (1<<(slot-1)))==0 and base_progress[slot-1]<4.0

func source_command_runner(slot: int,bag: int) -> void:
	if slot==0:
		source_batter_target = bag
		source_batter_next = -1
	else:
		base_targets[slot-1] = bag
		source_next[slot-1] = -1

func source_leg_speed(slot: int,bag: int) -> float:
	return runner_speed*(1.10 if bag==2 else 1.0) if slot==0 else base_speeds[slot-1]

func source_run_eta(slot: int,bag: int) -> float:
	return absf(float(bag)-source_slot_progress(slot))*BASE_PATH/source_leg_speed(slot,bag)

func source_read_secured_runners(ball: BallSim,dt: float) -> void:
	if manual_running or tag_attempt or not contact_read_initialized:
		return
	var down := ball.landed or ball.bounced_wall
	# Before the bounce, uncatchable contact or two outs permits the
	# stationary existing runner to start without waiting for a ground read.
	if not down and not possession:
		if ball.launch_angle>=8.0 and (outs_before>=2 or not contact_catchable):
			for slot in range(3,0,-1):
				if source_slot_live(slot) and absf(source_slot_progress(slot)-float(source_slot_command(slot)))<0.00001:
					var next := source_touched[slot]+1
					if next<=4 and source_clear_ahead(slot-1,next):
						source_command_runner(slot,next)
		return
	if not possession and down:
		source_read_ground(ball)
	var actor := holder if possession else source_ground_index
	if actor<0 or not down:
		return
	source_runner_read_left -= dt
	if source_runner_read_left>0.0:
		return
	source_runner_read_left = 0.07 if source_run_advanced else 0.12
	var pickup := positions[actor] if possession else source_ground_point
	var depth := maxf(source_depth,pickup.length())
	var deep := is_outfielder(actor) or pickup.length()>54.0
	var beaten := absf(pickup.x+pickup.z*0.025)>pickup.z*0.23 or ball.bounced_wall
	var risk := (-0.15 if possession else -0.04) if source_run_advanced else (source_run_risk if is_nan(source_run_skill) else 0.12-source_run_skill*0.29)
	for slot in range(3,-1,-1):
		if not source_slot_live(slot):
			continue
		var i := slot-1
		var batter := slot==0
		var progress := source_slot_progress(slot)
		var command := source_slot_command(slot)
		var forced := source_force_active(slot)
		if forced and command<slot+1:
			source_command_runner(slot,slot+1)
			command = slot+1
		var en_route := command>progress+0.00001
		if float(command)<progress-0.00001:
			continue
		var back := floori(progress+0.00001)
		if not forced and en_route and possession and progress>float(source_touched[slot])+0.015 and back>=1 and command>back and source_clear_behind(i,back):
			var danger := source_secured_eta(command,true)
			var safe_back := source_secured_eta(back,true)>source_run_eta(slot,back)+0.18
			var return_margin := (0.12 if selected_throw==command-1 and throw_duration>0.0 else 0.40)*clampf(1.0-(0.0 if is_nan(source_run_skill) else source_run_skill)*0.30,0.6,1.3)
			if safe_back and source_run_eta(slot,command)>danger+return_margin:
				source_command_runner(slot,back)
				if batter:
					source_batter_retry = elapsed+1.0
				else:
					source_retry[i] = elapsed+1.0
				continue
		var next := command+1 if en_route else source_touched[slot]+1
		if batter:
			source_batter_next = -1
		else:
			source_next[i] = -1
		if next>4 or (batter and next>3) or not source_clear_ahead(i,next) or (source_batter_retry if batter else source_retry[i])>elapsed:
			continue
		var loose := not possession
		var minimum := 78.0 if batter and next==3 else (49.0 if next==4 else 43.0)
		if not deep and not (loose and (ball.bounced_wall or recovery_count>0 or depth>=43.0)):
			continue
		if depth<minimum and not (loose and recovery_count>0):
			continue
		var margin := (0.45 if ball.launch_angle<8.0 and not ball.bounced_wall else 0.03) if next==2 else (0.60 if batter and next==3 else (-0.04 if next==4 else (-1.24 if beaten and depth>=68.0 else -0.28)))
		if source_secured_eta(next)>source_run_eta(slot,next)+margin+risk:
			if en_route:
				if batter:
					source_batter_next = next
				else:
					source_next[i] = next
			else:
				source_command_runner(slot,next)

# Web updateManualRunners: reversing runners first (back to front), then
# advancing runners (front to back). A collision stops only the moving
# runner; it never pushes a different runner backward.
func move_source_runners(ball: BallSim,dt: float) -> void:
	source_runner_running.fill(false)
	var order: Array[int] = []
	for slot in range(4):
		if source_slot_live(slot):
			order.append(slot)
	order.sort_custom(func(a: int,b: int) -> bool:
		var pa := source_slot_progress(a)
		var pb := source_slot_progress(b)
		var ra := float(source_slot_command(a))<pa
		var rb := float(source_slot_command(b))<pb
		if ra!=rb:
			return ra
		if pa==pb:
			return a<b
		return pa<pb if ra else pa>pb)
	var hold := not ball.landed and not ball.bounced_wall and not possession and outs_before<2 and ball.launch_angle>=8.0 and contact_catchable
	for slot in order:
		if not source_slot_live(slot):
			continue
		var previous := source_slot_progress(slot)
		var command := source_slot_command(slot)
		var delta := float(command)-previous
		var limit := float(command)
		if hold and slot>0 and source_force_active(slot) and delta>0.0:
			limit = maxf(previous,minf(limit,float(slot)+0.045))
		# Web slides are timed actions, not a permanent pose near a base.
		var remaining_m := (float(command)-previous)*BASE_PATH
		if command>1 and remaining_m>0.0 and remaining_m<2.5 and possession and throw_duration>0.0 and not source_cutoff and selected_throw==command-1 and source_throw_runner==slot and absf(throw_release+throw_duration-throw_time-source_run_eta(slot,command))<0.42 and source_slide_bases[slot]!=command:
			source_slide_bases[slot] = command
			source_slide_times[slot] = elapsed
		var next := move_toward(previous,limit,source_leg_speed(slot,command)*dt/BASE_PATH)
		for other in order:
			if other==slot or not source_slot_live(other):
				continue
			var op := source_slot_progress(other)
			if delta>0.0 and op>previous+0.001:
				next = minf(next,maxf(previous,op-0.10))
			elif delta<0.0 and op<previous-0.001:
				next = maxf(next,minf(previous,op+0.10))
		if possession and holder>=0 and throw_duration<=0.0 and source_bag>=0 and source_bag==command-1 and source_force_active(slot) and source_bag==slot and delta>0.0 and next>=float(command)-0.005 and on_bag(positions[holder].distance_to(Tactics.BASES[source_bag])):
			if slot==0:
				runner_progress = minf(next,float(command)-0.005)
			else:
				base_progress[slot-1] = minf(next,float(command)-0.005)
			retire_source_runner(slot,"force",source_bag)
			if not outcome.is_empty():
				return
			continue
		if slot==0:
			runner_progress = next
			returning = delta<0.0 and absf(next-float(command))>0.00001
		else:
			base_progress[slot-1] = next
		source_runner_running[slot] = absf(next-previous)>0.000001
		if next>previous:
			source_furthest[slot] = maxi(source_furthest[slot],mini(3,floori(next)))
		if absf(next-float(command))<0.00001 and absf(delta)>0.00001:
			source_runner_running[slot] = false
			source_touched[slot] = command
			source_furthest[slot] = maxi(source_furthest[slot],command)
			if command==4:
				var crossing_time := elapsed-dt+absf(float(command)-previous)*BASE_PATH/source_leg_speed(slot,command)
				if slot==0:
					batter_home_time = crossing_time
				else:
					home_crossed_at[slot-1] = crossing_time
			var requested := source_batter_next if slot==0 else source_next[slot-1]
			if requested==command+1 and source_clear_ahead(slot-1,requested):
				source_command_runner(slot,requested)
			elif slot==0:
				source_batter_next = -1
			else:
				source_next[slot-1] = -1

func use_source_live_motion() -> bool:
	return source_live_rules and contact_read_initialized and not source_starts.is_empty() and not manual_running and throw_choice<0 and not tag_attempt

# When a throw cannot beat a runner, the holder chases the live runner
# instead of freezing on the bag. Existing tag and force adjudication
# remain in the same live retirement timeline.
func chase_source_runner(dt: float) -> void:
	var nearest := -1
	var gap := INF
	for slot in range(4):
		if not source_slot_live(slot):
			continue
		var progress := source_slot_progress(slot)
		if absf(progress-roundf(progress))<=0.04:
			continue
		var d := positions[holder].distance_to(runner_world(progress))
		if d<gap:
			gap = d
			nearest = slot
	if nearest<0:
		return
	source_bag = -1
	var point := runner_world(source_slot_progress(nearest))
	move_fielder(holder,point,defender_speeds[holder],dt)
	throw_pos = positions[holder]+Vector3.UP*2.0
	if source_tag_ready(nearest,holder):
		arrival = elapsed
		retire_source_runner(nearest,"tag",clampi(source_slot_command(nearest)-1,0,3))



func mark_source_sound(kind: String) -> void:
	if source_live_rules:
		source_sound_events.append({"kind":kind,"time":elapsed})

func mark_source_action(index: int,kind: String) -> void:
	if index<0 or index>=source_actions.size():
		return
	source_actions[index] = kind
	source_action_times[index] = elapsed
	if kind in ["catch","jump","dive","wall","robbery"]:
		mark_source_sound("catch")
	elif kind=="pickup":
		mark_source_sound("pickup")
	elif kind=="bobble":
		mark_source_sound("bounce")

# Web update(dt) splits at the exact throw-arrival boundary. The fraction
# remaining in the 120 Hz frame is processed by the new holder, not lost.
static func source_step_size(remaining: float,throwing: bool,throw_remaining: float) -> float:
	return minf(remaining,minf(BallSim.DT,maxf(0.000001,throw_remaining) if throwing else INF))

func update_source_tick(ball: BallSim,dt: float) -> String:
	var remaining := dt
	var result := ""
	while remaining>0.000001 and result.is_empty():
		var step := source_step_size(remaining,source_auto_throw and possession and throw_duration>0.0,throw_release+throw_duration-throw_time)
		result = update(ball,step,true)
		remaining -= step
	return result

func update(ball: BallSim, dt: float, integrate_ball: bool = false) -> String:
	if not outcome.is_empty():
		return outcome
	source_running.fill(false)
	elapsed += dt
	var in_flight: bool = not ball.landed and not ball.bounced_wall and not possession and ball.phase=="hit"
	var live_source := use_source_live_motion()
	if live_source:
		source_depth = maxf(source_depth,Vector2(ball.position.x,ball.position.z).length())
		source_read_secured_runners(ball,dt)
	if in_flight and not contact_read_initialized:
		plan_intercept(ball)
		predict_timer = 0.16
		contact_catchable = intercept_kind in ["catch","jump","dive"]
		contact_read_initialized = true
		if source_live_rules and not manual_running:
			for i in range(3):
				base_targets[i] = i+2 if Tactics.forced(occupied,i+1) else i+1
	var hold_for_catch: bool = in_flight and outs_before<2 and ball.launch_angle>=8.0 and contact_catchable
	if live_source:
		move_source_runners(ball,dt)
		if not outcome.is_empty():
			return outcome
	else:
		# Source runner clock starts on contact, including the first physics step.
		# Integrate actual progress rather than assuming that the runner never
		# encounters another runner. The existing run-command layer is retained.
		var batter_target := float(mini(run_limit,1)) if (in_flight or source_live_rules) and not manual_running else float(run_limit)
		if live_source:
			batter_target = float(source_batter_target)
		if not source_retired_batter:
			var batter_speed := runner_speed*(1.10 if live_source and source_batter_target==2 else 1.0)
			runner_progress = move_toward(runner_progress,batter_target,batter_speed*dt/BASE_PATH)
			if live_source and absf(runner_progress-batter_target)<0.00001 and source_batter_next==source_batter_target+1 and source_clear_ahead(-1,source_batter_next):
				source_batter_target = source_batter_next
				source_batter_next = -1
		if returning and runner_progress<=float(run_limit)+0.001:
			returning = false
		if (ball.landed or in_flight or ball.bounced_wall) and not tag_attempt:
			if (ball.landed or ball.bounced_wall) and not live_source:
				cpu_return_targets()
			for i in range(2,-1,-1):
				if occupied[i]>=0 and ((tag_mask | relay_force_mask | source_retired_mask) & (1<<i))==0:
					var destination := float(base_targets[i]) if manual_running or cpu_runner_level>=3 or (source_live_rules and contact_read_initialized) else float(i+2)
					if in_flight:
						# startForcedRunners starts the force chain at contact. A
						# catchable fly limits that advance to the source .045 lead.
						var forced: bool = Tactics.forced(occupied,i+1) and ((relay_force_mask | source_retired_mask) & ((1<<(i+1))-1))==0
						var commanded: bool = manual_running and (explicit_runner_commands & (1<<i))!=0
						var auto_read: bool = not manual_running and ball.launch_angle>=8.0 and (outs_before>=2 or not contact_catchable)
						if not forced and not commanded and not auto_read:
							continue
						if auto_read and source_live_rules and not forced:
							# Uncatchable air balls and two-out contact release the next leg.
							if source_clear_ahead(i,i+2):
								base_targets[i] = i+2
								destination = float(i+2)
						if forced and hold_for_catch:
							destination = minf(destination,float(i+1)+0.045)
					if manual_running or in_flight or (source_live_rules and contact_read_initialized):
						for j in range(i+1,3):
							if occupied[j]>=0 and ((tag_mask | relay_force_mask | source_retired_mask) & (1<<j))==0 and base_progress[j]<4.0:
								destination = minf(destination,maxf(base_progress[i],base_progress[j]-(0.10 if in_flight or live_source else 0.04)))
								break
					# A returning lead runner must not pass the runner behind him.
					var lower := float(i+1)
					if manual_running or in_flight or (source_live_rules and contact_read_initialized):
						lower = maxf(lower,runner_progress+(0.10 if in_flight or live_source else 0.04))
						for j in range(i-1,-1,-1):
							if occupied[j]>=0 and ((tag_mask | relay_force_mask | source_retired_mask) & (1<<j))==0:
								lower = maxf(lower,base_progress[j]+(0.10 if in_flight or live_source else 0.04))
								break
						lower = minf(lower,base_progress[i])
					base_progress[i] = move_toward(base_progress[i],maxf(lower,destination),base_speeds[i]*dt/27.44)
					if live_source and absf(base_progress[i]-float(base_targets[i]))<0.00001 and source_next[i]==base_targets[i]+1 and source_clear_ahead(i,source_next[i]):
						base_targets[i] = source_next[i]
						source_next[i] = -1
			if manual_running or in_flight or (source_live_rules and contact_read_initialized):
				for i in range(3):
					if occupied[i]>=0 and ((tag_mask | relay_force_mask | source_retired_mask) & (1<<i))==0 and base_progress[i]<4.0:
						runner_progress = minf(runner_progress,maxf(0.0,base_progress[i]-(0.10 if in_flight or live_source else 0.04)))
						break
	# Source updateField moves runners before advancing the ball, so its
	# prediction and collision checks see the same simulation tick.
	if integrate_ball and not possession and ball.phase=="hit":
		var old_bounces: int = ball.source_bounces
		var old_wall: bool = ball.bounced_wall
		ball.step(dt)
		if ball.source_bounces>old_bounces and ball.source_bounces<=2:
			mark_source_sound("bounce")
		if ball.bounced_wall and not old_wall:
			mark_source_sound("wall")
	if live_source and not possession:
		source_depth = maxf(source_depth,Vector2(ball.position.x,ball.position.z).length())
	if runner_progress>=4.0 and is_inf(batter_home_time):
		batter_home_time = elapsed
	for i in range(3):
		if occupied[i]>=0 and ((tag_mask | relay_force_mask | source_retired_mask) & (1<<i))==0 and base_progress[i]>=4.0 and is_inf(home_crossed_at[i]):
			home_crossed_at[i] = elapsed
	if possession:
		if not manual_running and not live_source:
			runner_progress = minf(runner_progress,float(safe_bases))
		if source_auto_throw and throw_duration<=0.0:
			throw_pos = positions[holder]+Vector3.UP*2.0
			advance_source_covers(dt)
			if source_runners_settled() and not source_deep:
				finish_source_ground()
				return outcome
			if source_bag>=0 and on_bag(positions[holder].distance_to(Tactics.BASES[source_bag])):
				for slot in range(4):
					if source_slot_live(slot) and not source_force_active(slot) and source_slot_command(slot)==source_bag+1 and absf(source_slot_progress(slot)-float(source_bag+1))>0.00001:
						if source_tag_ready(slot,holder):
							retire_source_runner(slot,"tag",source_bag)
						return outcome
			source_gather_left -= dt
			if source_gather_left<=0.0:
				var carried := false
				for bag in range(4):
					if not source_force_active(bag):
						continue
					var dest: Vector3 = Tactics.BASES[bag]
					if positions[holder].distance_to(dest)<minf(4.6,source_runner_remaining(bag)*defender_speeds[holder]*0.9):
						move_fielder(holder,dest,defender_speeds[holder],dt)
						throw_pos = positions[holder]+Vector3.UP*2.0
						if receiver_on_bag(holder,dest):
							source_bag = bag
							retire_source_force(bag)
						carried = true
						break
				if not carried and not plan_source_throw() and outcome.is_empty():
					chase_source_runner(dt)
			return outcome
		throw_time += dt
		if source_auto_throw and not source_targets.is_empty():
			for i in SOURCE_ORDER:
				if i!=holder:
					move_fielder(i,throw_target if i==receiver else source_targets[i],defender_speeds[i],dt)
		else:
			if receiver>=0 and chase_slot<0:
				move_fielder(receiver,throw_target,defender_speeds[receiver],dt)
			advance_relay_cover(dt)
		var u := clampf((throw_time-throw_release)/maxf(throw_duration,0.001 if source_auto_throw else 0.01),0.0,1.0)
		if source_auto_throw and throw_time>=throw_release+throw_duration-0.00000001:
			u = 1.0
		if source_auto_throw:
			throw_pos = source_return_position(throw_origin,throw_target,u,source_arm_ratings[holder])
		else:
			throw_pos = positions[holder]+Vector3.UP*0.95 if self_cover else throw_origin.lerp(throw_target+Vector3.UP*0.9,u)+Vector3.UP*sin(u*PI)*1.2
		var covered := receiver_on_bag(receiver,throw_target)
		if tag_attempt:
			tag_progress = clampf((elapsed-tag_start)/tag_duration,0.0,1.0)
			if u>=1.0 and covered and is_inf(tag_arrival):
				tag_arrival = elapsed
			if tag_progress>=1.0:
				outcome = "TAG_DOUBLE" if tag_arrival+0.04<tag_start+tag_duration else "SF"
				arrival = elapsed
			return outcome
		if u>=1.0:
			# A throw arrives at its actual flight boundary. Do not hold it
			# invisibly for a fielder who has not reached the bag.
			if self_cover and not covered and receiver>=0 and throw_time<throw_release+throw_duration+1.5:
				return ""
			arrival = elapsed
			if source_auto_throw:
				var caught := receiver>=0 and can_receive_throw(positions[receiver].distance_to(throw_target),catch_reach(receiver))
				if not caught or should_overthrow():
					begin_overthrow(ball)
					source_auto_throw = false
					return ""
				var received_bag := selected_throw
				var cutoff := source_cutoff
				source_throw_arrivals.append({"base":null if cutoff else received_bag+1,"time":elapsed})
				mark_source_action(receiver,"catch")
				holder = receiver
				# Reception retains the last throw sample; the held ball follows
				# the receiver on the next source tick.
				source_bag = received_bag if not cutoff and covered else -1
				throw_duration = 0.0
				source_cutoff = false
				source_deep = false
				source_gather_left = 0.85 if cutoff else 0.22
				source_runner_read_left = 0.0
				if not cutoff and received_bag>=0 and source_slot_live_or_false(source_throw_runner):
					if covered and source_force_active(source_throw_runner) and received_bag==source_throw_runner:
						retire_source_force(received_bag)
					elif source_tag_ready(source_throw_runner,holder):
						var progress := source_slot_progress(source_throw_runner)
						if progress<float(received_bag+1)-0.03 or (source_slot_command(source_throw_runner)==received_bag+1 and absf(progress-float(received_bag+1))>0.00001):
							retire_source_runner(source_throw_runner,"tag",received_bag)
				source_throw_runner = -1
				# The source returns from the reception tick; only the next
				# update may choose a second throw, after its recovery interval.
				return outcome
			if should_overthrow():
				begin_overthrow(ball)
				return ""
			var batter_out := covered and runner_progress<1.0-0.000001
			if directed_relay:
				if selected_throw==0:
					relay_first_out = batter_out
					if batter_out:
						record_retirement(0,"force")
				elif covered and base_progress[selected_throw-1]<float(selected_throw+1)-0.000001:
					relay_force_mask |= 1<<(selected_throw-1)
					record_retirement(selected_throw,"force")
				outcome = "OUT"
				return outcome
			if relay_stage==1:
				outcome = "DOUBLE_PLAY" if batter_out else "FORCE_OUT"
				return outcome
			if rundown_slot>=0 or (selected_throw>0 and not Tactics.forced(occupied,selected_throw)):
				var slot := rundown_slot if rundown_slot>=0 else selected_throw-1
				if queued_throw>=0 and can_rundown_throw(queued_throw) and not can_switch_tag(queued_throw) and (covered or chase_slot==slot):
					begin_rundown_throw(holder if chase_slot==slot else receiver,slot)
					return ""
				if covered and chase_slot<0 and runner_off_bag(base_progress[slot]) and absf(base_progress[slot]-float(selected_throw+1))<0.45:
					chase_slot = slot
					holder = receiver
				if chase_slot==slot:
					chase_elapsed += dt
					var runner_pos := runner_world(base_progress[slot])
					move_fielder(holder,runner_pos,defender_speeds[holder],dt)
					throw_pos = positions[holder]+Vector3.UP*0.95
					if runner_off_bag(base_progress[slot]) and positions[holder].distance_to(runner_pos)<=0.8*defender_reach[holder]:
						return finish_tag(slot,holder)
					if runner_off_bag(base_progress[slot]) and chase_elapsed<2.0:
						return ""
				if covered and chase_slot<0 and tag_contact(base_progress[slot],selected_throw+1):
					return finish_tag(slot,receiver)
				elif queued_throw>=0 and can_switch_tag(queued_throw) and (covered or chase_slot==slot):
					begin_rundown_throw(holder if chase_slot==slot else receiver,queued_throw-1)
					return ""
				elif tag_mask!=0:
					outcome = "OUT"
				else:
					safe_bases = clampi(floori(runner_progress+0.001),1,3)
					outcome = ["SINGLE","DOUBLE","TRIPLE"][safe_bases-1]
				return outcome
			if selected_throw>0:
				var forced_out := covered and base_progress[selected_throw-1]<float(selected_throw+1)-0.000001
				if forced_out and queued_throw<0 and selected_throw>1 and receiver>=0:
					var relay := cpu_relay_choice(receiver,selected_throw)
					if relay>=0 and can_queue_relay(relay):
						queued_throw = relay
				if forced_out and queued_throw>=0 and receiver>=0 and can_queue_relay(queued_throw):
					relay_force_mask = 1<<(selected_throw-1)
					record_retirement(selected_throw,"force")
					begin_directed_relay(receiver)
					return ""
				if forced_out and selected_throw==1 and outs_before<2 and receiver>=0:
					var next_actor := receiver
					var next_receiver := pick_receiver(FIRST,next_actor)
					var remaining := maxf(0.0,1.0-runner_progress)*BASE_PATH/runner_speed
					if next_receiver>=0 and (queued_throw==0 or planned_throw_time(next_actor,next_receiver,FIRST,positions[next_actor]+Vector3.UP*0.95)+0.04<remaining):
						queued_throw = -1
						relay_stage = 1
						begin_throw(FIRST,next_actor)
						return ""
				outcome = "FORCE_OUT" if forced_out else "FC_SAFE"
			elif (selected_throw==0 or safe_bases==1) and batter_out:
				outcome = "OUT"
			else:
				if manual_running:
					# Only bases physically reached by the manually controlled batter count.
					safe_bases = clampi(floori(runner_progress+0.001),1,run_limit)
				elif selected_throw==0:
					safe_bases = clampi(floori(maxf(0.0,arrival)*runner_speed/BASE_PATH),1,run_limit)
				inside_park = safe_bases==4
				outcome = ["SINGLE","DOUBLE","TRIPLE","HR"][safe_bases-1]
				extra_advance = arrival>(runner_times[1]+27.44/base_speeds[1]+0.18 if cpu_tactics_level>=3 and occupied[1]>=0 else 5.2)
		if error_candidate and outcome in ["SINGLE","DOUBLE","TRIPLE","FC_SAFE"]:
			outcome = "ERROR"
		return outcome
	if ball.result == "GROUND RULE DOUBLE":
		outcome = "DOUBLE"
		return outcome
	if ball.result == "OVER FENCE":
		if try_robbery(ball):
			return outcome
		outcome = "HR"
		return outcome
	if ball.result == "FOUL" and recovery_count==0:
		outcome = "FOUL"
		return outcome
	if live_source and not source_starts.is_empty():
		advance_source_field(ball,dt)
	else:
		predict_timer -= dt
		if predict_timer <= 0.0 or target < 0:
			predict_timer = 0.16
			plan_intercept(ball)
		# First baseman covers first; if he fields it another infielder covers.
		var destination: Vector3 = FIRST if throw_choice<0 else Tactics.BASES[throw_choice]
		var cover := pick_receiver(destination,target)
		if cover>=0:
			move_fielder(cover,destination,defender_speeds[cover],dt)
		if elapsed>=reaction_time(target):
			var pursuit := predicted
			if position_limit.is_valid() and not bool(position_limit.call(pursuit)):
				pursuit = positions[target]
			move_fielder(target,pursuit,chase_speed(target,pursuit),dt)
	var ground := Vector3(ball.position.x, 0, ball.position.z)
	if live_source and (ball.landed or ball.bounced_wall):
		for i in SOURCE_ORDER:
			if elapsed>=reaction_time(i) and positions[i].distance_to(ground)<=defender_reach[i] and ball.position.y<1.30:
				target = i
				break
	if live_source and not ball.landed and not ball.bounced_wall and ball.velocity.y<0.0:
		for i in SOURCE_ORDER:
			if elapsed>=reaction_time(i) and not catch_type(ball.position.y,positions[i].distance_to(ground),catch_reach(i),defender_skill[i],i==target and intercept_kind!="catch").is_empty():
				target = i
				break
	var gap := positions[target].distance_to(ground)
	var fair: bool = ball.fair_status=="fair" or (ball.fair_status=="pending" and BallSim.fair_position(ground)) or recovery_count>0
	var kind := catch_type(ball.position.y,gap,catch_reach(target),defender_skill[target],intercept_kind!="catch")
	if not ball.landed and BallSim.Park.inside_foul(ball.park_data,ball.position) and ball.velocity.y<0.0 and elapsed>=reaction_time(target) and not kind.is_empty():
		if kind!="catch" and not special_attempt(target,1.0+maxf(0.0,gap-catch_reach(target))*0.6,ball.wet_field):
			return ""
		catch_action = kind
		catch_actor = target
		if kind=="catch" and is_outfielder(target) and absf(BallSim.Park.gap(ball.park_data,ball.position))<2.3:
			catch_action = "wall"
		if should_drop_fly(target,ball.velocity.length(),gap):
			catch_action = ""
			catch_actor = -1
			begin_recovery(ball,target,true)
			return ""
		mark_source_action(target,catch_action)
		if try_tag_up(ball):
			return ""
		outcome = "OUT"
		holder = target
		return outcome
	if fair and (ball.landed or ball.phase == "done") and gap <= (1.0 if live_source else 0.95)*defender_reach[target] and ball.position.y < (1.30 if live_source else 1.250001) and (not live_source or elapsed>=maxf(0.20,reaction_time(target))):
		if recovery_active and elapsed<recovery_until:
			return ""
		if should_misfield(target,ball.velocity.length(),gap):
			begin_recovery(ball,target)
			return ""
		if recovery_active:
			recovery_actor = target
			recovery_active = false
		if recovery_count==0 and ball.fair_status=="pending":
			ball.fair_status = "fair"
			ball.result = "FAIR BALL"
		possession = true
		holder = target
		pickup_time = elapsed
		throw_origin = positions[target] + Vector3.UP * 0.95
		throw_pos = throw_origin
		if live_source:
			source_auto_throw = true
			source_deep = is_outfielder(holder) or Vector2(ball.position.x,ball.position.z).length()>54.0
			var offset := ball.position-(source_starts[holder] if not source_starts.is_empty() else STARTS[holder])
			var cross := absf(move_directions[holder].x*offset.z-move_directions[holder].z*offset.x)
			source_pickup_styles[holder] = "backhand" if cross>4.0 else ("charge" if move_directions[holder].z< -0.5 and move_speeds[holder]>defender_speeds[holder]*0.65 else "routine")
			mark_source_action(holder,"pickup")
			var style_delay := 0.09 if source_pickup_styles[holder]=="backhand" else (-0.045 if source_pickup_styles[holder]=="charge" else 0.0)
			source_gather_left = maxf(0.12,(1.1 if source_deep and source_landing.length()>=57.0 and ball.launch_angle>=8.0 else 0.24)+(70.0-defender_skill[holder])*0.004+style_delay-defender_conditions[holder]*0.012)
			throw_duration = 0.0
			throw_time = 0.0
			source_throw_runner = -1
			source_runner_read_left = 0.0
			safe_bases = 1
			source_bag = -1
			# At the pickup tick, Web still displays the actual contact point.
			throw_pos = ball.position
			return ""
		selected_throw = throw_choice
		if selected_throw<0 and relay_candidate():
			selected_throw = 1
		elif selected_throw<0 and cpu_tactics_level>=3:
			selected_throw = cpu_force_choice()
		if selected_throw>=0:
			throw_history.append(selected_throw)
			throw_target = Tactics.BASES[selected_throw]
			receiver = pick_receiver(throw_target,holder)
			safe_bases = 1 if selected_throw>0 else clampi(int(floorf(maxf(0.0,elapsed+0.23+throw_origin.distance_to(throw_target)/defender_arms[holder])*runner_speed/BASE_PATH)),1,run_limit)
		else:
			# Existing auto choice, bounded by the user's requested batter destination.
			var destinations: Array[Vector3] = [FIRST,Vector3(0,0,38.8),Vector3(19.4,0,19.4),Vector3.ZERO]
			for j in range(run_limit-1,0,-1):
				var time_to_base := batter_eta(j+1)
				var time_of_throw := elapsed+0.23+throw_origin.distance_to(destinations[j])/defender_arms[holder]
				if time_to_base+0.30<time_of_throw:
					safe_bases = j+1
					break
			throw_target = destinations[safe_bases-1]
			receiver = pick_receiver(throw_target,holder)
		throw_duration = maxf(0.12,throw_origin.distance_to(throw_target)/defender_arms[holder])
		setup_cover()
		prepare_throw_release()
	if elapsed >= 18.0 and not possession:
		var completed := clampi(floori(runner_progress+0.001),1,run_limit) if manual_running else run_limit
		inside_park = fair and completed==4
		outcome = ["SINGLE","DOUBLE","TRIPLE","HR"][completed-1] if fair else "FOUL"
		if error_candidate and outcome in ["SINGLE","DOUBLE","TRIPLE"]:
			safe_bases = completed
			outcome = "ERROR"
	return outcome
