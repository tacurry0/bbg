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
		# Web flight continues through u=1.24; a fixed two-second window
		# is too short for the slowball at its default reference speed.
		var limit := ceili(ball.pitch_duration*1.24/Sim.DT)+2
		check(limit<=360 and limit>0,kind+" bounded reference duration")
		for i in range(limit):
			ball.step()
			if ball.phase == "done":
				break
		check(ball.crossed_plate, kind + " crosses plate")
		check(Vector2(ball.last_plate.x, ball.last_plate.y).distance_to(target) < 0.03, kind + " target accuracy")
		check(ball.phase == "done" and ball.result == "TAKE", kind + " ends")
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
	# Q-B05: same signed progress window at all release distances.
	for difficulty in range(3):
		for cpu in [false,true]:
			var window := Sim.web_timing_window(difficulty,cpu)
			var expected: float = [0.24,0.21,0.18][difficulty] if cpu else [0.22,0.185,0.16][difficulty]*0.93
			check(is_equal_approx(window,expected),"Web timing window")
			for delta in [-window-0.001,-window+0.001,0.0,window-0.001,window+0.001]:
				for origin_z in [14.0,16.7,19.0]:
					var q := Sim.new()
					q.start_pitch("FAST",Vector2(0.04,1.02),Vector3(0,1.85,origin_z))
					q.flight_time = q.pitch_duration*(1.0+delta)
					q.position = q.pitch_position_at(q.pitch_progress())
					var hit := q.swing(q.pitch_target,false,1.0,1.0,1.05,false,65.0,cpu,0.0,0.0,false,false,difficulty)
					check(hit==(absf(delta)<=window),"Web progress contact boundary")
					check(is_equal_approx(q.timing_ms,-delta*q.pitch_duration*1000.0),"signed timing feedback")
	test_web_contact()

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
	var Park = preload("res://engine/park_physics.gd")
	var radii: Array = []
	var heights: Array = []
	for i in range(97):
		radii.append(80.0+float(i)*0.5)
		heights.append(2.0+float(i)*0.02)
	var venue := {"radii":radii,"heights":heights,"surface":"artificial","wind_z":3.0}
	check(absf(Park.wall(venue,-PI/4.0)-128.0)<0.001,"mirrored left fence")
	check(absf(Park.wall(venue,PI/4.0)-80.0)<0.001,"mirrored right fence")
	check(absf(Park.height(venue,0)-2.96)<0.001,"center fence height")
	check(Park.reflect(venue,Vector3(0,2,30),0).z<0.0,"wall reflect inward")
	check(Park.surface(venue,Vector3.ZERO).is_equal_approx(Vector2(1.13,1.10)),"artificial surface")
	check(Sim.ground_speed(20,30,Sim.DT,1.13,true)<Sim.ground_speed(20,30,Sim.DT,1.13,false),"rain brakes roll")
	check(Sim.bounce_velocity(Vector3(0,-8,20),true,2200,0,Vector2(1.13,1.10),true).y<Sim.bounce_velocity(Vector3(0,-8,20),true,2200,0,Vector2(1.13,1.10),false).y,"rain lowers bounce")
	check(Park.wind(venue,true).is_equal_approx(Vector3(0,0,1.8)),"rain wind offset")
	check(Park.wind({"indoor":true,"wind_z":3},true)==Vector3.ZERO,"indoor wind disabled")
	var fence_ball := Sim.new()
	fence_ball.configure_park(venue,false)
	fence_ball.phase = "hit"
	fence_ball.position = Vector3(0,8,103.95)
	fence_ball.velocity = Vector3(0,0,30)
	fence_ball.step()
	check(fence_ball.result=="OVER FENCE","actual sampled fence crossing")
	fence_ball.phase = "hit"
	fence_ball.result = ""
	fence_ball.landed = true
	fence_ball.position = Vector3(0,8,103.95)
	fence_ball.velocity = Vector3(0,0,30)
	fence_ball.step()
	check(fence_ball.result=="GROUND RULE DOUBLE","bounced fence clearance")
	var defense = preload("res://engine/field_play.gd").new()
	defense.reset()
	var fly := Sim.new()
	fly.phase = "hit"
	fly.position = Vector3(0,3,45)
	fly.velocity = Vector3(0,2,12)
	var original := fly.position
	defense.plan_intercept(fly)
	check(fly.position==original and fly.flight_time==0.0,"intercept prediction does not mutate live ball")
	check(defense.target>=0 and defense.target<8,"intercept chooses valid fielder")
	check(defense.catch_type(2.4,0.8,1.0,95)=="jump","jump catch reach")
	check(defense.catch_type(0.8,1.5,1.0,95)=="dive","dive catch reach")
	check(defense.catch_type(3.9,0.8,1.0,95)=="","unreachable fly")
	check(absf(Park.roof({"roof_height":60.0},Vector3(0,0,48))-60.0)<0.001,"roof crown height")
	var roof_ball := Sim.new()
	roof_ball.configure_park({"roof_height":60.0},false)
	roof_ball.phase = "hit"
	roof_ball.position = Vector3(0,59.9,48)
	roof_ball.velocity = Vector3(0,30,0)
	roof_ball.step()
	check(roof_ball.velocity.y<0.0,"roof collision reflects upward flight")
	check(not Park.inside_foul({"custom":true,"foul_width":10},Vector3(30,1,0)),"custom foul boundary")
	check(defense.special_chance(95,65,1,false)>defense.special_chance(30,65,1,false),"special catch skill")
	check(defense.special_chance(70,65,1,true)<defense.special_chance(70,65,1,false),"rain special catch penalty")
	for kind in ["FAST","KNUCKLE","SLOWBALL"]:
		for speed in [50.0,165.0]:
			var first := Sim.new()
			var second := Sim.new()
			first.start_pitch(kind,Vector2(0.1,1.0),Sim.RELEASE,1.0,speed)
			second.start_pitch(kind,Vector2(0.1,1.0),Sim.RELEASE,1.0,speed)
			# 30 and 60 rendered frames consume the same 120Hz physics ticks.
			for frame in range(30):
				for tick in range(4):
					first.step()
			for frame in range(60):
				for tick in range(2):
					second.step()
			check(first.position.is_finite() and first.position.is_equal_approx(second.position) and first.phase==second.phase,"fixed-step extreme pitch "+kind)
	check(defense.special_chance(70,90,1,false,2)>defense.special_chance(70,40,1,false,-2),"player run and condition affect special catch")
	var boundary: Array = []
	boundary.resize(361)
	boundary.fill(40.0)
	var custom := {"custom":true,"boundary":boundary}
	check(absf(Park.boundary_radius(custom,PI/2.0)-40.0)<0.001,"custom full outline")
	var loose := Sim.new()
	loose.configure_park(custom,false)
	loose.phase = "hit"
	loose.landed = true
	loose.fair_status = "fair"
	loose.position = Vector3(39.95,Sim.RADIUS,0)
	loose.velocity = Vector3(20,0,0)
	loose.step()
	check(loose.velocity.x<0.0 and Park.boundary_gap(custom,loose.position)<0.0,"custom loose ball boundary reflection")
	print("NIGHTBALL physics tests: ", "PASS" if failures == 0 else "FAIL")
	quit(0 if failures == 0 else 1)

func test_web_contact() -> void:
	# Generated by calling the actual v323 batSize getter and attempt method
	# (game.js blob 269db9a7b3b90a547825d2d8501a90bb9596c1f1), RNG = .5.
	# contact, power, clutch/RISP, logical aim delta, time delta, visible radii,
	# hit, quality, exit m/s, launch degrees, spray radians.
	var vectors := [
		[10.0,false,false,Vector2.ZERO,0.0,Vector2(0.3021333333333333,0.21286666666666665),true,1.0,41.6,13.0,0.028],
		[65.0,false,false,Vector2(0.25,-0.15),0.05,Vector2(0.46346666666666664,0.3265333333333333),true,0.45384038006728455,27.38481799367,1.0474175330774462,0.2871382113100828],
		[99.0,true,false,Vector2(-0.2,0.1),-0.03,Vector2(0.2432,0.2432),true,0.38318090739302924,30.718679874481115,33.129882478889684,-0.11335357465431177],
		[65.0,true,false,Vector2(0.29,0),0.0,Vector2(0.20013333333333333,0.20013333333333333),false],
		[65.0,false,false,Vector2(0.51,0),0.0,Vector2(0.46346666666666664,0.3265333333333333),true,0.21607098225443633,18.4358366108529,13.0,-0.1913],
		[65.0,false,false,Vector2(0,0.43),0.0,Vector2(0.46346666666666664,0.3265333333333333),false],
		[65.0,false,true,Vector2(0,0.43),0.0,Vector2(0.49866666666666665,0.35133333333333333),true,0.18,18.64,53.11,0.028],
		[99.0,false,true,Vector2(-0.21,0.16),-0.08,Vector2(0.5984,0.42160000000000003),true,0.5453584173908169,32.278085295609664,25.476749873126778,-0.4430797560718705]
	]
	for i in range(vectors.size()):
		var row: Array = vectors[i]
		var q := Sim.new()
		q.start_pitch("FAST",Vector2(0.2*Sim.ZONE_HALF_WIDTH,Sim.ZONE_CENTER_Y))
		q.flight_time = q.pitch_duration*(1.0+float(row[4]))
		q.position = q.pitch_position_at(q.pitch_progress())
		var displacement: Vector2 = row[3]
		var target := q.pitch_target+Vector2(displacement.x*Sim.ZONE_HALF_WIDTH,-displacement.y*Sim.ZONE_HALF_HEIGHT)
		var hit := q.swing(target,bool(row[1]),1.0,1.0,1.05,false,65.0,false,0.0,0.0,false,bool(row[2]),1,float(row[0]),bool(row[2]))
		var label := "Web contact fixture %d" % i
		check(Sim.web_bat_radii(float(row[0]),bool(row[1]),bool(row[2])).is_equal_approx(row[5]),label+" visible radii")
		check(hit==bool(row[6]),label+" acceptance")
		check(is_equal_approx(q.contact_error,target.distance_to(q.pitch_target)),label+" feedback remains metres")
		if not hit:
			check(q.miss_reason=="AIM",label+" aim miss")
			continue
		check(absf(q.contact_quality-float(row[7]))<0.00001,label+" contact quality")
		check(absf(q.exit_kmh/3.6-float(row[8]))<0.0001,label+" exit speed")
		check(absf(q.launch_angle-float(row[9]))<0.0001,label+" launch")
		check(absf(atan2(-q.velocity.x,q.velocity.z)-float(row[10]))<0.00001,label+" spray")
	# Positive Web side spin bends toward negative Web X / positive native X.
	check(Sim.hit_acceleration(Vector3(0,0,40),Vector3.ZERO,1.0,0.0,1000.0,Vector3.RIGHT).x>0.0,"mirrored side-spin flight")
	check(Sim.bounce_velocity(Vector3(0,-8,20),true,0.0,1000.0).x>0.0,"mirrored side-spin bounce")
	var bunt_ball := Sim.new()
	bunt_ball.start_pitch("FAST",Vector2(0,Sim.ZONE_CENTER_Y))
	check(bunt_ball.web_bunt(0.2) and bunt_ball.velocity.x<0.0,"positive Web bunt toward native first base")
	# Exercise both axes and the diagonal; a circle or rectangular test cannot
	# pass these boundaries for both normal and power swings.
	for rating in [10.0,65.0,99.0]:
		for power in [false,true]:
			for clutch in [false,true]:
				var scale: float = 0.62+rating/150.0+(0.08 if clutch else 0.0)
				var padded := Vector2((0.19 if power else 0.44)*scale+0.07,(0.19 if power else 0.31)*scale+0.07)
				for direction in [Vector2.RIGHT,Vector2.UP,Vector2(1,1).normalized()]:
					for edge in [1.06999,1.07001]:
						var q := Sim.new()
						q.start_pitch("FAST",Vector2(0,Sim.ZONE_CENTER_Y))
						q.flight_time = q.pitch_duration
						var offset: Vector2 = direction*padded*edge
						var target := q.pitch_target+Vector2(offset.x*Sim.ZONE_HALF_WIDTH,-offset.y*Sim.ZONE_HALF_HEIGHT)
						check(q.swing(target,power,1.0,1.0,1.05,false,65.0,false,0.0,0.0,false,false,1,rating,clutch)==(edge<1.07),"Web ellipse contact boundary")
	# Timing uses the exact source threshold, without a hidden 1e-7 grace.
	for side in [-1.0,1.0]:
		for difference in [-0.00000001,0.00000001]:
			var q := Sim.new()
			q.start_pitch("FAST",Vector2(0,Sim.ZONE_CENTER_Y))
			q.flight_time = q.pitch_duration*(1.0+side*(0.17205+difference))
			check(q.swing(q.pitch_target,false,1.0,1.0,1.05,false,65.0,false,0.0,0.0,false,false,1)==(difference<0.0),"Web precise timing boundary")
	for progress in [0.15,0.95,1.15]:
		var bunt := Sim.new()
		bunt.start_pitch("FAST",Vector2(0,Sim.ZONE_CENTER_Y))
		bunt.step(bunt.pitch_duration*float(progress))
		check(bunt.web_bunt(0.2) and is_equal_approx(bunt.exit_kmh,32.4) and is_equal_approx(bunt.launch_angle,1.0),"Web bunt contact independent of progress")
		check(not bunt.web_bunt(0.2),"bunt only once per pitch")
	var legacy := Sim.new()
	legacy.start_pitch("FAST",Vector2(0,Sim.ZONE_CENTER_Y))
	check(not legacy.swing(Vector2(2,2)) and legacy.miss_reason=="EARLY","practice preserves timing-first feedback")
