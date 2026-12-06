extends Node3D
## Isolated prototype geometry. All field and fence dimensions come from the
## same staged source samples; no live stadium or physics registry is changed.
const Parks = preload("res://engine/special_park_catalog.gd")
var field_mesh: MeshInstance3D
var fence_mesh: MeshInstance3D
var art_meshes: Array[MeshInstance3D] = []
var fence_points := PackedVector3Array()
var field_points := PackedVector2Array()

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
	# Raw source assets also work in headless tests before Godot import.
	if FileAccess.file_exists(path) and FileAccess.get_sha256(path)==decal.get("sha256"):
		var img := Image.new()
		var bytes := FileAccess.get_file_as_bytes(path)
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
	return true
