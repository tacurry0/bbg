extends SceneTree
const FieldCamera = preload("res://visual/field_camera.gd")

func _initialize() -> void:
	call_deferred("run")

func vector(a: Array) -> Vector3:
	return Vector3(float(a[0]),float(a[1]),float(a[2]))

func run() -> void:
	var args := OS.get_cmdline_user_args()
	if args.size()!=1:
		push_error("Missing dynamic camera reference JSON")
		quit(1)
		return
	var cases = JSON.parse_string(FileAccess.get_file_as_string(args[0]))
	if not cases is Array or cases.size()!=10:
		push_error("Incomplete dynamic camera cases")
		quit(1)
		return
	var max_position := 0.0
	var max_target := 0.0
	var max_fov := 0.0
	var total := 0
	for case_data in cases:
		var state: Dictionary = {}
		var case_position := 0.0
		var case_target := 0.0
		var case_fov := 0.0
		for frame in case_data["frames"]:
			var context: Dictionary = frame["context"].duplicate()
			for key in ["landing","runner","destination"]:
				if context.has(key):
					context[key] = vector(context[key])
			state = FieldCamera.advance_live(state,vector(frame["point"]),float(case_data["aspect"]),float(frame["dt"]),context,case_data["park"])
			var expected: Dictionary = frame["expected"]
			var position: Vector3 = state["position"]
			var target: Vector3 = state["target"]
			if not position.is_finite() or not target.is_finite() or not is_finite(float(state["fov"])):
				push_error("Nonfinite camera frame")
				quit(1)
				return
			case_position = maxf(case_position,position.distance_to(vector(expected["position"])))
			case_target = maxf(case_target,target.distance_to(vector(expected["target"])))
			case_fov = maxf(case_fov,absf(float(state["fov"])-float(expected["fov"])))
			total += 1
		max_position = maxf(max_position,case_position)
		max_target = maxf(max_target,case_target)
		max_fov = maxf(max_fov,case_fov)
		print("DYNAMIC_CAMERA_CASE "+JSON.stringify({"id":case_data["id"],"position_m":case_position,"target_m":case_target,"fov_deg":case_fov}))
	print("DYNAMIC_CAMERA_BASELINE "+JSON.stringify({"frames":total,"cases":cases.size(),"max_position_m":max_position,"max_target_m":max_target,"max_fov_deg":max_fov}))
	if total!=1500 or max_position>0.01 or max_target>0.01 or max_fov>0.02:
		push_error("Dynamic camera differs from Web v323")
		quit(1)
		return
	print("NIGHTBALL dynamic camera: PASS")
	quit()
