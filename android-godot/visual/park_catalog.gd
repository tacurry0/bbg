extends RefCounted
## Stable setting indexes; the first 3 preserve all older settings.
## Native GLBs and metadata are generated from the pinned Web v323 source.
const BASE := "res://assets/generated/parks/"
const HANDCRAFTED := "res://assets/handcrafted/parks/"
const STANDARD_ID := "standard_park"
const PARKS := [["legacy","NIGHT PARK（旧版）"],["night","臺中洲際棒球場"],["tokyo-dome","東京ドーム"],["brick","天母棒球場"],["sky","臺南亞太成棒主球場"],["harbor","新莊棒球場"],["dome","樂天桃園棒球場"],["river","澄清湖棒球場"],["taipei-dome","臺北大巨蛋"],["toyama","富山市民球場"],["school-yard-river","河川敷グラウンド"],["school-yard-campus","学園グラウンド"],["school-district-east","東地区市民球場"],["school-district-west","西地区運動公園球場"],["yokohama","横浜スタジアム"],["koshien","阪神甲子園球場"],["mazda","MAZDA Zoom-Zoom スタジアム広島"],["nagoya-dome","バンテリンドーム ナゴヤ"],["jingu","明治神宮野球場"],["paypay-dome","みずほPayPayドーム福岡"],["es-con","エスコンフィールドHOKKAIDO"],["miyagi","楽天モバイル 最強パーク宮城"],["zozo-marine","ZOZOマリンスタジアム"],["kyocera-dome","京セラドーム大阪"],["belluna-dome","ベルーナドーム"],["niigata-eco","HARD OFF ECOスタジアム新潟"],["shimizu-ihara","ちゅ〜るスタジアム清水"],["gwangju-kia","光州起亜チャンピオンズフィールド"],["daegu-lions","大邱サムスンライオンズパーク"],["jamsil","蚕室野球場"],["suwon-kt","水原KTウィズパーク"],["incheon-landers","仁川SSGランダースフィールド"],["sajik","社稷野球場"],["daejeon-hanwha","大田ハンファ生命ボールパーク"],["changwon-nc","昌原NCパーク"],["gocheok","高尺スカイドーム"],["custom-mochinyami-face","もちにゃみ FACE"],["custom-mochinyami-lions","もちにゃみ LIONS"],["custom-miichan-face","まいにちみーちゃん FACE"],["custom-miichan-logos","まいにちみーちゃん LOGOS"],["custom-momonga-face","モモンガ FACE"],["custom-momonga-logos","モモンガ LOGOS"],["custom-yosistamp-face","ヨッシースタンプ FACE"],["custom-yosistamp-logos","ヨッシースタンプ LOGOS"],[STANDARD_ID,"NIGHTBALL STANDARD PARK"]]
const REGIONS := ["すべて","台湾","日本","韓国","学校・地域","専用球場","旧版","オリジナル"]
static var metadata_cache: Dictionary = {}

static func region(index: int) -> int:
	if id(index)==STANDARD_ID:
		return 7
	if index==0:
		return 6
	if index==1 or index in range(3,9):
		return 1
	if index==2 or index==9 or index in range(14,27):
		return 2
	if index in range(27,36):
		return 3
	if index in range(10,14):
		return 4
	return 5

static func filtered(group: int,query: String = "") -> Array[int]:
	var result: Array[int] = []
	var term := query.strip_edges().to_lower()
	for i in range(PARKS.size()):
		if id(i)==STANDARD_ID and not available(i):
			continue
		if group!=0 and region(i)!=group:
			continue
		if term.is_empty() or term in str(PARKS[i][0]).to_lower() or term in str(PARKS[i][1]).to_lower():
			result.append(i)
	return result

static func names() -> Array[String]:
	var result: Array[String] = []
	for i in range(PARKS.size()):
		if id(i)==STANDARD_ID and not available(i):
			continue
		result.append(str(PARKS[i][1]))
	return result

static func id(index: int) -> String:
	return str(PARKS[clampi(index,0,PARKS.size()-1)][0])

# Validate both halves of the handcrafted pair before choosing it.
# Never combine a handcrafted model with generated physics metadata.
static func positive_samples(value: Variant, count: int) -> bool:
	if not value is Array or value.size()!=count:
		return false
	for item in value:
		if not (item is int or item is float) or not is_finite(float(item)) or float(item)<=0.0:
			return false
	return true

static func valid_handcrafted(data: Dictionary, key: String) -> bool:
	if data.get("id")!=key or not positive_samples(data.get("radii"),97) or not positive_samples(data.get("heights"),97):
		return false
	var boundary: Variant = data.get("boundary",[])
	if not boundary is Array or (not boundary.is_empty() and not positive_samples(boundary,361)):
		return false
	var board: Variant = data.get("board",[])
	if not board is Array or board.size()!=5:
		return false
	for value in board:
		if not (value is int or value is float) or not is_finite(float(value)):
			return false
	if float(board[3])<=0.0 or float(board[4])<=0.0:
		return false
	var seats: Variant = data.get("seats",[])
	if not seats is Array:
		return false
	for seat in seats:
		if not seat is Array or seat.size()<3:
			return false
		for i in range(3):
			if not (seat[i] is int or seat[i] is float) or not is_finite(float(seat[i])):
				return false
	return true

static func metadata_from(base: String, key: String) -> Dictionary:
	var file := base+key+".json"
	if metadata_cache.has(file):
		return metadata_cache[file]
	if not FileAccess.file_exists(file):
		return {}
	var parsed: Variant = JSON.parse_string(FileAccess.get_file_as_string(file))
	if not parsed is Dictionary or parsed.get("id")!=key or not parsed.get("radii") is Array or parsed["radii"].size()!=97:
		return {}
	if base==HANDCRAFTED and not valid_handcrafted(parsed,key):
		return {}
	metadata_cache[file] = parsed
	return parsed

static func is_handcrafted(index: int) -> bool:
	if index<=0 or index>=PARKS.size():
		return false
	var key := id(index)
	return ResourceLoader.exists(HANDCRAFTED+key+".glb","PackedScene") and not metadata_from(HANDCRAFTED,key).is_empty()

static func metadata(index: int) -> Dictionary:
	return metadata_from(HANDCRAFTED if is_handcrafted(index) else BASE,id(index))

static func path(index: int, quality: int = 2) -> String:
	var key := id(index)
	if is_handcrafted(index):
		var suffix: String = ["_low","_medium",""][clampi(quality,0,2)]
		var candidate := HANDCRAFTED+key+suffix+".glb"
		if ResourceLoader.exists(candidate,"PackedScene"):
			return candidate
		return HANDCRAFTED+key+".glb"
	return BASE+key+".glb"

static func available(index: int) -> bool:
	return index>0 and index<PARKS.size() and ResourceLoader.exists(path(index),"PackedScene") and not metadata(index).is_empty()

static func indoor(index: int) -> bool:
	return bool(metadata(index).get("indoor",index==2))

static func map_point(p: Vector3,data: Dictionary) -> Vector3:
	# Render-only radial projection outside the infield. The old 110m / 3.8m
	# engine boundary maps to the source venue's visible boundary. Physical
	# coordinates and collision decisions are intentionally untouched.
	if data.is_empty():
		return p
	var r := Vector2(p.x,p.z).length()
	if r<=60.0:
		return p
	var a := atan2(p.x,p.z)
	if absf(a)>PI/4.0+.02:
		return p
	var q := clampf((a+PI/4.0)/(PI/2.0)*96.0,0.0,96.0)
	# Web's scene mirror and Godot's native view reverse horizontal signs.
	q = 96.0-q
	var samples: Array = data["radii"]
	var heights: Array = data["heights"]
	var i := mini(95,floori(q))
	var distance := lerpf(float(samples[i]),float(samples[i+1]),q-i)
	var h := lerpf(float(heights[i]),float(heights[i+1]),q-i)
	var mix := clampf((r-60.0)/50.0,0.0,1.0)
	var new_r := r+(distance-110.0)*mix
	return Vector3(p.x*new_r/r,p.y*lerpf(1.0,h/3.8,mix),p.z*new_r/r)

static func fielder_inside_wall(p: Vector3,data: Dictionary,margin: float = 1.5) -> bool:
	var a := atan2(p.x,p.z)
	var limit := 110.0
	if not data.is_empty() and absf(a)<=PI/4.0 and data.get("radii") is Array and data["radii"].size()==97:
		var sample := clampf(96.0-(a+PI/4.0)/(PI/2.0)*96.0,0.0,96.0)
		var i := mini(95,floori(sample))
		limit = lerpf(float(data["radii"][i]),float(data["radii"][i+1]),sample-i)
	var mapped := map_point(p,data)
	return Vector2(mapped.x,mapped.z).length()<=limit-margin

## Exact ID lookup; no silent fallback for imported home venues.
static func index_for_id(key: String) -> int:
	for i in range(PARKS.size()):
		if PARKS[i][0]==key:
			return i
	return -1
