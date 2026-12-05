extends SceneTree
const Sim = preload("res://engine/ball_sim.gd")
func _initialize() -> void:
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
	quit(0)
