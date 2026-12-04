extends SceneTree
const Graphics = preload("res://visual/graphics_settings.gd")
const Sim = preload("res://engine/ball_sim.gd")
var failed := false

func _initialize() -> void:
	call_deferred("run")

func check(ok: bool,message: String) -> void:
	if not ok:
		failed = true
		push_error(message)

func run() -> void:
	Graphics.override_options = {"park":0,"quality":0,"fps":60}
	check(is_equal_approx(Graphics.batting_rate(Graphics.read()),.45),"legacy settings default to accessible batting speed")
	var menu = load("res://scenes/menu.tscn").instantiate()
	root.add_child(menu)
	for dimensions in [Vector2i(720,1280),Vector2i(720,1600)]:
		root.size = dimensions
		await process_frame
		menu.open_graphics_settings()
		await process_frame
		await process_frame
		var rect: Rect2 = menu.graphics_dialog.get_global_rect()
		check(menu.graphics_save_button.is_visible_in_tree() and rect.encloses(menu.graphics_save_button.get_global_rect()),"save remains within screen")
		check(rect.encloses(menu.graphics_cancel_button.get_global_rect()),"back remains within screen")
		check(rect.encloses(menu.graphics_close_button.get_global_rect()),"close remains within screen")
		check(menu.graphics_scroll.size.y>0,"scroll area has height")
		menu.graphics_data["park"] = 2
		menu.graphics_cancel_button.pressed.emit()
		await process_frame
		check(not is_instance_valid(menu.graphics_dialog),"cancel closes")
		menu.open_graphics_settings()
		await process_frame
		menu.graphics_data["park"] = 2
		menu.graphics_data["batting_speed"] = 1
		menu.graphics_save_button.pressed.emit()
		await process_frame
		check(not is_instance_valid(menu.graphics_dialog),"save closes")
		var cfg := ConfigFile.new()
		check(cfg.load(Graphics.PATH)==OK and int(cfg.get_value("graphics","park",-1))==2 and int(cfg.get_value("graphics","batting_speed",-1))==1,"settings persisted")
		menu.open_graphics_settings()
		await process_frame
		check(menu.handle_graphics_back() and not is_instance_valid(menu.graphics_dialog),"Android back closes overlay")
		await process_frame
	menu.free()
	Graphics.override_options = {"park":0,"quality":0,"fps":60,"batting_speed":0}
	var practice = load("res://scenes/practice.tscn").instantiate()
	root.add_child(practice)
	practice.set_physics_process(false)
	practice.begin_delivery("FAST",Vector2(.14,1.10))
	var reference := Sim.new()
	reference.start_pitch("FAST",Vector2(.14,1.10),practice.sim.position)
	var initial_z: float = practice.sim.position.z
	for i in range(120):
		practice.step_pitch_for_player(1.0/120.0)
		if i==59:
			check(practice.sim.phase=="pitch" and practice.sim.position.z>0.0 and practice.sim.position.z<initial_z,"human pitch remains in flight after half second")
	check(absf(practice.pitch_destination.x-.14)<.03 and absf(practice.pitch_destination.y-1.10)<.03,"actual course prediction")
	check(is_equal_approx(practice.sim.pitch_kmh,148.0),"recorded physical velocity unchanged")
	practice.free()
	var assisted := Sim.new()
	assisted.start_pitch("FAST",Vector2(0,1))
	assisted.position = Vector3(0,1,1.7)
	check(assisted.swing(Vector2(0,1),false,1.0,1.0,2.0),"assisted timing accepts visible near-plate pitch")
	var normal := Sim.new()
	normal.start_pitch("FAST",Vector2(0,1))
	normal.position = Vector3(0,1,1.7)
	check(not normal.swing(Vector2(0,1)),"default CPU/normal timing unchanged")
	Graphics.override_options.clear()
	print("NIGHTBALL playability hotfix: ","FAIL" if failed else "PASS")
	quit(1 if failed else 0)
