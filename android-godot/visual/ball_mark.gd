extends RefCounted
## Red seams on the game ball; the ball keeps its true simulation size.
static func add_to(ball: MeshInstance3D, radius: float) -> void:
	var mesh := ImmediateMesh.new()
	var material := StandardMaterial3D.new()
	material.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	material.albedo_color = Color("#b83f50")
	mesh.surface_begin(Mesh.PRIMITIVE_LINES,material)
	for side in [-1.0,1.0]:
		for j in range(27):
			for k in [j,j+1]:
				var a := lerpf(-PI*0.95,PI*0.95,float(k)/27.0)
				var y := cos(a)*0.70
				var x := sin(a)
				var p := Vector3(x,y,side*(0.44+0.14*cos(a*2))).normalized()*(radius+0.0007)
				mesh.surface_add_vertex(p)
	mesh.surface_end()
	var lines := MeshInstance3D.new()
	lines.mesh = mesh
	lines.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	ball.add_child(lines)
