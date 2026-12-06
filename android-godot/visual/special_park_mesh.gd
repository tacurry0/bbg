extends Node3D
## Isolated prototype geometry. All field and fence dimensions come from the
## same staged source samples; no live stadium or physics registry is changed.
const Parks = preload("res://engine/special_park_catalog.gd")
var field_mesh: MeshInstance3D
var fence_mesh: MeshInstance3D
var art_meshes: Array[MeshInstance3D] = []
var fence_points := PackedVector3Array()
var field_points := PackedVector2Array()
var physics_data: Dictionary = {}
var seating_mesh: MeshInstance3D
var scoreboard: Label3D
var light_towers: Array[Node3D] = []
var infield: Node3D

static func point(angle: float,radius: float,height: float=0.0) -> Vector3:
	return Vector3(sin(angle)*radius,height,cos(angle)*radius)

static func tint(source: Dictionary,key: String,fallback: Color) -> Color:
	var value: Variant = source.get(key)
	if value is String and Color.html_is_valid(value):
		return Color(value)
	return fallback

static func surface(vertices: PackedVector3Array,uvs: PackedVector2Array,color: Color,texture: Texture2D=null) -> MeshInstance3D:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in range(vertices.size()):
		st.set_uv(uvs[i] if uvs.size()==vertices.size() else Vector2.ZERO)
		st.add_vertex(vertices[i])
	st.generate_normals()
	var result := MeshInstance3D.new()
	result.mesh = st.commit()
	var mat := StandardMaterial3D.new()
	mat.albedo_color = color
	mat.roughness = 0.94
	mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	if texture!=null:
		mat.albedo_texture = texture
		mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		result.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	result.material_override = mat
	return result

static func texture_for(decal: Dictionary) -> Texture2D:
	var path: String = str(decal.get("native_asset",""))
	# Imported textures in exported packages are remapped. Retain the exact
	# source bytes as non-importable .bin files for integrity and decoding.
	var raw_path := "res://assets/generated/park_raw/"+path.get_file()+".bin"
	var source_path := raw_path if FileAccess.file_exists(raw_path) else path
	# Raw source assets also work in headless tests before Godot import.
	if FileAccess.file_exists(source_path) and FileAccess.get_sha256(source_path)==decal.get("sha256"):
		var img := Image.new()
		var bytes := FileAccess.get_file_as_bytes(source_path)
		var error := ERR_FILE_UNRECOGNIZED
		match path.get_extension().to_lower():
			"svg": error = img.load_svg_from_buffer(bytes)
			"png": error = img.load_png_from_buffer(bytes)
			"webp": error = img.load_webp_from_buffer(bytes)
		if error==OK and not img.is_empty():
			return ImageTexture.create_from_image(img)
	return null

func build(park: Dictionary) -> bool:
	if park.is_empty() or get_child_count()!=0:
		return false
	var spec: Dictionary = park["source"]["customSpec"]
	physics_data = Parks.physics_data(park)
	# Radial fan preserves the star-shaped source boundary, including foul area.
	var ground := PackedVector3Array()
	for i in range(361):
		var angle := -PI+float(i)*PI/180.0
		var v := point(angle,Parks.boundary_radius(park,angle))
		field_points.append(Vector2(v.x,v.z))
		if i>0:
			var prev := field_points[i-1]
			ground.append_array(PackedVector3Array([Vector3.ZERO,Vector3(prev.x,0,prev.y),v]))
	field_mesh = surface(ground,PackedVector2Array(),tint(spec,"turfColor",Color("#487b53")))
	field_mesh.name = "SpecialTurf"
	add_child(field_mesh)
	var wall := PackedVector3Array()
	var track := PackedVector3Array()
	var width := float(spec.get("trackWidth",2.2))
	for i in range(97):
		var angle := -PI/4.0+float(i)*PI/192.0
		var radius := Parks.fair_radius(park,angle)
		var top := point(angle,radius,Parks.fence_height(park,angle))
		fence_points.append(top)
		if i>0:
			var prev := fence_points[i-1]
			var lo := Vector3(top.x,0,top.z)
			var prev_lo := Vector3(prev.x,0,prev.z)
			wall.append_array(PackedVector3Array([prev_lo,prev,top,prev_lo,top,lo]))
			var a := Vector3(prev.x,0.012,prev.z)
			var b := Vector3(top.x,0.012,top.z)
			var ai := a-Vector3(a.x,0,a.z).normalized()*width
			var bi := b-Vector3(b.x,0,b.z).normalized()*width
			track.append_array(PackedVector3Array([a,ai,bi,a,bi,b]))
	fence_mesh = surface(wall,PackedVector2Array(),tint(spec,"wallColor",Color("#254853")))
	fence_mesh.name = "SpecialFence"
	add_child(fence_mesh)
	var track_mesh := surface(track,PackedVector2Array(),tint(spec,"trackColor",Color("#a38866")))
	track_mesh.name = "SpecialWarningTrack"
	add_child(track_mesh)
	# Clip every decal to the field footprint. Map native x back to source x
	# so the texture itself is not accidentally mirrored a second time.
	var polygon := PackedVector2Array()
	for i in range(360):
		polygon.append(field_points[i])
	for decal in park["art"]["decals"]:
		var texture := texture_for(decal)
		if texture==null:
			return false
		var x := float(decal["x"])
		var z := float(decal["z"])
		var width_m := float(decal["w"])
		var height_m := float(decal["h"])
		var rect := PackedVector2Array([Vector2(-x,z),Vector2(-x-width_m,z),Vector2(-x-width_m,z-height_m),Vector2(-x,z-height_m)])
		var vertices := PackedVector3Array()
		var uvs := PackedVector2Array()
		for clipped in Geometry2D.intersect_polygons(polygon,rect):
			var triangles := Geometry2D.triangulate_polygon(clipped)
			for index in triangles:
				var v: Vector2 = clipped[index]
				vertices.append(Vector3(v.x,0.006+float(art_meshes.size())*0.001,v.y))
				uvs.append(Vector2((-v.x-x)/width_m,(z-v.y)/height_m))
		if vertices.is_empty():
			return false
		var art := surface(vertices,uvs,Color.WHITE,texture)
		art.name = "GroundArt%d" % art_meshes.size()
		add_child(art)
		art_meshes.append(art)
	build_facilities(park,spec)
	return true

func solid(parent: Node3D,mesh: Mesh,pos: Vector3,color: Color) -> MeshInstance3D:
	var instance := MeshInstance3D.new()
	instance.mesh = mesh
	var mat := StandardMaterial3D.new()
	mat.albedo_color = color
	mat.roughness = 0.88
	instance.material_override = mat
	parent.add_child(instance)
	instance.position = pos
	return instance

func block(parent: Node3D,pos: Vector3,size: Vector3,color: Color) -> MeshInstance3D:
	var mesh := BoxMesh.new()
	mesh.size = size
	return solid(parent,mesh,pos,color)

func disk(parent: Node3D,pos: Vector3,radius: float,height: float,color: Color) -> MeshInstance3D:
	var mesh := CylinderMesh.new()
	mesh.top_radius = radius
	mesh.bottom_radius = radius
	mesh.height = height
	mesh.radial_segments = 40
	return solid(parent,mesh,pos,color)

func stripe(parent: Node3D,a: Vector3,b: Vector3,color: Color,width: float=0.09) -> void:
	var delta := b-a
	var bar := block(parent,(a+b)*0.5,Vector3(width,0.014,delta.length()),color)
	bar.rotation.y = atan2(delta.x,delta.z)

func build_facilities(park: Dictionary,spec: Dictionary) -> void:
	var clay := tint(spec,"clayColor",Color("#bc936e"))
	var turf := tint(spec,"turfColor",Color("#487b53"))
	var white := Color("#fff9ec")
	infield = Node3D.new()
	infield.name = "Infield"
	add_child(infield)
	if str(spec.get("infield","grass"))!="cutouts":
		var diamond := block(infield,Vector3(0,0.023,19.4),Vector3(30.5,0.025,30.5),clay)
		diamond.rotation.y = PI/4.0
		var inner := block(infield,Vector3(0,0.041,19.4),Vector3(22.3,0.012,22.3),turf)
		inner.rotation.y = PI/4.0
	disk(infield,Vector3(0,0.045,0),3.65,0.025,clay)
	disk(infield,Vector3(0,0.084,18.44),2.75,0.14,clay)
	block(infield,Vector3(0,0.168,18.44),Vector3(0.61,0.022,0.15),white)
	for base in [Vector3(-19.4,0.1,19.4),Vector3(0,0.1,38.8),Vector3(19.4,0.1,19.4)]:
		disk(infield,Vector3(base.x,0.048,base.z),1.7,0.025,clay)
		var bag := block(infield,base,Vector3(0.56,0.11,0.56),white)
		bag.rotation.y = PI/4.0
	block(infield,Vector3(0,0.075,0),Vector3(0.43,0.025,0.43),white)
	for side in [-1.0,1.0]:
		var angle: float = float(side)*PI/4.0
		stripe(infield,Vector3.ZERO+Vector3.UP*0.075,point(angle,Parks.fair_radius(park,angle),0.075),white)
		var pole_height := Parks.fence_height(park,angle)+12.0
		var pole := block(infield,point(angle,Parks.fair_radius(park,angle),pole_height*0.5),Vector3(0.16,pole_height,0.16),Color("#efcb48"))
		pole.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	# Batched terrace geometry: bounded row count, source slope and seat colors.
	var seats := PackedVector3Array()
	var rows := clampi(int(spec.get("standRows",24)),1,40)
	var slope := tan(deg_to_rad(clampf(float(spec.get("standSlope",23)),5,45)))
	for i in range(48):
		var a := -PI/4.0+float(i)*PI/96.0
		var b := a+PI/96.0
		for row in range(rows):
			var offset := 3.0+float(row)*1.0
			var y := 1.1+float(row)*slope
			var pa := point(a,Parks.fair_radius(park,a)+offset,y)
			var pb := point(b,Parks.fair_radius(park,b)+offset,y)
			var qa := point(a,Parks.fair_radius(park,a)+offset+1.0,y+slope)
			var qb := point(b,Parks.fair_radius(park,b)+offset+1.0,y+slope)
			seats.append_array(PackedVector3Array([pa,pb,qb,pa,qb,qa]))
	seating_mesh = surface(seats,PackedVector2Array(),tint(spec,"seatColor",Color("#245da3")))
	seating_mesh.name = "SeatingTerraces"
	add_child(seating_mesh)
	var board_width := float(spec.get("boardWidth",39))
	var board_height := float(spec.get("boardHeight",15))
	var board_y := float(spec.get("boardElevation",16))
	var board_z := Parks.fair_radius(park,0.0)+8.0
	block(self,Vector3(0,board_y,board_z),Vector3(board_width,board_height,1.2),tint(spec,"wallColor",Color("#14263e")))
	scoreboard = Label3D.new()
	scoreboard.name = "Scoreboard"
	scoreboard.text = "NIGHTBALL\n0  -  0"
	scoreboard.font_size = 64
	scoreboard.pixel_size = minf(board_width/700.0,board_height/200.0)
	scoreboard.modulate = white
	add_child(scoreboard)
	scoreboard.position = Vector3(0,board_y,board_z-0.65)
	scoreboard.rotation.y = PI
	var count := clampi(int(spec.get("lightCount",6)),2,12)
	var height := float(spec.get("lightHeight",35))
	for i in range(count):
		var angle := lerpf(-1.1,1.1,float(i)/float(count-1))
		var radius := Parks.boundary_radius(park,angle)+10.0
		var tower := Node3D.new()
		tower.name = "LightTower%d" % i
		add_child(tower)
		tower.position = point(angle,radius)
		block(tower,Vector3(0,height*0.5,0),Vector3(0.6,height,0.6),Color("#acb8c6"))
		var panel := block(tower,Vector3(0,height,0),Vector3(5.0,2.0,0.55),white)
		var material: StandardMaterial3D = panel.material_override
		material.emission_enabled = true
		material.emission = white
		material.emission_energy_multiplier = 1.1
		light_towers.append(tower)
	# Single shadowless key light avoids six expensive overlapping shadow maps.
	var key := DirectionalLight3D.new()
	key.rotation_degrees = Vector3(-68,-25,0)
	key.light_energy = 0.8
	key.shadow_enabled = false
	add_child(key)

func update_score(away: int,home: int,inning: int) -> void:
	if is_instance_valid(scoreboard):
		scoreboard.text = "NIGHTBALL\n%d  -  %d\nINNING %d" % [away,home,inning]
