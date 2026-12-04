extends Node3D
## Decorative crowd only. Batched bodies/heads; no node or physics body per fan.
var count: int = 0
var body_batch: MultiMeshInstance3D
var head_batch: MultiMeshInstance3D
var body_positions: Array[Vector3] = []
var body_colors: Array[Color] = []
var color_key: String = ""
var source_palette: bool = false
var flags: MultiMesh
var flag_origins: Array[Vector3] = []
var flag_tints: Array[Color] = []
var cheer_time: float = 0.0
var clock: float = 0.0
const COLORS: Array[Color] = [Color("#bbbec6"),Color("#e5e1d3"),Color("#b64758"),Color("#3b76bd"),Color("#2d4259"),Color("#6d9980"),Color("#d8a748")]
const SKINS: Array[Color] = [Color("#e4bda0"),Color("#c99576"),Color("#a57c64"),Color("#d8ad8f")]

static func seat_angle(index: int, per_row: int) -> float:
	# Five sections, with four actual aisles. Keep the same overall arc.
	var fraction := (float(index)+0.5)/float(per_row)
	var sector := mini(4,int(fraction*5.0))
	return lerpf(-PI/4,PI/4,0.025+fraction*0.89+float(sector)*0.015)

func batch(mesh: Mesh, positions: Array[Vector3], scales: Array[Vector3], colors: Array[Color], title: String) -> MultiMeshInstance3D:
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.use_colors = true
	mm.mesh = mesh
	mm.instance_count = positions.size()
	for i in range(positions.size()):
		mm.set_instance_transform(i,Transform3D(Basis().scaled(scales[i]),positions[i]))
		mm.set_instance_color(i,colors[i])
	var instance := MultiMeshInstance3D.new()
	instance.name = title
	instance.multimesh = mm
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color.WHITE
	mat.vertex_color_use_as_albedo = true
	mat.roughness = 0.95
	instance.material_override = mat
	instance.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(instance)
	return instance

func make(quality: int) -> void:
	var per_row := int([100,170,260][clampi(quality,0,2)])
	var rng := RandomNumberGenerator.new()
	rng.seed = 203
	var positions: Array[Vector3] = []
	var scales: Array[Vector3] = []
	var colors: Array[Color] = []
	var heads: Array[Vector3] = []
	var head_scales: Array[Vector3] = []
	var skins: Array[Color] = []
	for row in range(12):
		for j in range(per_row):
			var a := seat_angle(j,per_row)+rng.randf_range(-0.0007,0.0007)
			var rad := 114.0+float(row)*1.08
			var p := Vector3(sin(a)*rad,2.82+float(row)*0.64,cos(a)*rad)
			add_fan(p,rng,positions,scales,colors,heads,head_scales,skins)
	if quality>0:
		var side_count := 48 if quality==1 else 64
		for sign_value in [-1,1]:
			var sign_f := float(sign_value)
			for row in range(6):
				for j in range(side_count):
					var z := 7.0+(float(j)+0.5)*77.0/float(side_count)
					var shift := float(row)*1.4
					var p := Vector3(sign_f*(z+7.5+shift),2.05+float(row)*0.72,z-shift)
					add_fan(p,rng,positions,scales,colors,heads,head_scales,skins)
	count = positions.size()
	var capsule := CapsuleMesh.new()
	capsule.radius = 0.25
	capsule.height = 0.72
	capsule.radial_segments = 6 if quality<2 else 8
	capsule.rings = 2 if quality<2 else 3
	body_positions = positions
	body_colors = colors
	body_batch = batch(capsule,positions,scales,colors,"FanBodies")
	if quality>0:
		var head := SphereMesh.new()
		head.radius = 0.17
		head.height = 0.34
		head.radial_segments = 6 if quality==1 else 8
		head.rings = 3
		head_batch = batch(head,heads,head_scales,skins,"FanHeads")
		make_flags(quality)
	set_process(false)

func add_fan(p: Vector3,rng: RandomNumberGenerator,positions: Array[Vector3],scales: Array[Vector3],colors: Array[Color],heads: Array[Vector3],head_scales: Array[Vector3],skins: Array[Color]) -> void:
	var s := rng.randf_range(0.82,1.17)
	p.y += (s-1.0)*0.24
	positions.append(p)
	scales.append(Vector3(s*rng.randf_range(0.86,1.10),s,s))
	colors.append(COLORS[rng.randi_range(0,COLORS.size()-1)])
	heads.append(p+Vector3.UP*(0.47*s))
	head_scales.append(Vector3.ONE*s)
	skins.append(SKINS[rng.randi_range(0,SKINS.size()-1)])

func make_flags(quality: int) -> void:
	var mesh := BoxMesh.new()
	mesh.size = Vector3(1.4,0.72,0.035)
	var scales: Array[Vector3] = []
	for i in range(8 if quality==1 else 14):
		var a := lerpf(-0.69,0.69,float(i)/float((8 if quality==1 else 14)-1))
		var rad := 119.7+float(i%3)*1.08
		flag_origins.append(Vector3(sin(a)*rad,6.8+float(i%3)*0.64,cos(a)*rad))
		flag_tints.append(COLORS[(i+2)%COLORS.size()])
		scales.append(Vector3.ONE)
	flags = batch(mesh,flag_origins,scales,flag_tints,"SupporterFlags").multimesh
	update_flags(0.0)

func celebrate(strength: float) -> void:
	if flags==null:
		return
	cheer_time = 1.2+clampf(strength,0,1)*1.1
	clock = 0.0
	set_process(true)

func update_flags(amplitude: float) -> void:
	if flags==null:
		return
	for i in range(flag_origins.size()):
		var p := flag_origins[i]
		var angle := atan2(p.x,p.z)
		var wave := sin(clock*8.0+float(i)*0.8)*amplitude
		var rotation := Basis(Vector3.UP,angle)*Basis(Vector3.FORWARD,0.08+wave*0.20)
		flags.set_instance_transform(i,Transform3D(rotation,p+Vector3.UP*absf(wave)*0.22))

func _process(delta: float) -> void:
	clock += delta
	cheer_time = maxf(0.0,cheer_time-delta)
	update_flags(minf(1.0,cheer_time*2.0))
	if cheer_time<=0.0:
		update_flags(0.0)
		set_process(false)

func make_from_seats(seats: Array,quality: int) -> void:
	var limit := int([1400,4200,8500][clampi(quality,0,2)])
	var step := maxi(1,ceili(float(seats.size())/float(limit)))
	var rng := RandomNumberGenerator.new()
	rng.seed = 323
	var positions: Array[Vector3] = []
	var scales: Array[Vector3] = []
	var colors: Array[Color] = []
	var heads: Array[Vector3] = []
	var head_scales: Array[Vector3] = []
	var skins: Array[Color] = []
	for i in range(0,seats.size(),step):
		var seat: Array = seats[i]
		if seat.size()<3:
			continue
		var from_source := seat.size()>=7
		var point := Vector3(float(seat[0]),float(seat[1])+(0.0 if from_source else .22),float(seat[2]))
		if not point.is_finite():
			continue
		if from_source:
			source_palette = true
			var body_size := Vector3(clampf(float(seat[4]),.28,.75),clampf(float(seat[5]),.42,.85),clampf(float(seat[6]),.20,.65))
			positions.append(point)
			scales.append(body_size/Vector3(.50,.72,.50))
			colors.append(Color.from_string(str(seat[3]),Color.WHITE))
			heads.append(point+Vector3.UP*(body_size.y*.5+.11))
			head_scales.append(Vector3.ONE*.76)
			skins.append(SKINS[rng.randi_range(0,SKINS.size()-1)])
		else:
			add_fan(point,rng,positions,scales,colors,heads,head_scales,skins)
	count = positions.size()
	if count==0:
		make(quality)
		return
	# Source Web stands use a boxBatch for distant spectator shirts and
	# heads. Restore that representation, not a high-poly capsule per seat.
	# Keep the exact same instance positions, colors and quality limits.
	var shirt := BoxMesh.new()
	shirt.size = Vector3(.50,.72,.50)
	body_positions = positions
	body_colors = colors
	body_batch = batch(shirt,positions,scales,colors,"WebSeatBodies")
	if quality>0:
		var head := BoxMesh.new()
		head.size = Vector3(.32,.34,.32)
		head_batch = batch(head,heads,head_scales,skins,"WebSeatHeads")
		var flag_mesh := BoxMesh.new()
		flag_mesh.size = Vector3(1.40,.72,.035)
		var flag_scales: Array[Vector3] = []
		var flag_count := mini(count,8 if quality==1 else 14)
		for i in range(flag_count):
			var point := positions[mini(count-1,floori((float(i)+.5)*count/flag_count))]
			flag_origins.append(point+Vector3.UP*.9)
			flag_tints.append(colors[mini(count-1,floori((float(i)+.5)*count/flag_count))])
			flag_scales.append(Vector3.ONE)
		flags = batch(flag_mesh,flag_origins,flag_scales,flag_tints,"WebSeatFlags").multimesh
		update_flags(0.0)
	set_process(false)

func set_team_colors(home: Color,away: Color) -> void:
	if not is_instance_valid(body_batch):
		return
	var key := str(home)+":"+str(away)
	if key==color_key:
		return
	color_key = key
	for i in range(body_positions.size()):
		var side := home if body_positions[i].x<0 else away
		var tint := body_colors[i]
		if (i%5==0 if source_palette else i%5!=0):
			tint = side.lerp(Color.WHITE,.12+float(i%4)*.06)
		body_batch.multimesh.set_instance_color(i,tint)
	if flags!=null:
		for i in range(flag_origins.size()):
			flags.set_instance_color(i,home if flag_origins[i].x<0 else away)


# Geometry submitted for static crowd meshes, excluding flags and render passes.
# This is not an FPS prediction. Useful for repeatable native QA budgets.
func geometry_stats() -> Dictionary:
	var total := 0
	var bodies := 0
	var heads := 0
	for group in [body_batch,head_batch]:
		if not is_instance_valid(group):
			continue
		var instance := group as MultiMeshInstance3D
		var mm := instance.multimesh
		if mm==null or mm.mesh==null:
			continue
		var triangles := 0
		for surface_index in range(mm.mesh.get_surface_count()):
			var arrays := mm.mesh.surface_get_arrays(surface_index)
			var indices: Variant = arrays[Mesh.ARRAY_INDEX]
			var vertices: PackedVector3Array = arrays[Mesh.ARRAY_VERTEX]
			var index_count: int = indices.size() if indices is PackedInt32Array else 0
			triangles += int(float(index_count if index_count>0 else vertices.size())/3.0)
		var instances := mm.instance_count
		if instance==body_batch:
			bodies = instances
		else:
			heads = instances
		total += triangles*instances
	return {"bodies":bodies,"heads":heads,"triangles":total}
