extends RefCounted
## Web uniform-render.js cylindrical UV mapping, with native raster kit art.
## Original GLB has no texture UVs. No label planes protruding through clothing.
static var uv_cache: Dictionary = {}
static var textures: Dictionary = {}
const GLYPHS := {
	"0":["01110","11011","11011","11011","11011","11011","01110"],
	"1":["00100","01100","00100","00100","00100","00100","01110"],
	"2":["01110","11011","00011","00110","01100","11000","11111"],
	"3":["11110","00011","00011","01110","00011","00011","11110"],
	"4":["00011","00111","01111","11011","11111","00011","00011"],
	"5":["11111","11000","11000","11110","00011","00011","11110"],
	"6":["01111","11000","11000","11110","11011","11011","01110"],
	"7":["11111","00011","00110","00110","01100","01100","01100"],
	"8":["01110","11011","11011","01110","11011","11011","01110"],
	"9":["01110","11011","11011","01111","00011","00011","11110"],
	"A":["01110","11011","11011","11111","11011","11011","11011"],
	"C":["01111","11000","11000","11000","11000","11000","01111"],
	"F":["11111","11000","11000","11110","11000","11000","11000"],
	"G":["01111","11000","11000","11011","11011","11011","01111"],
	"H":["11011","11011","11011","11111","11011","11011","11011"],
	"I":["01110","00100","00100","00100","00100","00100","01110"],
	"L":["11000","11000","11000","11000","11000","11000","11111"],
	"M":["11011","11111","11111","11011","11011","11011","11011"],
	"N":["11011","11111","11111","11111","11011","11011","11011"],
	"O":["01110","11011","11011","11011","11011","11011","01110"],
	"R":["11110","11011","11011","11110","11100","11010","11011"],
	"T":["11111","00100","00100","00100","00100","00100","00100"],
	"W":["11011","11011","11011","11011","11111","11111","11011"],
	"X":["11011","11011","01110","00100","01110","11011","11011"]
}

static func with_uv(source: Mesh) -> Mesh:
	if source == null:
		return source
	var key := source.get_instance_id()
	if uv_cache.has(key):
		return uv_cache[key]
	var result := ArrayMesh.new()
	for surface in range(source.get_surface_count()):
		var a := source.surface_get_arrays(surface)
		var input_vertices: PackedVector3Array = a[Mesh.ARRAY_VERTEX]
		var input_normals: PackedVector3Array = a[Mesh.ARRAY_NORMAL] if a[Mesh.ARRAY_NORMAL] is PackedVector3Array else PackedVector3Array()
		var indices: PackedInt32Array = a[Mesh.ARRAY_INDEX] if a[Mesh.ARRAY_INDEX] is PackedInt32Array else PackedInt32Array()
		if indices.is_empty():
			for i in range(input_vertices.size()):
				indices.append(i)
		var vertices := PackedVector3Array()
		var normals := PackedVector3Array()
		var uv := PackedVector2Array()
		for i in range(0,indices.size()-2,3):
			var us: Array[float] = []
			for j in range(3):
				var v := input_vertices[indices[i+j]]
				vertices.append(v)
				normals.append(input_normals[indices[i+j]] if not input_normals.is_empty() else Vector3.UP)
				us.append(0.5+atan2(v.x,v.z)/TAU)
			var crosses := maxf(us[0],maxf(us[1],us[2]))-minf(us[0],minf(us[1],us[2]))>0.5
			for j in range(3):
				var v := input_vertices[indices[i+j]]
				var u := us[j]+(1.0 if crosses and us[j]<0.5 else 0.0)
				uv.append(Vector2(u,1.0-clampf((v.y-0.43)/0.58,0,1)))
		if vertices.is_empty():
			continue
		var arrays := []
		arrays.resize(Mesh.ARRAY_MAX)
		arrays[Mesh.ARRAY_VERTEX] = vertices
		arrays[Mesh.ARRAY_NORMAL] = normals
		arrays[Mesh.ARRAY_TEX_UV] = uv
		result.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays)
	uv_cache[key] = result
	return result

static func rect(image: Image,x: int,y: int,w: int,h: int,tint: Color) -> void:
	var r := Rect2i(x,y,w,h).intersection(Rect2i(0,0,512,256))
	if r.has_area():
		image.fill_rect(r,tint)

static func glyphs(image: Image,value: String,cx: int,y: int,unit: int,tint: Color,outline: Color) -> void:
	var left := cx-int(float(value.length()*6-1)*unit/2.0)
	for layer in range(2):
		for i in range(value.length()):
			var mask: Array = GLYPHS.get(value.substr(i,1),[])
			if mask.is_empty():
				continue
			for row in range(7):
				for col in range(5):
					if mask[row].substr(col,1) == "1":
						var x := left+(i*6+col)*unit
						var yy := y+row*unit
						var edge := 2 if layer == 0 else 0
						rect(image,x-edge,yy-edge,unit+edge*2,unit+edge*2,outline if layer == 0 else tint)

static func texture(kit: Dictionary,no: int) -> Texture2D:
	var key := str(kit)+":"+str(no)
	if textures.has(key):
		return textures[key]
	var image := Image.create(512,256,false,Image.FORMAT_RGBA8)
	var shirt: Color = kit["shirt"]
	var trim: Color = kit["trim"]
	var letters: Color = kit["letters"]
	var outline := shirt.darkened(0.35) if letters.get_luminance()>0.5 else shirt.lightened(0.6)
	image.fill(shirt)
	if kit.get("pattern") == "stripe":
		for x in range(0,512,16):
			rect(image,x,0,2,256,shirt.darkened(0.19))
	for x in [124,380]:
		rect(image,x,0,4,256,shirt.darkened(0.10))
	rect(image,0,245,512,11,trim)
	rect(image,252,0,8,245,shirt.darkened(0.18))
	rect(image,254,0,4,245,shirt)
	for y in range(18,242,34):
		rect(image,254,y,5,5,shirt.lightened(0.42))
	glyphs(image,str(kit["short"]).to_upper(),256,64,5,letters,outline)
	glyphs(image,str(no),285,144,5,letters,outline)
	for x in [0,512]:
		glyphs(image,str(no),x,70,13,letters,outline)
	image.generate_mipmaps()
	var tex := ImageTexture.create_from_image(image)
	if textures.size() >= 64:
		textures.erase(textures.keys()[0])
	textures[key] = tex
	return tex
