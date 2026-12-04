extends Node3D
## Original NIGHT PARK: geometry and lighting share the engine's field dimensions.
const INK := Color("#142f42")
const WALL := Color("#1b4c58")
const GRASS := Color("#377647")
const DIRT := Color("#b7784f")
var materials: Dictionary = {}
var board: Label3D
var detail_board: Label3D

func material(color: Color, emission: float = 0.0) -> StandardMaterial3D:
	var key := str(color) + str(emission)
	if materials.has(key):
		return materials[key]
	var m := StandardMaterial3D.new()
	m.albedo_color = color
	m.roughness = 0.86
	if emission > 0.0:
		m.emission_enabled = true
		m.emission = color
		m.emission_energy_multiplier = emission
	materials[key] = m
	return m

func mesh_at(mesh: Mesh, p: Vector3, color: Color, emission: float = 0.0) -> MeshInstance3D:
	var n := MeshInstance3D.new()
	n.mesh = mesh
	n.material_override = material(color, emission)
	add_child(n)
	n.position = p
	return n

func box(p: Vector3, size: Vector3, color: Color, emission: float = 0.0) -> MeshInstance3D:
	var m := BoxMesh.new()
	m.size = size
	return mesh_at(m, p, color, emission)

func disk(p: Vector3, radius: float, height: float, color: Color) -> MeshInstance3D:
	var m := CylinderMesh.new()
	m.top_radius = radius
	m.bottom_radius = radius
	m.height = height
	m.radial_segments = 64
	return mesh_at(m, p, color)

func bar(a: Vector3, b: Vector3, width: float, height: float, color: Color, emission: float = 0.0) -> MeshInstance3D:
	var d := b - a
	var n := box((a + b) / 2.0, Vector3(width, height, d.length()), color, emission)
	n.rotation.y = atan2(d.x, d.z)
	return n

func polar(angle: float, radius: float, y: float) -> Vector3:
	return Vector3(sin(angle) * radius, y, cos(angle) * radius)

func board_label(value: String, p: Vector3, pixel: float, color: Color) -> Label3D:
	var l := Label3D.new()
	l.text = value
	l.font_size = 64
	l.pixel_size = pixel
	l.outline_size = 0
	l.modulate = color
	l.no_depth_test = false
	l.shaded = false
	add_child(l)
	l.position = p
	l.rotation.y = PI
	return l

func make() -> void:
	var world := WorldEnvironment.new()
	world.environment = Environment.new()
	var env := world.environment
	env.background_mode = Environment.BG_SKY
	var sky := Sky.new()
	var sky_mat := ProceduralSkyMaterial.new()
	sky_mat.sky_top_color = Color("#091a38")
	sky_mat.sky_horizon_color = Color("#63879b")
	sky_mat.ground_bottom_color = Color("#162d3a")
	sky_mat.ground_horizon_color = Color("#607b87")
	sky_mat.sun_angle_max = 0.0
	sky.sky_material = sky_mat
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color("#b9d5ed")
	env.ambient_light_energy = 0.32
	env.ambient_light_sky_contribution = 0.0
	env.reflected_light_source = Environment.REFLECTED_SOURCE_DISABLED
	env.tonemap_mode = Environment.TONE_MAPPER_LINEAR
	add_child(world)
	var light := DirectionalLight3D.new()
	add_child(light)
	light.rotation_degrees = Vector3(-62, -34, 0)
	light.light_color = Color("#e3edff")
	light.light_energy = 0.82
	light.shadow_enabled = true
	light.directional_shadow_max_distance = 65
	var fill := DirectionalLight3D.new()
	add_child(fill)
	fill.rotation_degrees = Vector3(-30, 155, 0)
	fill.light_color = Color("#ffe6ca")
	fill.light_energy = 0.19
	# Subtle mowing stripes and a fine procedural blade texture, no external map.
	var turf := box(Vector3(0, -0.20, 52), Vector3(208, 0.38, 160), GRASS)
	var shader := Shader.new()
	shader.code = """shader_type spatial;
	render_mode diffuse_burley, specular_disabled;
	uniform vec4 grass_dark : source_color = vec4(0.15, 0.34, 0.19, 1.0);
	uniform vec4 grass_light : source_color = vec4(0.22, 0.43, 0.24, 1.0);
	varying vec3 world_pos;
	void vertex() { world_pos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
	void fragment() {
		float stripe = step(0.5, fract((world_pos.z + world_pos.x * 0.18) / 12.0));
		float grain = sin(world_pos.x * 43.0) * sin(world_pos.z * 58.0);
		ALBEDO = mix(grass_dark.rgb, grass_light.rgb, stripe) + grain * 0.004;
		ROUGHNESS = 0.94;
	}"""
	var sm := ShaderMaterial.new()
	sm.shader = shader
	sm.set_shader_parameter("grass_dark", Color("#235b35"))
	sm.set_shader_parameter("grass_light", Color("#306d42"))
	turf.material_override = sm
	# Diamond, base cutouts and track use the same scale as the rules.
	var diamond := box(Vector3(0, 0.012, 19.4), Vector3(30.5, 0.025, 30.5), DIRT)
	diamond.rotation.y = PI / 4.0
	var soil := dirt_surface()
	diamond.material_override = soil
	var inner := box(Vector3(0, 0.033, 19.4), Vector3(22.3, 0.014, 22.3), Color("#3e814e"))
	inner.rotation.y = PI / 4.0
	disk(Vector3(0, 0.04, 0), 3.3, 0.045, DIRT).material_override = soil
	disk(Vector3(0, 0.09, 18.44), 2.75, 0.16, DIRT).material_override = soil
	box(Vector3(0, 0.184, 18.44), Vector3(0.61, 0.03, 0.15), Color("#fff5df"))
	for p in [Vector3(-19.4, 0.10, 19.4), Vector3(0, 0.10, 38.8), Vector3(19.4, 0.10, 19.4)]:
		var bag := box(p, Vector3(0.42, 0.13, 0.42), Color("#fff8e7"))
		bag.rotation.y = PI / 4.0
	box(Vector3(0, 0.073, 0.0), Vector3(0.43, 0.035, 0.30), Color("#fff8e7"))
	for side in [-1, 1]:
		bar(Vector3(0, 0.061, 0), Vector3(side * 77.78, 0.061, 77.78), 0.095, 0.012, Color("#fff4d5"))
		var x := float(side) * 0.85
		for dx in [-0.41, 0.41]:
			bar(Vector3(x + dx, 0.066, -0.95), Vector3(x + dx, 0.066, 0.95), 0.038, 0.012, Color("#fff4d5"))
		for z in [-0.95, 0.95]:
			bar(Vector3(x - 0.41, 0.066, z), Vector3(x + 0.41, 0.066, z), 0.038, 0.012, Color("#fff4d5"))
	# Outfield padding, warning track, seating decks, roof rim and concourse.
	for i in range(40):
		var a := lerpf(-PI / 4, PI / 4, float(i) / 40.0)
		var b := lerpf(-PI / 4, PI / 4, float(i + 1) / 40.0)
		bar(polar(a, 106.2, 0.012), polar(b, 106.2, 0.012), 7.4, 0.03, Color("#a87c59"))
		bar(polar(a, 110, 1.9), polar(b, 110, 1.9), 0.46, 3.8, WALL if i % 2 == 0 else Color("#204653"))
		bar(polar(a, 110, 3.82), polar(b, 110, 3.82), 0.58, 0.12, Color("#a1e7cf"))
		bar(polar(a, 112.1, 1.55), polar(b, 112.1, 1.55), 3.6, 2.6, INK)
		for row in range(12):
			var rad := 114.0 + float(row) * 1.08
			var y := 2.0 + float(row) * 0.64
			bar(polar(a, rad, y), polar(b, rad, y), 1.15, 0.64, Color("#40546d") if row % 2 == 0 else Color("#344a62"))
		bar(polar(a, 127, 9.7), polar(b, 127, 9.7), 3.8, 1.2, Color("#c5cbd1"))
		bar(polar(a, 129, 13.0), polar(b, 129, 13.0), 0.75, 5.7, INK)
		bar(polar(a, 126.5, 15.7), polar(b, 126.5, 15.7), 7.0, 0.40, Color("#8a9eb1"))
	# Side terraces and dugout roofs fill the previously empty periphery.
	for side in [-1, 1]:
		for i in range(14):
			var z := 7.0 + float(i) * 5.5
			var x := float(side) * (z + 7.5)
			var a := Vector3(x, 1.0, z)
			var b := Vector3(x + float(side) * 5.5, 1.0, z + 5.5)
			bar(a, b, 0.55, 2.0, WALL)
			for row in range(6):
				var shift := float(row) * 1.4
				var off := Vector3(float(side) * shift, 1.2 + float(row) * 0.72, -shift)
				bar(a + off, b + off, 1.3, 0.74, Color("#3d5067"))
		var dugout := box(Vector3(float(side) * 13, 1.6, 5.5), Vector3(12, 0.22, 4.6), INK)
		dugout.rotation.y = float(side) * -0.65
		var pole := box(Vector3(float(side) * 77.8, 9.0, 77.8), Vector3(0.16, 18.0, 0.16), Color("#f4cc55"), 0.20)
		pole.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	for a in [-0.66, -0.25, 0.25, 0.66]:
		var p := polar(a, 130, 0)
		box(p + Vector3.UP * 13, Vector3(0.70, 26, 0.70), Color("#637c91"))
		var bank := box(p + Vector3.UP * 25.5, Vector3(7.8, 3.4, 0.7), INK)
		bank.rotation.y = a
		for j in range(4):
			for k in range(2):
				var lamp := box(p + Vector3((float(j) - 1.5) * 1.65, 24.7 + float(k) * 1.35, -0.55), Vector3(1.36, 1.02, 0.3), Color("#e3f5ff"), 1.0)
				lamp.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	# Instanced crowd silhouettes, not thousands of separate nodes.
	var people := MultiMesh.new()
	people.transform_format = MultiMesh.TRANSFORM_3D
	people.use_colors = true
	var capsule := CapsuleMesh.new()
	capsule.radius = 0.27
	capsule.height = 0.9
	capsule.radial_segments = 6
	capsule.rings = 3
	people.mesh = capsule
	people.instance_count = 12 * 230
	var colors := [Color("#9a9c9b"), Color("#c9c2ac"), Color("#9c3b50"), Color("#3f6594"), Color("#263a4c"), Color("#607c72")]
	var rng := RandomNumberGenerator.new()
	rng.seed = 203
	var count := 0
	for row in range(12):
		for j in range(230):
			var angle := lerpf(-PI / 4, PI / 4, (float(j) + 0.5) / 230.0)
			var p := polar(angle, 114.0 + float(row) * 1.08, 2.9 + float(row) * 0.64)
			var scale_value := rng.randf_range(0.84, 1.12)
			people.set_instance_transform(count, Transform3D(Basis().scaled(Vector3.ONE * scale_value), p))
			people.set_instance_color(count, colors[rng.randi_range(0, colors.size() - 1)])
			count += 1
	var crowd := MultiMeshInstance3D.new()
	crowd.multimesh = people
	var cm := material(Color.WHITE)
	cm = cm.duplicate() as StandardMaterial3D
	cm.vertex_color_use_as_albedo = true
	crowd.material_override = cm
	crowd.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(crowd)
	box(Vector3(0, 14.3, 125.8), Vector3(31, 12.2, 1.4), INK)
	box(Vector3(0, 14.3, 124.95), Vector3(29.7, 10.9, 0.2), Color("#081d2d"), 0.08)
	board_label("NIGHT PARK", Vector3(0, 18.1, 124.7), 0.046, Color("#e5f0ff"))
	board = board_label("PLAY BALL", Vector3(0, 14.5, 124.7), 0.051, Color("#b5f4c8"))
	detail_board = board_label("NIGHTBALL  /  2.0", Vector3(0, 10.8, 124.7), 0.029, Color("#d1b67b"))
	decorate_park()
	batch_boxes()

func dirt_surface() -> ShaderMaterial:
	var shader := Shader.new()
	shader.code = """shader_type spatial;
	render_mode diffuse_burley, specular_disabled;
	uniform vec4 soil_color : source_color = vec4(0.53,0.32,0.18,1.0);
	varying vec3 world_pos;
	void vertex() { world_pos = (MODEL_MATRIX * vec4(VERTEX,1.0)).xyz; }
	void fragment() {
		float fine = sin(world_pos.x * 47.0 + world_pos.z * 13.0) * sin(world_pos.z * 51.0);
		float coarse = sin(world_pos.x * 2.3 + world_pos.z * 4.0) * sin(world_pos.z * 2.0);
		ALBEDO = soil_color.rgb * (1.0 + fine * 0.06 + coarse * 0.025);
		ROUGHNESS = 1.0;
	}"""
	var mat := ShaderMaterial.new()
	mat.shader = shader
	mat.set_shader_parameter("soil_color",Color("#956343"))
	return mat

func update_board(score: String, detail: String = "NIGHTBALL  /  2.0") -> void:
	if is_instance_valid(board):
		board.text = score
		detail_board.text = detail

# Build the architectural details before combining same-material box geometry.
func decorate_park() -> void:
	for i in range(15):
		var a := lerpf(-0.73,0.73,float(i)/14.0)
		var base := polar(a,128.1,0.0)
		box(base + Vector3.UP*7.8,Vector3(0.5,15.6,0.5),Color("#7690a2"))
		var rim := polar(a,126.2,15.35)
		box(rim,Vector3(0.8,0.22,0.8),Color("#e5f6ff"),0.7)
	for a in [-0.61,-0.36,0.36,0.61]:
		var p := polar(a,109.6,2.15)
		var l := board_label("NIGHTBALL",p,0.026,Color("#d9eadb"))
		l.rotation.y = a+PI
	for a in [-PI/4,0.0,PI/4]:
		var p := polar(a,109.55,0.8)
		var l := board_label("110m",p,0.022,Color("#fff6d0"))
		l.rotation.y = a+PI

func batch_boxes() -> void:
	var groups: Dictionary = {}
	for child in get_children():
		if not child is MeshInstance3D:
			continue
		var n := child as MeshInstance3D
		if not n.mesh is BoxMesh or not n.material_override is StandardMaterial3D:
			continue
		var key := "%s:%s:%d:%d" % [n.material_override.get_instance_id(),n.cast_shadow,int(floor(n.position.x/32.0)),int(floor(n.position.z/32.0))]
		if not groups.has(key):
			groups[key] = []
		groups[key].append(n)
	for key in groups:
		var nodes: Array = groups[key]
		if nodes.size() < 4:
			continue
		var first := nodes[0] as MeshInstance3D
		var mesh := BoxMesh.new()
		mesh.size = Vector3.ONE
		var mm := MultiMesh.new()
		mm.transform_format = MultiMesh.TRANSFORM_3D
		mm.mesh = mesh
		mm.instance_count = nodes.size()
		for i in range(nodes.size()):
			var n := nodes[i] as MeshInstance3D
			var dimensions: Vector3 = (n.mesh as BoxMesh).size
			mm.set_instance_transform(i,Transform3D(n.transform.basis.scaled_local(dimensions),n.position))
		var batch := MultiMeshInstance3D.new()
		batch.multimesh = mm
		batch.material_override = first.material_override
		batch.cast_shadow = first.cast_shadow
		add_child(batch)
		for item in nodes:
			item.free()
