extends RefCounted
const PitchLog = preload("res://engine/pitch_log.gd")
const BAT := ["pa","ab","h","2b","3b","hr","bb","k","r","rbi","sb","cs","sh","sf","dp"]
const ARM := ["pitches","bf","outs","h","hr","bb","k","r"]
const HITS := ["SINGLE","DOUBLE","TRIPLE","HR"]

static func blank(pitching: bool) -> Dictionary:
	var row := {}
	var keys: Array = ARM if pitching else BAT
	for key in keys:
		row[key] = 0
	return row

static func read(book: Array, side: int, id: int, pitching: bool) -> Dictionary:
	return blank(pitching).merged(book[side].get(str(id),{}),true)

static func add(book: Array,side: int,id: int,key: String,count: int,pitching: bool) -> void:
	if count<=0:
		return
	var row := read(book,side,id,pitching)
	row[key] = int(row[key])+count
	book[side][str(id)] = row

static func validate(raw: Variant, limits: Array, pitching: bool, total: int, no_pitch_pa: int = 0) -> bool:
	if not raw is Array or raw.size()!=2:
		return false
	var keys: Array = ARM if pitching else BAT
	for side in range(2):
		if not raw[side] is Dictionary or raw[side].size()>int(limits[side]):
			return false
		for id in raw[side]:
			if not id is String or not id.is_valid_int() or str(int(id))!=id or int(id)<0 or int(id)>=int(limits[side]):
				return false
			var row: Variant = raw[side][id]
			if not row is Dictionary or row.size()!=keys.size():
				return false
			for key in keys:
				if not PitchLog.whole(row.get(key),0,4*(total+no_pitch_pa)+6):
					return false
			if pitching:
				if int(row["h"])>int(row["bf"]) or int(row["hr"])>int(row["h"]) or int(row["k"])>int(row["bf"]) or int(row["pitches"])>total:
					return false
			elif int(row["h"])>int(row["ab"]) or int(row["ab"])>int(row["pa"]) or int(row["hr"])+int(row["2b"])+int(row["3b"])>int(row["h"]):
				return false
	return true

static func normalize(raw: Array) -> Array:
	var result: Array = [{},{}]
	for side in range(2):
		for id in raw[side]:
			var row := {}
			for key in raw[side][id]:
				row[key] = int(raw[side][id][key])
			result[side][id] = row
	return result

static func commit(batting: Array,pitching: Array,side: int,batter: int,pitcher: int,event: String,outs: int,rbi: int) -> void:
	add(pitching,1-side,pitcher,"pitches",1,true)
	add(pitching,1-side,pitcher,"outs",outs,true)
	if event in ["BALL","STRIKE","FOUL"]:
		return
	add(batting,side,batter,"pa",1,false)
	add(pitching,1-side,pitcher,"bf",1,true)
	if event not in ["WALK","SAC","SF"]:
		add(batting,side,batter,"ab",1,false)
	if event in HITS:
		add(batting,side,batter,"h",1,false)
		add(pitching,1-side,pitcher,"h",1,true)
		if event in ["DOUBLE","TRIPLE","HR"]:
			add(batting,side,batter,str({"DOUBLE":"2b","TRIPLE":"3b","HR":"hr"}[event]),1,false)
		if event=="HR":
			add(pitching,1-side,pitcher,"hr",1,true)
	elif event in ["WALK","STRIKEOUT"]:
		var key := "bb" if event=="WALK" else "k"
		add(batting,side,batter,key,1,false)
		add(pitching,1-side,pitcher,key,1,true)
	elif event in ["SAC","SF","DOUBLE_PLAY"]:
		add(batting,side,batter,str({"SAC":"sh","SF":"sf","DOUBLE_PLAY":"dp"}[event]),1,false)
	add(batting,side,batter,"rbi",rbi,false)

static func avg(row: Dictionary) -> String:
	return "—" if int(row["ab"])==0 else "%.3f" % (float(row["h"])/float(row["ab"]))

static func innings(outs: int) -> String:
	return "%d.%d" % [int(outs/3.0),outs%3]
