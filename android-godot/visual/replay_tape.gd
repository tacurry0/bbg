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
var alternate_angle: bool = false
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
		poses.append({"transform":athlete.transform, "visible":athlete.visible, "mode":athlete.current_pose, "time":athlete.pose_time, "face":athlete.expression,"no":athlete.player_no,"hand":athlete.handedness,"style":athlete.motion_style,"pitch_form":athlete.pitch_form,"bat_form":athlete.bat_form,"from_set":athlete.from_set,"pitch_progress":athlete.pitch_progress,"gait":athlete.gait.duplicate(true)})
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

func capture_review_boundary(ball: Node3D, cam: Camera3D, actors: Array[Node3D]) -> void:
	if not recording:
		return
	var row := snapshot(ball,cam,actors)
	if not frames.is_empty() and is_equal_approx(float(frames.back()["t"]),clock):
		frames[frames.size()-1] = row
	elif frames.size()<CAP:
		frames.append(row)

func ready() -> bool:
	return not recording and frames.size() >= 3

func start(ball: Node3D, cam: Camera3D, actors: Array[Node3D]) -> bool:
	if not ready() or active:
		return false
	restore_frame = snapshot(ball, cam, actors)
	active = true
	playhead = 0
	speed = 0.72
	alternate_angle = false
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
		actor.pitch_form = str(pa.get("pitch_form",actor.pitch_form))
		actor.bat_form = str(pa.get("bat_form",actor.bat_form))
		actor.from_set = bool(pa.get("from_set",actor.from_set))
		actor.gait = pa.get("gait",actor.gait).duplicate(true)
		actor.pitch_progress = lerpf(float(pa.get("pitch_progress",0.0)),float(pb.get("pitch_progress",0.0)),u)
		actor.pose(str(pa["mode"]), lerpf(float(pa["time"]), float(pb["time"]), u) if pa["mode"] == pb["mode"] else float(pa["time"]))
		actor.face(str(pa["face"]))

static func replay_shot(batter_position: Vector3, ball_position: Vector3, recorded: Transform3D, recorded_fov: float, t: float) -> Dictionary:
	var sign_f := 1.0 if batter_position.x>=0.0 else -1.0
	var pos: Vector3
	var focus: Vector3
	var zoom: float
	if recorded.origin.z < -5.0:
		# Dugout side view: the mound and the actual batter are in frame together.
		pos = Vector3(sign_f*8.4,3.6,-3.0)
		focus = Vector3(0,1.25,5.4)
		zoom = 55.0
	else:
		# Elevated view of the recorded hit or throw. No synthetic ball trajectory.
		var depth := clampf(ball_position.z,0.0,130.0)
		var altitude := clampf(15.0+depth*0.09+maxf(0.0,ball_position.y)*0.35,15.0,42.0)
		pos = Vector3(ball_position.x-sign_f*(12.0+depth*0.05),altitude,ball_position.z-15.0-depth*0.07)
		focus = ball_position+Vector3(0,0,1.8)
		zoom = 58.0
	var direction := focus-pos
	if not direction.is_finite() or direction.length_squared()<0.01:
		return {"transform":recorded,"fov":recorded_fov}
	var desired := Transform3D(Basis.looking_at(direction,Vector3.UP),pos)
	var blend := smoothstep(0.0,0.24,t)
	return {"transform":recorded.interpolate_with(desired,blend),"fov":lerpf(recorded_fov,zoom,blend)}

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
	apply_pair(a,b,u,ball,cam,actors)
	if alternate_angle and actors.size()>8:
		var shot := replay_shot(actors[8].position,ball.position,cam.transform,cam.fov,playhead)
		cam.transform = shot["transform"]
		cam.fov = float(shot["fov"])
	return true

func stop(ball: Node3D, cam: Camera3D, actors: Array[Node3D]) -> void:
	if active and not restore_frame.is_empty():
		apply_pair(restore_frame, restore_frame, 0.0, ball, cam, actors)
	active = false
	restore_frame.clear()

# Independent, bounded review excerpt; the live recording remains untouched.
func review_excerpt(seconds: float = 0.8):
	var clip = get_script().new()
	if frames.size()<3:
		return clip
	var end := float(frames.back()["t"])
	var start := maxf(0.0,end-seconds)
	for row in frames:
		if float(row["t"])>=start:
			var frame: Dictionary = row.duplicate(true)
			frame["t"] = float(frame["t"])-start
			clip.frames.append(frame)
	return clip
