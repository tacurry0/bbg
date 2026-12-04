extends RefCounted
## Port of Web uniform-render.js crown / visor profiles, normalized to the
## existing Godot head size. Cached meshes shared by all athletes.
static var cache: Dictionary = {}

static func crown_edge(angle: float, helmet: bool) -> float:
	if not helmet:
		return 0.145
	# The old straight lower edge at -.075 ran across both eyes.
	# Raised forehead, smoothly descending sides and a longer back shell.
	return lerpf(-0.085,0.158,smoothstep(0.0,0.84,maxf(0.0,cos(angle))))

static func crown_point(angle: float, progress: float, helmet: bool) -> Vector3:
	var latitude := lerpf(acos(crown_edge(angle,helmet)/0.510),0.002,progress)
	var radius := maxf(0.001,sin(latitude)*0.542)
	return Vector3(radius*sin(angle),cos(latitude)*0.510,radius*cos(angle)*0.94)

static func crown_normal(p: Vector3) -> Vector3:
	return Vector3(p.x/(0.542*0.542),p.y/(0.510*0.510),p.z/(0.542*0.94*0.542*0.94)).normalized()

static func smooth_tri(st: SurfaceTool,a: Vector3,b: Vector3,c: Vector3) -> void:
	for p in [a,b,c]:
		st.set_normal(crown_normal(p))
		st.add_vertex(p)

static func crown(helmet: bool) -> ArrayMesh:
	var key := "helmet" if helmet else "cap"
	if cache.has(key):
		return cache[key]
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in range(24):
		for j in range(64):
			var a := TAU*float(j)/64.0
			var b := TAU*float(j+1)/64.0
			var p := crown_point(a,float(i)/24.0,helmet)
			var q := crown_point(b,float(i)/24.0,helmet)
			var r := crown_point(a,float(i+1)/24.0,helmet)
			var s := crown_point(b,float(i+1)/24.0,helmet)
			smooth_tri(st,p,r,q)
			smooth_tri(st,q,r,s)
	# A narrow inward bevel closes the edge without obstructing the face.
	for j in range(64):
		var a := TAU*float(j)/64.0
		var b := TAU*float(j+1)/64.0
		var p := crown_point(a,0.0,helmet)
		var q := crown_point(b,0.0,helmet)
		var inner_p := Vector3(p.x*0.955,p.y+0.010,p.z*0.955)
		var inner_q := Vector3(q.x*0.955,q.y+0.010,q.z*0.955)
		for v in [p,q,inner_p,inner_p,q,inner_q]:
			st.set_normal(Vector3.DOWN)
			st.add_vertex(v)
	st.index()
	var mesh := st.commit()
	cache[key] = mesh
	return mesh

static func tri(st: SurfaceTool, a: Vector3, b: Vector3, c: Vector3) -> void:
	st.add_vertex(a)
	st.add_vertex(b)
	st.add_vertex(c)

static func visor_point(angle: float, edge: bool, bottom: bool, helmet: bool) -> Vector3:
	var c := cos(angle)
	var s := sin(angle)
	var r := 0.457
	if edge:
		r = (0.43+(0.145 if helmet else 0.185)*pow(c,0.7))*1.12
	var y := 0.171-0.027*(r-0.457)/0.29-0.028*s*s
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
		tri(st,p,pb,q)
		tri(st,pb,qb,q)
		if i == 0:
			tri(st,p,r,pb)
			tri(st,pb,r,rb)
		if i == 23:
			tri(st,q,qb,s)
			tri(st,qb,sb,s)
	st.generate_normals()
	var mesh := st.commit()
	cache[key] = mesh
	return mesh
