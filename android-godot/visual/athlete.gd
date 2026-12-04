extends Node3D
## Lightweight articulated original model. All transforms are visual-only.
var jersey: Array[MeshInstance3D] = []
var torso: Node3D
var shoulders: Array[Node3D] = []
var elbows: Array[Node3D] = []
var hips: Array[Node3D] = []
var knees: Array[Node3D] = []
var head: Node3D
var bat: MeshInstance3D
var role: String = "fielder"
var team := Color("#be4259")
var skin := Color("#d7aa86")
var white := Color("#dbe2e9")
var navy := Color("#15273b")
var rest_y: float = 0.0

func pivot(parent: Node3D, p: Vector3) -> Node3D:
	var n := Node3D.new()
	parent.add_child(n)
	n.position = p
	return n

func shape(parent: Node3D, m: Mesh, p: Vector3, c: Color, kit: bool = false) -> MeshInstance3D:
	var n := MeshInstance3D.new()
	n.mesh = m
	var material := StandardMaterial3D.new()
	material.albedo_color = c
	material.roughness = 0.78
	n.material_override = material
	parent.add_child(n)
	n.position = p
	if kit:
		jersey.append(n)
	return n

func oval(parent: Node3D, p: Vector3, dims: Vector3, c: Color, kit: bool = false) -> MeshInstance3D:
	var m := SphereMesh.new()
	m.radial_segments = 16
	m.rings = 8
	var n := shape(parent, m, p, c, kit)
	n.scale = dims
	return n

func tube(parent: Node3D, p: Vector3, top: float, bottom: float, height: float, c: Color, kit: bool = false) -> MeshInstance3D:
	var m := CylinderMesh.new()
	m.top_radius = top
	m.bottom_radius = bottom
	m.height = height
	m.radial_segments = 12
	return shape(parent, m, p, c, kit)

func build(color: Color, player_role: String = "fielder") -> void:
	team = color
	role = player_role
	torso = pivot(self, Vector3(0, 0.91, 0))
	var body := tube(torso, Vector3(0, 0.25, 0), 0.25, 0.20, 0.52, team, true)
	body.scale.z = 0.74
	oval(torso, Vector3(0, 0.49, 0), Vector3(0.48, 0.20, 0.38), team, true)
	oval(torso, Vector3(0, 0.02, 0), Vector3(0.47, 0.23, 0.35), white)
	tube(torso, Vector3(0, 0.08, 0), 0.205, 0.205, 0.06, navy)
	tube(torso, Vector3(0, 0.54, 0), 0.087, 0.087, 0.13, skin)
	head = pivot(torso, Vector3(0, 0.73, 0))
	oval(head, Vector3.ZERO, Vector3(0.45, 0.47, 0.43), skin)
	oval(head, Vector3(0, 0.10, 0), Vector3(0.50, 0.31, 0.49), team, true)
	oval(head, Vector3(0, 0.005, 0.22), Vector3(0.43, 0.055, 0.33), team, true)
	for side in [-1, 1]:
		var x := float(side)
		oval(head, Vector3(x * 0.10, 0.005, 0.196), Vector3(0.084, 0.063, 0.035), Color("#faf7ef"))
		oval(head, Vector3(x * 0.10, 0.003, 0.214), Vector3(0.032, 0.039, 0.014), navy)
		oval(head, Vector3(x * 0.224, -0.02, 0), Vector3(0.077, 0.12, 0.085), skin)
		var shoulder := pivot(torso, Vector3(x * 0.26, 0.43, 0))
		shoulders.append(shoulder)
		oval(shoulder, Vector3(0, -0.09, 0), Vector3(0.22, 0.25, 0.22), team, true)
		tube(shoulder, Vector3(0, -0.21, 0), 0.084, 0.075, 0.28, skin)
		var elbow := pivot(shoulder, Vector3(0, -0.34, 0))
		elbows.append(elbow)
		tube(elbow, Vector3(0, -0.13, 0), 0.070, 0.050, 0.26, skin)
		oval(elbow, Vector3(0, -0.29, 0), Vector3(0.14, 0.15, 0.15), white if role == "batter" else skin)
		var hip := pivot(self, Vector3(x * 0.115, 0.91, 0))
		hips.append(hip)
		tube(hip, Vector3(0, -0.205, 0), 0.115, 0.090, 0.41, white)
		var knee := pivot(hip, Vector3(0, -0.40, 0))
		knees.append(knee)
		tube(knee, Vector3(0, -0.19, 0), 0.089, 0.067, 0.39, white)
		oval(knee, Vector3(0, -0.445, 0.065), Vector3(0.20, 0.13, 0.32), navy)
	if role == "batter":
		bat = tube(elbows[1], Vector3(0, -0.57, 0), 0.019, 0.038, 0.83, Color("#c3a478"))
		bat.rotation.z = -0.42
	else:
		var glove := oval(elbows[0], Vector3(0, -0.32, 0.025), Vector3(0.24, 0.29, 0.18), Color("#8e542e"))
		glove.rotation.z = -0.25
	# High-contrast uniform number, rendered as geometry-facing label.
	var number := Label3D.new()
	number.text = "18" if role == "pitcher" else ("09" if role == "batter" else "07")
	number.font_size = 40
	number.pixel_size = 0.005
	number.outline_size = 1
	number.modulate = Color("#f6f6e9")
	torso.add_child(number)
	number.position = Vector3(0, 0.28, -0.198)
	number.rotation.y = PI
	pose("ready", 0.0)

func set_uniform(color: Color) -> void:
	team = color
	for part in jersey:
		var m := part.material_override as StandardMaterial3D
		m.albedo_color = color

func pose(mode: String, t: float) -> void:
	torso.rotation = Vector3.ZERO
	for i in range(2):
		var side := -1.0 if i == 0 else 1.0
		shoulders[i].rotation = Vector3(-0.20, 0, side * 0.20)
		elbows[i].rotation = Vector3(-0.55, 0, 0)
		hips[i].rotation = Vector3.ZERO
		knees[i].rotation = Vector3.ZERO
	head.rotation = Vector3.ZERO
	if mode == "run":
		var phase := t * 13.0
		torso.rotation.x = 0.16
		for i in range(2):
			var wave := sin(phase + float(i) * PI)
			hips[i].rotation.x = wave * 0.65
			knees[i].rotation.x = maxf(0.0, -wave) * 0.82
			shoulders[i].rotation.x = -wave * 0.73
			elbows[i].rotation.x = -1.05
	elif mode == "windup":
		var u := clampf(t, 0, 1)
		torso.rotation = Vector3(-0.22 * sin(u * PI), -0.90 * sin(u * PI), -0.12 * sin(u * PI))
		hips[0].rotation.x = -1.05 * sin(u * PI)
		knees[0].rotation.x = 0.8 * sin(u * PI)
		shoulders[0].rotation.x = -0.85
		shoulders[1].rotation = Vector3(-2.4 * sin(u * PI), 0, 0.8 * sin(u * PI))
		elbows[1].rotation.x = -1.1 * (1.0 - u)
	elif mode == "throw":
		var u := clampf(t, 0, 1)
		torso.rotation.x = 0.30 * sin(u * PI)
		shoulders[1].rotation = Vector3(-2.5 * (1.0 - u), 0, 0.35)
		elbows[1].rotation.x = -0.3
	elif mode == "swing":
		var u := clampf(t, 0, 1)
		torso.rotation.y = lerpf(-0.90, 1.40, smoothstep(0.0, 0.68, u))
		torso.rotation.x = -0.13 * sin(u * PI)
		shoulders[0].rotation = Vector3(-1.40, 0, -0.34)
		shoulders[1].rotation = Vector3(-1.42, 0, 0.29)
		elbows[0].rotation.x = lerpf(-1.05, -0.20, u)
		elbows[1].rotation.x = lerpf(-0.95, -0.15, u)
		hips[0].rotation.x = -0.14
		hips[1].rotation.x = 0.18
	elif role == "batter":
		torso.rotation.y = -0.85
		shoulders[0].rotation = Vector3(-1.12, 0, -0.42)
		shoulders[1].rotation = Vector3(-1.65, 0, 0.62)
		elbows[0].rotation.x = -1.22
		elbows[1].rotation.x = -1.00
	elif mode == "catch":
		torso.rotation.x = 0.22
		shoulders[0].rotation.x = -1.55
		elbows[0].rotation.x = -0.35
