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

static func paw_size(kind: String) -> Vector3:
	if kind=="momonga":
		return Vector3(.178,.192,.172)
	if kind=="mie":
		return Vector3(.286,.226,.270)
	if kind.begins_with("yosi-"):
		return Vector3(.14,.16,.15)
	return Vector3(.230,.260,.240)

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

static func apply_kit(root: Node3D,jersey: StandardMaterial3D,helmet: StandardMaterial3D,visor: StandardMaterial3D = null) -> void:
	var mascot_jersey: StandardMaterial3D = root.get_meta("kit_material") as StandardMaterial3D if root.has_meta("kit_material") else null
	if mascot_jersey==null:
		mascot_jersey = jersey.duplicate() as StandardMaterial3D
		root.set_meta("kit_material",mascot_jersey)
	mascot_jersey.albedo_color = jersey.albedo_color
	mascot_jersey.albedo_texture = glb_texture(jersey.albedo_texture)
	var cap_index := 0
	for part in meshes(root):
		var name_lower := str(part.name).to_lower()
		if name_lower.begins_with("nativejersey"):
			part.material_override = mascot_jersey
		elif name_lower.begins_with("nativecap"):
			part.material_override = visor if cap_index==1 and visor!=null else helmet
			cap_index += 1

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
