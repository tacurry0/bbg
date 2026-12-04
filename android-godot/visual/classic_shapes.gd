extends RefCounted
## Port of Web uniform-render.js crown / visor profiles, normalized to the
## existing Godot head size. Cached meshes shared by all athletes.
static var cache: Dictionary = {}

static func crown(helmet: bool) -> ArrayMesh:
	var key := "helmet" if helmet else "cap"
	if cache.has(key):
		return cache[key]
	var profile: Array[Vector2] = []
	if helmet:
		for i in range(13):
			var angle := PI*0.56*(1.0-float(i)/12.0)
			profile.append(Vector2(maxf(0.001,sin(angle)*0.503),cos(angle)*0.503+0.050))
	else:
		profile = [Vector2(0.466,0.135),Vector2(0.478,0.174),Vector2(0.466,0.258),Vector2(0.428,0.347),Vector2(0.336,0.431),Vector2(0.179,0.476),Vector2(0.001,0.482)]
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in range(profile.size()-1):
		for j in range(32):
			var a := TAU*float(j)/32
			var b := TAU*float(j+1)/32
			var p := ring(profile[i],a,0.95)
			var q := ring(profile[i],b,0.95)
			var r := ring(profile[i+1],a,0.95)
			var s := ring(profile[i+1],b,0.95)
			tri(st,p,r,q)
			tri(st,q,r,s)
	st.generate_normals()
	var mesh := st.commit()
	cache[key] = mesh
	return mesh

static func ring(p: Vector2, a: float, depth: float) -> Vector3:
	return Vector3(p.x*sin(a),p.y,p.x*cos(a)*depth)

static func tri(st: SurfaceTool, a: Vector3, b: Vector3, c: Vector3) -> void:
	st.add_vertex(a)
	st.add_vertex(b)
	st.add_vertex(c)

static func visor_point(angle: float, edge: bool, bottom: bool, helmet: bool) -> Vector3:
	var c := cos(angle)
	var s := sin(angle)
	var r := 0.398
	if edge:
		r = (0.43+(0.15 if helmet else 0.23)*pow(c,0.7))*1.12
	var y := 0.153-0.039*(r-0.398)/0.347-0.045*s*s
	return Vector3(r*s,y-(0.016 if bottom else 0.0),r*c)

static func visor(helmet: bool) -> ArrayMesh:
	var key := "helmet_visor" if helmet else "cap_visor"
	if cache.has(key):
		return cache[key]
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in range(24):
		var a := lerpf(-1.04,1.04,float(i)/24)
		var b := lerpf(-1.04,1.04,float(i+1)/24)
		var p := visor_point(a,false,false,helmet)
		var q := visor_point(b,false,false,helmet)
		var r := visor_point(a,true,false,helmet)
		var s := visor_point(b,true,false,helmet)
		var pb := visor_point(a,false,true,helmet)
		var qb := visor_point(b,false,true,helmet)
		var rb := visor_point(a,true,true,helmet)
		var sb := visor_point(b,true,true,helmet)
		tri(st,p,q,r)
		tri(st,r,q,s)
		tri(st,pb,rb,qb)
		tri(st,rb,sb,qb)
		tri(st,r,s,rb)
		tri(st,rb,s,sb)
	st.generate_normals()
	var mesh := st.commit()
	cache[key] = mesh
	return mesh
