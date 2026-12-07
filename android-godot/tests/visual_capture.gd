extends SceneTree
## Run with a real GL context (e.g. xvfb-run), not --headless.
const OUTPUT := "/tmp/nightball-preview"
const State = preload("res://engine/match_state.gd")
const Graphics = preload("res://visual/graphics_settings.gd")
const Athlete = preload("res://visual/athlete.gd")
const ReplayTape = preload("res://visual/replay_tape.gd")
var errors: int = 0
var render_stats: Array = []

func _initialize() -> void:
	call_deferred("run")

func capture(scene_path: String, file_name: String, portrait: bool = false, defense: bool = false, park: int = 0, pose_name: String = "", pose_t: float = 0.0, break_view: bool = false, profile_view: bool = false, clubhouse_view: String = "",quality: int = 1,lighting: int = 0,weather: int = 0,appearance: int = 0,mascot_no: int = -1) -> void:
	Graphics.override_options = {"park":park,"quality":quality,"lighting":lighting,"weather":weather,"mascot":appearance,"fps":60}
	var packed := load(scene_path) as PackedScene
	if packed == null:
		errors += 1
		return
	var scene = packed.instantiate()
	root.add_child(scene)
	if scene_path.ends_with("practice.tscn") or scene_path.ends_with("match.tscn"):
		scene.control_options["auto_pitch"] = false
		if scene_path.ends_with("match.tscn"):
			scene.state = State.new(3,3)
			scene.state.roster_mode = true
			scene.state.pitching_order[1] = [1,0,2]
			if defense:
				for i in range(3):
					scene.state.apply("OUT")
			if scene_path.ends_with("match.tscn"):
				scene.half_wait = break_view
			scene.reset_field()
			scene.refresh()
	for i in range(7):
		await process_frame
		await RenderingServer.frame_post_draw
	if profile_view:
		scene.open_player_detail(false)
		await process_frame
		await RenderingServer.frame_post_draw
	if clubhouse_view in ["bench","bench-tactics","bench-history"]:
		scene.state.apply("SINGLE")
		scene.reset_field()
		scene.refresh()
		scene.open_bench()
		if clubhouse_view=="bench-tactics":
			scene.clubhouse.select_bench_tab(1)
		elif clubhouse_view=="bench-history":
			scene.clubhouse.select_bench_tab(2)
	elif clubhouse_view=="highlight":
		scene.highlight.present("HR","HOME RUN  /  3点","128.2 m  /  打球 154 km/h",Color("#ffe436"),10.0)
		scene.stadium.celebrate(1.0)
	elif clubhouse_view=="replay-angle":
		var shot: Dictionary = ReplayTape.replay_shot(scene.batter_model.position,Vector3(0,1.4,12),scene.camera.transform,scene.camera.fov,0.7)
		scene.camera.transform = shot["transform"]
		scene.camera.fov = shot["fov"]
		scene.set_physics_process(false)
	elif clubhouse_view in ["result","result-bat","result-pitch"]:
		scene.state.apply("HR")
		scene.state.finished = true
		scene.refresh()
		scene.open_result()
		if clubhouse_view=="result-bat":
			scene.clubhouse.select_result_tab(1)
		elif clubhouse_view=="result-pitch":
			scene.clubhouse.select_result_tab(2)
	if not clubhouse_view.is_empty():
		await process_frame
		await RenderingServer.frame_post_draw
	if not pose_name.is_empty():
		scene.set_physics_process(false)
		if pose_name=="slide":
			var runner := scene.runner_model as Athlete
			runner.position = Vector3(-19.4,0,19.4)
			runner.show()
			runner.rotation.y = PI-0.42
			runner.pose("slide",pose_t)
			scene.camera.position = runner.position+Vector3(2.5,1.6,-4.6)
			scene.camera.look_at(runner.position+Vector3(0,0.8,0))
			scene.camera.fov = 34.0
		elif pose_name=="bunt":
			scene.batter_model.pose("bunt",pose_t)
			scene.camera.position = Vector3(3.4,2.0,-4.4)
			scene.batter_model.rotation.y = PI-0.42
			scene.camera.look_at(scene.batter_model.position+Vector3(0,1.55,0))
			scene.camera.fov = 34.0
		elif pose_name == "field_low" or pose_name == "field_high" or pose_name == "field_throw":
			var actor := scene.fielders[1] as Athlete
			actor.pose(pose_name,pose_t)
			actor.rotation.y = PI-0.35
			scene.camera.position = actor.position+Vector3(1.6,1.7,-4.0)
			scene.camera.look_at(actor.position+Vector3(0,1.0,0))
			scene.camera.fov = 34.0
		elif pose_name == "windup" or pose_name == "throw":
			scene.pitcher.pose(pose_name,pose_t)
			scene.camera.position = Vector3(3.2,2.0,14.4)
			scene.camera.look_at(Vector3(0,1.15,18.44))
			scene.camera.fov = 37
		else:
			scene.batter_model.pose(pose_name,pose_t)
			scene.camera.position = Vector3(3.4,2.0,-4.4)
			scene.batter_model.rotation.y = PI-0.42
			scene.camera.look_at(scene.batter_model.position+Vector3(0,1.55,0))
			scene.camera.fov = 34
		for child in scene.get_children():
			if child is CanvasLayer:
				child.hide()
		await process_frame
		await RenderingServer.frame_post_draw
	if portrait:
		scene.set_physics_process(false)
		if mascot_no>=0:
			scene.batter_model.set_number(mascot_no)
			if not scene.batter_model.set_mascot(Graphics.mascot_kind(appearance,mascot_no)):
				errors += 1
				push_error("Missing mascot in preview "+file_name)
		scene.batter_model.rotation.y = PI-.42
		var direction: Vector3 = scene.batter_model.global_transform.basis.z.normalized()
		# Mascots are much wider than the ordinary chibi head. Frame their
		# full silhouette instead of cropping the ears at the screen edges.
		var distance := 10.8 if appearance>0 else 7.6
		scene.camera.position = scene.batter_model.position+direction*distance+Vector3.UP*2.1
		scene.camera.look_at(scene.batter_model.position+Vector3(0,1.7,0))
		scene.camera.fov = 36
		for child in scene.get_children():
			if child is CanvasLayer:
				child.hide()
		await process_frame
		await RenderingServer.frame_post_draw
	var row := {"file":file_name,"quality":quality,"park":park,"lighting":lighting,"weather":weather,"draw_calls":int(Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME)),"objects":int(Performance.get_monitor(Performance.RENDER_TOTAL_OBJECTS_IN_FRAME)),"primitives":int(Performance.get_monitor(Performance.RENDER_TOTAL_PRIMITIVES_IN_FRAME)),"static_memory_bytes":int(Performance.get_monitor(Performance.MEMORY_STATIC))}
	if scene_path.ends_with("practice.tscn") or scene_path.ends_with("match.tscn"):
		if is_instance_valid(scene.stadium.crowd_visual):
			row["crowd_geometry"] = scene.stadium.crowd_visual.geometry_stats()
	render_stats.append(row)
	var img := root.get_texture().get_image()
	if img == null or img.is_empty() or img.save_png(OUTPUT + "/" + file_name) != OK:
		errors += 1
	root.remove_child(scene)
	scene.free()

func run() -> void:
	DirAccess.make_dir_recursive_absolute(OUTPUT)
	root.size = Vector2i(720,1472)
	if OS.get_environment("NIGHTBALL_PREVIEW_SCOPE")=="ui":
		await capture_ui_milestone()
		finish_capture()
		return
	await capture("res://scenes/menu.tscn","menu.png")
	set_meta("club_records_tab",0)
	await capture("res://scenes/club_records.tscn","league.png")
	set_meta("club_records_tab",3)
	await capture("res://scenes/club_records.tscn","database.png")
	set_meta("club_records_tab",4)
	await capture("res://scenes/club_records.tscn","pennant.png")
	await capture("res://scenes/practice.tscn","batting.png")
	await capture("res://scenes/practice.tscn","character.png",true)
	await capture("res://scenes/match.tscn","match.png")
	await capture("res://scenes/match.tscn","pitching.png",false,true)
	await capture("res://scenes/match.tscn","inning-break.png",false,true,0,"",0.0,true)
	await capture("res://scenes/match.tscn","player-detail.png",false,false,0,"",0.0,false,true)
	await capture("res://scenes/match.tscn","bench.png",false,false,0,"",0.0,false,false,"bench")
	await capture("res://scenes/match.tscn","result.png",false,false,0,"",0.0,false,false,"result")
	await capture("res://scenes/match.tscn","home-run-card.png",false,false,0,"",0.0,false,false,"highlight")
	await capture("res://scenes/match.tscn","alternate-replay.png",false,false,0,"",0.0,false,false,"replay-angle")
	await capture("res://scenes/match.tscn","day-high.png",false,false,1,"",0.0,false,false,"",2,1)
	await capture("res://scenes/match.tscn","economy.png",false,true,0,"",0.0,false,false,"",0,0)
	await capture("res://scenes/match.tscn","slide.png",false,false,0,"slide",1.0)
	await capture("res://scenes/match.tscn","dome-pitching.png",false,true,2)
	await capture("res://scenes/match.tscn","dome-batting.png",false,false,2)
	await capture("res://scenes/practice.tscn","intercontinental.png",false,false,1)
	await capture("res://scenes/practice.tscn","dome.png",false,false,2)
	await capture("res://scenes/practice.tscn","windup.png",false,false,0,"windup",0.46)
	await capture("res://scenes/practice.tscn","release.png",false,false,0,"throw",0.0)
	await capture("res://scenes/practice.tscn","swing.png",false,false,0,"swing",0.52)
	await capture("res://scenes/practice.tscn","swing-follow.png",false,false,0,"swing",1.0)
	await capture("res://scenes/practice.tscn","bunt-pose.png",false,false,0,"bunt",0.0)
	await capture("res://scenes/practice.tscn","field-low.png",false,false,0,"field_low",1.0)
	await capture("res://scenes/practice.tscn","field-high.png",false,false,0,"field_high",1.0)
	await capture("res://scenes/practice.tscn","field-throw.png",false,false,0,"field_throw",1.0)
	root.size = Vector2i(720,1600)
	await capture("res://scenes/match.tscn","tall-batting.png")
	await capture("res://scenes/match.tscn","tall-pitching.png",false,true,2)
	root.size = Vector2i(720,1472)
	await capture("res://scenes/match.tscn","stage1-intercontinental-cloudy.png",false,false,1,"",0.0,false,false,"",1,1,1)
	await capture("res://scenes/match.tscn","stage1-intercontinental-rain.png",false,false,1,"",0.0,false,false,"",1,0,2)
	await capture("res://scenes/match.tscn","stage1-tokyo-day.png",false,true,2,"",0.0,false,false,"",2,1,2)
	for appearance in range(1,6):
		await capture("res://scenes/practice.tscn","stage1-mascot-%d.png" % appearance,true,false,1,"",0.0,false,false,"",1,1,0,appearance)
	for no in range(6):
		await capture("res://scenes/practice.tscn","stage1-yosi-%s.png" % Graphics.mascot_kind(5,no),true,false,1,"",0.0,false,false,"",1,1,0,5,no)
	for i in Graphics.ParkCatalog.filtered(5):
		await capture("res://scenes/match.tscn","stage1-park-%s.png" % Graphics.ParkCatalog.id(i),false,false,i,"",0.0,false,false,"",1,1)
	for quality in range(3):
		await capture("res://scenes/match.tscn","stage1-quality-%d-open.png" % quality,false,false,1,"",0.0,false,false,"",quality,1)
		await capture("res://scenes/match.tscn","stage1-quality-%d-dome.png" % quality,false,false,2,"",0.0,false,false,"",quality,0)
	var standard := Graphics.ParkCatalog.index_for_id("standard_park")
	if Graphics.ParkCatalog.available(standard):
		for quality in range(3):
			await capture("res://scenes/match.tscn","standard-park-quality-%d.png" % quality,false,false,standard,"",0.0,false,false,"",quality,quality%2)
	finish_capture()

func capture_ui_milestone() -> void:
	# Actual native match scene at three portrait ratios, with generated
	# stadium assets. No gameplay code or physics is changed for release.
	for dimensions in [Vector2i(640,1136),Vector2i(720,1472),Vector2i(824,1800)]:
		root.size = dimensions
		var suffix := "%dx%d.png" % [dimensions.x,dimensions.y]
		await capture("res://scenes/match.tscn","ui-batting-"+suffix,false,false,1)
		await capture("res://scenes/match.tscn","ui-pitching-"+suffix,false,true,2)
	root.size = Vector2i(720,1472)
	await capture("res://scenes/match.tscn","ui-inning-break.png",false,true,1,"",0.0,true)
	await capture("res://scenes/match.tscn","ui-player-detail.png",false,false,1,"",0.0,false,true)
	for mode in ["bench","bench-tactics","bench-history","result","result-bat","result-pitch"]:
		await capture("res://scenes/match.tscn","ui-"+mode+".png",false,false,1,"",0.0,false,false,mode)
	await capture("res://scenes/practice.tscn","ui-practice.png",false,false,1)

func finish_capture() -> void:
	var stats := FileAccess.open(OUTPUT+"/render-stats.json",FileAccess.WRITE)
	if stats==null:
		errors += 1
	else:
		stats.store_string(JSON.stringify({"renderer":"desktop GL compatibility; not Android FPS","cases":render_stats},"  "))
		stats.close()
	Graphics.override_options.clear()
	print("NIGHTBALL screenshots: ", "PASS" if errors == 0 else "FAIL")
	quit(1 if errors else 0)
