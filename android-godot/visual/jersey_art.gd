extends RefCounted
## Web uniform-render.js cylindrical UV mapping, with native raster kit art.
## Original GLB has no texture UVs. No label planes protruding through clothing.
static var uv_cache: Dictionary = {}
static var textures: Dictionary = {}
static var pants_textures: Dictionary = {}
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

# Smooth custom vector numerals in normalized 64x80 coordinates.
const DIGITS := {
	"0":"M32 3 C14 3 8 16 8 40 S14 77 32 77 S56 64 56 40 S50 3 32 3 Z M32 16 C41 16 42 25 42 40 S41 64 32 64 S22 55 22 40 S23 16 32 16 Z",
	"1":"M13 14 L30 3 H44 V64 H57 V77 H11 V64 H29 V19 L13 27 Z",
	"2":"M9 9 Q30 -3 47 9 Q60 19 52 35 Q47 45 26 62 H56 V77 H7 V64 L36 34 Q46 23 37 17 Q26 11 9 22 Z",
	"3":"M8 9 Q29 -3 46 8 Q62 19 48 37 Q62 45 57 61 Q52 81 28 78 Q13 78 7 72 V58 Q26 68 39 62 Q48 57 40 49 Q35 45 21 45 V32 Q38 32 42 26 Q47 17 36 15 Q21 13 8 22 Z",
	"4":"M33 3 H49 V48 H59 V61 H49 V77 H34 V61 H3 V47 Z M34 23 L17 48 H34 Z",
	"5":"M10 3 H55 V17 H24 V30 Q44 23 54 38 Q66 62 47 74 Q29 83 8 72 V57 Q27 68 40 62 Q49 53 40 45 Q31 37 10 45 Z",
	"6":"M53 8 V23 Q28 9 22 33 Q44 24 55 40 Q67 62 48 75 Q25 86 13 67 Q1 50 9 27 Q19 -7 53 8 Z M32 43 Q18 43 22 57 Q25 70 38 62 Q47 54 39 46 Q36 43 32 43 Z",
	"7":"M6 3 H58 V16 L33 77 H16 L42 17 H6 Z",
	"8":"M32 3 Q55 2 55 22 Q55 34 44 39 Q60 46 58 61 Q54 80 32 78 Q10 80 6 61 Q4 46 20 39 Q9 34 9 22 Q9 2 32 3 Z M32 15 Q21 15 22 24 Q23 32 32 32 Q42 32 42 24 Q43 15 32 15 Z M32 45 Q19 45 20 56 Q20 66 32 66 Q44 66 44 56 Q44 45 32 45 Z",
	"9":"M11 72 V57 Q37 71 42 47 Q22 56 9 40 Q-3 18 17 5 Q40 -6 52 13 Q64 30 56 53 Q46 87 11 72 Z M32 37 Q46 37 42 23 Q39 10 26 18 Q17 26 25 34 Q28 37 32 37 Z"
}

static func number_art(value: String,height: int,fill: Color,outline: Color) -> Image:
	var w := roundi(float(height)*0.80*value.length())
	var svg := '<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 %d 84">' % [w,height,value.length()*64]
	for i in range(value.length()):
		svg += '<path d="%s" transform="translate(%d 2)" fill="#%s" fill-rule="evenodd" stroke="#%s" stroke-width="2.5" stroke-linejoin="round"/>' % [DIGITS.get(value.substr(i,1),DIGITS["0"]),i*64,fill.to_html(false),outline.to_html(false)]
	svg += '</svg>'
	var image := Image.new()
	image.load_svg_from_string(svg)
	if not image.is_empty():
		image.convert(Image.FORMAT_RGBA8)
	return image

const WORD_PATHS := {
	"A":"M4 34 L15 4 L26 34 M8 23 H22","C":"M25 7 Q8 -2 5 17 Q2 36 25 31",
	"F":"M5 34 V4 H25 M5 17 H21","G":"M25 7 Q5 -2 5 18 Q5 37 25 31 V19 H16",
	"H":"M5 4 V34 M25 4 V34 M5 18 H25","I":"M5 4 H25 M15 4 V34 M5 34 H25",
	"L":"M5 4 V34 H25","M":"M4 34 V4 L15 20 L26 4 V34",
	"N":"M5 34 V4 L25 34 V4","O":"M15 4 Q4 4 4 19 Q4 34 15 34 Q26 34 26 19 Q26 4 15 4 Z",
	"R":"M5 34 V4 H17 Q27 4 26 13 Q26 21 5 20 M16 20 L27 34",
	"T":"M3 4 H27 M15 4 V34","W":"M2 4 L8 34 L15 16 L22 34 L28 4","X":"M4 4 L26 34 M26 4 L4 34",
	"B":"M5 34 V4 H16 Q27 4 25 13 Q24 18 5 18 H17 Q28 18 26 27 Q25 34 5 34",
	"D":"M5 34 V4 H14 Q27 4 27 19 Q27 34 14 34 Z","E":"M26 4 H5 V34 H26 M5 19 H22",
	"J":"M25 4 V25 Q25 35 15 35 Q5 35 4 26","K":"M5 4 V34 M25 4 L5 20 L27 34",
	"P":"M5 34 V4 H16 Q27 4 27 13 Q27 22 5 22","Q":"M15 4 Q4 4 4 19 Q4 34 15 34 Q26 34 26 19 Q26 4 15 4 Z M19 25 L29 36",
	"S":"M26 8 Q8 -3 5 12 Q4 19 15 19 Q29 19 25 29 Q20 40 4 31",
	"U":"M5 4 V24 Q5 35 15 35 Q25 35 25 24 V4","V":"M4 4 L15 34 L26 4",
	"Y":"M4 4 L15 19 L26 4 M15 19 V34","Z":"M4 4 H26 L4 34 H26"
}

static func word_art(value: String,fill: Color,outline: Color,font_style: String = "block") -> Image:
	# Native vector approximation of the source block / italic script styles.
	# No dependence on device fonts (Arial/Georgia may not be installed).
	var script_style := font_style=="script"
	var w := maxi(34,value.length()*34)+(10 if script_style else 0)
	var svg := '<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="44" viewBox="0 0 %d 44">' % [w,w]
	for layer in range(2):
		for i in range(value.length()):
			var path: String = WORD_PATHS.get(value.substr(i,1),"")
			if path.is_empty():
				continue
			var transform := "translate(%d 4)" % (i*34+(10 if script_style else 2))
			if script_style:
				transform += " skewX(-12)"
			var weight := (9.5 if layer==0 else 5.5) if script_style else (10.5 if layer==0 else 6.5)
			svg += '<path d="%s" transform="%s" fill="none" stroke="#%s" stroke-width="%.1f" stroke-linecap="round" stroke-linejoin="round"/>' % [path,transform,(outline if layer==0 else fill).to_html(false),weight]
	svg += '</svg>'
	var image := Image.new()
	if image.load_svg_from_string(svg)==OK:
		image.convert(Image.FORMAT_RGBA8)
	return image

static func texture(kit: Dictionary,no: int) -> Texture2D:
	var key := str(kit)+":"+str(no)
	if textures.has(key):
		return textures[key]
	var image := Image.create(512,256,false,Image.FORMAT_RGBA8)
	var shirt: Color = kit["shirt"]
	var trim: Color = kit["trim"]
	var letters: Color = kit["letters"]
	var outline: Color = kit.get("outline",shirt.darkened(0.35) if letters.get_luminance()>0.5 else shirt.lightened(0.6))
	var number_color: Color = kit.get("number",letters)
	var stripe: Color = kit.get("stripe",shirt.darkened(.19))
	image.fill(shirt)
	# Apply weave and shading AFTER the patterned fabric, as in uniform-render.js.
	# Alpha compositing preserves the stripes/panels under the common gradient.
	if kit.get("pattern") in ["stripe","pinstripe"]:
		for x in range(0,512,16):
			rect(image,x,0,2,256,shirt.lerp(stripe,.83))
	if kit.get("pattern") in ["contrast","panel"]:
		for y in range(256):
			var half_width := roundi(lerpf(35,19,float(y)/255.0))
			for x in [128,384]:
				rect(image,x-half_width,y,2*half_width,1,trim)
	if kit.get("pattern")=="chevron":
		for y in range(-22,256,34):
			for x in [105,407]:
				for dx in range(-38,39):
					rect(image,x+dx,y+roundi(absf(float(dx))*.47),1,7,shirt.lerp(Color("#59bdf5"),.38))
	var overlay := Image.create(512,256,false,Image.FORMAT_RGBA8)
	overlay.fill(Color.TRANSPARENT)
	for x in [124,380]:
		rect(overlay,x,0,5,256,Color(0,0,0,.07))
	for x in range(3,512,7):
		rect(overlay,x,0,1,256,Color(1,1,1,.05))
	image.blend_rect(overlay,Rect2i(0,0,512,256),Vector2i.ZERO)
	for y in range(256):
		var pos := float(y)/255.0
		var shade := lerpf(-.10,.07,pos/.22) if pos<=.22 else lerpf(.07,-.08,(pos-.22)/.78)
		rect(overlay,0,y,512,1,Color(1,1,1,shade) if shade>=0 else Color(0,0,0,-shade))
	image.blend_rect(overlay,Rect2i(0,0,512,256),Vector2i.ZERO)
	rect(image,252,0,8,256,shirt.darkened(.12))
	rect(image,254,0,4,256,shirt)
	for y in range(35,248,38):
		for dy in range(-2,3):
			var half := floori(sqrt(maxf(0.0,2.6*2.6-float(dy*dy))))
			rect(image,256-half,y+dy,half*2+1,1,outline)
	rect(image,0,0,512,12,trim)
	var word := word_art(str(kit.get("wordmark",kit["short"])).to_upper(),letters,outline,str(kit.get("font","block")))
	if not word.is_empty():
		word.resize(mini(148,word.get_width()),34,Image.INTERPOLATE_LANCZOS)
		image.blend_rect(word,Rect2i(Vector2i.ZERO,word.get_size()),Vector2i(256-word.get_width()/2,93-word.get_height()/2))
	else:
		glyphs(image,str(kit["short"]).to_upper(),256,76,4,letters,outline)
	var front := number_art(str(no),34,number_color,outline)
	if bool(kit.get("frontNumber",true)) and not front.is_empty():
		if front.get_width()>36:
			front.resize(36,34,Image.INTERPOLATE_LANCZOS)
		image.blend_rect(front,Rect2i(Vector2i.ZERO,front.get_size()),Vector2i(291-front.get_width()/2,158-front.get_height()/2))
	var back := number_art(str(no),100,number_color,outline)
	if not back.is_empty() and back.get_width()>115:
		back.resize(115,100,Image.INTERPOLATE_LANCZOS)
	if not back.is_empty():
		var middle := back.get_width()/2
		var y := 121-back.get_height()/2
		image.blend_rect(back,Rect2i(middle,0,back.get_width()-middle,back.get_height()),Vector2i(0,y))
		image.blend_rect(back,Rect2i(0,0,middle,back.get_height()),Vector2i(512-middle,y))
	image.generate_mipmaps()
	var tex := ImageTexture.create_from_image(image)
	if textures.size() >= 64:
		textures.erase(textures.keys()[0])
	textures[key] = tex
	return tex


static func pants_texture(kit: Dictionary) -> Texture2D:
	var pants: Color = kit.get("pants",Color("#f4f1e7"))
	var stripe: Color = kit.get("stripe",pants)
	var key := str(pants)+":"+str(stripe)
	if pants_textures.has(key):
		return pants_textures[key]
	var img := Image.create(128,32,false,Image.FORMAT_RGBA8)
	img.fill(pants)
	for x in [32,96]:
		img.fill_rect(Rect2i(x,0,3,32),stripe)
	img.generate_mipmaps()
	var texture := ImageTexture.create_from_image(img)
	if pants_textures.size()>=32:
		pants_textures.erase(pants_textures.keys()[0])
	pants_textures[key] = texture
	return texture
