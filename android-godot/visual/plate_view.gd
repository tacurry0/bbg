extends RefCounted
## The Web renderer enlarged the physical strike zone using normalized coordinates.
## A reversible presentation mapping keeps the simulation and saved plate coordinates
## unchanged. All screen aiming and the near-plate pitch visual share this mapping.
const WIDTH_SCALE := 0.68/0.216
const HEIGHT_SCALE := 0.62/0.44
const PHYSICAL_CENTER := 0.94
const VISUAL_CENTER := 1.25
const PLANE_Z := 0.6

static func point(p: Vector2) -> Vector3:
	return Vector3(p.x*WIDTH_SCALE,VISUAL_CENTER+(p.y-PHYSICAL_CENTER)*HEIGHT_SCALE,PLANE_Z)

static func physical(p: Vector3) -> Vector2:
	return Vector2(p.x/WIDTH_SCALE,PHYSICAL_CENTER+(p.y-VISUAL_CENTER)/HEIGHT_SCALE)

static func pitch_ball(p: Vector3) -> Vector3:
	var target := point(Vector2(p.x,p.y))
	var mix := 1.0-smoothstep(0.0,9.0,maxf(p.z,0.0))
	return p.lerp(Vector3(target.x,target.y,p.z+PLANE_Z),mix)
