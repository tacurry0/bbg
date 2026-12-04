extends RefCounted
## A bounded render-only record, never calls baseball rule or physics logic.
const Athlete = preload("res://visual/athlete.gd")
const SAMPLE: float = 1.0 / 30.0
const CAP: int = 720
var frames: Array[Dictionary] = []
var recording: bool = false
var active: bool = false
var clock: float = 0.0
var sample_clock: float = 0.0
var playhead: float = 0.0
var speed: float = 0.72
var restore_frame: Dictionary = {}

func begin() -> void:
	frames.clear()
	recording = true
	active = false
	clock = 0
	sample_clock = 0

func snapshot(ball: Node3D, cam: Camera3D, actors: Array[Node3D]) -> Dictionary:
	var poses: Array[Dictionary] = []
	for a in actors:
		var athlete := a as Athlete
		poses.append({"transform":athlete.transform, "visible":athlete.visible, "mode":athlete.current_pose, "time":athlete.pose_time, "face":athlete.expression,"no":athlete.player_no,"hand":athlete.handedness,"style":athlete.motion_style})
	return {"t":clock, "ball":ball.transform, "cam":cam.transform, "fov":cam.fov, "actors":poses}

func capture(dt: float, ball: Node3D, cam: Camera3D, actors: Array[Node3D], final_frame: bool = false) -> void:
	if not recording:
		return
	clock += dt
	sample_clock += dt
	if frames.is_empty() or sample_clock >= SAMPLE or final_frame:
		if frames.size() < CAP:
			frames.append(snapshot(ball, cam, actors))
		sample_clock = fmod(sample_clock, SAMPLE)
	if final_frame:
		recording = false

func ready() -> bool:
	return not recording and frames.size() >= 3

func start(ball: Node3D, cam: Camera3D, actors: Array[Node3D]) -> bool:
	if not ready() or active:
		return false
	restore_frame = snapshot(ball, cam, actors)
	active = true
	playhead = 0
	speed = 0.72
	return true

func apply_pair(a: Dictionary, b: Dictionary, u: float, ball: Node3D, cam: Camera3D, actors: Array[Node3D]) -> void:
	var ba: Transform3D = a["ball"]
	var bb: Transform3D = b["ball"]
	ball.transform = ba.interpolate_with(bb, u)
	var ca: Transform3D = a["cam"]
	var cb: Transform3D = b["cam"]
	cam.transform = ca.interpolate_with(cb, u)
	cam.fov = lerpf(float(a["fov"]), float(b["fov"]), u)
	for i in range(mini(actors.size(), a["actors"].size())):
		var actor := actors[i] as Athlete
		var pa: Dictionary = a["actors"][i]
		var pb: Dictionary = b["actors"][i]
		var ta: Transform3D = pa["transform"]
		var tb: Transform3D = pb["transform"]
		actor.transform = ta.interpolate_with(tb, u)
		actor.visible = bool(pa["visible"])
		actor.set_player_identity(int(pa.get("no",actor.player_no)),str(pa.get("hand",actor.handedness)),int(pa.get("style",actor.motion_style)))
		actor.pose(str(pa["mode"]), lerpf(float(pa["time"]), float(pb["time"]), u) if pa["mode"] == pb["mode"] else float(pa["time"]))
		actor.face(str(pa["face"]))

func tick(dt: float, ball: Node3D, cam: Camera3D, actors: Array[Node3D]) -> bool:
	if not active:
		return false
	playhead += dt * clampf(speed,0.5,1.0)
	if playhead >= float(frames.back()["t"]):
		stop(ball, cam, actors)
		return false
	var low := 0
	var high := frames.size() - 1
	while high - low > 1:
		var mid := (low + high) >> 1
		if float(frames[mid]["t"]) <= playhead:
			low = mid
		else:
			high = mid
	var a: Dictionary = frames[low]
	var b: Dictionary = frames[high]
	var u := clampf((playhead - float(a["t"])) / maxf(0.0001, float(b["t"]) - float(a["t"])), 0, 1)
	apply_pair(a, b, u, ball, cam, actors)
	return true

func stop(ball: Node3D, cam: Camera3D, actors: Array[Node3D]) -> void:
	if active and not restore_frame.is_empty():
		apply_pair(restore_frame, restore_frame, 0.0, ball, cam, actors)
	active = false
	restore_frame.clear()
