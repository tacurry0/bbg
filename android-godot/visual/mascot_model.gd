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

static func apply_kit(root: Node3D,jersey: StandardMaterial3D,helmet: StandardMaterial3D) -> void:
	for part in meshes(root):
		var name_lower := str(part.name).to_lower()
		if name_lower.begins_with("nativejersey"):
			part.material_override = jersey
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
	var tex := load(path) as Texture2D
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
