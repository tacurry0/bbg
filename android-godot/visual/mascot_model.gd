extends RefCounted
## Native PackedScenes generated at build time from the pinned Web v323 mesh
## factories. No browser/JS renderer is shipped or needed on Android.
const BASE := "res://assets/generated/mascots/"
const KINDS := ["momonga","mochi","mochi-lion","mie","yosi-rabbit","yosi-bear","yosi-cat","yosi-pig","yosi-dog","yosi-chick"]

static func model_path(kind: String,role: String) -> String:
	var helmet := role in ["batter","runner","catcher"] and kind in ["mochi","mochi-lion","mie"]
	return BASE+kind+("-helmet" if helmet else "")+".glb"

static func instantiate(kind: String,role: String) -> Node3D:
	if not kind in KINDS:
		return null
	var path := model_path(kind,role)
	if not ResourceLoader.exists(path,"PackedScene"):
		return null
	var packed := load(path) as PackedScene
	if packed==null:
		return null
	return packed.instantiate() as Node3D

# Web v323 mochi-model.js / yosi-model.js rigSpec. The source sphere
# radius is 1; native unit_sphere diameter is 1. Store native diameters.
const LIMBS := {
	"momonga":[Vector3(.178,.192,.172),Vector3(.180,.168,.186),Vector3(.45,.59,.04),.158],
	"mochi":[Vector3(.230,.260,.240),Vector3(.224,.192,.250),Vector3(.42,.66,.04),.224],
	"mochi-lion":[Vector3(.230,.260,.240),Vector3(.224,.192,.250),Vector3(.42,.66,.04),.224],
	"mie":[Vector3(.286,.226,.270),Vector3(.300,.230,.280),Vector3(.30,.61,.04),.266],
	"yosi-rabbit":[Vector3(.122,.170,.148),Vector3(.168,.276,.208),Vector3(.25,.62,.025),.122],
	"yosi-bear":[Vector3(.144,.170,.158),Vector3(.184,.270,.232),Vector3(.30,.72,.025),.146],
	"yosi-cat":[Vector3(.130,.162,.152),Vector3(.170,.264,.216),Vector3(.285,.69,.025),.138],
	"yosi-pig":[Vector3(.138,.166,.154),Vector3(.180,.276,.220),Vector3(.29,.65,.025),.138],
	"yosi-dog":[Vector3(.130,.152,.152),Vector3(.196,.250,.226),Vector3(.335,.75,.025),.142],
	"yosi-chick":[Vector3(.132,.102,.104),Vector3(.156,.190,.166),Vector3(.52,1.01,.025),.142]
}

static func paw_size(kind: String) -> Vector3:
	return LIMBS.get(kind,LIMBS["mochi"])[0]

static func foot_size(kind: String) -> Vector3:
	return LIMBS.get(kind,LIMBS["mochi"])[1]

static func arm_anchor(kind: String,side: float) -> Vector3:
	var anchor: Vector3 = LIMBS.get(kind,LIMBS["mochi"])[2]
	anchor.x *= side
	return anchor

static func arm_width(kind: String) -> float:
	return float(LIMBS.get(kind,LIMBS["mochi"])[3])

static func fur_color(kind: String) -> Color:
	if kind=="yosi-dog":
		return Color("#eeeeee")
	if kind=="yosi-chick":
		return Color("#faf8e7")
	return Color("#fffefd")

static func meshes(root: Node) -> Array[MeshInstance3D]:
	var out: Array[MeshInstance3D] = []
	if root is MeshInstance3D:
		out.append(root as MeshInstance3D)
	for c in root.get_children():
		out.append_array(meshes(c))
	return out

# GLTFExporter retains Three.js V coordinates (upward) and flips the
# embedded canvas images. Godot's native-generated jersey and external
# expression PNGs are top-down; give only the exported mascot meshes a
# vertically flipped copy, never mutate the original texture.
static var glb_texture_cache: Dictionary = {}

static func glb_texture(source: Texture2D) -> Texture2D:
	if source==null:
		return null
	var key := source.get_instance_id()
	if glb_texture_cache.has(key):
		return glb_texture_cache[key]["texture"]
	var img := source.get_image()
	if img==null or img.is_empty():
		return source
	img = img.duplicate() as Image
	if img.is_compressed() and img.decompress()!=OK:
		return source
	img.clear_mipmaps()
	img.flip_y()
	img.generate_mipmaps()
	var tex := ImageTexture.create_from_image(img)
	if glb_texture_cache.size()>=96:
		glb_texture_cache.erase(glb_texture_cache.keys()[0])
	# Keep source alive so the instance ID cannot be reused for another image.
	glb_texture_cache[key] = {"source":source,"texture":tex}
	return tex

const JerseyArt = preload("res://visual/jersey_art.gd")
static var logos: Dictionary = {}

static func cap_logo(mark: String,cap: Color) -> Texture2D:
	var word := mark.to_upper().left(4)
	var ink := Color("#172033") if cap.get_luminance()>.46 else Color.WHITE
	var edge := Color.WHITE if ink!=Color.WHITE else Color("#172033")
	var key := word+":"+str(ink)
	if logos.has(key):
		return logos[key]
	var img := Image.create(128,128,false,Image.FORMAT_RGBA8)
	img.fill(Color.TRANSPARENT)
	var art := JerseyArt.word_art(word,ink,edge)
	if not art.is_empty():
		var factor := minf(108.0/float(art.get_width()),88.0/float(art.get_height()))
		art.resize(maxi(1,roundi(art.get_width()*factor)),maxi(1,roundi(art.get_height()*factor)),Image.INTERPOLATE_LANCZOS)
		img.blend_rect(art,Rect2i(Vector2i.ZERO,art.get_size()),(img.get_size()-art.get_size())/2)
	img.flip_y()
	img.generate_mipmaps()
	var tex := ImageTexture.create_from_image(img)
	if logos.size()>=64:
		logos.erase(logos.keys()[0])
	logos[key] = tex
	return tex

static func apply_kit(root: Node3D,jersey: StandardMaterial3D,helmet: StandardMaterial3D,visor: StandardMaterial3D = null,mark: String = "N") -> void:
	var mascot_jersey: StandardMaterial3D = root.get_meta("kit_material") as StandardMaterial3D if root.has_meta("kit_material") else null
	if mascot_jersey==null:
		mascot_jersey = jersey.duplicate() as StandardMaterial3D
		root.set_meta("kit_material",mascot_jersey)
	mascot_jersey.albedo_color = jersey.albedo_color
	mascot_jersey.albedo_texture = glb_texture(jersey.albedo_texture)
	for part in meshes(root):
		var name_lower := str(part.name).to_lower()
		if name_lower.begins_with("nativejersey"):
			part.material_override = mascot_jersey
		elif name_lower.begins_with("nativecaplogo"):
			var mat := part.material_override as StandardMaterial3D
			if mat==null:
				var original := part.get_active_material(0) as StandardMaterial3D
				mat = original.duplicate() as StandardMaterial3D if original!=null else StandardMaterial3D.new()
				mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
				mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
				mat.albedo_color = Color.WHITE
				part.material_override = mat
			mat.albedo_texture = cap_logo(mark,helmet.albedo_color)
		elif name_lower.begins_with("nativevisor"):
			part.material_override = visor if visor!=null else helmet
		elif name_lower.begins_with("nativecap"):
			part.material_override = helmet

static func expression(root: Node3D,kind: String,mode: String) -> void:
	var value := "neutral"
	if mode in ["happy","sad","blink","worried","surprise"]:
		value = "worried" if mode=="surprise" else mode
	if root.get_meta("face_expression","")==value:
		return
	root.set_meta("face_expression",value)
	var path := BASE+kind+"-"+value+".png"
	if not ResourceLoader.exists(path,"Texture2D"):
		path = BASE+kind+"-neutral.png"
	if not ResourceLoader.exists(path,"Texture2D"):
		return
	var tex := glb_texture(load(path) as Texture2D)
	for part in meshes(root):
		if not str(part.name).to_lower().begins_with("nativeface"):
			continue
		var mat := part.material_override as StandardMaterial3D
		if mat==null:
			var original := part.get_active_material(0) as StandardMaterial3D
			mat = original.duplicate() as StandardMaterial3D if original!=null else StandardMaterial3D.new()
			part.material_override = mat
		if mat.albedo_texture!=tex:
			mat.albedo_texture = tex
