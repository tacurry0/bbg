extends RefCounted
## Only committed match pitches. All fields are JSON-safe, bounded and normalized.
const LIMIT: int = 4096
const KINDS := ["FAST", "SLIDER", "FORK", "CURVE", "CHANGE", "CUTTER", "SINKER", "SHOOT", "SPLIT", "VSLIDER", "SLOWCURVE", "KNUCKLE", "TWOSEAM", "SWEEPER", "KNUCKLECURVE", "SLURVE", "POWERCURVE", "SCREW", "ONESEAM", "PALM", "SLOWBALL"]
const EVENTS := ["BALL", "STRIKE", "FOUL", "OUT", "SINGLE", "DOUBLE", "TRIPLE", "HR", "ERROR", "WALK", "STRIKEOUT", "SAC", "FORCE_OUT", "FC_SAFE", "DOUBLE_PLAY", "SF", "TAG_DOUBLE"]
const HITS := ["SINGLE", "DOUBLE", "TRIPLE", "HR"]

static func whole(value: Variant, low: int, high: int) -> bool:
	if not (value is int or value is float):
		return false
	var n := float(value)
	return is_finite(n) and n == floorf(n) and n >= low and n <= high

static func number(value: Variant, low: float, high: float) -> bool:
	if not (value is int or value is float):
		return false
	var n := float(value)
	return is_finite(n) and n >= low and n <= high

static func normalize(raw: Variant) -> Dictionary:
	if not raw is Dictionary:
		return {}
	var int_limits := {"number":[1, 2147483647], "side":[0, 1], "batter":[0, 8], "pitcher":[0, 255], "inning":[1, 18], "balls":[0, 3], "strikes":[0, 2], "outs":[0, 2]}
	var float_limits := {"x":[-1000.0, 1000.0], "y":[-1000.0, 1000.0], "kmh":[0.0, 300.0], "exit":[0.0, 300.0], "angle":[-90.0, 90.0], "direction":[-180.0, 180.0], "distance":[0.0, 1000.0]}
	var clean: Dictionary = {}
	for key in int_limits:
		if not whole(raw.get(key), int_limits[key][0], int_limits[key][1]):
			return {}
		clean[key] = int(raw[key])
	for key in float_limits:
		if not number(raw.get(key), float_limits[key][0], float_limits[key][1]):
			return {}
		clean[key] = float(raw[key])
	for key in ["projected", "swing"]:
		if not raw.get(key) is bool:
			return {}
		clean[key] = bool(raw[key])
	if not KINDS.has(raw.get("kind")) or not EVENTS.has(raw.get("event")):
		return {}
	clean["kind"] = str(raw["kind"])
	clean["event"] = str(raw["event"])
	if raw.has("batter_id") or raw.has("pitcher_id"):
		if not whole(raw.get("batter_id"),0,255) or not whole(raw.get("pitcher_id"),0,255):
			return {}
		clean["batter_id"] = int(raw["batter_id"])
		clean["pitcher_id"] = int(raw["pitcher_id"])
	if raw.has("target_x") or raw.has("target_y"):
		if not raw.has("target_x") or not raw.has("target_y") or not number(raw["target_x"],-3.0,3.0) or not number(raw["target_y"],-3.0,3.0):
			return {}
		clean["target_x"] = float(raw["target_x"])
		clean["target_y"] = float(raw["target_y"])
	if raw.has("defense_play"):
		var detail: Variant = raw["defense_play"]
		if not detail is Dictionary:
			return {}
		var route: Variant = detail.get("throws",[])
		if not route is Array or route.size()>8:
			return {}
		var throws: Array[int] = []
		for bag in route:
			if not whole(bag,0,3):
				return {}
			throws.append(int(bag))
		if not whole(detail.get("force_mask"),0,7) or not whole(detail.get("tag_slot"),-1,2) or not detail.get("batter_out") is bool or not whole(detail.get("runs"),0,4):
			return {}
		clean["defense_play"] = {"throws":throws,"force_mask":int(detail["force_mask"]),"tag_slot":int(detail["tag_slot"]),"batter_out":bool(detail["batter_out"]),"runs":int(detail["runs"])}
		for key in ["misfield","recovery","overthrow"]:
			if detail.has(key):
				if not whole(detail[key],-1,8):
					return {}
				clean["defense_play"][key] = int(detail[key])
		for key in ["error_player","catcher_player"]:
			if detail.has(key):
				if not whole(detail[key],-1,255):
					return {}
				clean["defense_play"][key] = int(detail[key])
		if detail.has("uncaught_safe"):
			if not detail["uncaught_safe"] is bool:
				return {}
			clean["defense_play"]["uncaught_safe"] = detail["uncaught_safe"]
		if detail.has("error_pitcher"):
			if not detail["error_pitcher"] is bool:
				return {}
			clean["defense_play"]["error_pitcher"] = detail["error_pitcher"]
		if detail.has("loose_pitch"):
			if not detail["loose_pitch"] in ["","wild_pitch","passed_ball"]:
				return {}
			clean["defense_play"]["loose_pitch"] = detail["loose_pitch"]
		if detail.has("tag_mask"):
			if not whole(detail["tag_mask"],0,7):
				return {}
			clean["defense_play"]["tag_mask"] = int(detail["tag_mask"])
		if detail.has("outs_timeline"):
			var timeline: Variant = detail["outs_timeline"]
			if not timeline is Array or timeline.size()>3:
				return {}
			var events: Array[Dictionary] = []
			var seen: Array[int] = []
			var previous := -1.0
			for item in timeline:
				if not item is Dictionary or not whole(item.get("slot"),0,3) or not item.get("kind") in ["force","tag"] or not number(item.get("time"),0.0,120.0):
					return {}
				var slot := int(item["slot"])
				var time := float(item["time"])
				if slot in seen or time<previous:
					return {}
				seen.append(slot)
				previous = time
				events.append({"slot":slot,"kind":str(item["kind"]),"time":time})
			clean["defense_play"]["outs_timeline"] = events
	return clean

static func zone(x: float, y: float) -> int:
	# Rectangular plate projection; not the umpire's ball-radius rule.
	if absf(x) > 0.216 or y < 0.50 or y > 1.38:
		return -1
	var col := clampi(int((x + 0.216) / 0.432 * 3.0), 0, 2)
	var row := clampi(int((1.38 - y) / 0.88 * 3.0), 0, 2)
	return row * 3 + col

static func filter(rows: Array, side: int, kind: String = "") -> Array[Dictionary]:
	var result: Array[Dictionary] = []
	for row in rows:
		if int(row["side"]) == side and (kind.is_empty() or row["kind"] == kind):
			result.append(row)
	return result

static func summarize(rows: Array) -> Dictionary:
	var s := {"pitches":rows.size(), "swings":0, "contacts":0, "ab":0, "hits":0, "hr":0, "walks":0, "strikeouts":0, "projected":0, "outside":0, "zones":[0,0,0,0,0,0,0,0,0], "directions":[0,0,0], "exit_sum":0.0, "exit_max":0.0, "distance_max":0.0}
	for row in rows:
		var event: String = row["event"]
		var z := zone(float(row["x"]), float(row["y"]))
		if z < 0:
			s["outside"] += 1
		else:
			s["zones"][z] += 1
		if row["projected"]:
			s["projected"] += 1
		if row["swing"]:
			s["swings"] += 1
		if float(row["exit"]) > 0.0:
			s["contacts"] += 1
			s["exit_sum"] += float(row["exit"])
			s["exit_max"] = maxf(float(s["exit_max"]), float(row["exit"]))
			s["distance_max"] = maxf(float(s["distance_max"]), float(row["distance"]))
			var direction: float = row["direction"]
			var index := 0 if direction < -15.0 else (2 if direction > 15.0 else 1)
			s["directions"][index] += 1
		if HITS.has(event) or event in ["OUT", "STRIKEOUT", "ERROR", "FORCE_OUT", "FC_SAFE", "DOUBLE_PLAY", "TAG_DOUBLE"]:
			s["ab"] += 1
		if HITS.has(event):
			s["hits"] += 1
		if event == "HR":
			s["hr"] += 1
		if event == "WALK":
			s["walks"] += 1
		if event == "STRIKEOUT":
			s["strikeouts"] += 1
	return s

static func empty_defense_totals() -> Dictionary:
	return {"errors":{},"pitcher_errors":{},"legacy_errors":{},"wild_pitches":{},"passed_balls":{}}

static func accumulate_defense(result: Dictionary,row: Dictionary) -> void:
	var detail: Dictionary = row.get("defense_play",{})
	var error_id := int(detail.get("error_player",-1))
	var catcher_id := int(detail.get("catcher_player",-1))
	var pitcher_id := int(row.get("pitcher_id",row.get("pitcher",-1)))
	if row.get("event")=="ERROR" and error_id>=0:
		var key := str(error_id)
		var category := "legacy_errors"
		if detail.has("error_pitcher"):
			category = "pitcher_errors" if detail["error_pitcher"] else "errors"
		result[category][key] = int(result[category].get(key,0))+1
	if detail.get("loose_pitch")=="wild_pitch" and pitcher_id>=0:
		var key := str(pitcher_id)
		result["wild_pitches"][key] = int(result["wild_pitches"].get(key,0))+1
	if detail.get("loose_pitch")=="passed_ball" and catcher_id>=0:
		var key := str(catcher_id)
		result["passed_balls"][key] = int(result["passed_balls"].get(key,0))+1

static func valid_defense_book(raw: Variant,total: int) -> bool:
	if not raw is Array or raw.size()!=2:
		return false
	for side in raw:
		if not side is Dictionary or not side.size() in [3,5]:
			return false
		for key in (["errors","wild_pitches","passed_balls"] if side.size()==3 else ["errors","pitcher_errors","legacy_errors","wild_pitches","passed_balls"]):
			if not side.get(key) is Dictionary or side[key].size()>256:
				return false
			var count := 0
			for id in side[key]:
				if not id is String or not id.is_valid_int() or str(int(id))!=id or int(id)<0 or int(id)>255 or not whole(side[key][id],0,total):
					return false
				count += int(side[key][id])
			if count>total:
				return false
	return true

static func defense_totals(rows: Array, side: int) -> Dictionary:
	var result := empty_defense_totals()
	for row in rows:
		if int(row.get("side",-1))==1-side:
			accumulate_defense(result,row)
	return result

static func normalize_defense_book(raw: Array) -> Array:
	var result: Array = []
	for side in raw:
		var clean := empty_defense_totals()
		for key in side:
			var dest := "legacy_errors" if side.size()==3 and key=="errors" else str(key)
			for id in side[key]:
				clean[dest][id] = int(side[key][id])
		result.append(clean)
	return result
