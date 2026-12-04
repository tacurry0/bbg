extends SubViewportContainer
const Athlete = preload("res://visual/athlete.gd")
var actor: Athlete
var clock: float = 0.0

func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	custom_minimum_size = Vector2(0, 198)
	stretch = true
	var view := SubViewport.new()
	view.size = Vector2i(480, 240)
	view.own_world_3d = true
	view.transparent_bg = true
	view.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	add_child(view)
	var stage := Node3D.new()
	view.add_child(stage)
	var world := WorldEnvironment.new()
	world.environment = Environment.new()
	world.environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	world.environment.ambient_light_color = Color("#dbe8fd")
	world.environment.ambient_light_energy = 0.95
	stage.add_child(world)
	var key := DirectionalLight3D.new()
	key.light_energy = 1.35
	stage.add_child(key)
	key.rotation_degrees = Vector3(-45, -30, 0)
	var fill := DirectionalLight3D.new()
	fill.light_energy = 0.6
	fill.light_color = Color("#b9d8ff")
	stage.add_child(fill)
	fill.rotation_degrees = Vector3(-32, 150, 0)
	actor = Athlete.new()
	stage.add_child(actor)
	actor.build(Color("#bd3e56"), "batter", 9)
	actor.rotation.y = -0.30
	var camera := Camera3D.new()
	stage.add_child(camera)
	camera.position = Vector3(2.4, 1.75, 4.6)
	camera.look_at(Vector3(0, 1.03, 0))
	camera.fov = 27.5
	camera.current = true

func _process(delta: float) -> void:
	if not is_instance_valid(actor):
		return
	clock += delta
	actor.rotation.y = -0.25 + sin(clock * 0.90) * 0.20
	actor.blink(clock)
