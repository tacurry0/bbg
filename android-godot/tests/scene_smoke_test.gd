extends SceneTree
const Sim = preload("res://engine/ball_sim.gd")
const State = preload("res://engine/match_state.gd")
const Gesture = preload("res://ui/field_gesture.gd")
const Settings = preload("res://engine/control_settings.gd")
const Graphics = preload("res://visual/graphics_settings.gd")
const Stadium = preload("res://visual/stadium.gd")
const PlateView = preload("res://visual/plate_view.gd")
const ClassicShapes = preload("res://visual/classic_shapes.gd")
const FieldCamera = preload("res://visual/field_camera.gd")
const ReplayTape = preload("res://visual/replay_tape.gd")
const Crowd = preload("res://visual/crowd.gd")
const JerseyArt = preload("res://visual/jersey_art.gd")
const Rosters = preload("res://engine/rosters.gd")
const Intelligence = preload("res://engine/match_intelligence.gd")
var failed: bool = false

func check(ok: bool, description: String) -> void:
	if not ok:
		failed = true
		push_error(description)

func _initialize() -> void:
	call_deferred("run")

func run() -> void:
	check(ClassicShapes.crown_edge(0.0,true)>0.14 and ClassicShapes.crown_edge(PI,true)<0.0,"helmet face opening and back coverage")
	check(ClassicShapes.crown_point(0.0,0.0,true).y>0.14,"front shell no longer crosses eyes")
	check(ClassicShapes.crown_normal(Vector3(0,.493,0),true).is_equal_approx(Vector3.UP),"smooth helmet outward normals")
	check(ClassicShapes.crown_normal(Vector3(0,.43,0),false).is_equal_approx(Vector3.UP),"smooth cloth cap outward normals")
	check(ClassicShapes.crown_point(0.0,1.0,true).y>.49,"source helmet crown height")
	check(Crowd.seat_angle(34,170)-Crowd.seat_angle(33,170)>0.02,"aisle separates seating sections")
	check(not JerseyArt.word_art("FOX",Color.WHITE,Color.BLACK).is_empty(),"vector uniform lettering renders")
	var sample_cam := Transform3D(Basis.IDENTITY,Vector3(0,3.6,-8.8))
	var shot_alt := ReplayTape.replay_shot(Vector3(1.16,0,0),Vector3(0,1.4,12),sample_cam,49.0,0.7)
	var shot_transform: Transform3D = shot_alt["transform"]
	check(shot_transform.origin.is_finite() and shot_transform.origin.distance_to(sample_cam.origin)>2.0,"alternate replay camera is distinct and finite")
	for point in [Vector3(0,1,0),Vector3(26,8,55),Vector3(-60,34,105)]:
		var shot := FieldCamera.frame(point,0.45,Vector3(-19.4,0,19.4))
		var camera_pos: Vector3 = shot["position"]
		var focus_pos: Vector3 = shot["target"]
		check(camera_pos.is_finite() and focus_pos.is_finite() and camera_pos.y>0 and camera_pos.z<point.z and float(shot["fov"])>=53.0,"bounded broadcast framing")
	for club in range(6):
		check(Rosters.players(club).size() == 16 and Rosters.players(club,true).size() == 14,"30 ported players per club")
		for profile in Rosters.players(club,true):
			check(not Rosters.pitches(profile).is_empty(),"every pitcher has a playable repertoire")
		check(Rosters.defense_order(club,Rosters.DEFAULT_BATTING).size()==8,"eight non-pitcher field roles")
	var real_state := State.new()
	real_state.roster_mode = true
	real_state.batting_order[0][0] = 10
	real_state.pitching_order[1][0] = 4
	var real_copy := State.new()
	check(real_copy.restore(real_state.snapshot()) and real_copy.batter_profile(0,0)["id"] == real_state.batter_profile(0,0)["id"] and real_copy.pitcher_profile(1,0)["id"] == real_state.pitcher_profile(1,0)["id"],"roster and lineup round trip")
	var corrupt := real_state.snapshot()
	corrupt["batting_order"][0][0] = 1
	check(not real_copy.restore(corrupt),"duplicate lineup rejected")
	var velo := Sim.new()
	velo.start_pitch("SLIDER",Vector2(0,1),Sim.RELEASE,1.0,135.0,1.2,true)
	check(is_equal_approx(velo.pitch_kmh,135.0) and velo.spin.y < 0.0,"individual velocity and left spin")
	check(Rosters.contact_scale({"contact":90})>Rosters.contact_scale({"contact":40}) and Rosters.run_speed({"run":90})>Rosters.run_speed({"run":40}),"ratings affect actual abilities")
	var random := RandomNumberGenerator.new()
	random.seed = 55
	var allowed: Array[String] = ["CURVE"]
	for i in range(10):
		check(Intelligence.cpu_pitch(random,0,2,1,0.0,"",allowed)["kind"]=="CURVE","CPU respects repertoire")
	var club_state := State.new()
	club_state.clubs = [4,2]
	var restored := State.new()
	check(restored.restore(club_state.snapshot()) and restored.clubs == [4,2],"club selection survives save")
	var invalid := club_state.snapshot()
	invalid["clubs"] = [2,2]
	check(not restored.restore(invalid),"duplicate clubs rejected")
	invalid.erase("clubs")
	check(restored.restore(invalid) and restored.clubs == [1,0] and not restored.roster_mode,"legacy club defaults")
	Graphics.override_options = {"park":0,"quality":0,"lighting":0,"fps":60}
	for park in [1,2]:
		var venue := Stadium.new()
		root.add_child(venue)
		venue.make({"park":park,"quality":0,"lighting":0,"fps":60})
		check(is_instance_valid(venue.venue_model) and venue.crowd_count>0 and venue.crowd_count<=1400,"ported venue + low quality crowd")
		venue.free()
	var g := Gesture.new()
	check(g.begin(1) and not g.begin(2), "one finger owns direct aim")
	check(not g.release(2, true) and g.owns(1), "second finger cannot fire")
	g.cancel()
	check(not g.release(1, true), "cancelled pointer cannot fire")
	check(g.begin(1) and g.release(1, true) and not g.release(1, true), "one action per release")
	var opts := {"left_handed":false, "shift":64.0, "lift":80.0}
	check(Settings.adjusted(Vector2(200, 400), 390, opts, true) == Vector2(136, 320), "classic right thumb offset")
	opts["left_handed"] = true
	check(Settings.adjusted(Vector2(200, 400), 390, opts, true) == Vector2(264, 320), "classic left thumb offset")
	check(Settings.adjusted(Vector2(200, 400), 390, opts, false) == Vector2(200, 400), "mouse has no offset")
	for path in ["res://scenes/menu.tscn", "res://scenes/practice.tscn", "res://scenes/match.tscn", "res://scenes/lab.tscn"]:
		var resource: Resource = load(path)
		check(resource is PackedScene, "scene loads: " + path)
		if not resource is PackedScene:
			continue
		var packed := resource as PackedScene
		var scene = packed.instantiate()
		root.add_child(scene)
		await process_frame
		await physics_frame
		if path.ends_with("practice.tscn"):
			check(is_instance_valid(scene.ball) and scene.fielders.size() == 8, "practice field ready")
			if failed:
				scene.free()
				quit(1)
				return
			scene.control_options["auto_pitch"] = false
			scene.control_options["release_action"] = true
			check(not scene.bottom_panel.visible, "optional pad hidden by default")
			scene.toggle_pad(true)
			check(scene.bottom_panel.visible, "pad can be restored")
			scene.toggle_pad(false)
			check(scene.camera.position.is_equal_approx(preload("res://visual/plate_view.gd").CAMERA_POSITION), "classic camera location")
			scene.start()
			check(scene.pending, "practice starts")
			scene.release_pitch()
			check(scene.sim.phase == "pitch", "practice pitch released")
			check(scene.sim.position.distance_to(scene.pitcher.release_point()) < 0.001, "pitch uses visual hand release")
			check(is_instance_valid(scene.batter_model.bat_root) and scene.batter_model.jersey.size() > 0,"ported uniform and chibi bat")
			check(scene.batter_model.jersey_material.albedo_texture != null and not scene.batter_model.number.visible,"jersey number is painted into UV texture")
			check(scene.batter_model.hands[0].position.distance_to(scene.batter_model.hands[1].position) < 0.25, "two-handed grip")
			check(scene.batter_model.head.position.y > 1.45, "chibi head proportions")
			check(scene.batter_model.elbows.size()==2 and scene.batter_model.knees.size()==2,"rounded connected joints")
			check(is_instance_valid(scene.batter_model.helmet_shell) and is_instance_valid(scene.batter_model.visor_mesh), "classic headgear")
			check(is_instance_valid(scene.batter_model.smile) and is_instance_valid(scene.batter_model.contact_shadow), "face and contact shadow")
			check(scene.fielders[1].visual_quality==0 and is_equal_approx(scene.get_viewport().scaling_3d_scale,0.80),"economy quality scales 3D and uses distant meshes")
			scene.highlight.present("INTRO","TEST","TEST",Color.WHITE,1.0)
			check(scene.highlight.visible and scene.highlight.mouse_filter==Control.MOUSE_FILTER_IGNORE and not scene.highlight in scene.block_controls,"highlight card is not an input blocker")
			scene.highlight.dismiss()
			scene.pitcher.pose("windup",1.0)
			var release: Vector3 = scene.pitcher.release_point()
			scene.pitcher.pose("throw",0.0)
			check(release.distance_to(scene.pitcher.release_point()) < 0.001,"continuous windup to release")
			scene.pitcher.pose("throw",2.0)
			var settled: Vector3 = scene.pitcher.release_point()
			scene.pitcher.pose("ready",0.0)
			check(settled.distance_to(scene.pitcher.release_point())<0.001,"pitch recovery returns exactly to ready")
			scene.batter_model.pose("swing",1.0)
			var follow_grip: Vector3 = scene.batter_model.bat_root.position
			scene.batter_model.pose("swing",2.0)
			var recovery_grip: Vector3 = scene.batter_model.bat_root.position
			check(follow_grip.distance_to(recovery_grip)>0.1 and recovery_grip.distance_to(Vector3(-.29,.69,.37))<.001,"swing follows through and recovers")
			check(scene.batter_model.hands[0].position.distance_to(scene.batter_model.hands[1].position)<.25,"two-handed grip through recovery")
			scene.batter_model.pose("ready",0.0)
			# Drive a full contact and result through actual scene callbacks.
			scene.set_physics_process(false)
			for i in range(220):
				if scene.sim.phase != "pitch":
					break
				if scene.sim.position.z <= 0.22:
					var world_target := Vector2(scene.sim.position.x,scene.sim.position.y)
					var screen_target: Vector2 = scene.camera.unproject_position(PlateView.point(world_target))
					scene.field_move(screen_target,false)
					check(scene.aim.distance_to(world_target)<0.004,"classic enlarged projection round trip")
					check(scene.gesture.begin(3), "start direct batting gesture")
					check(scene.field_release(3, screen_target, false), "release drives real swing")
					check(not scene.field_release(3, screen_target, false), "duplicate release ignored")
					break
				scene._physics_process(Sim.DT)
			check(scene.contacts == 1 and scene.sim.exit_kmh > 100, "real swing callback makes contact")
			for i in range(2000):
				scene._physics_process(Sim.DT)
				if scene.sim.phase == "done":
					break
			check(scene.sim.phase == "done" and scene.replay.ready(), "result and replay ready")
			var before: Vector3 = scene.ball.position
			var contacts: int = scene.contacts
			scene.toggle_replay()
			check(scene.replay.active and scene.pitch_button.disabled, "replay locks gameplay")
			check(scene.angle_button.visible and not scene.replay.alternate_angle,"original replay camera default")
			scene.cycle_replay_angle()
			check(scene.replay.alternate_angle,"alternate replay angle toggles")
			for i in range(3000):
				scene._physics_process(Sim.DT)
				if not scene.replay.active:
					break
			check(not scene.replay.active and not scene.angle_button.visible and scene.ball.position.is_equal_approx(before) and scene.contacts == contacts,"alternate replay restores game view without duplicate result")
		elif path.ends_with("match.tscn"):
			check(is_instance_valid(scene.hud) and scene.field.positions.size() == 9, "match scene ready with nine defensive actors")
			if failed:
				scene.free()
				quit(1)
				return
			check(scene.state.inning >= 1, "match rules connected")
			check(is_instance_valid(scene.bunt_button) and is_instance_valid(scene.throw_button) and is_instance_valid(scene.advance_button),"tactical native controls")
			scene.set_physics_process(false)
			scene.state = State.new(3,3)
			scene.control_options["auto_pitch"] = false
			scene.control_options["release_action"] = true
			scene.reset_field()
			scene.refresh()
			scene.rng.seed = 441
			# Take a pitch and ensure exactly one result is committed.
			scene.start()
			scene.release_pitch()
			# A taken pitch can pause at the ABS decision; accept the actual call
			# through its scene callback rather than bypassing or timing out the review.
			for i in range(1200):
				scene._physics_process(Sim.DT)
				if not scene.abs_call.is_empty():
					scene.accept_abs_call()
				if not scene.pitch_pending:
					break
			check(scene.abs_call.is_empty() and scene.state.pending_review.is_empty(),"first pitch review resolved before next gesture")
			check(scene.state.pitches == 1 and not scene.pitch_pending, "match commits one pitch")
			check(scene.state.pitch_log.size() == 1, "one actual pitch recorded")
			check(scene.atbat_chart.rows.size() == (1 if scene.state.last_event in ["BALL","STRIKE","FOUL"] else 0),"at-bat chart uses committed current appearance only")
			var saved: Dictionary = scene.state.snapshot()
			scene.toggle_replay()
			for i in range(600):
				scene._physics_process(Sim.DT)
				if not scene.replay.active:
					break
			check(scene.state.snapshot() == saved, "match replay does not mutate state")
			for i in range(3):
				scene.state.apply("OUT")
			scene.reset_field()
			scene.refresh()
			# The preceding committed pitch retains Web v323's 720ms result
			# presentation before another user action is accepted.
			for i in range(100):
				if scene.result_wait_left<=0.0:
					break
				scene._physics_process(Sim.DT)
			check(scene.result_wait_left<=0.0,"Web result presentation completes before the next pitch")
			check(not scene.aim_pad.pitching and not scene.catcher.visible,"unobstructed catcher-side pitching view")
			var bounds := root.get_visible_rect().size
			var actor = scene.batter_model
			for edge in [-0.48,0.48]:
				var point: Vector2 = scene.camera.unproject_position(actor.head.global_position+Vector3(float(edge)*actor.scale.x,0,0))
				check(point.x>0.0 and point.x<bounds.x,"batter head inside viewport")
			check(scene.pitch_grid.visible and scene.pitch_keys.size()==Sim.PITCHES.size(),"all registered pitch wheel keys")
			var visible_pitch_ids: Array[String] = []
			for pitch_index in range(scene.pitch_keys.size()):
				if scene.pitch_keys[pitch_index].visible:
					visible_pitch_ids.append(scene.pitch_grid.ids[pitch_index])
			check(visible_pitch_ids.size()==scene.current_repertoire.size(),"visible repertoire count")
			for pitch_id in scene.current_repertoire:
				check(pitch_id in visible_pitch_ids,"active pitch available "+pitch_id)
			var target := Vector2(0.12,0.92)
			var screen_target: Vector2 = scene.camera.unproject_position(PlateView.point(target))
			scene.field_move(screen_target,false)
			check(scene.aim.distance_to(target)<0.004,"defense cursor uses same classic plate mapping")
			var width: float = absf(scene.camera.unproject_position(PlateView.point(Vector2(0.216,0.94))).x-scene.camera.unproject_position(PlateView.point(Vector2(-0.216,0.94))).x)
			check(width>100.0,"classic zone expanded in native viewport")
			check(is_instance_valid(scene.pitcher_card) and is_instance_valid(scene.batter_card),"native player cards")
			check(scene.gesture.begin(7), "capture pitching finger")
			scene.field_release(7, screen_target, false, true)
			check(not scene.pitch_pending, "cancelled touch does not pitch")
			check(scene.gesture.begin(8), "capture fresh pitching finger")
			scene.toggle_pause()
			scene.field_release(8, screen_target, false)
			check(not scene.pitch_pending, "pause invalidates touch")
			scene.toggle_pause()
			scene.gesture.begin(9)
			scene.field_release(9, screen_target, false)
			check(scene.pitch_pending and scene.pending, "release directly starts pitch")
			check(not scene.field_release(9, screen_target, false), "duplicate pitch ignored")
			scene.state = State.new(3,3)
			scene.state.roster_mode = true
			scene.state.pitching_order[1] = [1,0,2]
			scene.pending = false
			scene.pitch_pending = false
			scene.sim.phase = "idle"
			scene.reset_field()
			scene.refresh()
			check(scene.active_pitcher["name"] == "德保拉" and scene.pitcher.handedness == "L","real left-handed pitcher")
			check(scene.batter_model.handedness == "L" and scene.batter_model.position.x > 0.0,"Web v323 left-handed batter occupies the positive-X box")
			scene.pitcher.pose("windup",1.0)
			var left_release: Vector3 = scene.pitcher.release_point()
			scene.pitcher.pose("throw",0.0)
			check(left_release.distance_to(scene.pitcher.release_point()) < 0.001,"left delivery continuity")
			check(scene.current_repertoire == Rosters.pitches(scene.active_pitcher),"active repertoire reflects player")
			scene.field.runner_progress = 0.10
			scene.update_runners(Sim.DT)
			check(scene.runner_model.visible and not scene.batter_model.visible,"one visible batter/runner after departure")
			scene.reset_field()
			check(not scene.runner_model.visible and scene.batter_model.visible,"next batter restored at plate")
			scene.state = State.new(3,3)
			for i in range(3):
				scene.state.apply("OUT")
			scene.half_wait = true
			scene.refresh()
			check(scene.break_panel.visible and not scene.atbat_chart.visible and scene.inning_board.cells[1][1]=="0","native inning break and live score")
			var break_state: Dictionary = scene.state.snapshot()
			scene.on_board_action()
			check(not scene.half_wait and not scene.break_panel.visible and scene.state.snapshot()==break_state,"break continues without committing a pitch")
			scene.state = State.new(3,3)
			scene.state.apply("SINGLE")
			scene.sim.phase = "idle"
			scene.pending = false
			scene.pitch_pending = false
			scene.active_play = false
			scene.reset_field()
			scene.refresh()
			scene.cycle_steal()
			check(scene.steal_origin==0,"eligible second-base steal queued")
			scene.cycle_run_mode()
			scene.start()
			check(scene.field.manual_running and scene.field.run_limit==1,"manual running applied to next live play")
			scene.release_pitch()
			scene.bunt_button.set_pressed_no_signal(true)
			scene.sim.position = Vector3(0,0.94,0.18)
			scene.attempt_swing(Vector2(0,0.94),false)
			check(scene.bunt_attempt and scene.active_play and scene.steal_origin==-1 and scene.sim.exit_kmh<60.0,"bunt uses real swing callback and cancels queued steal")
			scene.change_run_limit(1)
			check(scene.field.run_limit==2,"live advance button changes runner target")
			scene.change_run_limit(-1)
			check(scene.field.run_limit==1,"live stop button lowers target")
			scene.field.runner_progress = 1.25
			scene.field.run_limit = 2
			scene.return_runner()
			check(scene.field.returning and scene.field.run_limit==1,"native return action targets last base")
			scene.active_play = false
			scene.pitch_pending = false
			scene.pending = false
			scene.sim.phase = "idle"
			var detail_snapshot: Dictionary = scene.state.snapshot()
			scene.open_player_detail(false)
			check(scene.detail_panel.visible and scene.detail_panel.body.get_child_count()>5 and not scene.field_aim_allowed(),"player details lock direct field input")
			scene.detail_panel.close_button.pressed.emit()
			check(not scene.detail_panel.visible and scene.state.snapshot()==detail_snapshot,"closing profile preserves match")
			scene.state = State.new(3,3)
			scene.state.roster_mode = true
			scene.state.apply("SINGLE")
			scene.reset_field()
			scene.refresh()
			scene.open_bench()
			check(scene.clubhouse.visible and not scene.field_aim_allowed() and scene.clubhouse.choice_player.item_count==7,"bench exposes seven unused players and blocks field input")
			scene.commit_substitution(0,9,"PR")
			check(not scene.clubhouse.visible and scene.state.batter_id(0,0)==9 and scene.state.bases[0]==0 and scene.state.player_stats(0,0,false)["h"]==1,"pinch runner switches identity without moving base or stealing hit")
			scene.state.finished = true
			scene.refresh()
			var final_snapshot: Dictionary = scene.state.snapshot()
			scene.on_board_action()
			check(scene.clubhouse.visible and scene.clubhouse.mode=="RESULT","final result opens")
			scene.clubhouse.select_result_tab(1)
			check(scene.clubhouse.body.get_child_count()>12,"final result includes individual stats")
			scene.clubhouse.switch_side(1)
			check(scene.state.snapshot()==final_snapshot,"result tab is read only")
			scene.clubhouse.close_button.pressed.emit()
		elif path.ends_with("lab.tscn"):
			var lab_ready: bool = is_instance_valid(scene.side_select) and is_instance_valid(scene.kind_select) and is_instance_valid(scene.content) and is_instance_valid(scene.game_select) and is_instance_valid(scene.count_select) and is_instance_valid(scene.player_select)
			check(lab_ready,"LAB initializes all controls")
			if lab_ready:
				check(scene.content.get_child_count()>0,"LAB renders saved data")
				check(scene.game_select.item_count>=1 and scene.count_select.item_count==4 and scene.player_select.item_count>=1,"LAB game/count/player selectors")
				check(scene.kind_select.item_count==Sim.PITCHES.size()+1,"LAB all pitch filters")
				for pitch_index in range(1,scene.kind_select.item_count):
					var pitch_id: String = str(scene.kind_select.get_item_metadata(pitch_index))
					check(Sim.PITCHES.has(pitch_id) and scene.NAMES.has(pitch_id),"LAB pitch name "+pitch_id)
					scene.kind_select.select(pitch_index)
					scene.kind_select.item_selected.emit(pitch_index)
					check(scene.content.get_child_count()>0,"LAB filter renders "+pitch_id)
		else:
			check(is_instance_valid(scene.length) and is_instance_valid(scene.difficulty), "menu ready")
			check(scene.difficulty.item_count==6 and scene.difficulty.get_item_id(1)==5 and scene.difficulty.get_selected_id() in [0,1,2,3,4,5],"six CPU choices retain legacy save IDs")
			check(is_instance_valid(scene.cpu_detail_panel) and scene.cpu_detail_panel.get_child_count()>=8,"four inline CPU adjustment controls")
			check(scene.setup_page.find_child("SetupSaveSlot",true,false)==null,"obsolete save slot selector removed")
			check(is_instance_valid(scene.home_scroll) and scene.hero_art.texture != null,"scrollable native home with original key art")
			scene.sync_roster_draft()
			check(scene.draft_batting[0].size()==9 and scene.draft_pitching[1].size()==3,"pregame order ready")
		root.remove_child(scene)
		scene.free()
	print("NIGHTBALL scene smoke: ", "FAIL" if failed else "PASS")
	quit(1 if failed else 0)
