extends SceneTree
const Sim = preload("res://engine/ball_sim.gd")
const WebPitch = preload("res://engine/web_pitch_model.gd")
const WebBat = preload("res://engine/web_batting_model.gd")
const Field = preload("res://engine/field_play.gd")
func _initialize() -> void:
	probe_source_delivery()
	for rating in [30,70,95]:
		for height in [0.8,1.5,2.4,3.1]:
			for gap in [0.5,1.0,1.5,2.0]:
				var reach := 0.58+float(rating)*0.006
				print("CATCH_PARITY ",JSON.stringify({"id":"%d:%.1f:%.1f" % [rating,height,gap],"kind":Field.catch_type(height,gap,reach,rating)}))

	for power in [false,true]:
		for lefty in [false,true]:
			for offset in [-0.8,0.0,0.8]:
				for error in [Vector2.ZERO,Vector2(0.3,-0.4),Vector2(-0.6,0.2)]:
					var logical: Vector2 = error*0.25
					var row := WebBat.contact_with_aim(error,logical,offset,0.185*0.93,power,65.0,lefty,0.2)
					var rotations := WebBat.spin_for(row["launch"],row["spray"],row["quality"],error.x,offset)
					print("BAT_PARITY ",JSON.stringify({"id":"%s:%s:%.1f:%.1f:%.1f" % ["P" if power else "N","L" if lefty else "R",offset,error.x,error.y],"quality":row["quality"],"speed":row["speed"],"launch":row["launch"],"spray":row["spray"],"back":rotations.x,"side":rotations.y}))

	for id in WebPitch.TYPES:
		for lefty in [false,true]:
			var spec := WebPitch.spec(id,148.0,82.0,lefty)
			var release := Vector2((1.0 if lefty else -1.0)*0.76/0.68,0.0)
			for u in [0.0,0.25,0.5,0.75,1.0,1.24]:
				var point := WebPitch.point(id,u,Vector2(0.4,-0.3),release,Vector2(spec["bx"],spec["by"]))
				print("PITCH_PARITY ",JSON.stringify({"id":"%s:%s:%.2f" % [id,"L" if lefty else "R",u],"kmh":spec["kmh"],"rpm":spec["rpm"],"bx":spec["bx"],"by":spec["by"],"ms":WebPitch.duration_ms(spec["kmh"]),"x":point.x,"y":point.y}))

	# Drive actual BallSim steps at all six progress samples.
	for id in WebPitch.TYPES:
		for lefty in [false,true]:
			var ball := Sim.new()
			var rx := (1.0 if lefty else -1.0)*0.76/0.68
			var origin := Vector3(rx*Sim.ZONE_HALF_WIDTH,Sim.ZONE_CENTER_Y,16.7)
			var target := Vector2(0.4*Sim.ZONE_HALF_WIDTH,Sim.ZONE_CENTER_Y+0.3*Sim.ZONE_HALF_HEIGHT)
			ball.start_pitch(id.to_upper(),target,origin,1.0,0.0,1.0,lefty)
			for u in [0.0,0.25,0.5,0.75,1.0,1.24]:
				var end_time := float(u)*ball.pitch_duration
				while ball.flight_time<end_time-0.000000001 and ball.phase=="pitch":
					ball.step(minf(Sim.DT,end_time-ball.flight_time))
				var logical := Sim.logical_pitch_point(Vector2(ball.position.x,ball.position.y))
				print("LIVE_PITCH ",JSON.stringify({"id":"%s:%s:%.2f" % [id,"L" if lefty else "R",u],"kmh":ball.pitch_kmh,"rpm":ball.pitch_rpm,"ms":ball.pitch_duration*1000.0,"x":logical.x,"y":logical.y,"z":ball.position.z,"elapsed":ball.flight_time,"crossed":ball.crossed_plate}))
			if not ball.crossed_plate or not ball.last_plate.is_equal_approx(ball.projected_plate()) or ball.phase!="done":
				push_error("live pitch crossing/forecast/termination: "+id)
				quit(1)
				return
	for spec in [["FAST",148.0],["SLIDER",129.0],["CURVE",108.0]]:
		var ball := Sim.new()
		ball.start_pitch(spec[0],Vector2(0.0,0.94),Sim.RELEASE,1.0,spec[1])
		var elapsed := 0.0
		while not ball.crossed_plate and elapsed<2.0:
			ball.step()
			elapsed += Sim.DT
		if not ball.crossed_plate:
			quit(1)
			return
		print("PHYSICS ",JSON.stringify({"id":str(spec[0]).to_lower(),"kmh":ball.pitch_kmh,"plate_x":ball.last_plate.x,"plate_y":ball.last_plate.y,"seconds":elapsed}))
	for launch in [12,22,32,42]:
		var angle := deg_to_rad(float(launch))
		var lift := Sim.flight_lift(float(launch))
		var carry := Sim.estimate_web_carry(Vector3(0,1,0),Vector3(0,sin(angle)*lift,cos(angle))*44.0,Vector3.ZERO,lift,Sim.flight_rate(float(launch)),2200.0,0.0,Vector3.RIGHT)
		print("PHYSICS ",JSON.stringify({"id":"carry_"+str(launch),"metres":carry,"exit_kmh":158.4,"launch":launch}))
	var bounce := Sim.bounce_velocity(Vector3(0,-8,20),true,2200,0)
	print("PHYSICS ",JSON.stringify({"id":"bounce","horizontal":bounce.z,"vertical":bounce.y}))
	var speed := Sim.ground_speed(20.0,30.0,Sim.DT)
	print("PHYSICS ",JSON.stringify({"id":"roll","speed":speed}))
	var field = preload("res://engine/field_play.gd").new()
	field.reset()
	field.runner_speed = 7.46
	field.configure_tactics(0,[0,-1,-1],[7.46,7.46,7.46],false,-1)
	print("PHYSICS ",JSON.stringify({"id":"run_first","seconds":field.batter_eta(1)-0.22}))
	print("PHYSICS ",JSON.stringify({"id":"run_existing","seconds":field.runner_times[0]-0.08+2.64/7.46}))
	field.positions[1] = Vector3(0,0,20)
	field.defender_arms[1] = 32.0
	field.begin_throw(Vector3(0,0.95,0),1)
	print("PHYSICS ",JSON.stringify({"id":"throw_20","seconds":field.throw_duration}))
	# Controlled stationary interception: prescribed approach at 6 m/s, height 1.5m.
	var catch_time := -1.0
	for frame in range(241):
		var t := frame*Sim.DT
		if field.ordinary_air_catch(1.5,maxf(0.0,10.0-6.0*t),1.0):
			catch_time = t
			break
	print("PHYSICS ",JSON.stringify({"id":"catch_approach","seconds":catch_time}))
	var pad = preload("res://ui/aim_pad.gd").new()
	pad.size = Vector2(400,240)
	pad.set_pitching(true)
	pad.update_aim(pad.grid_rect().position+pad.grid_rect().size*Vector2(0.75,0.25))
	# Convert the physical cursor back to the pinned Web +/-1.55 range.
	print("PHYSICS ",JSON.stringify({"id":"aim_normalized","x":pad.aim.x/0.3348,"y":(0.94-pad.aim.y)/0.682}))
	pad.free()
	quit(0)


func probe_source_delivery() -> void:
	for id in WebPitch.TYPES:
		for tired in [0.0,0.5,1.0]:
			for lefty in [false,true]:
				var details := {"FAST":{"speed":151.0}}
				var detail := {"speed":143.0,"breakScale":1.18,"spinScale":1.12,"measuredMax":144.0}
				if lefty:
					detail["measuredAverage"] = 143.0
				details[id.to_upper()] = detail
				var profile := {"velocity":151.0,"movement":54.0 if lefty else 96.0,"hand":"L" if lefty else "R","pitches":details,"velocityEvidence":{"fastMax":152.0}}
				var base_ms := 760.0 if lefty else 900.0
				var delivery := WebPitch.delivery_spec(profile,id,tired,0.73,base_ms)
				var ball := Sim.new()
				ball.start_pitch(id.to_upper(),Vector2.ZERO,Sim.RELEASE,1.0,0.0,1.0,lefty,base_ms,delivery)
				print("SOURCE_DELIVERY ",JSON.stringify({"id":"%s:%.1f:%s" % [id,tired,"L" if lefty else "R"],"kmh":ball.pitch_kmh,"rpm":ball.pitch_rpm,"bx":ball.pitch_bend.x,"by":ball.pitch_bend.y,"ms":ball.pitch_duration*1000.0}))
