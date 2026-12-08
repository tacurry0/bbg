extends RefCounted
## Original Web uniform-render.js cap/visor and stadium3d.js helmet profiles.
## Coordinates are in the original head space; cached by mesh type.
static var cache: Dictionary = {}

const CAP_PROFILE := [Vector2(.416,.12),Vector2(.427,.155),Vector2(.416,.23),Vector2(.382,.31),Vector2(.30,.385),Vector2(.16,.425),Vector2(0,.43)]

static func crown_edge(angle: float, helmet: bool,source_profile: bool=false) -> float:
	if not helmet:
		return CAP_PROFILE[0].y
	# Web's sphere dimensions are retained, but an open forehead keeps the
	# eyes visible in Godot's double-sided shell. Leave the rear edge intact.
	var rear := .045+.448*cos(PI*.56)
	return rear if source_profile else lerpf(rear,.158,smoothstep(0.0,.84,maxf(0.0,cos(angle))))

static func crown_point(angle: float, progress: float, helmet: bool,source_profile: bool=false) -> Vector3:
	if helmet:
		var edge_latitude := acos(clampf((crown_edge(angle,true,source_profile)-.045)/.448,-1.0,1.0))
		var theta := lerpf(edge_latitude,0.001,progress)
		var radius := .448*sin(theta)
		return Vector3(radius*sin(angle),.045+.448*cos(theta),radius*cos(angle))
	var f := clampf(progress,0.0,1.0)*float(CAP_PROFILE.size()-1)
	var index := mini(CAP_PROFILE.size()-2,floori(f))
	var profile: Vector2 = CAP_PROFILE[index].lerp(CAP_PROFILE[index+1],f-float(index))
	return Vector3(maxf(.0001,profile.x)*sin(angle),profile.y,maxf(.0001,profile.x)*cos(angle)*.95)

static func crown_normal(p: Vector3, helmet: bool) -> Vector3:
	if helmet:
		return (p-Vector3(0,.045,0)).normalized()
	var r := Vector2(p.x,p.z/.95).length()
	if p.y>=.429:
		return Vector3.UP
	var slope := 0.0
	for i in range(CAP_PROFILE.size()-1):
		var a: Vector2 = CAP_PROFILE[i]
		var b: Vector2 = CAP_PROFILE[i+1]
		if p.y<=b.y+.0001:
			slope = (a.x-b.x)/(b.y-a.y)
			break
	return Vector3(p.x/maxf(.0001,r),slope,p.z/maxf(.0001,r)/(.95*.95)).normalized()

static func smooth_tri(st: SurfaceTool,a: Vector3,b: Vector3,c: Vector3,helmet: bool) -> void:
	for p in [a,b,c]:
		st.set_normal(crown_normal(p,helmet))
		st.add_vertex(p)

static func crown(helmet: bool,source_profile: bool=false) -> ArrayMesh:
	var key := ("helmet_source" if source_profile else "helmet") if helmet else "cap"
	if cache.has(key):
		return cache[key]
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in range(24):
		for j in range(64):
			var a := TAU*float(j)/64.0
			var b := TAU*float(j+1)/64.0
			var p := crown_point(a,float(i)/24.0,helmet,source_profile)
			var q := crown_point(b,float(i)/24.0,helmet,source_profile)
			var r := crown_point(a,float(i+1)/24.0,helmet,source_profile)
			var s := crown_point(b,float(i+1)/24.0,helmet,source_profile)
			smooth_tri(st,p,r,q,helmet)
			smooth_tri(st,q,r,s,helmet)
	# A narrow inward bevel closes the edge without obstructing the face.
	for j in range(64):
		var a := TAU*float(j)/64.0
		var b := TAU*float(j+1)/64.0
		var p := crown_point(a,0.0,helmet,source_profile)
		var q := crown_point(b,0.0,helmet,source_profile)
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
	var r := .355
	if edge:
		r = .43+(.15 if helmet else .23)*pow(c,.7)
	var y := .137-.035*(r-.355)/.31-.04*s*s
	return Vector3(r*s,y-(.014 if bottom else 0.0),r*c)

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


static func smile_mesh() -> ArrayMesh:
	if cache.has("smile"):
		return cache["smile"]
	var controls: Array[Vector3] = [Vector3(-.051,-.151,.374),Vector3(-.026,-.173,.373),Vector3(0,-.181,.365),Vector3(.026,-.173,.373),Vector3(.051,-.151,.374)]
	var centers: Array[Vector3] = []
	for i in range(13):
		var f := float(i)/3.0
		var j := mini(floori(f),3)
		var t := f-float(j)
		centers.append(controls[j].cubic_interpolate(controls[j+1],controls[maxi(0,j-1)],controls[mini(4,j+2)],t))
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in range(13):
		var tangent := (centers[mini(12,i+1)]-centers[maxi(0,i-1)]).normalized()
		var side := tangent.cross(Vector3.FORWARD).normalized()
		var up := tangent.cross(side).normalized()
		for j in range(6):
			var angle := TAU*float(j)/6.0
			var normal := (side*cos(angle)+up*sin(angle)).normalized()
			st.set_normal(normal)
			st.add_vertex(centers[i]+normal*.008)
	for i in range(12):
		for j in range(6):
			var k := (j+1)%6
			var v0 := i*6+j
			var v1 := i*6+k
			var v2 := (i+1)*6+j
			var v3 := (i+1)*6+k
			for index in [v0,v2,v1,v1,v2,v3]:
				st.add_index(index)
	var mesh := st.commit()
	cache["smile"] = mesh
	return mesh
