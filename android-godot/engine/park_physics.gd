extends RefCounted
## Generated venue samples use Web angles; native rendered x is mirrored.
static func sample(data: Dictionary,key: String,angle: float,fallback: float) -> float:
	var values: Array = data.get(key,[])
	if values.size()!=97:
		return fallback
	var q := clampf(96.0-(angle+PI/4.0)/(PI/2.0)*96.0,0.0,96.0)
	var i := mini(95,floori(q))
	return lerpf(float(values[i]),float(values[i+1]),q-i)

static func wall(data: Dictionary,angle: float) -> float:
	return sample(data,"radii",angle,110.0)

static func height(data: Dictionary,angle: float) -> float:
	return sample(data,"heights",angle,3.8)

static func gap(data: Dictionary,p: Vector3) -> float:
	return Vector2(p.x,p.z).length()-wall(data,atan2(p.x,p.z))

static func reflect(data: Dictionary,v: Vector3,angle: float) -> Vector3:
	var r := wall(data,angle)
	var slope := (wall(data,angle+0.006)-wall(data,angle-0.006))/0.012
	var tangent := Vector2(slope*sin(angle)+r*cos(angle),slope*cos(angle)-r*sin(angle))
	var normal := Vector2(-tangent.y,tangent.x).normalized()
	var flat := Vector2(v.x,v.z)
	var vn := flat.dot(normal)
	flat = (flat-vn*normal)*0.65-absf(vn)*clampf(float(data.get("wall_rebound",0.25)),0.08,0.65)*normal
	var radial := Vector2(sin(angle),cos(angle))
	if flat.dot(radial)>-0.15:
		flat -= (flat.dot(radial)+0.15)*radial
	return Vector3(flat.x,v.y,flat.y)

static func surface(data: Dictionary,p: Vector3) -> Vector2:
	var kind := str(data.get("surface",""))
	if kind.is_empty():
		kind = "artificial" if str(data.get("theme",""))=="dome" or (not data.has("theme") and bool(data.get("indoor",false))) else ("dirt" if str(data.get("theme",""))=="school-yard" or (Vector2(p.x,p.z).length()<42.0 and absf(absf(p.x)+p.z-38.8)<5.0) else "natural")
	return Vector2(1.13,1.10) if kind=="artificial" else (Vector2(0.94,0.94) if kind=="dirt" else Vector2.ONE)

static func wind(data: Dictionary,wet: bool) -> Vector3:
	if bool(data.get("indoor",false)):
		return Vector3.ZERO
	return Vector3(float(data.get("wind_x",0.0)),0,float(data.get("wind_z",0.0))-(1.2 if wet else 0.0))

static func pole(data: Dictionary,a: Vector3,b: Vector3) -> bool:
	var delta := Vector2(b.x-a.x,b.z-a.z)
	if delta.length_squared()<0.0000000001:
		return false
	for angle in [-PI/4.0,PI/4.0]:
		var r := wall(data,angle)
		var point := Vector2(sin(angle),cos(angle))*r
		var u := clampf((point-Vector2(a.x,a.z)).dot(delta)/delta.length_squared(),0.0,1.0)
		var y := lerpf(a.y,b.y,u)
		var h := height(data,angle)
		if y>=h and y<=h+12.0 and (Vector2(a.x,a.z)+delta*u).distance_to(point)<0.12:
			return true
	return false

static func roof(data: Dictionary,p: Vector3) -> float:
	var h := float(data.get("roof_height",0.0))
	if h<=0.0:
		return INF
	var profile: Dictionary = data.get("roof_profile",{})
	if not profile.is_empty():
		var cross := absf(p.x/maxf(1.0,float(profile.get("radiusX",116))))
		var length := (p.z-48.0)/maxf(1.0,float(profile.get("radiusZ",116)))
		var style := str(profile.get("style",""))
		var crown := maxf(0.0,1.0-cross) if style=="gable" else (sqrt(maxf(0.0,1.0-cross*cross)) if style=="barrel" else pow(maxf(0.0,1.0-cross*cross-length*length),0.60 if style=="open-canopy" else 0.72))
		return lerpf(float(profile.get("edge",33)),float(profile.get("height",h)),crown)
	var taipei: bool = str(data.get("id",""))=="taipei-dome"
	var radius := 128.0 if taipei else 116.0
	var edge := 40.0 if taipei else 33.0
	return lerpf(edge,h,pow(maxf(0.0,1.0-(p.x*p.x+(p.z-48.0)*(p.z-48.0))/(radius*radius)),0.65))

static func inside_foul(data: Dictionary,p: Vector3) -> bool:
	var samples: Array = data.get("boundary",[])
	if samples.size()==361:
		var q := clampf(180.0-rad_to_deg(atan2(p.x,p.z)),0.0,360.0)
		var i := mini(359,floori(q))
		return Vector2(p.x,p.z).length()<=lerpf(float(samples[i]),float(samples[i+1]),q-i)+0.0001
	if not bool(data.get("custom",false)):
		return true
	var foul := Vector2(p.x,p.z).length() if absf(p.x)+p.z<0.0 else maxf(0.0,(absf(p.x)-p.z)/sqrt(2.0))
	return foul<=float(data.get("foul_width",18.0)) and (absf(p.x)+p.z)/sqrt(2.0)<=wall(data,signf(p.x)*PI/4.0)

static func boundary_radius(data: Dictionary,angle: float) -> float:
	var samples: Array = data.get("boundary",[])
	if samples.size()==361:
		var q := clampf(180.0-rad_to_deg(angle),0.0,360.0)
		var i := mini(359,floori(q))
		return lerpf(float(samples[i]),float(samples[i+1]),q-i)
	if absf(angle)<=PI/4.0:
		return wall(data,angle)
	var width := float(data.get("foul_width",18.0))
	return minf(wall(data,signf(angle)*PI/4.0),width*sqrt(2.0)/maxf(0.12,absf(sin(angle))-cos(angle)))

static func boundary_gap(data: Dictionary,p: Vector3) -> float:
	return Vector2(p.x,p.z).length()-boundary_radius(data,atan2(p.x,p.z))
