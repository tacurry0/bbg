extends Node3D
## Original NIGHT PARK: geometry and lighting share the engine's field dimensions.
const INK := Color("#142f42")
const WALL := Color("#1b4c58")
const GRASS := Color("#377647")
const DIRT := Color("#b7784f")
const Graphics = preload("res://visual/graphics_settings.gd")
const PARK_OPEN = preload("res://assets/models/intercontinental.glb")
const PARK_DOME = preload("res://assets/models/tokyo-dome.glb")
const Crowd = preload("res://visual/crowd.gd")
const Catalog = preload("res://visual/park_catalog.gd")
const Weather = preload("res://visual/weather_layer.gd")
const SpecialMesh = preload("res://visual/special_park_mesh.gd")
var special_mesh: SpecialMesh
var park_data: Dictionary = {}
var effective_weather: int = 0
var effective_lighting: int = 0
var using_web_geometry: bool = false
var weather_layer: Node3D
var crowd_visual: Crowd
var board_light: StandardMaterial3D
var board_pulse: float = 0.0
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
	var requested_park := clampi(int(graphics["park"]),0,Catalog.PARKS.size()-1)
	var park := mini(requested_park,2) if requested_park<=2 else 0
	var indoor := Catalog.indoor(requested_park)
	var day: bool = int(graphics["lighting"])==1
	effective_lighting = int(graphics["lighting"])
	effective_weather = 0 if indoor else clampi(int(graphics.get("weather",0)),0,2)
	var overcast := effective_weather>0
	park_data = Catalog.metadata(requested_park) if Catalog.available(requested_park) else {}
	venue_name = str(Catalog.PARKS[requested_park][1])
	var world := WorldEnvironment.new()
	world.environment = Environment.new()
	var env := world.environment
	env.background_mode = Environment.BG_SKY
	var sky := Sky.new()
	var sky_mat := ProceduralSkyMaterial.new()
	sky_mat.sky_top_color = Color("#3476bd") if day else Color("#050c23")
	sky_mat.sky_horizon_color = Color("#c5dff3") if day else Color("#253f62")
	if overcast:
		sky_mat.sky_top_color = Color("#74899f") if day else Color("#1c2d43")
		sky_mat.sky_horizon_color = Color("#c4cdd5") if day else Color("#43576a")
	if effective_weather==2:
		sky_mat.sky_top_color = sky_mat.sky_top_color.darkened(.24)
	sky_mat.ground_bottom_color = Color("#162d3a")
	sky_mat.ground_horizon_color = Color("#607b87")
	sky_mat.sun_angle_max = 0.0
	sky.sky_material = sky_mat
	if not indoor and not overcast:
		var sky_shader := ShaderMaterial.new()
		sky_shader.shader = preload("res://visual/stadium_sky.gdshader")
		sky_shader.set_shader_parameter("night_game",not day)
		sky_shader.set_shader_parameter("web_match_visual",bool(graphics.get("normal_match_visual",false)))
		sky.sky_material = sky_shader
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color("#f3f5ff") if day else Color("#dce8ff")
	env.ambient_light_energy = 0.54 if day else 0.39
	if indoor:
		env.ambient_light_energy = .58 if day else .47
	elif overcast:
		env.ambient_light_energy = .61 if day else .46
	env.fog_enabled = true
	env.fog_light_color = (Color("#748688") if day else Color("#334255")) if indoor else (Color("#b1cadd") if day else Color("#253d57"))
	env.fog_density = .00045 if indoor else (.00085 if day else .00135)
	if bool(graphics.get("normal_match_visual",false)):
		# Web uses FogExp2, Godot compatibility exponential fog is not
		# numerically identical. Retain a conservative near-field density
		# and lift the distant night architecture with the source fog tint.
		env.fog_density = (.0009 if requested_park==2 else .0011) if indoor else (.00145 if day else .0021)
		if not day and not indoor:
			env.ambient_light_energy = .47
	# Depth fog remains on architecture and players, but must not replace
	# the infinite-distance clear sky with the solid fog color.
	if not indoor and not overcast:
		env.fog_sky_affect = 0.0
	if effective_weather>0:
		env.fog_light_color = Color("#9aaebf") if day else Color("#33495f")
		env.fog_density = .003 if effective_weather==2 else .0018
	env.ambient_light_sky_contribution = 0.0
	env.tonemap_mode = Environment.TONE_MAPPER_LINEAR
	add_child(world)
	var light := DirectionalLight3D.new()
	add_child(light)
	light.rotation_degrees = Vector3(-74, -34, 0)
	light.light_color = Color("#fff1de") if day else Color("#edf3ff")
	light.light_energy = .82 if day else .75
	if indoor:
		light.light_energy = .77 if day else .83
	elif overcast:
		light.light_energy *= .68 if effective_weather==1 else .52
	light.shadow_blur = 2.2
	# Softer ground shadows: the original Web view uses contact shadows
	# in addition to a softer directional shadow.
	light.shadow_opacity = .70
	light.shadow_enabled = quality > 0
	light.directional_shadow_max_distance = 90 if quality == 2 else 48
	light.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_4_SPLITS if quality == 2 else DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
	main_light = light
	var fill := DirectionalLight3D.new()
	add_child(fill)
	fill.rotation_degrees = Vector3(-30, 155, 0)
	fill.light_color = Color("#fff1df")
	fill.light_energy = .20 if day else .23
	var rim := DirectionalLight3D.new()
	add_child(rim)
	rim.rotation_degrees = Vector3(-25,180,0)
	rim.light_color = Color("#c5e5ff") if day else Color("#8eceff")
	rim.light_energy = .17 if day else .24
	if overcast:
		rim.light_energy *= .65
	if effective_weather==2:
		weather_layer = Weather.new()
		add_child(weather_layer)
		weather_layer.make(quality)
	var special: Dictionary = graphics.get("special_park",{})
	if not special.is_empty():
		special_mesh = SpecialMesh.new()
		add_child(special_mesh)
		if special_mesh.build(special):
			park_data = special_mesh.physics_data
			venue_name = str(special["source"]["name"])
			venue_model = special_mesh
			using_web_geometry = true
			set_process(false)
			return
		special_mesh.free()
		special_mesh = null
	if not park_data.is_empty() and make_web_venue(requested_park,quality):
		using_web_geometry = true
		set_process(false)
		return
	# The retained v0.17 venue is a local-development fallback when generated
	# Web assets have not been built. It remains collision-aligned at 110m.
	park_data = {}
	# Subtle mowing stripes and a fine procedural blade texture, no external map.
	var turf := box(Vector3(0, -0.20, 52), Vector3(208, 0.38, 160), GRASS)
	var shader := Shader.new()
	shader.code = """shader_type spatial;
	render_mode diffuse_burley, specular_disabled;
	uniform vec4 grass_dark : source_color = vec4(0.15, 0.34, 0.19, 1.0);
	uniform vec4 grass_light : source_color = vec4(0.22, 0.43, 0.24, 1.0);
	uniform vec3 grass_tint = vec3(1.0);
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
		ALBEDO = mix(grass_dark.rgb,grass_light.rgb,stripe)*grass_tint*(1.0+grain*0.012*fade+mottling*0.026);
		ROUGHNESS = 0.94;
	}"""
	var sm := ShaderMaterial.new()
	sm.shader = shader
	var grass_dark := Color("#6e8f52") if park!=2 else Color("#6aae70")
	var grass_light := Color("#849e60") if park!=2 else Color("#89c892")
	if effective_weather==2:
		grass_dark = grass_dark.darkened(.20)
		grass_light = grass_light.darkened(.20)
	var grass_tint := Vector3.ONE
	if effective_weather==0:
		if park==1:
			# Fixed patch medians Web/Android: night grass (172,190,99)/(150,184,114),
			# day (168,191,125)/(177,201,127).
			grass_tint = Vector3(0.9179,0.9190,0.9747) if day else Vector3(1.2645,1.0557,0.8061)
		elif park==2:
			# Tokyo Dome: night (159,200,165)/(169,200,146), day (179,209,168)/(185,206,142).
			grass_tint = Vector3(0.9469,1.0248,1.3357) if day else Vector3(0.9053,1.0000,1.2317)
	sm.set_shader_parameter("grass_dark",grass_dark)
	sm.set_shader_parameter("grass_light",grass_light)
	sm.set_shader_parameter("grass_tint",grass_tint)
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
		var bag := box(p, Vector3(.56,.11,.56), Color("#fff8e7"))
		bag.rotation.y = PI / 4.0
	home_plate()
	for side in [-1, 1]:
		bar(Vector3(0, 0.061, 0), Vector3(side * 77.78, 0.061, 77.78), 0.095, 0.012, Color("#fff4d5"))
		var x := float(side)*1.40
		for dx in [-.43,.43]:
			bar(Vector3(x+dx,.082,-1.20),Vector3(x+dx,.082,.50),.042,.012,Color("#fff4d5"))
		for z in [-1.20,.50]:
			bar(Vector3(x-.43,.082,z),Vector3(x+.43,.082,z),.042,.012,Color("#fff4d5"))
	# Outfield padding, warning track, seating decks, roof rim and concourse.
	for i in range(40):
		var a := lerpf(-PI / 4, PI / 4, float(i) / 40.0)
		var b := lerpf(-PI / 4, PI / 4, float(i + 1) / 40.0)
		bar(polar(a, 106.2, 0.012), polar(b, 106.2, 0.012), 7.4, 0.03, Color("#a87c59"))
		var panel := bar(polar(a,110,1.9),polar(b,110,1.9),0.46,3.8,WALL if i%2==0 else Color("#204653"))
		panel.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		if quality>0:
			var seam := polar(a,109.68,1.9)
			box(seam,Vector3(0.075,3.70,0.075),Color("#163841")).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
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
	# Continuous stands with section aisles and coherent, color-varied fans.
	crowd_visual = Crowd.new()
	add_child(crowd_visual)
	crowd_visual.make(quality)
	crowd_count = crowd_visual.count
	if quality>0:
		add_concourse(park,quality)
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
	batch_boxes()
	var edge := box(Vector3(0,8.5,124.58),Vector3(29.0,0.20,0.10),Color("#529abc"))
	board_light = material(Color("#529abc"),0.22).duplicate() as StandardMaterial3D
	edge.material_override = board_light
	edge.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	set_process(false)

func dirt_surface() -> ShaderMaterial:
	var shader := Shader.new()
	shader.code = """shader_type spatial;
	render_mode diffuse_burley, specular_disabled;
	uniform vec4 soil_color : source_color = vec4(0.53,0.32,0.18,1.0);
	uniform vec3 soil_tint = vec3(1.0);
	varying vec3 world_pos;
	void vertex() { world_pos = (MODEL_MATRIX * vec4(VERTEX,1.0)).xyz; }
	void fragment() {
		float phase_a = world_pos.x*24.7+world_pos.z*39.1;
		float phase_b = world_pos.z*28.5-world_pos.x*16.4;
		float pixel_filter = 1.0-smoothstep(0.30,1.8,max(fwidth(phase_a),fwidth(phase_b)));
		float fine = sin(phase_a)*sin(phase_b)*pixel_filter;
		float coarse = sin(world_pos.x*1.3+world_pos.z*0.7)*sin(world_pos.z*0.84);
		float fade = 1.0-smoothstep(8.0,32.0,length(VERTEX));
		ALBEDO=soil_color.rgb*soil_tint*(1.0+fine*0.012*fade+coarse*0.028);
		ROUGHNESS = 1.0;
	}"""
	var mat := ShaderMaterial.new()
	mat.shader = shader
	var park := int(graphics.get("park",0))
	var clay := Color("#d08d5a") if park==2 else Color("#d18d6c")
	mat.set_shader_parameter("soil_color",clay.darkened(.26) if effective_weather==2 else clay)
	var soil_tint := Vector3.ONE
	if effective_weather==0:
		var day := effective_lighting==1
		if park==1:
			# Fixed patch medians Web/Android: night clay (201,118,93)/(184,104,80),
			# day (218,124,83)/(211,119,92).
			soil_tint = Vector3(1.0572,1.0695,0.8561) if day else Vector3(1.1639,1.2315,1.2734)
		elif park==2:
			# Tokyo Dome: night (216,169,136)/(219,154,115), day (229,182,139)/(241,160,113).
			soil_tint = Vector3(0.9181,1.2480,1.4226) if day else Vector3(0.9770,1.1708,1.3271)
	mat.set_shader_parameter("soil_tint",soil_tint)
	return mat

func update_board(score: String, detail: String = "NIGHTBALL  /  2.0") -> void:
	if is_instance_valid(special_mesh) and is_instance_valid(special_mesh.scoreboard):
		special_mesh.scoreboard.text = score+"\n"+detail
	if is_instance_valid(board):
		board.text = score
		detail_board.text = detail

# Build the architectural details before combining same-material box geometry.
func add_concourse(park: int,quality: int) -> void:
	# Aisles aligned with the crowd gaps and an upper-deck fascia, not new collision objects.
	for i in range(1,5):
		var a := lerpf(-PI/4,PI/4,0.025+float(i)*0.89/5.0+float(i)*0.015-0.0075)
		for row in range(12):
			var p := polar(a,114.0+float(row)*1.08,2.37+float(row)*0.64)
			var step := box(p,Vector3(1.7,0.11,1.02),Color("#8293a0"))
			step.rotation.y = a
			step.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	for i in range(24):
		var a := lerpf(-PI/4,PI/4,float(i)/24.0)
		var b := lerpf(-PI/4,PI/4,float(i+1)/24.0)
		var panel := bar(polar(a,127.2,10.55),polar(b,127.2,10.55),0.24,0.76,Color("#193c60") if park!=2 else Color("#3a526c"))
		panel.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		bar(polar(a,127.0,10.93),polar(b,127.0,10.93),0.17,0.10,Color("#a9d3e8"),0.18).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		if quality==2 and i%3==0:
			var p := polar((a+b)*0.5,127.0,12.45)
			box(p,Vector3(0.24,2.55,0.28),Color("#a4b9c6")).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

var celebration_fx: Node3D
func clear_celebration_fx() -> void:
	if is_instance_valid(celebration_fx):
		celebration_fx.hide()
		celebration_fx.queue_free()
	celebration_fx = null

func home_run_fx() -> void:
	clear_celebration_fx()
	celebration_fx = Node3D.new()
	add_child(celebration_fx)
	# Bounded, deterministic decorative bursts; no physics bodies or gameplay RNG.
	for side in [-1.0,1.0]:
		var origin := Vector3(side*24.0,3.0,65.0)
		var flame := box(origin,Vector3(0.65,5.0,0.65),Color("#ff9b30"),1.6)
		flame.reparent(celebration_fx)
		var flame_tween := create_tween()
		flame_tween.tween_property(flame,"scale",Vector3(0.1,1.8,0.1),0.6)
		flame_tween.tween_property(flame,"scale",Vector3.ZERO,0.45)
		for i in range(16):
			var angle := TAU*float(i)/16.0
			var center := origin+Vector3.UP*15.0
			var spark := box(center,Vector3.ONE*0.30,Color("#ffdf75") if i%2==0 else Color("#ff7766"),1.5)
			spark.reparent(celebration_fx)
			var tween := create_tween().set_parallel(true)
			tween.tween_property(spark,"position",center+Vector3(cos(angle)*5.0,sin(angle)*5.0,sin(angle*2.0)*2.0),0.85)
			tween.tween_property(spark,"scale",Vector3.ZERO,0.85)
	# A SceneTreeTimer survives a match scene and its captured FX node.
	# Bind the timeout to a child of that exact burst instead. Clearing,
	# replacing or leaving the stadium also disposes its timer and callable.
	var cleanup := Timer.new()
	cleanup.one_shot = true
	cleanup.process_mode = Node.PROCESS_MODE_ALWAYS
	celebration_fx.add_child(cleanup)
	cleanup.timeout.connect(celebration_fx.queue_free)
	cleanup.start(1.2)

func celebrate(strength: float = 1.0) -> void:
	if is_instance_valid(crowd_visual):
		crowd_visual.celebrate(strength)
	if board_light!=null:
		board_pulse = 1.4+clampf(strength,0.0,1.0)*0.8
		set_process(true)

func _process(delta: float) -> void:
	board_pulse = maxf(0.0,board_pulse-delta)
	var glow := minf(1.0,board_pulse)
	board_light.emission_energy_multiplier = 0.22+glow*(0.52+0.28*sin(board_pulse*12.0))
	if board_pulse<=0.0:
		board_light.emission_energy_multiplier = 0.22
		set_process(false)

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


func map_point(point: Vector3) -> Vector3:
	return point # Physical and rendered venue coordinates now share metres.

func set_crowd_colors(home: Color,away: Color) -> void:
	if is_instance_valid(crowd_visual):
		crowd_visual.set_team_colors(home,away)

func make_web_venue(index: int,quality: int) -> bool:
	var packed := load(Catalog.path(index,quality)) as PackedScene
	if packed==null:
		return false
	venue_model = packed.instantiate() as Node3D
	if venue_model==null:
		return false
	venue_model.name = "HandcraftedVenue" if Catalog.is_handcrafted(index) else "WebV323Venue"
	add_child(venue_model)
	var bounds := AABB()
	var found_vision := false
	var vision_area := 0.0
	for part in MascotMeshes.meshes(venue_model):
		part.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		var label := str(part.name).to_lower()
		if label.begins_with("vision"):
			var candidate := part.global_transform*part.get_aabb()
			var area := candidate.size.x*candidate.size.y
			if area>vision_area and candidate.size.z<8.0 and candidate.size.y>1.0:
				vision_area = area
				bounds = candidate
				found_vision = true
		# Handcrafted models already carry authored surface textures and materials.
		# Web-only color and rake-pattern corrections must not replace those.
		if not Catalog.is_handcrafted(index):
			apply_venue_surface(part)
	var b: Array = park_data.get("board",[0,16,135,36,12])
	var center := Vector3(float(b[0]),float(b[1]),float(b[2])-1.0)
	var width := float(b[3])
	var height := float(b[4])
	if found_vision:
		center = bounds.get_center()
		center.z = bounds.position.z-.14
		width = bounds.size.x
		height = bounds.size.y
	# Compact live-score inset on the exported board; source architectural
	# artwork and venue-specific screen frame remain visible.
	var w := clampf(width*.52,8.0,24.0)
	var h := clampf(height*.30,2.2,4.5)
	var score_panel := box(center+Vector3(0,-height*.12,-.18),Vector3(w,h,.13),Color("#071d29"),.11)
	score_panel.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	board = board_label("PLAY BALL",center+Vector3(0,-height*.12+h*.13,-.30),h/120.0,Color("#f6f5d9"))
	detail_board = board_label("NIGHTBALL",center+Vector3(0,-height*.12-h*.26,-.30),h/210.0,Color("#a9d9e6"))
	board_light = score_panel.material_override.duplicate() as StandardMaterial3D
	board_light.emission_enabled = true
	board_light.emission = Color("#214e61")
	board_light.emission_energy_multiplier = .22
	score_panel.material_override = board_light
	crowd_visual = Crowd.new()
	add_child(crowd_visual)
	var seats: Array = park_data.get("seats",[])
	if not seats.is_empty():
		crowd_visual.make_from_seats(seats,quality)
	elif not Catalog.is_handcrafted(index):
		crowd_visual.make(quality)
	crowd_count = crowd_visual.count
	return true

const MascotMeshes = preload("res://visual/mascot_model.gd")

func apply_venue_surface(part: MeshInstance3D) -> void:
	var kind := str(part.name).to_lower()
	for i in range(part.mesh.get_surface_count()):
		var source := part.get_active_material(i) as StandardMaterial3D
		if source==null or source.shading_mode==BaseMaterial3D.SHADING_MODE_UNSHADED:
			continue
		var label := kind+" "+str(source.resource_name).to_lower()
		var turf := "turf" in label or "grass" in label
		var clay := "clay" in label or "soil" in label or "dirt" in label or "track" in label
		if not turf and not clay:
			continue
		# The GL Compatibility renderer lacks the Web material's lighting
		# shader. Keep its real texture/vertex colors, attenuating only the
		# lit ground material to reduce clipping. Never tint signs or kits.
		var key := "ground:%s:%d:%d:%s" % [str(source.get_instance_id()),effective_lighting,effective_weather,str(turf)]
		if not materials.has(key):
			var ground := source.duplicate() as StandardMaterial3D
			var base := ground.albedo_color.darkened(.08 if turf else .10)
			if turf:
				ground.albedo_color = Color(minf(1.0,base.r*1.12),base.g*.88,minf(1.0,base.b*1.04),base.a)
			else:
				ground.albedo_color = Color(base.r*.92,base.g,minf(1.0,base.b*1.10),base.a)
			if effective_weather==2:
				ground.albedo_color = ground.albedo_color.darkened(.18)
				ground.roughness = .48
			if effective_weather==0:
				# Calibrated against fixed Web v323 / Android GL ground patches.
				var park_index := int(graphics.get("park",0))
				var day := effective_lighting==1
				var tint := Vector3.ONE
				if turf:
					if park_index==1:
						tint = Vector3(0.9179,0.9190,0.9747) if day else Vector3(1.2645,1.0557,0.8061)
					elif park_index==2:
						tint = Vector3(0.9469,1.0248,1.3357) if day else Vector3(0.9053,1.0000,1.2317)
				else:
					if park_index==1:
						tint = Vector3(1.0572,1.0695,0.8561) if day else Vector3(1.1639,1.2315,1.2734)
					elif park_index==2:
						tint = Vector3(0.9181,1.2480,1.4226) if day else Vector3(0.9770,1.1708,1.3271)
				var corrected := ground.albedo_color
				ground.albedo_color = Color(minf(1.0,corrected.r*tint.x),minf(1.0,corrected.g*tint.y),minf(1.0,corrected.b*tint.z),corrected.a)
			# GLB cannot carry Three.js onBeforeCompile ground shading. Restore
			# its world-space rake rings on textured clay at standard/high only.
			# Keep imported albedo, UV transforms and vertex-colored architecture.
			if clay and not turf and ground.albedo_texture!=null and not ground.vertex_color_use_as_albedo and ground.transparency==BaseMaterial3D.TRANSPARENCY_DISABLED and int(graphics.get("quality",1))>0:
				var dirt_detail := ShaderMaterial.new()
				dirt_detail.shader = preload("res://visual/venue_clay.gdshader")
				dirt_detail.set_shader_parameter("base_map",ground.albedo_texture)
				dirt_detail.set_shader_parameter("base_color",ground.albedo_color)
				dirt_detail.set_shader_parameter("uv_scale",Vector2(ground.uv1_scale.x,ground.uv1_scale.y))
				dirt_detail.set_shader_parameter("uv_offset",Vector2(ground.uv1_offset.x,ground.uv1_offset.y))
				dirt_detail.set_shader_parameter("wet",effective_weather==2)
				materials[key] = dirt_detail
			else:
				materials[key] = ground
		part.set_surface_override_material(i,materials[key])

func accepts_fielder_position(p: Vector3) -> bool:
	return Vector2(p.x,p.z).length()<=preload("res://engine/park_physics.gd").wall(park_data,atan2(p.x,p.z))-1.5
