extends RefCounted
## Atomic, bounded object-free live state. Keep the historical primary
## snapshot and append an optional native checkpoint to it.
const FORMAT := 1
const MAX_BYTES := 1572864
const BALL_KEYS := ["position","velocity","spin","wind","phase","result","flight_time","distance","landed","source_bounces","bounced_wall","exit_kmh","launch_angle","last_plate","crossed_plate","contact_quality","timing_ms","contact_error","pitch_kmh","pitch_name","pitch_origin","pitch_target","pitch_bend","pitch_duration","pitch_rpm","pitch_id","miss_reason","hit_lift","hit_rate","hit_back_rpm","hit_side_rpm","hit_axis","source_point_ground","fair_status","wet_field","pole_home_run"]
const FIELD_KEYS := ["runner_speed","defender_speeds","defender_arms","defender_skill","throwing_error_actor","recovery_active","recovery_count","error_candidate","recovery_actor","error_actor","recovery_until","defender_reach","positions","move_speeds","move_directions","source_running","source_actions","source_action_times","source_pickup_styles","source_throw_style","source_throw_arrivals","source_sound_events","source_runner_running","source_slide_times","source_slide_bases","contact_read_initialized","contact_catchable","explicit_runner_commands","source_live_rules","source_auto_throw","source_gather_left","source_cutoff","source_pending_outcome","source_retired_mask","source_retired_batter","source_deep","source_runner_read_left","source_starts","source_targets","source_landing","source_depth","source_ground_until","source_ground_at","source_ground_index","source_ground_point","source_batter_target","source_batter_next","source_next","source_retry","source_batter_retry","source_touched","source_furthest","source_bag","source_throw_runner","source_run_risk","source_run_skill","source_run_advanced","source_arm_ratings","target","elapsed","possession","holder","throw_pos","throw_time","throw_release","throw_duration","throw_origin","throw_target","safe_bases","cpu_tactics_level","cpu_runner_level","arrival","outcome","runner_progress","extra_advance","pickup_time","alignment","throw_choice","selected_throw","receiver","run_limit","inside_park","queued_throw","relay_force_mask","relay_first_out","directed_relay","chase_slot","chase_elapsed","rundown_slot","rundown_throws","throw_history","out_timeline","tag_out_slot","tag_mask","mixed_relay","batter_home_time","home_crossed_at","manual_running","occupied","runner_times","base_progress","base_targets","base_speeds","outs_before","relay_stage","tag_mode","tag_attempt","tag_start","tag_duration","tag_arrival","tag_progress","returning","self_cover","predicted","intercept_kind","intercept_time","catch_action","catch_actor","special_attempts","field_seed","defender_run_ratings","defender_conditions","source_field_skill","predict_timer"]
const SCENE_KEYS := ["paused_play","pending","elapsed","pitch_pending","active_play","cpu_decided","cpu_will_swing","cpu_will_bunt","cpu_bunt_result","cpu_manager_power_mul","cpu_aim","cpu_swing_progress","batter_aim","planned_plate","did_swing","hit_direction","cpu_power","auto_defense","half_wait","bunt_attempt","manual_run","steal_origin","defense_shift","throw_choice","tag_mode","fielder_offsets","selected_fielder","steal_review_roll","steal_call_roll","steal_cpu_roll","announced_pa","result_wait_left","source_sound_cursor","miss_elapsed","miss_mitt_played","loose_recovery_event","loose_recovery_kind","loose_recovery_elapsed","loose_recovery_target","loose_catcher_start","loose_throw_clock","loose_throw_duration","loose_throw_origin","loose_uncaught_safe","loose_run_pressed","loose_throw_pressed","loose_runner_distance","loose_recovery_manual","aim","pitch_destination","practice_accum","timing_cue_sent","previous_pitch_valid","previous_pitch_point","previous_pitch_projected","swing_left","idle_clock","view_prepared","practice_speed","normal_fast_forward","fast_forward_request","normal_auto_stop_requested","base_snapshot","abs_call","abs_truth","abs_clock","abs_review_result","base_review_origin","base_review_truth","base_review_call","base_review_clock","base_review_save_blocked","visual_clock","follow","follow_ready","live_camera_state","live_camera_landing","live_camera_depth","pitch_path","pitch_path_clock","last_feedback","last_pitch_position","contact_pose_advanced","contact_fx_age","contact_fx_origin","contact_fx_tint","cinematic_left","cinematic_duration","cinematic_origin","cinematic_target","cinematic_fov"]
const Disk = preload("res://engine/disk_store.gd")
const State = preload("res://engine/match_state.gd")

static func safe_value(value: Variant,depth: int=0) -> bool:
	if depth>12:
		return false
	match typeof(value):
		TYPE_NIL,TYPE_BOOL,TYPE_INT,TYPE_FLOAT,TYPE_STRING,TYPE_STRING_NAME,TYPE_VECTOR2,TYPE_VECTOR3,TYPE_VECTOR4,TYPE_VECTOR2I,TYPE_VECTOR3I,TYPE_VECTOR4I,TYPE_QUATERNION,TYPE_TRANSFORM3D,TYPE_COLOR,TYPE_RECT2,TYPE_BASIS,TYPE_AABB,TYPE_PLANE,TYPE_PROJECTION,TYPE_PACKED_BYTE_ARRAY,TYPE_PACKED_INT32_ARRAY,TYPE_PACKED_INT64_ARRAY,TYPE_PACKED_FLOAT32_ARRAY,TYPE_PACKED_FLOAT64_ARRAY,TYPE_PACKED_STRING_ARRAY,TYPE_PACKED_VECTOR2_ARRAY,TYPE_PACKED_VECTOR3_ARRAY,TYPE_PACKED_VECTOR4_ARRAY,TYPE_PACKED_COLOR_ARRAY:
			return true
		TYPE_ARRAY:
			if value.size()>4096:
				return false
			for item in value:
				if not safe_value(item,depth+1):
					return false
			return true
		TYPE_DICTIONARY:
			if value.size()>4096:
				return false
			for key in value:
				if not safe_value(key,depth+1) or not safe_value(value[key],depth+1):
					return false
			return true
	return false

static func values(obj: Object,keys: Array) -> Dictionary:
	var out := {}
	for key in keys:
		var value: Variant = obj.get(key)
		out[key] = value.duplicate(true) if value is Array or value is Dictionary else value
	return out

static func compatible(obj: Object,keys: Array,data: Variant) -> bool:
	if not data is Dictionary or data.size()!=keys.size():
		return false
	for key in keys:
		if not data.has(key) or typeof(data[key])!=typeof(obj.get(key)) or not safe_value(data[key]):
			return false
		if data[key] is Array:
			var original: Array = obj.get(key)
			if original.is_typed():
				for item in data[key]:
					if typeof(item)!=original.get_typed_builtin():
						return false
	return true

static func apply_values(obj: Object,keys: Array,data: Dictionary) -> void:
	for key in keys:
		var value: Variant = data[key]
		if value is Array:
			var target: Array = obj.get(key)
			target = target.duplicate()
			target.assign(value)
			obj.set(key,target)
		else:
			obj.set(key,value.duplicate(true) if value is Dictionary else value)

static func encode(data: Dictionary) -> Dictionary:
	if not safe_value(data):
		return {}
	var raw := var_to_bytes(data)
	if raw.is_empty() or raw.size()>MAX_BYTES:
		return {}
	var encoded := Marshalls.raw_to_base64(raw)
	return {"version":FORMAT,"bytes":encoded,"sha256":encoded.sha256_text()}

static func decode(value: Variant) -> Dictionary:
	if not value is Dictionary or value.get("version")!=FORMAT:
		return {}
	var encoded: Variant = value.get("bytes")
	if not encoded is String or encoded.length()>MAX_BYTES*2 or encoded.sha256_text()!=value.get("sha256"):
		return {}
	var raw := Marshalls.base64_to_raw(encoded)
	if raw.is_empty() or raw.size()>MAX_BYTES:
		return {}
	# bytes_to_var never reconstructs Objects; never use bytes_to_var_with_objects.
	var data: Variant = bytes_to_var(raw)
	return data if data is Dictionary and safe_value(data) else {}

static func read_for(name: String,state: State) -> Dictionary:
	for raw in Disk.candidates(name):
		var probe := State.new()
		if not probe.restore(raw):
			continue
		if probe.snapshot()!=state.snapshot():
			return {}
		return raw.get("live_checkpoint",{}) if raw.get("live_checkpoint",{}) is Dictionary else {}
	return {}
