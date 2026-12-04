extends Node3D
## Original NIGHT PARK: geometry and lighting share the engine's field dimensions.
const INK := Color("#142f42")
const WALL := Color("#1b4c58")
const GRASS := Color("#377647")
const DIRT := Color("#b7784f")
const Graphics = preload("res://visual/graphics_settings.gd")
const PARK_OPEN = preload("res://assets/models/intercontinental.glb")
const PARK_DOME = preload("res://assets/models/tokyo-dome.glb")
var graphics: Dictionary = {}
var venue_model: Node3D
var venue_name: String = "NIGHT PARK"
var crowd_count: int = 0
var main_light: DirectionalLight3D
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

func make(options: Dictionary = {}) -> void:
	graphics = Graphics.read() if options.is_empty() else options.duplicate()
	var quality := int(graphics["quality"])
	var park := int(graphics["park"])
	var day: bool = int(graphics["lighting"]) == 1 and park != 2
	venue_name = ["NIGHT PARK","INTERCONTINENTAL","TOKYO DOME STYLE"][park]
	var world := WorldEnvironment.new()
	world.environment = Environment.new()
	var env := world.environment
	env.background_mode = Environment.BG_SKY
	var sky := Sky.new()
	var sky_mat := ProceduralSkyMaterial.new()
	sky_mat.sky_top_color = Color("#438dd4") if day else Color("#122e57")
	sky_mat.sky_horizon_color = Color("#d4e7ef") if day else Color("#6c8da7")
	sky_mat.ground_bottom_color = Color("#162d3a")
	sky_mat.ground_horizon_color = Color("#607b87")
	sky_mat.sun_angle_max = 0.0
	sky.sky_material = sky_mat
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color("#eff4ff") if day else Color("#c6d9ff")
	env.ambient_light_energy = 0.47 if day else 0.52
	env.ambient_light_sky_contribution = 0.0
	env.tonemap_mode = Environment.TONE_MAPPER_LINEAR
	add_child(world)
	var light := DirectionalLight3D.new()
	add_child(light)
	light.rotation_degrees = Vector3(-62, -34, 0)
	light.light_color = Color("#fff1de") if day else Color("#edf3ff")
	light.light_energy = 0.76 if day else 0.59
	light.shadow_blur = 2.2
	light.shadow_enabled = quality > 0
	light.directional_shadow_max_distance = 90 if quality == 2 else 48
	light.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_4_SPLITS if quality == 2 else DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
	main_light = light
	var fill := DirectionalLight3D.new()
	add_child(fill)
	fill.rotation_degrees = Vector3(-30, 155, 0)
	fill.light_color = Color("#ffe6ca")
	fill.light_energy = 0.21 if day else 0.27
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
		float stripe = 0.5+0.5*cos((world_pos.z+world_pos.x*0.12)*0.35);
		float phase_a = world_pos.x*37.1+world_pos.z*19.2;
		float phase_b = world_pos.z*42.5-world_pos.x*7.8;
		float pixel_filter = 1.0-smoothstep(0.35,2.0,max(fwidth(phase_a),fwidth(phase_b)));
		float grain = sin(phase_a)*sin(phase_b)*pixel_filter;
		float fade = 1.0-smoothstep(8.0,36.0,length(VERTEX));
		float mottling = sin(world_pos.x*0.6+world_pos.z*0.27)*sin(world_pos.z*0.9);
		ALBEDO = mix(grass_dark.rgb,grass_light.rgb,stripe)*(1.0+grain*0.012*fade+mottling*0.026);
		ROUGHNESS = 0.94;
	}"""
	var sm := ShaderMaterial.new()
	sm.shader = shader
	sm.set_shader_parameter("grass_dark",Color("#4b7044") if park != 2 else Color("#4c7359"))
	sm.set_shader_parameter("grass_light",Color("#527849") if park != 2 else Color("#537b60"))
	turf.material_override = sm
	# Diamond, base cutouts and track use the same scale as the rules.
	var diamond := box(Vector3(0, 0.012, 19.4), Vector3(30.5, 0.025, 30.5), DIRT)
	diamond.rotation.y = PI / 4.0
	var soil := dirt_surface()
	diamond.material_override = soil
	var inner := box(Vector3(0,0.033,19.4),Vector3(22.3,0.014,22.3),GRASS)
	inner.rotation.y = PI/4.0
	inner.material_override = sm
	disk(Vector3(0,0.024,-0.1),3.65,0.022,DIRT).material_override = soil
	make_mound(soil)
	box(Vector3(0, 0.184, 18.44), Vector3(0.61, 0.03, 0.15), Color("#fff5df"))
	for p in [Vector3(-19.4, 0.10, 19.4), Vector3(0, 0.10, 38.8), Vector3(19.4, 0.10, 19.4)]:
		disk(Vector3(p.x,0.046,p.z),1.7,0.026,DIRT).material_override = soil
		var bag := box(p, Vector3(0.42, 0.13, 0.42), Color("#fff8e7"))
		bag.rotation.y = PI / 4.0
	home_plate()
	for side in [-1, 1]:
		bar(Vector3(0, 0.061, 0), Vector3(side * 77.78, 0.061, 77.78), 0.095, 0.012, Color("#fff4d5"))
		var x := float(side)*1.23
		for dx in [-0.55,0.55]:
			bar(Vector3(x+dx,0.082,-1.45),Vector3(x+dx,0.082,0.85),0.042,0.012,Color("#fff4d5"))
		for z in [-1.45,0.85]:
			bar(Vector3(x-0.55,0.082,z),Vector3(x+0.55,0.082,z),0.042,0.012,Color("#fff4d5"))
	# Outfield padding, warning track, seating decks, roof rim and concourse.
	for i in range(40):
		var a := lerpf(-PI / 4, PI / 4, float(i) / 40.0)
		var b := lerpf(-PI / 4, PI / 4, float(i + 1) / 40.0)
		bar(polar(a, 106.2, 0.012), polar(b, 106.2, 0.012), 7.4, 0.03, Color("#a87c59"))
		bar(polar(a, 110, 1.9), polar(b, 110, 1.9), 0.46, 3.8, WALL if i % 2 == 0 else Color("#204653"))
		bar(polar(a, 110, 3.82), polar(b, 110, 3.82), 0.58, 0.12, Color("#a1e7cf"))
		if quality>0:
			bar(polar(a,110.2,3.55),polar(b,110.2,3.55),0.14,0.065,Color("#7dcbd0"),0.32)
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
		dugout.rotation.y = float(side)*-0.65
		# Recessed bench, padded fascia and rail detail. Same non-colliding stadium layer.
		var bench := box(Vector3(float(side)*13,0.55,5.9),Vector3(10.5,0.20,0.65),Color("#63899b"))
		bench.rotation.y = dugout.rotation.y
		var fascia := box(Vector3(float(side)*13,1.49,4.15),Vector3(11.8,0.25,0.18),Color("#a9cdd4"))
		fascia.rotation.y = dugout.rotation.y
		for j in range(5):
			var local := Vector3(-4.6+2.3*float(j),0.76,-1.75)
			var support := Vector3(float(side)*13,0,5.5)+local.rotated(Vector3.UP,dugout.rotation.y)
			box(support,Vector3(0.10,1.47,0.10),Color("#87a1b1"))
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
	var per_row := int([100,230,320][quality])
	people.instance_count = 12*per_row
	crowd_count = people.instance_count
	var colors := [Color("#9a9c9b"), Color("#c9c2ac"), Color("#9c3b50"), Color("#3f6594"), Color("#263a4c"), Color("#607c72")]
	var rng := RandomNumberGenerator.new()
	rng.seed = 203
	var count := 0
	for row in range(12):
		for j in range(per_row):
			var angle := lerpf(-PI/4,PI/4,(float(j)+0.5)/float(per_row))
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
	board_label(venue_name,Vector3(0,18.1,124.7),0.032,Color("#e5f0ff"))
	# Recessed scoreboard frame and LED trim. Live score labels remain authoritative.
	for x in [-14.45,14.45]:
		box(Vector3(x,14.3,124.65),Vector3(0.14,10.7,0.08),Color("#5c798d"),0.14)
	for y in [16.6,12.0,9.1]:
		box(Vector3(0,y,124.62),Vector3(28.7,0.10,0.08),Color("#4a6373"),0.08)
	board = board_label("PLAY BALL", Vector3(0, 14.5, 124.7), 0.051, Color("#b5f4c8"))
	detail_board = board_label("NIGHTBALL  /  2.0", Vector3(0, 10.8, 124.7), 0.029, Color("#d1b67b"))
	decorate_park()
	if park != 0:
		add_ported_venue(park)
	if park == 2:
		add_dome_roof()
	if quality > 0:
		add_crowd_heads(per_row)
	batch_boxes()

func dirt_surface() -> ShaderMaterial:
	var shader := Shader.new()
	shader.code = """shader_type spatial;
	render_mode diffuse_burley, specular_disabled;
	uniform vec4 soil_color : source_color = vec4(0.53,0.32,0.18,1.0);
	varying vec3 world_pos;
	void vertex() { world_pos = (MODEL_MATRIX * vec4(VERTEX,1.0)).xyz; }
	void fragment() {
		float phase_a = world_pos.x*24.7+world_pos.z*39.1;
		float phase_b = world_pos.z*28.5-world_pos.x*16.4;
		float pixel_filter = 1.0-smoothstep(0.30,1.8,max(fwidth(phase_a),fwidth(phase_b)));
		float fine = sin(phase_a)*sin(phase_b)*pixel_filter;
		float coarse = sin(world_pos.x*1.3+world_pos.z*0.7)*sin(world_pos.z*0.84);
		float fade = 1.0-smoothstep(8.0,32.0,length(VERTEX));
		ALBEDO=soil_color.rgb*(1.0+fine*0.012*fade+coarse*0.028);
		ROUGHNESS = 1.0;
	}"""
	var mat := ShaderMaterial.new()
	mat.shader = shader
	mat.set_shader_parameter("soil_color",Color("#976249") if int(graphics.get("park",0)) == 2 else Color("#a17554"))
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

func make_mound(soil: ShaderMaterial) -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var profile: Array[Vector2] = [Vector2(0,0.167),Vector2(0.8,0.167),Vector2(1.5,0.14),Vector2(2.3,0.065),Vector2(2.98,0.015)]
	for r in range(profile.size()-1):
		for j in range(64):
			var a := TAU*float(j)/64
			var b := TAU*float(j+1)/64
			var p := polar(a,profile[r].x,profile[r].y)
			var q := polar(b,profile[r].x,profile[r].y)
			var u := polar(a,profile[r+1].x,profile[r+1].y)
			var v := polar(b,profile[r+1].x,profile[r+1].y)
			for pt in [p,q,u,q,v,u]:
				st.add_vertex(pt)
	st.generate_normals()
	var mound := mesh_at(st.commit(),Vector3(0,0,18.44),DIRT)
	mound.material_override = soil

func home_plate() -> void:
	for layer in range(2):
		var st := SurfaceTool.new()
		st.begin(Mesh.PRIMITIVE_TRIANGLES)
		var s := 0.59 if layer == 0 else 0.55
		var y := 0.077+float(layer)*0.006
		var outline: Array[Vector3] = [Vector3(-s,y,s),Vector3(s,y,s),Vector3(s,y,0),Vector3(0,y,-s),Vector3(-s,y,0)]
		for i in range(1,4):
			st.add_vertex(outline[0])
			st.add_vertex(outline[i])
			st.add_vertex(outline[i+1])
		st.generate_normals()
		var tint := Color("#28313e") if layer == 0 else Color("#fff8e7")
		var n := mesh_at(st.commit(),Vector3.ZERO,tint)
		var m := material(tint).duplicate() as StandardMaterial3D
		m.cull_mode = BaseMaterial3D.CULL_DISABLED
		n.material_override = m

func add_ported_venue(park: int) -> void:
	# These first-party Web exports contain only concourse/stands architecture,
	# not a complete field. Keep our rule-aligned 110m fence and diamond.
	venue_model = (PARK_OPEN if park == 1 else PARK_DOME).instantiate() as Node3D
	venue_model.name = "WebVenueArchitecture"
	add_child(venue_model)
	# GLB is y-up, +z toward center field, just like this field.
	venue_model.scale = Vector3(0.91,1.0,0.91) if park == 1 else Vector3(0.83,1.0,0.83)
	disable_architecture_shadows(venue_model)

func disable_architecture_shadows(node: Node) -> void:
	if node is GeometryInstance3D:
		(node as GeometryInstance3D).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	for child in node.get_children():
		disable_architecture_shadows(child)

func add_dome_roof() -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var segments := 64
	var rings := 16
	for i in range(rings):
		for j in range(segments):
			var a := roof_point(float(i)/rings,TAU*float(j)/segments)
			var b := roof_point(float(i+1)/rings,TAU*float(j)/segments)
			var c := roof_point(float(i)/rings,TAU*float(j+1)/segments)
			var d := roof_point(float(i+1)/rings,TAU*float(j+1)/segments)
			if i > 0:
				st.add_vertex(a)
				st.add_vertex(b)
				st.add_vertex(c)
			st.add_vertex(c)
			st.add_vertex(b)
			st.add_vertex(d)
	st.generate_normals()
	var roof := mesh_at(st.commit(),Vector3.ZERO,Color("#c8c9c4"))
	var roof_mat := material(Color("#c8c9c4")).duplicate() as StandardMaterial3D
	roof_mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	roof_mat.emission_enabled = true
	roof_mat.emission = Color("#b9c0ca")
	roof_mat.emission_energy_multiplier = 0.24
	roof.material_override = roof_mat
	roof.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	for axis in range(2):
		for offset in range(-9,10):
			var x := float(offset)*12.0
			var extent := sqrt(132.0*132.0-x*x)
			for i in range(18):
				var v := lerpf(-extent,extent,float(i)/18)
				var w := lerpf(-extent,extent,float(i+1)/18)
				var p := Vector3(x,0,v) if axis == 0 else Vector3(v,0,x)
				var q := Vector3(x,0,w) if axis == 0 else Vector3(w,0,x)
				p.y = 34.0+25.0*sqrt(maxf(0.0,1.0-p.length_squared()/(132.0*132.0)))-0.50
				q.y = 34.0+25.0*sqrt(maxf(0.0,1.0-q.length_squared()/(132.0*132.0)))-0.50
				p.z += 48
				q.z += 48
				var wire := box((p+q)*0.5,Vector3(0.17,0.17,p.distance_to(q)),Color("#82909f"))
				wire.look_at(q)
				wire.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

func roof_point(r: float, angle: float) -> Vector3:
	return Vector3(sin(angle)*132.0*r,34.0+25.0*sqrt(maxf(0,1.0-r*r)),48.0+cos(angle)*132.0*r)

func add_crowd_heads(per_row: int) -> void:
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.use_colors = true
	var head := SphereMesh.new()
	head.radius = 0.18
	head.height = 0.36
	head.radial_segments = 6
	head.rings = 3
	mm.mesh = head
	mm.instance_count = 12*per_row
	var rng := RandomNumberGenerator.new()
	rng.seed = 204
	var palette: Array[Color] = [Color("#e2ba96"),Color("#bb8d6b"),Color("#967150"),Color("#d2a680")]
	for row in range(12):
		for j in range(per_row):
			var angle := lerpf(-PI/4,PI/4,(float(j)+0.5)/float(per_row))
			var p := polar(angle,114.0+float(row)*1.08,3.39+float(row)*0.64)
			mm.set_instance_transform(row*per_row+j,Transform3D(Basis.IDENTITY,p))
			mm.set_instance_color(row*per_row+j,palette[rng.randi_range(0,palette.size()-1)])
	var instance := MultiMeshInstance3D.new()
	instance.multimesh = mm
	var mat := material(Color.WHITE).duplicate() as StandardMaterial3D
	mat.vertex_color_use_as_albedo = true
	instance.material_override = mat
	instance.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(instance)
