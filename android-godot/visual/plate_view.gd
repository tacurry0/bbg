extends RefCounted
## Web v323 stadium3d.js: scene.scale.z=-1; camera faces negative Z.
## Godot's local field faces positive Z. Convert the Web-facing presentation
## by rotating the Web world 180 degrees around Y (negate Web world x and z).
## Physical pitch coordinates and saved plate coordinates are NOT rewritten.
const WIDTH_SCALE := 0.68/0.216
const HEIGHT_SCALE := 0.62/0.44
const PHYSICAL_CENTER := 0.94
const VISUAL_CENTER := 1.25
const PLANE_Z := 0.6
const BALL_RADIUS := 0.078
const CAMERA_POSITION := Vector3(-0.18,3.6,-8.8)
const CAMERA_TARGET := Vector3(0,1.05,18.4)
const WebPitch = preload("res://engine/web_pitch_model.gd")
const RELEASE_FORMS := {"overhand":Vector2(0.76,2.10),"threequarter":Vector2(0.96,1.86),"sidearm":Vector2(1.34,1.45),"submarine":Vector2(1.16,0.62)}

static func camera_fov(park_id: String) -> float:
	return 54.0 if park_id=="dome" else 49.0

static func point(p: Vector2) -> Vector3:
	return Vector3(-p.x*WIDTH_SCALE,VISUAL_CENTER+(p.y-PHYSICAL_CENTER)*HEIGHT_SCALE,PLANE_Z)

static func physical(p: Vector3) -> Vector2:
	return Vector2(-p.x/WIDTH_SCALE,PHYSICAL_CENTER+(p.y-VISUAL_CENTER)/HEIGHT_SCALE)

static func release_logical(form: String,lefty: bool) -> Vector2:
	var preset: Vector2 = RELEASE_FORMS.get(form,RELEASE_FORMS["overhand"])
	return Vector2(preset.x*(1.0 if lefty else -1.0)/0.68,(2.10-preset.y)/0.62)

static func pitch_visual(id: String,u: float,target: Vector2,bend: Vector2,form: String,lefty: bool) -> Vector3:
	u = clampf(u,0.0,1.24)
	var logical := WebPitch.point(id,u,target,release_logical(form,lefty),bend)
	return Vector3(-logical.x*0.68,2.10-0.85*u-logical.y*0.62,17.2*(1.0-u)+PLANE_Z)

static func pitch_scale(u: float) -> float:
	return 1.0+0.34*pow(clampf(u,0.0,1.0),2.0)

static func guide_logical(target: Vector2,bend: Vector2,u: float) -> Vector2:
	var t := clampf((u-0.52)/0.48,0.0,1.0)
	return target-bend*(1.0-t*t*(3.0-2.0*t))

static func guide_alpha(u: float) -> float:
	return 0.66*maxf(0.0,minf(1.0,minf(u/0.075,(1.0-u)/0.08)))

# Retained for callers needing a presentation-space point near the plate.
static func pitch_ball(p: Vector3) -> Vector3:
	var target := point(Vector2(p.x,p.y))
	var mix := 1.0-smoothstep(0.0,9.0,maxf(p.z,0.0))
	return p.lerp(Vector3(target.x,target.y,p.z+PLANE_Z),mix)
