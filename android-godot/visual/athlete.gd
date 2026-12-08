extends Node3D
## NIGHTBALL chibi athlete. Proportions and face are adapted from the Web edition.
## Original joint-target animation; the real ball and match rules stay independent.
const UNIFORM = preload("res://assets/models/jersey.glb")
const ClassicShapes = preload("res://visual/classic_shapes.gd")
const JerseyArt = preload("res://visual/jersey_art.gd")
const Mascots = preload("res://visual/mascot_model.gd")
var visual_factor: float = 1.0
var mascot: Node3D
var mascot_kind: String = "normal"
var human_visibility: Dictionary = {}
var mascot_paws: Array[MeshInstance3D] = []
var mascot_arms: Array[MeshInstance3D] = []
var mascot_feet: Array[MeshInstance3D] = []
var web_match_visual := false
var shoe_material: StandardMaterial3D
var elbow_guard: MeshInstance3D
var active_kit: Dictionary = {}
var sleeve_material: StandardMaterial3D
var smile: Node3D
var front_number: Label3D
var chest_mark: Label3D
var uniform_trim: StandardMaterial3D
var helmet_shell: MeshInstance3D
var visor_mesh: MeshInstance3D
var contact_shadow: MeshInstance3D
static var shadow_material: ShaderMaterial
static var meshes: Dictionary = {}
static var shared_materials: Dictionary = {}
var jersey: Array[MeshInstance3D] = []
var eyes: Array[Node3D] = []
var brows: Array[MeshInstance3D] = []
var torso: Node3D
var head: Node3D
var hands: Array[Node3D] = []
var feet: Array[Node3D] = []
var upper_arms: Array[MeshInstance3D] = []
var forearms: Array[MeshInstance3D] = []
var sleeves: Array[MeshInstance3D] = []
var cuffs: Array[MeshInstance3D] = []
var elbows: Array[MeshInstance3D] = []
var knees: Array[MeshInstance3D] = []
var shoulder_rounds: Array[MeshInstance3D] = []
var pants_material: StandardMaterial3D
var thighs: Array[MeshInstance3D] = []
var shins: Array[MeshInstance3D] = []
var socks: Array[MeshInstance3D] = []
var glove: Node3D
var bat_root: Node3D
var bat: MeshInstance3D
var mouth: MeshInstance3D
var number: Label3D
var cap_logo: Label3D
var role: String = "fielder"
var team := Color("#be4259")
var skin := Color("#f1c6a2")
const PANTS := Color("#f4f1e7")
const INK := Color("#293044")
const FACE_INK := Color("#25242c")
const BLUSH := Color("#db9a8a")
var current_pose: String = "ready"
var pose_time: float = 0.0
var expression: String = "normal"
var player_no: int = 7
var handedness: String = "R"
var motion_style: int = 0
var jersey_material: StandardMaterial3D
var kit_key: String = ""
var visual_quality: int = 1
var face_material: StandardMaterial3D
static var stripe_textures: Dictionary = {}
var helmet_material: StandardMaterial3D
var visor_material: StandardMaterial3D
var leg_material: StandardMaterial3D
var socks_material: StandardMaterial3D

func pivot(parent: Node3D, p: Vector3 = Vector3.ZERO) -> Node3D:
	var n := Node3D.new()
	parent.add_child(n)
	n.position = p
	return n

static func surface(c: Color, roughness: float = 0.76) -> StandardMaterial3D:
	var key := str(c) + ":" + str(roughness)
	if shared_materials.has(key):
		return shared_materials[key]
	var m := StandardMaterial3D.new()
	m.albedo_color = c
	m.roughness = roughness
	shared_materials[key] = m
	return m

static func unit_sphere() -> SphereMesh:
	if not meshes.has("sphere"):
		var m := SphereMesh.new()
		m.radius = 0.5
		m.height = 1.0
		m.radial_segments = 24
		m.rings = 16
		meshes["sphere"] = m
	return meshes["sphere"]

static func head_sphere() -> SphereMesh:
	if not meshes.has("head"):
		var m := SphereMesh.new()
		m.radius = 0.5
		m.height = 1.0
		m.radial_segments = 40
		m.rings = 28
		meshes["head"] = m
	return meshes["head"]

static func distant_sphere(quality: int, large: bool) -> SphereMesh:
	var key := "lod:%d:%s" % [quality,str(large)]
	if not meshes.has(key):
		var m := SphereMesh.new()
		m.radius = 0.5
		m.height = 1.0
		m.radial_segments = (16 if large else 12) if quality==0 else (24 if large else 16)
		m.rings = (10 if large else 8) if quality==0 else (16 if large else 10)
		meshes[key] = m
	return meshes[key]

static func cylinder(top: float, bottom: float) -> CylinderMesh:
	var key := str(top) + ":" + str(bottom)
	if not meshes.has(key):
		var m := CylinderMesh.new()
		m.top_radius = top
		m.bottom_radius = bottom
		m.height = 1.0
		m.radial_segments = 20
		meshes[key] = m
	return meshes[key]

func shape(parent: Node3D, mesh: Mesh, p: Vector3, material: StandardMaterial3D, detail: bool = false) -> MeshInstance3D:
	var n := MeshInstance3D.new()
	n.mesh = mesh
	if role=="fielder" and visual_quality<2:
		if mesh==unit_sphere():
			n.mesh = distant_sphere(visual_quality,false)
		elif mesh==head_sphere():
			n.mesh = distant_sphere(visual_quality,true)
	n.material_override = material
	parent.add_child(n)
	n.position = p
	if detail:
		n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		n.visibility_range_end = 25.0 if visual_quality==0 else (35.0 if visual_quality==1 else 48.0)
	return n

func oval(parent: Node3D, p: Vector3, dimensions: Vector3, material: StandardMaterial3D, detail: bool = false) -> MeshInstance3D:
	var n := shape(parent, unit_sphere(), p, material, detail)
	n.scale = dimensions
	return n

func tube(parent: Node3D, p: Vector3, top: float, bottom: float, length: float, material: StandardMaterial3D, detail: bool = false) -> MeshInstance3D:
	var n := shape(parent, cylinder(top, bottom), p, material, detail)
	n.scale.y = length
	return n

func line(n: MeshInstance3D, a: Vector3, b: Vector3) -> void:
	var d := b - a
	n.position = (a + b) * 0.5
	n.quaternion = Quaternion(Vector3.UP, d.normalized()) if d.length_squared() > 0.000001 else Quaternion.IDENTITY
	n.scale = Vector3(1.0, maxf(0.001, d.length()), 1.0)

func face_label(parent: Node3D, value: String, p: Vector3, scale_value: float, back: bool = false) -> Label3D:
	var l := Label3D.new()
	l.text = value
	l.font_size = 48
	l.pixel_size = scale_value
	l.modulate = Color("#fff9df")
	l.outline_size = 3
	l.outline_modulate = Color("#263146")
	l.visibility_range_end = 35.0
	parent.add_child(l)
	l.position = p
	if back:
		l.rotation.y = PI
	return l

func apply_uniform_mesh(node: Node) -> void:
	if node is MeshInstance3D:
		var part := node as MeshInstance3D
		if str(part.name).to_lower().contains("piping"):
			part.hide()
		else:
			part.mesh = JerseyArt.with_uv(part.mesh)
			part.material_override = jersey_material
			jersey.append(part)
	for child in node.get_children():
		apply_uniform_mesh(child)

func build(color: Color, player_role: String = "fielder", no: int = 7) -> void:
	team = color
	role = player_role
	player_no = no
	visual_factor = (1.70 if role=="catcher" else 2.0)/canonical_scale(role)
	var skin_options: Array[Color] = [Color("#d3a383"), Color("#ba896a"), Color("#e0ae8d"), Color("#b78367")]
	skin = skin_options[posmod(no, skin_options.size())]
	var skin_mat := surface(skin,0.68).duplicate() as StandardMaterial3D
	face_material = skin_mat
	# A little fill on skin only keeps faces readable under the visor.
	skin_mat.emission_enabled = true
	skin_mat.emission = skin
	skin_mat.emission_energy_multiplier = 0.14
	pants_material = surface(PANTS,0.92).duplicate() as StandardMaterial3D
	var pants_mat := pants_material
	leg_material = surface(PANTS,0.92).duplicate() as StandardMaterial3D
	socks_material = surface(team,0.86).duplicate() as StandardMaterial3D
	shoe_material = surface(INK,0.50).duplicate() as StandardMaterial3D
	var shoe_mat := shoe_material
	var dark := surface(FACE_INK, 0.34)
	var gold := surface(Color("#f2cf63"),.26).duplicate() as StandardMaterial3D
	gold.metallic = .72
	jersey_material = surface(team,0.91).duplicate() as StandardMaterial3D
	jersey_material.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
	sleeve_material = surface(team,0.88).duplicate() as StandardMaterial3D
	helmet_material = surface(team.darkened(0.16),0.30 if role in ["batter", "runner", "catcher"] else 0.96).duplicate() as StandardMaterial3D
	helmet_material.cull_mode = BaseMaterial3D.CULL_DISABLED
	if role in ["batter","runner","catcher"]:
		helmet_material.clearcoat_enabled = true
		helmet_material.clearcoat = 0.72
		helmet_material.clearcoat_roughness = 0.26
	visor_material = helmet_material.duplicate() as StandardMaterial3D
	uniform_trim = surface(team.lightened(0.20),0.72).duplicate() as StandardMaterial3D
	build_contact_shadow()
	torso = pivot(self, Vector3(0, 0.58, 0))
	var shirt := UNIFORM.instantiate() as Node3D
	torso.add_child(shirt)
	shirt.position = Vector3(0,-0.58,0)
	shirt.scale = Vector3.ONE*visual_factor
	apply_uniform_mesh(shirt)
	oval(torso, body_point(Vector3(0,.415,0)),Vector3(.464,.256,.412)*visual_factor,pants_mat)
	tube(torso,body_point(Vector3(0,.46,0)),.268*visual_factor,.263*visual_factor,.046*visual_factor,uniform_trim)
	var buckle := BoxMesh.new()
	buckle.size = Vector3(.074,.054,.030)*visual_factor
	shape(torso,buckle,body_point(Vector3(0,.46,.264)),gold,true)
	oval(torso,body_point(Vector3(0,1.083,0)),Vector3(.216,.228,.216)*visual_factor,skin_mat)
	# Oversized round head, compact body and oversized shoes are deliberate.
	head = pivot(torso,body_point(Vector3(0,1.29 if role=="batter" else 1.36,0)))
	var face_mesh := shape(head,head_sphere(),Vector3.ZERO,skin_mat)
	face_mesh.scale = Vector3(.86,.80,.81)
	head.scale = Vector3(.72,.72,.70)*visual_factor
	for sign_value in [-1, 1]:
		var sign_f := float(sign_value)
		oval(head, Vector3(sign_f*.401,-.055,.020),Vector3(.126,.166,.134), skin_mat)
		var eye := pivot(head, Vector3(sign_f*.143,-.007,.377))
		eyes.append(eye)
		oval(eye, Vector3.ZERO, Vector3(.146,.184,.060), dark, true)
		oval(eye, Vector3(-.020,.033,.029),Vector3(.042,.050,.020),glint(), true)
		oval(eye, Vector3(.025,-.030,.028),Vector3(.016,.018,.012),glint(), true)
		var cheek := oval(head, Vector3(sign_f*.227,-.112,.326),Vector3(.142,.052,.024),surface(Color("#e6a08b"),.90), true)
		cheek.rotation.y = sign_f*.42
		var brow := oval(head, Vector3(sign_f*.143,.103,.374),Vector3(.104,.026,.028),surface(Color("#574237")), true)
		brows.append(brow)
		brow.rotation.z = sign_f * -0.12
	oval(head, Vector3(0,-.090,.399),Vector3(.054,.042,.050), skin_mat, true)
	mouth = oval(head,Vector3(0,-.173,.374),Vector3(.10,.033,.025),surface(Color("#70463f")),true)
	var lip := surface(Color("#70463f"),0.82).duplicate() as StandardMaterial3D
	lip.cull_mode = BaseMaterial3D.CULL_DISABLED
	smile = shape(head,ClassicShapes.smile_mesh(),Vector3.ZERO,lip,true)
	mouth.hide()
	var helmet_role: bool = role in ["batter","runner","catcher"]
	helmet_shell = shape(head,ClassicShapes.crown(helmet_role,web_match_visual),Vector3.ZERO,helmet_material)
	if web_match_visual and helmet_role:
		helmet_material.metallic = 0.03
	visor_mesh = shape(head,ClassicShapes.visor(helmet_role),Vector3.ZERO,visor_material)
	if helmet_role:
		for sign_value in [-1,1]:
			var sign_f := float(sign_value)
			oval(head,Vector3(sign_f*.412,-.077,.048),Vector3(.140,.286,.206),helmet_material)
			if not web_match_visual:
				oval(head,Vector3(sign_f*.478,-.045,.075),Vector3(.020,.070,.080),surface(Color("#26313e"),0.56),true)
	else:
		oval(head,Vector3(0,.435,0),Vector3(.068,.034,.068),helmet_material,true)
	cap_logo = face_label(head,"N",Vector3(0,.242,.436 if helmet_role else .408),0.0035)
	number = face_label(torso,"%02d" % player_no,Vector3(0,0.267,-0.259),0.0056,true)
	chest_mark = face_label(torso,"NIGHT",Vector3(0,0.367,0.281),0.0018)
	front_number = face_label(torso,"%02d" % player_no,Vector3(0.105,0.203,0.264),0.0026)
	var collar := TorusMesh.new()
	collar.inner_radius = .092*visual_factor
	collar.outer_radius = .138*visual_factor
	collar.rings = 16
	collar.ring_segments = 8
	shape(torso,collar,body_point(Vector3(0,1.01,0)),uniform_trim,true)
	# Round hands, short connected sleeves and legs, large cleats.
	for i in range(2):
		var side := -1.0 if i == 0 else 1.0
		upper_arms.append(tube(torso, Vector3.ZERO, 0.08*visual_factor,.073*visual_factor,1,skin_mat))
		forearms.append(tube(torso, Vector3.ZERO, 0.063*visual_factor,.058*visual_factor,1,skin_mat))
		sleeves.append(tube(torso, Vector3.ZERO, 0.099*visual_factor,.086*visual_factor,1,sleeve_material))
		cuffs.append(tube(torso,Vector3.ZERO,0.084*visual_factor,.084*visual_factor,.04,uniform_trim,true))
		shoulder_rounds.append(oval(torso,Vector3.ZERO,Vector3(.140,.140,.140)*visual_factor,sleeve_material))
		elbows.append(oval(torso,Vector3.ZERO,Vector3(.126,.126,.126)*visual_factor,skin_mat))
		if web_match_visual:
			shoulder_rounds.back().hide()
			elbows.back().hide()
		var hand := pivot(torso)
		hands.append(hand)
		oval(hand, Vector3.ZERO, Vector3(.190,.210,.204)*visual_factor,pants_mat if role == "batter" else skin_mat)
		# Source wristband and palm patch are attached to the visual hand,
		# not the release/grip pivot itself.
		var wrist := tube(hand,Vector3(0,.0546,-.01224)*visual_factor,.0722*visual_factor,.0722*visual_factor,.0441*visual_factor,uniform_trim,true)
		wrist.name = "Wristband"
		if role == "batter":
			oval(hand,Vector3(0,.00525,.0561)*visual_factor,Vector3(.1482,.1428,.08568)*visual_factor,uniform_trim,true)
		thighs.append(tube(self, Vector3.ZERO, 0.10*visual_factor,.094*visual_factor,1,leg_material))
		shins.append(tube(self,Vector3.ZERO,0.079*visual_factor,.074*visual_factor,1,leg_material))
		knees.append(oval(self,Vector3.ZERO,Vector3(.18,.18,.18)*visual_factor,pants_mat))
		if web_match_visual:
			knees.back().hide()
		socks.append(tube(self, Vector3.ZERO, 0.079*visual_factor,.079*visual_factor,1,socks_material))
		var foot := pivot(self)
		feet.append(foot)
		oval(foot, Vector3(0,.105,.075),Vector3(.250,.172,.454)*visual_factor,shoe_mat)
		if web_match_visual:
			# v323 stadium3d.js: the sole and upper patch inherit the
			# shoe ellipsoid scale. No extra round kneecap or stacked lace caps.
			oval(foot,Vector3(0,.105-.04472*visual_factor,.075),Vector3(.235,.03784,.41768)*visual_factor,pants_mat,true)
			oval(foot,Vector3(0,.105+.01548*visual_factor,.075-.01135*visual_factor),Vector3(.220,.04472,.21792)*visual_factor,pants_mat,true)
		else:
			oval(foot, Vector3(0,.037,.075),Vector3(.253,.052,.45)*visual_factor,pants_mat)
			oval(foot,Vector3(0,.105+.075*visual_factor,.10),Vector3(.176,.052,.30)*visual_factor,pants_mat,true)
			oval(foot,Vector3(0,.105+.095*visual_factor,.15),Vector3(.124,.030,.16)*visual_factor,helmet_material,true)
			for lace in range(2):
				oval(foot,Vector3(0,.105+.115*visual_factor,.075+.046*float(lace)),Vector3(0.115,0.018,0.025),pants_mat,true)
	if role == "batter":
		bat_root = pivot(torso)
		bat_root.scale = Vector3.ONE*visual_factor
		bat = tube(bat_root,Vector3(0,.71,0),.076,.048,.58,surface(Color("#f1d59d"),.26))
		oval(bat_root,Vector3(0,1.00,0),Vector3(.150,.044,.150),surface(Color("#f1d59d"),.26),true)
		tube(bat_root,Vector3(0,.21,0),.047,.036,.36,surface(Color("#281812"),.38))
		tube(bat_root,Vector3(0,.41,0),.053,.051,.038,gold,true)
		tube(bat_root,Vector3(0,-.08,0),.039,.038,.28,surface(Color("#1d262b"),.84))
		oval(bat_root,Vector3(0,-.23,0),Vector3(.128,.052,.128),surface(Color("#281812"),.38))
	elif role != "runner":
		glove = pivot(hands[0])
		# Web attaches the mitt to the ellipsoidal hand. Convert its
		# inherited radii to native diameters without moving the hand.
		var mitt_scale := 1.4 if role=="catcher" else 1.18
		var glove_mat := surface(Color("#965d38"),.74)
		var mitt := oval(glove,Vector3(0,0,.0102)*visual_factor,Vector3(.190*mitt_scale,.2835,.16116)*visual_factor,glove_mat)
		mitt.name = "GloveShell"
		var pocket := oval(glove,Vector3(0,0,.07548)*visual_factor,Vector3(.1539,.210,.05712)*visual_factor,surface(Color("#633723"),.92),true)
		pocket.name = "GlovePocket"
		var welt := surface(Color("#c79162"),.85)
		for k in range(7):
			var angle := lerpf(-.6,PI+.6,float(k)/6.0)
			oval(glove,Vector3(.079*cos(angle),.108*sin(angle),.084)*visual_factor,Vector3(.019,.014,.014)*visual_factor,welt,true)
	if role == "catcher":
		oval(torso, Vector3(0, 0.28, 0.22), Vector3(0.52, 0.53, 0.15), surface(INK))
		for i in range(5):
			var bar := tube(head, Vector3(0, -0.20 + float(i) * 0.095, 0.48), 0.019, 0.019, 0.68, surface(INK, 0.46))
			bar.rotation.z = PI / 2
		for side in [-1, 1]:
			tube(head, Vector3(float(side) * 0.26, 0, 0.477), 0.021, 0.021, 0.44, surface(INK))
	active_kit = {"shirt":team,"trim":team.lightened(0.20),"letters":Color.WHITE,"short":"NIGHT","mark":"N","pattern":"plain"}
	if role=="batter":
		elbow_guard = oval(torso,Vector3.ZERO,Vector3(.152,.184,.152)*visual_factor,helmet_material,true)
	refresh_jersey_art()
	pose("ready",0.0)
	face("normal")

func build_contact_shadow() -> void:
	if shadow_material == null:
		var shader := Shader.new()
		shader.code = """shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, cull_disabled, shadows_disabled;
void fragment(){
 float r=length((UV-vec2(0.5))*2.0);
 ALBEDO=vec3(0.02,0.06,0.035);
 ALPHA=(1.0-smoothstep(0.12,0.98,r))*0.32;
}"""
		shadow_material = ShaderMaterial.new()
		shadow_material.shader = shader
	var plane := PlaneMesh.new()
	plane.size = Vector2(1.65,1.65)
	contact_shadow = MeshInstance3D.new()
	contact_shadow.mesh = plane
	contact_shadow.material_override = shadow_material
	contact_shadow.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	contact_shadow.visibility_range_end = 110.0
	add_child(contact_shadow)
	contact_shadow.position.y = 0.085

func refresh_jersey_art() -> void:
	if active_kit.is_empty():
		return
	jersey_material.albedo_color = Color.WHITE
	jersey_material.albedo_texture = JerseyArt.texture(active_kit,player_no)
	jersey_material.uv1_triplanar = false
	jersey_material.uv1_scale = Vector3.ONE
	sleeve_material.albedo_color = active_kit.get("sleeve",active_kit["trim"] if active_kit.get("pattern")=="contrast" else active_kit["shirt"])
	pants_material.albedo_color = active_kit.get("pants",PANTS)
	leg_material.albedo_color = Color.WHITE
	leg_material.albedo_texture = JerseyArt.pants_texture(active_kit)
	socks_material.albedo_color = active_kit.get("socks",active_kit.get("cap",team))
	if shoe_material!=null:
		shoe_material.albedo_color = active_kit.get("cap",team)
	number.hide()
	front_number.hide()
	chest_mark.hide()
	if is_instance_valid(mascot):
		Mascots.apply_kit(mascot,jersey_material,helmet_material,visor_material,str(active_kit.get("mark","N")))

func set_kit(kit: Dictionary) -> void:
	var key := str(kit)
	if kit_key == key:
		return
	kit_key = key
	active_kit = kit.duplicate()
	team = kit["cap"]
	helmet_material.albedo_color = kit.get("helmet",kit["cap"]) if role in ["batter","runner","catcher"] else kit["cap"]
	visor_material.albedo_color = kit.get("visor",helmet_material.albedo_color)
	uniform_trim.albedo_color = kit["trim"]
	cap_logo.text = kit["mark"]
	var cap_color := helmet_material.albedo_color
	var bright := cap_color.r*.299+cap_color.g*.587+cap_color.b*.114>.588
	cap_logo.modulate = Color("#172033") if bright else Color.WHITE
	cap_logo.outline_modulate = Color.WHITE if bright else Color("#1d2633")
	refresh_jersey_art()

func set_uniform(color: Color) -> void:
	if team == color and kit_key.is_empty():
		return
	kit_key = ""
	team = color
	active_kit = {"shirt":color,"trim":color.lightened(0.20),"letters":Color.WHITE,"short":"NIGHT","mark":"N","pattern":"plain"}
	helmet_material.albedo_color = color.darkened(0.16)
	visor_material.albedo_color = helmet_material.albedo_color
	uniform_trim.albedo_color = color.lightened(0.20)
	cap_logo.text = "N"
	refresh_jersey_art()

func set_number(value: int) -> void:
	player_no = value
	number.text = "%02d" % value
	front_number.text = "%02d" % value
	refresh_jersey_art()

func face(mode: String) -> void:
	expression = mode
	if not is_instance_valid(mouth):
		return
	if is_instance_valid(mascot):
		Mascots.expression(mascot,mascot_kind,mode)
		return
	mouth.visible = mode in ["happy","surprise","sad"]
	smile.visible = not mouth.visible
	mouth.scale = Vector3(0.14, 0.075, 0.035) if mode == "happy" else (Vector3(0.067, 0.067, 0.035) if mode == "surprise" else Vector3(0.10, 0.033, 0.035))
	for i in range(2):
		var sign_f := -1.0 if i == 0 else 1.0
		brows[i].rotation.z = sign_f * (0.30 if mode == "focus" else (-.35 if mode=="sad" else -.08))

func blink(clock: float) -> void:
	var cycle := fposmod(clock + float(player_no) * 0.73, 4.1)
	var openness := 1.0
	if cycle > 3.93:
		openness = maxf(0.09, absf(cycle - 4.015) / 0.085)
	if is_instance_valid(mascot):
		Mascots.expression(mascot,mascot_kind,"blink" if openness<.55 else expression)
		return
	if expression == "happy":
		openness *= 0.67
	elif expression == "surprise":
		openness *= 1.12
	for eye in eyes:
		eye.scale.y = openness

func arm(i: int, hand: Vector3, bend: Vector3) -> void:
	var sign_f := -1.0 if i == 0 else 1.0
	var shoulder := body_point(Vector3(sign_f*.245,.94,0))
	var elbow := shoulder.lerp(hand, 0.53) + bend
	line(upper_arms[i], shoulder, elbow)
	var sleeve_end := shoulder.lerp(elbow,0.83)
	line(sleeves[i],shoulder,sleeve_end)
	line(cuffs[i],shoulder.lerp(elbow,0.70),sleeve_end)
	shoulder_rounds[i].position = shoulder-Vector3(sign_f*.025*visual_factor,0,0)
	elbows[i].position = elbow
	if role=="batter" and i==(1 if handedness=="L" else 0) and is_instance_valid(elbow_guard):
		elbow_guard.position = elbow+Vector3(0,0,.030)
	line(forearms[i], elbow, hand)
	hands[i].position = hand

func leg(i: int, foot: Vector3, knee_forward: float) -> void:
	var side := -1.0 if i == 0 else 1.0
	var hip := torso.transform*body_point(Vector3(side*.15,.46,0))
	var ankle := foot + Vector3(0, 0.13, 0)
	var knee := hip.lerp(ankle, 0.5) + Vector3(0, 0, knee_forward)
	line(thighs[i], hip, knee)
	line(shins[i], knee, ankle)
	knees[i].position = knee
	line(socks[i], knee.lerp(ankle, 0.64), ankle)
	feet[i].position = foot

func mirror(v: Vector3) -> Vector3:
	return Vector3(-v.x,v.y,v.z)

func set_visual_skin(tint: Color) -> void:
	skin = tint
	face_material.albedo_color = skin
	face_material.emission = skin

const Forms = preload("res://visual/form_motion.gd")
var pitch_form := "overhand"
var bat_form := "standard"
var from_set := false
var pitch_progress := 0.0
var gait: Dictionary = Forms.movement({})

func set_motion_profile(profile: Dictionary) -> void:
	pitch_form = Forms.pitching(profile)
	bat_form = Forms.batting(profile)
	gait = Forms.movement(profile)

func set_player_identity(no: int,hand: String = "R",style: int = 0) -> void:
	if player_no != no:
		set_number(no)
		var tones: Array[Color] = [Color("#d3a383"),Color("#ba896a"),Color("#e0ae8d"),Color("#b78367")]
		set_visual_skin(tones[posmod(no,tones.size())])
	handedness = "L" if hand == "L" else "R"
	motion_style = clampi(style,0,2)
	if is_instance_valid(glove):
		var target := hands[1] if handedness == "L" else hands[0]
		if glove.get_parent() != target:
			glove.reparent(target,false)
			glove.position = Vector3.ZERO

func grip_bat(grip: Vector3, axis: Vector3) -> void:
	var lefty := handedness == "L"
	if lefty:
		grip = mirror(grip)
		axis = mirror(axis)
	var d := axis.normalized()
	# Grip placement is presentation-only; hit contact is evaluated by BallSim.
	grip.y += .27
	bat_root.position = grip
	bat_root.quaternion = Quaternion(Vector3.UP,d)
	arm(0 if lefty else 1,grip+d*(.015*visual_factor),Vector3(-.07 if lefty else .07,-.10,-.04))
	arm(1 if lefty else 0,grip-d*(.120*visual_factor),Vector3(.075 if lefty else -.075,-.09,-.03))

func release_point() -> Vector3:
	return hands[0 if handedness == "L" else 1].global_position

func pose(mode: String, t: float) -> void:
	current_pose = mode
	pose_time = t
	torso.position = Vector3(0, 0.58, 0)
	torso.rotation = Vector3.ZERO
	head.rotation = Vector3.ZERO
	var left := Vector3(-0.43, 0.10, 0.16)
	var right := Vector3(0.43, 0.10, 0.16)
	var left_foot := Vector3(-0.205, 0, 0)
	var right_foot := Vector3(0.205, 0, 0)
	var knee_bend := 0.035
	for foot in feet:
		foot.rotation = Vector3.ZERO
	if mode == "slide" or mode == "slide_head":
		var u := clampf(t,0.0,1.0)
		torso.position = Vector3(0,lerpf(0.58,0.24,u),-0.12*u)
		torso.rotation.x = -0.62*u
		head.rotation.x = 0.28*u
		left_foot = Vector3(-0.18,0,0.30*u)
		right_foot = Vector3(0.18,0,0.53*u)
		feet[0].rotation.x = -0.22*u
		feet[1].rotation.x = -0.22*u
		left = Vector3(-0.39,0.18,-0.12)
		right = Vector3(0.39,0.24,0.02)
		knee_bend = 0.09
		if mode=="slide_head":
			torso.rotation.x = 1.23*u
			left_foot.z = -0.44*u
			right_foot.z = -0.44*u
			left = Vector3(-0.27,0.32,0.65*u)
			right = Vector3(0.27,0.32,0.65*u)
	elif mode == "run":
		var cycle := t*13.5*float(gait["cadence"])+float(gait["phase"])
		var wave := sin(cycle)
		var kick := cos(cycle)
		torso.position.y += absf(wave)*0.055
		torso.rotation.x = float(gait["lean"])
		torso.rotation.y = wave*0.15
		torso.rotation.z = -wave*0.05
		head.rotation.y = -torso.rotation.y*0.6
		left = Vector3(-0.30,0.26-wave*0.10,wave*0.25*float(gait["arm"]))
		right = Vector3(0.30,0.26+wave*0.10,-wave*0.25*float(gait["arm"]))
		left_foot = Vector3(-0.18,maxf(0,kick)*0.19,-wave*0.34*float(gait["stride"]))
		right_foot = Vector3(0.18,maxf(0,-kick)*0.19,wave*0.34*float(gait["stride"]))
		feet[0].rotation.x = -wave*0.32
		feet[1].rotation.x = wave*0.32
		knee_bend = 0.09
	elif mode == "windup":
		var u := clampf(t,0.0,1.0)
		var gather := smoothstep(0.0,0.20,u)
		var lift := smoothstep(0.12,0.42,u)*(1.0-smoothstep(0.48,0.83,u))
		var drive := smoothstep(0.47,1.0,u)
		var load := smoothstep(0.24,0.57,u)*(1.0-smoothstep(0.65,1.0,u))
		torso.position = Vector3(-0.075*lift,0.58+0.045*lift,0.32*drive)
		torso.rotation.y = -0.93*load+0.27*drive
		torso.rotation.x = -0.14*lift
		head.rotation.y = -torso.rotation.y*0.55
		left_foot = Vector3(-0.20,0.38*lift,0.70*drive)
		right_foot = Vector3(0.20,0,-0.10)
		left = Vector3(-0.43,0.10,0.16).lerp(Vector3(-0.16,0.43,0.28),gather).lerp(Vector3(-0.32,0.26,0.27),drive)
		right = Vector3(0.43,0.10,0.16).lerp(Vector3(0.15,0.42,0.25),gather).lerp(Vector3(0.49,0.82,-0.35),load).lerp(Vector3(0.25,1.11,0.42),drive)
	elif mode == "throw":
		var u := clampf(t,0.0,1.0)
		var follow := smoothstep(0.0,0.76,u)
		# At t=0 keep exactly the v0.6 release pose and hand coordinates.
		torso.position = Vector3(0,0.58-0.14*follow,0.32+0.15*follow)
		torso.rotation.x = 0.46*follow
		torso.rotation.y = 0.27+0.49*follow
		head.rotation.y = -torso.rotation.y*0.38
		left_foot = Vector3(-0.20,0,0.70)
		right_foot = Vector3(0.20,0.24*sin(u*PI),-0.10+0.48*follow)
		left = Vector3(-0.32,0.26,0.27).lerp(Vector3(-0.17,0.07,-0.02),follow)
		right = Vector3(0.25,1.11,0.42).lerp(Vector3(-0.12,0.08,0.32),follow)
		var settle := smoothstep(1.0,2.0,t)
		torso.position = torso.position.lerp(Vector3(0,0.58,0),settle)
		torso.rotation = torso.rotation.lerp(Vector3.ZERO,settle)
		head.rotation = head.rotation.lerp(Vector3.ZERO,settle)
		left_foot = left_foot.lerp(Vector3(-0.205,0,0),settle)
		right_foot = right_foot.lerp(Vector3(0.205,0,0),settle)
		left = left.lerp(Vector3(-0.43,0.10,0.16),settle)
		right = right.lerp(Vector3(0.43,0.10,0.16),settle)
	elif mode in ["field_jump","field_wall","field_robbery","field_dive","field_stop","field_bobble"]:
		var u := clampf(t,0.0,1.0)
		var extend := minf(1.0,u*5.0)*(1.0-clampf((u-0.39)/0.61,0.0,1.0))
		var reach := sin(PI*clampf(u*1.65,0.0,1.0))
		if mode in ["field_jump","field_wall","field_robbery"]:
			var height := (1.0 if mode=="field_robbery" else 0.72)*reach
			torso.position.y += height
			left_foot.y += height
			right_foot.y += height
			torso.rotation.x = -0.16*extend
			left = Vector3(-0.29,0.72+0.86*extend,0.26+0.18*extend)
			right = Vector3(0.25,0.40,0.22)
		elif mode in ["field_dive","field_stop"]:
			torso.rotation.x = 1.45*extend
			torso.position.y = maxf(0.12,0.58-0.55*extend+0.16*reach)
			left = Vector3(-0.26,0.20,0.46+0.76*extend)
			right = Vector3(0.30,0.10,0.52*extend)
			left_foot.z = -0.38*extend
			right_foot.z = -0.38*extend
		else:
			torso.rotation.x = 0.62*reach
			torso.position.y -= 0.30*reach
			left = Vector3(-0.28,0.26,0.40+0.45*reach)
			right = Vector3(0.34,0.24,0.28+0.35*reach)
	elif mode == "field_low":
		var u := smoothstep(0.0,1.0,clampf(t,0.0,1.0))
		torso.position.y = lerpf(0.51,0.28,u)
		torso.rotation.x = lerpf(0.15,0.40,u)
		head.rotation.x = -0.18*u
		left_foot = Vector3(-0.32,0,0.10)
		right_foot = Vector3(0.28,0,-0.13)
		knee_bend = 0.22
		left = Vector3(-0.25,0.10,0.32).lerp(Vector3(-0.12,-0.14,0.60),u)
		right = Vector3(0.25,0.10,0.32).lerp(Vector3(0.14,0.03,0.46),u)
	elif mode == "field_high":
		var u := smoothstep(0.0,1.0,clampf(t,0.0,1.0))
		torso.position.y = 0.51+0.075*u
		torso.rotation.x = -0.10*u
		head.rotation.x = -0.28*u
		left_foot = Vector3(-0.26,0,0.13)
		right_foot = Vector3(0.25,0,-0.10)
		knee_bend = 0.08
		left = Vector3(-0.25,0.10,0.32).lerp(Vector3(-0.24,0.98,0.30),u)
		right = Vector3(0.25,0.10,0.32).lerp(Vector3(0.10,0.48,0.25),u)
	elif mode == "field_throw":
		var u := clampf(t,0.0,1.0)
		var collect := smoothstep(0.0,0.38,u)
		var drive := smoothstep(0.38,1.0,u)
		var follow := smoothstep(1.0,2.0,t)
		torso.position.y = lerpf(0.28,0.58,collect)-0.08*follow
		torso.rotation.x = lerpf(0.40,0.0,collect)+0.25*follow
		torso.rotation.y = -0.66*collect+0.96*drive+0.30*follow
		head.rotation.y = -torso.rotation.y*0.55
		left_foot = Vector3(-0.32,0,0.10+0.40*drive)
		right_foot = Vector3(0.28,0,-0.13+0.20*follow)
		knee_bend = lerpf(0.22,0.06,collect)
		left = Vector3(-0.12,-0.14,0.60).lerp(Vector3(-0.23,0.34,0.24),collect)
		right = Vector3(0.14,0.03,0.46).lerp(Vector3(0.50,0.70,-0.25),collect).lerp(Vector3(0.20,0.75,0.48),drive).lerp(Vector3(-0.16,0.10,0.28),follow)
	elif mode == "catch" or role == "catcher":
		torso.position.y = 0.34
		torso.rotation.x = 0.12
		left_foot = Vector3(-0.27, 0, 0.05)
		right_foot = Vector3(0.27, 0, 0.05)
		knee_bend = 0.21
		left = Vector3(-0.10, 0.41, 0.48)
		right = Vector3(0.35, 0.05, 0.14)
	elif mode == "celebrate":
		var wave := absf(sin(t*9.0))
		left = Vector3(-0.39,0.68+wave*0.20,0.16)
		right = Vector3(0.39,0.78+wave*0.24,0.16)
		torso.position.y += wave*0.07
		if is_instance_valid(mascot):
			left.x -= 0.12
			right.x += 0.12
			if mascot_kind=="yosi-chick":
				torso.rotation.z = sin(t*12.0)*0.12
			elif mascot_kind=="momonga":
				left.y += wave*0.18
				right.y += wave*0.18
		face("happy")
	elif role == "batter":
		left_foot = Vector3(-0.27, 0, 0.02)
		right_foot = Vector3(0.27, 0, -0.08)
		torso.position.y = 0.53
		knee_bend = 0.10
		torso.rotation.y = -0.26
		var form: Array = Forms.BAT[bat_form]
		var load_progress := Forms.batting_load(bat_form,pitch_progress)
		var idle := sin(t*3.1+float(player_no)*0.5)*0.012
		left_foot.x *= float(form[1])
		right_foot.x *= float(form[1])
		torso.position.y -= float(form[7])
		torso.rotation.y += float(form[0])
		left_foot.z += float(form[0])*0.34
		right_foot.z -= float(form[0])*0.12
		if mode == "bunt":
			torso.rotation.y = 0.16
			torso.position.y = 0.47
			head.rotation.y = -0.12
			knee_bend = 0.16
			grip_bat(Vector3(-0.23,0.47,0.40),Vector3(0.95,0.14,0.12))
		elif mode == "swing":
			var u := clampf(t,0.0,1.0)
			var recover := smoothstep(1.0,2.0,t)
			var load := smoothstep(0.0,0.23,u)
			var turn := smoothstep(0.0,0.75,u)
			torso.rotation.y = lerpf(lerpf(-0.26,-0.75,load),1.10,turn)
			torso.rotation.y = lerpf(torso.rotation.y,-0.26,recover)
			head.rotation.y = lerpf(-torso.rotation.y*0.66,0.22,recover)
			torso.rotation.x = 0.12*sin(u*PI)*(1.0-recover)
			left_foot.z += float(form[4])*0.65*smoothstep(0.0,0.45,u)*(1.0-recover)
			torso.rotation.y += (float(form[8])-0.65)*turn*(1.0-recover)
			var angle := lerpf(-1.18+float(form[5])+0.18,1.85+float(form[9])-1.45,smoothstep(0.0,0.82,u))
			var axis := Vector3(sin(angle),0.20+u*0.75,cos(angle)).normalized()
			var ready_axis := Vector3(-0.63,0.76,-0.12).normalized()
			axis = ready_axis.lerp(axis,load).normalized().lerp(ready_axis,recover).normalized()
			var grip := Vector3(-0.29,0.42,0.37).lerp(Vector3(0.04,0.36+u*0.12,0.34),load)
			grip = grip.lerp(Vector3(-0.29,0.42,0.37),recover)
			grip_bat(grip,axis)
			feet[1].rotation.y = -0.65*smoothstep(0.30,0.95,u)*(1.0-recover)
			torso.position.z = 0.08*smoothstep(0.30,0.90,u)*(1.0-recover)
		else:
			head.rotation.y = 0.22
			left_foot.y += float(form[2])*sin(load_progress*PI*0.82)
			left_foot.z -= load_progress*0.08
			grip_bat(Vector3(-0.29,0.42+idle+float(form[6])-0.87,0.37),Vector3(-0.63+idle+float(form[5])+0.18,0.76,-0.12))
	elif mode == "ready" and role == "fielder":
		torso.position.y = 0.51
		torso.rotation.x = 0.15
		left_foot.x = -0.27
		right_foot.x = 0.27
		knee_bend = 0.14
		left = Vector3(-0.25,0.10,0.32)
		right = Vector3(0.25,0.10,0.32)
	elif mode == "celebrate":
		left = Vector3(-0.39, 0.68, 0.02)
		right = Vector3(0.39, 0.78, 0.02)
		torso.position.y += absf(sin(t * 9.0)) * 0.07
	if role == "pitcher" and mode in ["windup","throw"]:
		var form: Array = Forms.PITCH[pitch_form]
		var u := clampf(t,0.0,1.0)
		var weight := smoothstep(0.24,0.74,u) if mode=="windup" else 1.0-smoothstep(0.0,0.7,u)
		# Use identical offset at windup end and throw start.
		right += Vector3((float(form[0])-0.76)*0.5,(float(form[1])-2.10)*0.5,0)*weight
		if mode=="windup":
			var lift := sin(u*PI)
			left_foot.y *= float(form[2])/0.48*(0.42 if from_set else 1.0)
			right += Vector3((float(form[3])-0.38)*0.4,(float(form[4])-1.35)*0.4,0)*lift
			torso.rotation.z += float(form[5])*lift
			if from_set:
				right = right.lerp(Vector3(0.15,0.42,0.25),1.0-smoothstep(0.0,0.24,u))
				left = left.lerp(Vector3(-0.16,0.43,0.28),1.0-smoothstep(0.0,0.24,u))
		else:
			torso.rotation.z -= float(form[5])*sin(u*PI)

	if handedness == "L":
		torso.position.x = -torso.position.x
		torso.rotation.y = -torso.rotation.y
		torso.rotation.z = -torso.rotation.z
		head.rotation.y = -head.rotation.y
		var old_left := left
		left = mirror(right)
		right = mirror(old_left)
		var old_foot := left_foot
		left_foot = mirror(right_foot)
		right_foot = mirror(old_foot)
		var old_rotation := feet[0].rotation
		feet[0].rotation = Vector3(feet[1].rotation.x,-feet[1].rotation.y,-feet[1].rotation.z)
		feet[1].rotation = Vector3(old_rotation.x,-old_rotation.y,-old_rotation.z)
	if role != "batter" or mode=="celebrate":
		arm(0, left, Vector3(-0.06, -0.045, -0.025))
		arm(1, right, Vector3(0.06, -0.045, -0.025))
	leg(0, left_foot, knee_bend)
	leg(1, right_foot, knee_bend)
	if is_instance_valid(mascot):
		update_mascot_limbs()

# The old gameplay root and hand transforms remain authoritative. Only the
# visual rig is enlarged to match Web v323. No change to release_point().
static func canonical_scale(player_role: String) -> float:
	return 1.24 if player_role=="batter" else (1.34 if player_role in ["pitcher","runner"] else (1.0 if player_role=="catcher" else 1.22))

func body_point(web_local: Vector3) -> Vector3:
	return web_local*visual_factor-Vector3(0,.58,0)

static func glint() -> StandardMaterial3D:
	var m := surface(Color("#fffaf0"),.34).duplicate() as StandardMaterial3D
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	return m

func set_mascot(kind: String) -> bool:
	if mascot_kind==kind and (kind=="normal" or is_instance_valid(mascot)):
		return true
	if is_instance_valid(mascot):
		mascot.free()
		mascot = null
	for part in mascot_paws+mascot_arms+mascot_feet:
		if is_instance_valid(part):
			part.free()
	mascot_paws.clear()
	mascot_arms.clear()
	mascot_feet.clear()
	for node in human_visibility:
		if is_instance_valid(node):
			node.visible = human_visibility[node]
	human_visibility.clear()
	mascot_kind = "normal"
	if is_instance_valid(glove):
		glove.scale = Vector3.ONE
	if kind=="normal":
		face(expression)
		return true
	var model := Mascots.instantiate(kind,role)
	if model==null:
		face(expression)
		return false
	# Hide human surfaces, not the gameplay rig. Equipment remains attached
	# to the same hands and the native motion clock remains unchanged.
	for child in torso.get_children():
		if child==bat_root or child in hands:
			continue
		hide_human(child)
	for child in get_children():
		if child==torso or child==contact_shadow or child in feet:
			continue
		hide_human(child)
	for hand in hands:
		for child in hand.get_children():
			if child!=glove:
				hide_human(child)
	for foot in feet:
		for child in foot.get_children():
			hide_human(child)
	mascot = model
	mascot_kind = kind
	if is_instance_valid(glove):
		glove.scale = Mascots.paw_size(kind)/Vector3(.190,.210,.204)
	torso.add_child(mascot)
	mascot.position = Vector3(0,-.58,0)
	mascot.scale = Vector3.ONE*visual_factor
	Mascots.apply_kit(mascot,jersey_material,helmet_material,visor_material,str(active_kit.get("mark","N")))
	var fur := surface(Mascots.fur_color(kind),.87)
	for i in range(2):
		var paw_size := Mascots.paw_size(kind)*visual_factor
		var foot_size := Mascots.foot_size(kind)*visual_factor
		mascot_paws.append(oval(hands[i],Vector3.ZERO,paw_size,fur))
		mascot_arms.append(oval(torso,Vector3.ZERO,Vector3.ONE*.20*visual_factor,fur))
		# Keep the native foot pivot and motion, but place the sculpted foot
		# above the ground based on its own source dimensions.
		mascot_feet.append(oval(feet[i],Vector3(0,foot_size.y*.5+.012,.03*visual_factor),foot_size,fur))
	update_mascot_limbs()
	face(expression)
	return true

func hide_human(node: Node) -> void:
	if node is Node3D:
		human_visibility[node] = node.visible
		node.hide()

func update_mascot_limbs() -> void:
	for i in range(2):
		var side := -1.0 if i==0 else 1.0
		var anchor := body_point(Mascots.arm_anchor(mascot_kind,side))
		var end := hands[i].position
		var arm_mesh := mascot_arms[i]
		arm_mesh.position = anchor.lerp(end,.5)
		var delta := end-anchor
		if delta.length_squared()>.00001:
			arm_mesh.quaternion = Quaternion(Vector3.UP,delta.normalized())
		var width := Mascots.arm_width(mascot_kind)*visual_factor
		arm_mesh.scale = Vector3(width,maxf(width,delta.length()+width*.50),width*(.55 if mascot_kind=="yosi-chick" else 1.0))


# Live source poses use the Web action clock and local joint targets.
# Keep the existing native rig and its pitch/stance poses intact.
func source_live_stance(time: float,running: bool,pace: float) -> Dictionary:
	current_pose = "run" if running else "ready"
	pose_time = time
	var cycle := Forms.source_cycle(time,gait,pace,is_instance_valid(mascot))
	var sprint := sin(cycle)*pace if running else 0.0
	var idle := sin(time*3.4+float(player_no)*1.1) if not running and time>0.0 else 0.0
	var bob := absf(sin(cycle))*0.065*pace if running else 0.0
	torso.position = Vector3(0,0.58+(-0.045-absf(sprint)*0.025 if running else -0.010+idle*0.010),0)
	torso.rotation = Vector3(float(gait["lean"])*pace,sprint*0.12*float(gait["arm"]),sprint*0.09) if running else Vector3.ZERO
	head.rotation = Vector3.ZERO
	var hand_points: Array[Vector3] = []
	var foot_points: Array[Vector3] = []
	for i in range(2):
		var side := -1.0 if i==0 else 1.0
		var kick := maxf(0.0,cos(cycle)*side)*pace if running else 0.0
		foot_points.append(Vector3(side*0.17,0.12+kick*0.15,0.10+side*sprint*0.30*float(gait["stride"])))
		hand_points.append(Vector3(side*(0.27 if running else 0.4),0.67+(0.15-side*sprint*0.12*float(gait["arm"]) if running else 0.0),0.10-side*sprint*0.26*float(gait["arm"])))
		feet[i].rotation = Vector3(-side*sprint*0.30 if running else 0.0,0,0)
		if is_instance_valid(mascot):
			foot_points[i] = Vector3(side*(0.135 if mascot_kind=="momonga" else 0.20),0.12+kick*0.072,0.03+side*sprint*0.10)
			hand_points[i] = Vector3(side*0.54,0.58+(0.06-side*sprint*0.06 if running else 0.0),0.07-side*sprint*0.09)
		if role!="runner" and not running:
			torso.rotation.x = 0.14
			torso.position.y = 0.58-float(gait["ready"])
			foot_points[i].x = side*0.23
			hand_points[i] = Vector3(side*(0.46 if is_instance_valid(mascot) else 0.27),0.57,0.36 if is_instance_valid(mascot) else 0.31)
	return {"hands":hand_points,"feet":foot_points,"lift":bob}

func apply_source_live_limbs(hand_points: Array[Vector3],foot_points: Array[Vector3]) -> void:
	for i in range(2):
		var side := -1.0 if i==0 else 1.0
		arm(i,body_point(hand_points[i]),Vector3(side*0.06,-0.045,-0.025))
		leg(i,Vector3(foot_points[i].x,foot_points[i].y-0.12,foot_points[i].z)*visual_factor,0.09)
	if is_instance_valid(mascot):
		update_mascot_limbs()

func pose_source_fielder(time: float,running: bool,pace: float,context: Dictionary) -> float:
	var stance := source_live_stance(time,running,pace)
	var hand_points: Array[Vector3] = stance["hands"]
	var foot_points: Array[Vector3] = stance["feet"]
	var lift := float(stance["lift"])
	var glove_index := 1 if handedness=="L" else 0
	var throw_index := 1-glove_index
	var glove_sign := 1.0 if glove_index==1 else -1.0
	var throwing_sign := -glove_sign
	var action := str(context.get("action",""))
	var age := float(context.get("age",INF))
	var distance := float(context.get("distance",INF))
	var chasing := bool(context.get("chasing",false))
	var holding := bool(context.get("holding",false))
	var throwing := bool(context.get("throwing",false))
	var receiving := bool(context.get("receiving",false))
	var release := float(context.get("release",1.0))
	var ready := float(context.get("receive_ready",0.0)) if receiving else 0.0
	if age>=0.0 and age<0.92 and action in ["jump","wall","robbery","dive","stop","bobble"]:
		current_pose = "field_"+action
		pose_time = age/0.92
		var phase := clampf(age/0.92,0.0,1.0)
		var extension := minf(1.0,phase*5.0)*(1.0-clampf((phase-0.39)/0.61,0.0,1.0))
		var reach := sin(PI*clampf(phase*1.65,0.0,1.0))
		if action in ["jump","wall","robbery"]:
			lift += (1.0 if action=="robbery" else 0.72)*reach
			torso.rotation.x = -0.16*extension
			hand_points[glove_index] = Vector3(glove_sign*0.29,1.14+0.86*extension,0.26+0.18*extension)
		elif action in ["dive","stop"]:
			torso.rotation.x = 1.45*extension
			torso.position.y -= 0.55*extension
			lift += 0.16*reach
			hand_points[glove_index] = Vector3(glove_sign*0.26,0.28+0.20*(1.0-extension),0.46+0.76*extension)
			hand_points[throw_index] = Vector3(throwing_sign*0.30,0.37,0.52*extension)
		else:
			var beat := Forms.action_envelope(age,0.43)
			torso.rotation.x = 0.62*beat
			torso.position.y -= 0.40*beat
			hand_points[glove_index] = Vector3(glove_sign*0.28,0.46,0.40+0.45*beat)
	elif chasing and bool(context.get("airborne",false)) and float(context.get("ball_height",0.0))>1.15 and float(context.get("intercept_gap",INF))<6.0:
		var reach := clampf(1.0-float(context["intercept_gap"])/6.0,0.0,1.0)
		current_pose = "field_high"
		hand_points[glove_index] = Vector3(glove_sign*0.30,0.89+reach*0.68,0.33)
		torso.rotation.x = 0.07*reach
	else:
		if holding and throwing and release<1.0:
			current_pose = "field_throw"
			var style := str(context.get("throw_style","overhand"))
			var sidearm := style=="sidearm"
			var weight := sin(release*PI)
			hand_points[throw_index] = Vector3(throwing_sign*(0.27+0.10*weight*float(gait["arm"])+(0.34*weight if sidearm else 0.0)),0.81+weight*(0.12 if sidearm else 0.41),0.05+release*0.48)
			if style in ["crow-hop","bounce"]:
				lift += 0.13*weight
			if style=="running":
				torso.rotation.x = 0.22*weight
			torso.rotation.y = throwing_sign*(release*0.72-0.38)
			foot_points[glove_index].z += weight*0.34
			foot_points[throw_index].z -= weight*0.14
			torso.position.y -= weight*0.10
		if (chasing and distance<=3.0 and float(context.get("ball_height",0.0))<1.05) or (action=="pickup" and age>=0.0 and age<0.30):
			current_pose = "field_low"
			var reach := maxf(clampf(1.0-distance/3.0,0.0,1.0),Forms.action_envelope(age,0.30) if action=="pickup" else 0.0)
			var style := str(context.get("pickup_style","routine"))
			var backhand := style=="backhand"
			var charge := style=="charge"
			torso.rotation.x = 0.22+reach*0.37+(0.10*reach if charge else 0.0)
			torso.position.y -= 0.23*reach
			hand_points[glove_index] = Vector3(-glove_sign*(0.20+0.16*reach) if backhand else glove_sign*0.32,0.55-0.34*reach,0.31+0.15*reach+(0.16 if charge else 0.0))
			if backhand:
				torso.rotation.z = glove_sign*0.23*reach
		elif ready>0.0 or holding or action=="catch":
			var catch_beat := Forms.action_envelope(age,0.30) if action=="catch" else 0.0
			hand_points[glove_index] = Vector3(glove_sign*0.27,0.79+ready*0.26+catch_beat*0.22,0.34+catch_beat*0.10)
			if current_pose!="field_throw" and (ready>0.0 or catch_beat>0.0):
				current_pose = "field_high"
	apply_source_live_limbs(hand_points,foot_points)
	return lift

func pose_source_runner(time: float,running: bool,slide_age: float,reading: bool,gaze: float,pace: float = 1.0) -> float:
	var stance := source_live_stance(time,running,pace)
	var hand_points: Array[Vector3] = stance["hands"]
	var foot_points: Array[Vector3] = stance["feet"]
	if slide_age>=0.0 and slide_age<0.48:
		var slide := Forms.action_envelope(slide_age,0.48)
		var head_first := str(gait["slide"])=="head"
		current_pose = "slide_head" if head_first else "slide"
		torso.rotation.x = (1.23 if head_first else -1.02)*slide
		torso.position.y -= 0.37*slide
		for i in range(2):
			var side := -1.0 if i==0 else 1.0
			foot_points[i].z = (-0.44 if head_first else (0.39 if i==1 else 0.62))*slide
			hand_points[i] = Vector3(side*0.27,0.70+slide*(0.27 if head_first else 0.18),0.15+(0.55 if head_first else -0.20)*slide)
	elif reading:
		head.rotation.y = clampf(gaze,-0.75,0.75)
		if not running:
			torso.rotation.x = 0.10
			torso.position.y = 0.58-0.07
	apply_source_live_limbs(hand_points,foot_points)
	return float(stance["lift"])
