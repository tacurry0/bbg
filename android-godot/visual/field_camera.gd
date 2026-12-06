extends RefCounted
## Broadcast field shot. No references to hit judgement, input or the save.
static func frame(point: Vector3,aspect: float,destination: Vector3 = Vector3.INF) -> Dictionary:
	var depth := clampf(point.z,0.0,130.0)
	var high := maxf(0.0,point.y)
	var deep := smoothstep(26.0,92.0,depth)
	var aerial := smoothstep(2.0,25.0,high)
	var target := Vector3(point.x,maxf(0.65,high*0.72),point.z)
	var lead := Vector3.ZERO
	if destination.is_finite():
		lead = Vector3(destination.x-point.x,0,destination.z-point.z).limit_length(9.0)*0.42
	target += lead
	var height := 11.8+depth*0.16+high*0.35
	height = clampf(height,12.0,42.0)
	var narrow := clampf(0.49/maxf(0.26,aspect),1.0,1.42)
	var back := (height*0.92+3.0*deep)*narrow
	var position := Vector3(point.x*0.81,height+target.y*0.28,point.z-back)
	var fov := lerpf(53.0,59.0,maxf(deep,aerial))
	return {"position":position,"target":target+Vector3(0,0,1.2),"fov":fov}


# Web v323 stadium3d.js followPlay, in native mirrored X/Z coordinates.
# Rendering state is deliberately separate from ball/runner simulation.
const Park = preload("res://engine/park_physics.gd")

static func bias(center: Vector2,subject: Vector2,weight: float,limit: float) -> Vector2:
	var delta := subject-center
	return center+delta*minf(weight,limit/maxf(0.001,delta.length()))

static func roof_limit(park: Dictionary,p: Vector3,tokyo_mesh: bool) -> float:
	var limit := Park.roof(park,p)-3.5
	if tokyo_mesh and str(park.get("id",""))=="tokyo-dome":
		var d := (p.z-51.0)/112.0
		var r2 := pow(p.x/118.0,2)+d*d
		limit = minf(limit,35.7-3.0*d+24.93*maxf(0.0,1.0-r2)-4.0)
	return limit

static func live_frame(point: Vector3,aspect: float,context: Dictionary,park: Dictionary = {}) -> Dictionary:
	var returning := bool(context.get("returning",false))
	var wall := bool(context.get("wall",false))
	var max_travel := float(context.get("max_travel",0.0))
	var launch := float(context.get("launch",0.0))
	var trajectory := str(context.get("trajectory","ground" if launch<8.0 else ("liner" if launch<=22.0 else "fly")))
	var landing: Vector3 = context.get("landing",Vector3.INF)
	var destination: Vector3 = context.get("destination",Vector3.INF)
	var runner: Vector3 = context.get("runner",Vector3.INF)
	var bag := int(context.get("bag",-1))
	var throwing := destination.is_finite()
	var outfield := Vector2(point.x,point.z).length()>40.0 or max_travel>44.0 or point.y>8.0 or wall or bool(context.get("over_fence",false))
	var center := Vector2(point.x,point.z)
	var span := 0.0
	if throwing:
		var dest := Vector2(destination.x,destination.z)
		span = center.distance_to(dest)
		center = bias(center,dest,0.40 if bag>=0 else (0.16 if outfield else 0.32),20.0 if bag>=0 else (5.0 if outfield else 14.0))
	if runner.is_finite():
		var run_point := Vector2(runner.x,runner.z)
		var d := center.distance_to(run_point)
		center = bias(center,run_point,0.07 if outfield else (0.43 if bool(context.get("selected",false)) else (0.30 if returning else 0.20)),3.0 if outfield else 18.0)
		span = maxf(span,minf(22.0,d) if outfield else d*(1.26 if returning else 1.05))
	if outfield:
		span = minf(35.0,span)
	var portrait := aspect<0.95
	var infield := trajectory=="ground" and max_travel<44.0 and not wall and (not throwing or bag==0)
	var broadcast := str(park.get("id",""))=="tokyo-dome"
	var aim_landing := not returning and trajectory in ["fly","blooper"] and landing.is_finite() and not bool(context.get("foul",false))
	var landing_gap := Vector2(landing.x-point.x,landing.z-point.z).length() if aim_landing else 0.0
	if aim_landing and landing_gap<55.0:
		center = bias(center,Vector2(landing.x,landing.z),0.26,12.0)
	var height := clampf((16.0 if infield else 29.0)+span*(0.57 if portrait else 0.37)+point.y*(0.76 if outfield else 0.20)+(minf(13.0,landing_gap*0.19) if aim_landing else 0.0),15.0 if infield else 28.0,68.0)
	var vz := float(context.get("forward_speed",0.0))
	var lower := -maxf(18.0,float(park.get("foul_width",18.0))) if bool(context.get("loose",false)) else 2.0
	var park_center := float(park.get("center",122.0 if str(park.get("id",""))=="tokyo-dome" and not park.has("radii") else Park.wall(park,0.0)))
	var center_z := center.y+clampf(vz*0.07,-2.0,3.0) if outfield else clampf(center.y+minf(5.0,maxf(0.0,vz)*0.12),lower,park_center+3.0)
	var high_fly := not returning and point.y>5.0 and trajectory in ["fly","blooper"]
	var aerial := (not returning and not infield and point.y>5.0) if broadcast else high_fly
	# The source's positive X is native negative X, including the fixed
	# first-base-side camera offset. Dynamic X biases transform directly.
	var side := 0.0
	if infield:
		side = -8.0
	elif broadcast:
		side = clampf(point.x*0.24,-16.0,16.0) if aerial else clampf(-point.x*0.36,-21.0,21.0)
	elif high_fly:
		side = clampf(point.x*0.16,-12.0,12.0)
	elif throwing:
		side = clampf((point.x-destination.x)*0.10,-9.0,9.0)
	var target := Vector3(center.x,maxf(0.0,point.y*(0.48 if aim_landing else (0.82 if outfield else 0.43))),center_z)
	var pos := Vector3(center.x*0.91+side,height,center_z-height*(0.84 if infield else (0.76 if aerial else 0.63)))
	var tokyo_mesh := bool(context.get("tokyo_mesh",false))
	var squeeze := maxf(0.0,pos.y-roof_limit(park,pos,tokyo_mesh))
	if squeeze>0.0:
		pos.z -= minf(10.0,squeeze*0.65)
		pos.y = minf(pos.y,roof_limit(park,pos,tokyo_mesh))
	var fov := (56.0 if portrait else 47.0)+minf(10.0,squeeze*0.46)+(4.0 if aim_landing else 0.0)
	return {"position":pos,"target":target,"fov":fov,"outfield":outfield,"fit_landing":aim_landing and landing_gap<55.0}

static func camera_coordinates(point: Vector3,position: Vector3,focus: Vector3) -> Vector3:
	var forward := (focus-position).normalized()
	var right := forward.cross(Vector3.UP).normalized()
	var up := right.cross(forward)
	var delta := point-position
	return Vector3(delta.dot(right),delta.dot(up),delta.dot(forward))

static func advance_live(previous: Dictionary,point: Vector3,aspect: float,dt: float,context: Dictionary,park: Dictionary = {}) -> Dictionary:
	var shot := live_frame(point,aspect,context,park)
	var portrait := aspect<0.95
	var start := Vector3(0,25,-17) if str(park.get("id",""))=="sky" else Vector3(0,36,-24)
	var old_position: Vector3 = previous.get("position",start)
	var old_focus: Vector3 = previous.get("target",Vector3(0,0,12))
	var old_fov := float(previous.get("fov",58.0 if portrait else 47.0))
	var outfield := bool(shot["outfield"])
	var tick := clampf(dt,0.0,0.07)
	var desired: Vector3 = shot["position"]
	var focus: Vector3 = shot["target"]
	var pos := old_position.lerp(desired,1.0-exp(-tick*(10.0 if outfield else 6.0)))
	var tokyo_mesh := bool(context.get("tokyo_mesh",false))
	pos.y = minf(pos.y,roof_limit(park,pos,tokyo_mesh))
	focus = old_focus.lerp(focus,1.0-exp(-tick*(17.0 if outfield else 10.0)))
	var wanted_fov := float(shot["fov"])
	var fov := lerpf(old_fov,wanted_fov,1.0-exp(-tick*4.0))
	var ball_world := point+Vector3.UP*0.08
	if bool(shot["fit_landing"]):
		var landing: Vector3 = context["landing"]
		var required := 0.0
		for subject in [ball_world,landing+Vector3.UP*0.12]:
			var q := camera_coordinates(subject,pos,focus)
			if q.z>0.8:
				required = maxf(required,maxf(absf(q.x)/(q.z*aspect*0.80),absf(q.y)/(q.z*0.78)))
		fov = maxf(fov,clampf(rad_to_deg(2.0*atan(required)),wanted_fov,78.0))
	var q := camera_coordinates(ball_world,pos,focus)
	var half_tan := tan(deg_to_rad(fov*0.5))
	if q.z<0.8 or q.z>750.0 or absf(q.x)>q.z*half_tan*aspect*0.78 or absf(q.y)>q.z*half_tan*0.72:
		if ball_world.distance_to(pos)<8.0 or q.z>750.0:
			pos = desired
			pos.y = minf(pos.y,roof_limit(park,pos,tokyo_mesh))
		focus = ball_world
	return {"position":pos,"target":focus,"fov":fov}
