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
