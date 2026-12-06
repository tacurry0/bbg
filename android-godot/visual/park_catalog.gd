extends RefCounted
## Stable setting indexes; the first 3 preserve all older settings.
## Native GLBs and metadata are generated from the pinned Web v323 source.
const BASE := "res://assets/generated/parks/"
const PARKS := [["legacy","NIGHT PARK（旧版）"],["night","臺中洲際棒球場"],["tokyo-dome","東京ドーム"],["brick","天母棒球場"],["sky","臺南亞太成棒主球場"],["harbor","新莊棒球場"],["dome","樂天桃園棒球場"],["river","澄清湖棒球場"],["taipei-dome","臺北大巨蛋"],["toyama","富山市民球場"],["school-yard-river","河川敷グラウンド"],["school-yard-campus","学園グラウンド"],["school-district-east","東地区市民球場"],["school-district-west","西地区運動公園球場"],["yokohama","横浜スタジアム"],["koshien","阪神甲子園球場"],["mazda","MAZDA Zoom-Zoom スタジアム広島"],["nagoya-dome","バンテリンドーム ナゴヤ"],["jingu","明治神宮野球場"],["paypay-dome","みずほPayPayドーム福岡"],["es-con","エスコンフィールドHOKKAIDO"],["miyagi","楽天モバイル 最強パーク宮城"],["zozo-marine","ZOZOマリンスタジアム"],["kyocera-dome","京セラドーム大阪"],["belluna-dome","ベルーナドーム"],["niigata-eco","HARD OFF ECOスタジアム新潟"],["shimizu-ihara","ちゅ〜るスタジアム清水"],["gwangju-kia","光州起亜チャンピオンズフィールド"],["daegu-lions","大邱サムスンライオンズパーク"],["jamsil","蚕室野球場"],["suwon-kt","水原KTウィズパーク"],["incheon-landers","仁川SSGランダースフィールド"],["sajik","社稷野球場"],["daejeon-hanwha","大田ハンファ生命ボールパーク"],["changwon-nc","昌原NCパーク"],["gocheok","高尺スカイドーム"],["custom-mochinyami-face","もちにゃみ FACE"],["custom-mochinyami-lions","もちにゃみ LIONS"],["custom-miichan-face","まいにちみーちゃん FACE"],["custom-miichan-logos","まいにちみーちゃん LOGOS"],["custom-momonga-face","モモンガ FACE"],["custom-momonga-logos","モモンガ LOGOS"],["custom-yosistamp-face","ヨッシースタンプ FACE"],["custom-yosistamp-logos","ヨッシースタンプ LOGOS"]]
const REGIONS := ["すべて","台湾","日本","韓国","学校・地域","専用球場","旧版"]
static var metadata_cache: Dictionary = {}

static func region(index: int) -> int:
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
		if group!=0 and region(i)!=group:
			continue
		if term.is_empty() or term in str(PARKS[i][0]).to_lower() or term in str(PARKS[i][1]).to_lower():
			result.append(i)
	return result

static func names() -> Array[String]:
	var result: Array[String] = []
	for row in PARKS:
		result.append(str(row[1]))
	return result

static func id(index: int) -> String:
	return str(PARKS[clampi(index,0,PARKS.size()-1)][0])

static func metadata(index: int) -> Dictionary:
	var key := id(index)
	if metadata_cache.has(key):
		return metadata_cache[key]
	var path := BASE+key+".json"
	if not FileAccess.file_exists(path):
		return {}
	var parsed: Variant = JSON.parse_string(FileAccess.get_file_as_string(path))
	if not parsed is Dictionary or parsed.get("id")!=key or not parsed.get("radii") is Array or parsed["radii"].size()!=97:
		return {}
	metadata_cache[key] = parsed
	return parsed

static func path(index: int) -> String:
	return BASE+id(index)+".glb"

static func available(index: int) -> bool:
	return index>0 and ResourceLoader.exists(path(index),"PackedScene") and not metadata(index).is_empty()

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
