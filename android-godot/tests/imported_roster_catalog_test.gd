extends SceneTree
const Catalog = preload("res://engine/imported_roster_catalog.gd")
const Legacy = preload("res://engine/rosters.gd")
var failures := 0

func check(ok: bool,label: String) -> void:
	if not ok:
		failures+=1
		push_error(label)

func _initialize() -> void:
	var catalog := Catalog.load_catalog()
	check(not catalog.is_empty(),"catalog load")
	check(Catalog.clubs_for(catalog,"").size()==34,"all clubs")
	var counts := {"cpbl":6,"npb":14,"kbo":10,"apbc":4}
	var total := 0
	for league in counts:
		var clubs := Catalog.clubs_for(catalog,league)
		check(clubs.size()==counts[league],"league count "+league)
		for club in clubs:
			var meta := Catalog.presentation(club)
			check(not str(meta["name"]).is_empty(),"club name")
			check(meta["park_id"] is String and not str(meta["park_id"]).is_empty(),"park mapping "+str(club["id"]))
			check(meta["primary"] is String and meta["accent"] is String,"kit colors "+str(club["id"]))
			for role in ["b","p","rb","rp"]:
				total+=club["roles"][role].size()
	check(total==1725,"membership count")
	var matched := 0
	for slot in range(6):
		for pitching in [false,true]:
			var old := Legacy.players(slot,pitching)
			for index in range(old.size()):
				var row := Catalog.player_at(catalog,slot,"p" if pitching else "b",index)
				check(row.get("legacy_id")==old[index]["id"],"legacy id "+str(slot)+"/"+str(index))
				var raw: Dictionary = row.get("raw",{})
				check(raw.get("name")==old[index]["name"],"legacy name")
				check(str(raw.get("no"))==str(old[index]["no"]),"legacy number")
				matched+=1
	check(matched==180,"legacy count")
	check(Catalog.club_at(catalog,-1).is_empty(),"negative slot")
	check(Catalog.club_at(catalog,34).is_empty(),"out of range slot")
	check(Catalog.player_at(catalog,0,"b",-1).is_empty(),"negative player index")
	if failures==0:
		print("NIGHTBALL native roster catalog: PASS (34 clubs, 1725 memberships, 180 legacy)")
	quit(0 if failures==0 else 1)
