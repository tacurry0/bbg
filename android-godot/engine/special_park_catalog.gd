extends RefCounted
## Staged source geometry only: no mutation of the live park registry.
const PATH := "res://assets/generated/special_park_staging.json"
const IDS := ["custom-mochinyami-face","custom-mochinyami-lions","custom-miichan-face","custom-miichan-logos","custom-momonga-face","custom-momonga-logos","custom-yosistamp-face","custom-yosistamp-logos"]

static func finite_number(value: Variant) -> bool:
	return (value is float or value is int) and is_finite(float(value))

static func positive_samples(values: Variant,count: int) -> bool:
	if not values is Array or values.size()!=count:
		return false
	for value in values:
		if not finite_number(value) or float(value)<=0.0:
			return false
	return true

static func validate(raw: Variant,commit: String) -> Dictionary:
	if not raw is Dictionary or raw.get("schema")!=1 or raw.get("status")!="staging-only" or commit.is_empty() or raw.get("web_commit")!=commit:
		return {}
	var parks: Variant = raw.get("parks")
	if not parks is Array or parks.size()!=IDS.size():
		return {}
	for i in range(IDS.size()):
		var park: Variant = parks[i]
		if not park is Dictionary or park.get("id")!=IDS[i]:
			return {}
		if not positive_samples(park.get("radii"),97) or not positive_samples(park.get("heights"),97) or not positive_samples(park.get("boundary"),361):
			return {}
		if not is_equal_approx(float(park["boundary"][0]),float(park["boundary"][360])):
			return {}
		var source: Variant = park.get("source")
		var art: Variant = park.get("art")
		if not source is Dictionary or source.get("id")!=IDS[i] or not source.get("customSpec") is Dictionary or not art is Dictionary:
			return {}
		var outline: Variant = park.get("outline")
		if not outline is Array or outline.size()<97:
			return {}
		for point in outline:
			if not point is Array or point.size()!=2 or not finite_number(point[0]) or not finite_number(point[1]):
				return {}
		var decals: Variant = art.get("decals")
		if not decals is Array or decals.is_empty():
			return {}
		for decal in decals:
			if not decal is Dictionary:
				return {}
			for key in ["x","z","w","h"]:
				if not finite_number(decal.get(key)):
					return {}
			if float(decal["w"])<=0.0 or float(decal["h"])<=0.0:
				return {}
			var hash_text: String = str(decal.get("sha256",""))
			var asset: String = str(decal.get("native_asset",""))
			if hash_text.length()!=64:
				return {}
			for ch in hash_text:
				if not ch in "0123456789abcdef":
					return {}
			if asset not in ["res://assets/generated/park_art/"+hash_text+".svg","res://assets/generated/park_art/"+hash_text+".png","res://assets/generated/park_art/"+hash_text+".webp"]:
				return {}
	return raw

static func load_catalog(commit: String,path: String = PATH) -> Dictionary:
	if not FileAccess.file_exists(path):
		return {}
	return validate(JSON.parse_string(FileAccess.get_file_as_string(path)),commit)

static func by_id(catalog: Dictionary,id: String) -> Dictionary:
	for park in catalog.get("parks",[]):
		if park["id"]==id:
			return park
	return {}

## Linear interpolation of sampled source functions, not exact analytical parity.
## Native angle is atan2(x,z). Source sign is inverted by the exporter.
static func sample(values: Array,t: float) -> float:
	if values.size()<2 or not is_finite(t):
		return 0.0
	var at := clampf(t,0.0,1.0)*float(values.size()-1)
	var lo := floori(at)
	return lerpf(float(values[lo]),float(values[mini(lo+1,values.size()-1)]),at-float(lo))

static func fair_radius(park: Dictionary,angle: float) -> float:
	return sample(park.get("radii",[]),(angle+PI/4.0)/(PI/2.0))

static func fence_height(park: Dictionary,angle: float) -> float:
	return sample(park.get("heights",[]),(angle+PI/4.0)/(PI/2.0))

static func boundary_radius(park: Dictionary,angle: float) -> float:
	return sample(park.get("boundary",[]),(wrapf(angle,-PI,PI)+PI)/TAU)

static func native_outline(park: Dictionary) -> PackedVector2Array:
	var points := PackedVector2Array()
	for point in park.get("outline",[]):
		points.append(Vector2(-float(point[0]),float(point[1])))
	return points

## Existing ParkPhysics expects source-ordered samples; the staging exporter
## stores native order. Reverse exactly once at the adapter boundary.
static func physics_data(park: Dictionary) -> Dictionary:
	if park.is_empty():
		return {}
	var spec: Dictionary = park["source"]["customSpec"]
	var radii: Array = park["radii"].duplicate()
	var heights: Array = park["heights"].duplicate()
	var boundary: Array = park["boundary"].duplicate()
	radii.reverse()
	heights.reverse()
	boundary.reverse()
	return {"id":park["id"],"custom":true,"radii":radii,"heights":heights,"boundary":boundary,"surface":spec.get("surface","artificial"),"foul_width":spec.get("foulWidth",28.0),"indoor":false,"theme":"night"}
