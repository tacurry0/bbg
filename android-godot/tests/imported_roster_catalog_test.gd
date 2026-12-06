extends SceneTree
const Catalog = preload("res://engine/imported_roster_catalog.gd")
const Legacy = preload("res://engine/rosters.gd")
const JerseyArt = preload("res://visual/jersey_art.gd")
const Sim = preload("res://engine/ball_sim.gd")
const Forms = preload("res://visual/form_motion.gd")
const WebPitch = preload("res://engine/web_pitch_model.gd")
const PitchLog = preload("res://engine/pitch_log.gd")
const Intelligence = preload("res://engine/match_intelligence.gd")
const Clubs = preload("res://engine/clubs.gd")
const State = preload("res://engine/match_state.gd")
const Save = preload("res://engine/match_save.gd")
var failures := 0

func check(ok: bool,label: String) -> void:
	if not ok:
		failures+=1
		push_error(label)

# JSON numbers arrive as floats in Godot; preserve the original payload.
# Accept only nonnegative integral numeric values or digit-only strings.
static func number_key(value: Variant) -> String:
	if value is int or value is float:
		var n := float(value)
		if not is_finite(n) or n<0 or n!=floorf(n) or n>9999:
			return ""
		return str(int(n))
	if value is String:
		if value.is_empty() or value.length()>4:
			return ""
		for ch in value:
			if ch<"0" or ch>"9":
				return ""
		return str(int(value))
	return ""

func trait_contact_regression() -> void:
	for cpu in [false,true]:
		for strong in [false,true]:
			var neutral := Sim.new()
			var slugger := Sim.new()
			var clutch := Sim.new()
			for sim in [neutral,slugger,clutch]:
				sim.start_pitch("FAST",Vector2(0,1))
				sim.position = Vector3(0,1,0)
			check(neutral.swing(Vector2(0,1),strong,1.0,1.0,1.05,false,70.0,cpu),"neutral contact")
			check(slugger.swing(Vector2(0,1),strong,1.0,1.0,1.05,false,70.0,cpu,0.0,0.0,true),"long ball contact")
			check(clutch.swing(Vector2(0,1),strong,1.0,1.0,1.05,false,70.0,cpu,0.0,0.0,false,true),"clutch contact")
			check(is_equal_approx(slugger.launch_angle-neutral.launch_angle,3.0 if strong else 0.0),"long ball launch delta")
			check(is_equal_approx(slugger.exit_kmh,neutral.exit_kmh),"long ball speed unchanged")
			check(is_equal_approx(clutch.exit_kmh-neutral.exit_kmh,5.4),"clutch speed delta")
			check(is_equal_approx(clutch.launch_angle,neutral.launch_angle),"clutch launch unchanged")

func _initialize() -> void:
	check(Legacy.overall({"contact":80,"power":70,"run":60,"field":50,"arm":40},false)==63,"Web batter overall")
	check(Legacy.overall({"control":80,"stamina":70,"movement":60,"velocity":150},true)==73,"Web pitcher overall")
	var condition_fixture := {"membership_key":"condition","source_id":"abc","gameCondition":2}
	check(Legacy.condition_for(condition_fixture)==2.0,"explicit condition")
	check(Legacy.condition_for({"membership_key":"condition","source_id":"abc"})==0.0,"ordinary exhibition neutral")
	check(Legacy.condition_for({"gameCondition":2})==0.0,"legacy condition unchanged")
	var condition_arm := {"membership_key":"condition-arm","source_id":"abc","control":70,"gameCondition":2}
	check(Legacy.pitcher_condition_profile(condition_arm)["control"]==76.0 and condition_arm["control"]==70,"pitcher condition temporary")
	check(Legacy.pitcher_condition_profile({"control":70,"gameCondition":2})["control"]==70,"legacy pitcher unchanged")
	check(Legacy.fielder_condition_profile(condition_arm)["gameCondition"]==2.0,"fielder condition forwarded")
	check(Legacy.fielder_condition_profile({"membership_key":"neutral","source_id":"abc"})["gameCondition"]==0.0,"fielder exhibition neutral")
	var repeat_log: Array = []
	for i in range(8):
		repeat_log.append({"side":0,"batter_id":3,"kind":"FAST" if i>=2 else "CURVE"})
	repeat_log.append({"side":1,"batter_id":3,"kind":"CURVE"})
	check(Legacy.adaptation_bonus(repeat_log,0,3,"FAST",true)==6.0,"CPU adaptation cap")
	check(Legacy.adaptation_bonus(repeat_log,0,3,"CURVE",true)==0.0,"six pitch window")
	check(Legacy.adaptation_bonus(repeat_log,0,3,"FAST",false)==0.0,"manual batting unchanged")
	check(Legacy.adaptation_bonus(repeat_log,0,4,"FAST",true)==0.0,"separate batter memory")
	var condition_profile := {"membership_key":"condition","contact":70,"power":70,"hand":"R"}
	var condition_result := Legacy.matchup_profile(condition_profile,{"hand":"L"},1,false,2.0,4.0)
	check(condition_result["contact"]==83.0 and condition_result["power"]==78.0,"condition and adaptation matchup")
	var defender := {"membership_key":"fixture","pos":"SS","positions":["SS","2B"],"field":80,"arm":80,"trait":"勝負強い"}
	var defender_original := defender.duplicate(true)
	check(Legacy.defense_at(defender,"SS")==defender_original and Legacy.defense_at(defender,"2B")==defender_original,"primary and secondary defense")
	check(Legacy.defense_at(defender,"C").get("field")==44 and Legacy.defense_at(defender,"C").get("arm")==68,"out of position catcher")
	check(Legacy.defense_at(defender,"LF").get("field")==59,"out of position fielder")
	check(defender==defender_original,"defense profile immutable")
	check(Legacy.defense_at({"field":80,"arm":80},"C")=={"field":80,"arm":80},"legacy defense unchanged")
	check(Legacy.clutch_contact(defender,true) and not Legacy.clutch_contact(defender,false),"clutch RISP gate")
	check(not Legacy.clutch_contact({"trait":"勝負強い"},true),"legacy clutch unchanged")
	check(Legacy.clutch_aim_scale(defender,true)>1.0 and Legacy.clutch_aim_scale(defender,false)==1.0,"clutch aim RISP gate")
	check(Legacy.clutch_aim_scale({"membership_key":"proxy","contact":70,"stats":{"pa":200,"rbi":40}},true)>1.0,"positive RBI PA proxy")
	check(Legacy.clutch_aim_scale({"membership_key":"proxy","stats":{"pa":10,"rbi":5}},true)==1.0,"small sample no aim bonus")
	check(Legacy.clutch_aim_scale({"trait":"勝負強い"},true)==1.0,"legacy aim unchanged")
	trait_contact_regression()
	check(number_key(28.0)=="28","JSON integral number")
	check(number_key("28")=="28","string number")
	check(number_key(0)=="0","zero number")
	check(number_key(28.5).is_empty(),"reject fractional number")
	check(number_key("28x").is_empty(),"reject malformed number")
	check(number_key(null).is_empty(),"reject missing number")
	var catalog := Catalog.load_catalog()
	check(not catalog.is_empty(),"catalog load")
	var base_identity := Catalog.identity_key(catalog)
	var staging := Catalog.load_derived(catalog)
	check(not staging.is_empty(),"derived staging load")
	if not staging.is_empty():
		for engine_id in range(40,48):
			var derived_club := Catalog.derived_at(staging,engine_id)
			check(derived_club.get("id")==Catalog.DERIVED_IDS[engine_id-40],"derived engine identity")
			check(Catalog.starting_indices(derived_club).size()==9 and Catalog.starting_indices(derived_club,true).size()==3,"derived starting order")
			check(not Catalog.engine_players(derived_club).is_empty() and not Catalog.engine_players(derived_club,true).is_empty(),"derived engine profile")
			for home in [true,false]:
				var derived_kit := Catalog.uniform_kit(derived_club,home)
				check(not derived_kit.is_empty(),"derived source uniform")
				if not derived_kit.is_empty():
					check(JerseyArt.texture(derived_kit,18)!=null and JerseyArt.pants_texture(derived_kit)!=null,"derived kit raster")
			var derived_meta: Dictionary = derived_club.get("meta",{})
			if engine_id<44:
				check(str(derived_meta.get("native_logo","")).begins_with("res://assets/generated/club_logos/") and str(derived_meta.get("logo_sha256","")).length()==64,"custom logo reference")
			else:
				check(derived_meta.get("native_logo")==null,"dream source has no logo")
		var tampered := staging.duplicate(true)
		tampered["clubs"][0]["slot"] = 0
		check(Catalog.validate_derived(catalog,tampered).is_empty(),"derived slot collision rejected")
		tampered = staging.duplicate(true)
		tampered["clubs"][0]["roles"]["b"][0]["membership_key"] = "wrong"
		check(Catalog.validate_derived(catalog,tampered).is_empty(),"derived membership tampering rejected")
		tampered = staging.duplicate(true)
		tampered["web_commit"] = "wrong"
		check(Catalog.validate_derived(catalog,tampered).is_empty(),"derived source mismatch rejected")
	check(Catalog.derived_at(staging,39).is_empty() and Catalog.derived_at(staging,48).is_empty(),"derived bounds")
	check(Catalog.identity_key(catalog)==base_identity and catalog["clubs"].size()==34,"base fingerprint unchanged")
	check(Catalog.clubs_for(catalog,"").size()==34,"all clubs")
	var counts := {"cpbl":6,"npb":14,"kbo":10,"apbc":4}
	var total := 0
	var kits := 0
	var engine_profiles := 0
	var observed_split_profiles := 0
	var unknown_split_profiles := 0
	var patterns: Dictionary = {}
	for league in counts:
		var clubs := Catalog.clubs_for(catalog,league)
		check(clubs.size()==counts[league],"league count "+league)
		for club in clubs:
			var meta := Catalog.presentation(club)
			check(not str(meta["name"]).is_empty(),"club name")
			check(meta["park_id"] is String and not str(meta["park_id"]).is_empty(),"park mapping "+str(club["id"]))
			check(meta["primary"] is String and meta["accent"] is String,"kit colors "+str(club["id"]))
			for home in [true,false]:
				var kit := Catalog.uniform_kit(club,home)
				check(not kit.is_empty(),"uniform "+str(club["id"]))
				if not kit.is_empty():
					kits+=1
					patterns[kit["pattern"]]=true
					for key in Catalog.KIT_COLORS:
						check(kit[key] is Color,"native kit color "+key)
					var side := "home" if home else "away"
					var source: Dictionary = club["meta"]["uniforms"][side]
					check(kit["shirt"]==Color(source["shirt"]) and kit["mark"]==source["capMark"],"source shirt/cap mark")
					var texture := JerseyArt.texture(kit,18)
					check(texture!=null and texture.get_size()==Vector2(512,256),"native jersey raster")
					var pants := JerseyArt.pants_texture(kit)
					check(pants!=null and pants.get_size()==Vector2(128,32),"native pants raster")
			for pitching in [false,true]:
				var profiles := Catalog.engine_players(club,pitching)
				var order := Catalog.starting_indices(club,pitching)
				check(order.size()==(3 if pitching else 9),"engine starting order")
				for profile in profiles:
					engine_profiles+=1
					var ev := Catalog.evidence(profile)
					check(ev["game_ratings"] is Dictionary and not ev["game_ratings"].is_empty(),"game ratings separated")
					if ev["observed_splits"]==null:
						unknown_split_profiles+=1
					else:
						observed_split_profiles+=1
						for hand in ev["observed_splits"]:
							var split: Dictionary = ev["observed_splits"][hand]
							check(split["estimated"]==false and not str(split["source"]).is_empty(),"observed split provenance")
							check(split==profile["matchupEvidence"]["splits"][hand],"observed split exact including nulls")
					check(not str(profile["id"]).is_empty() and profile["no"] is int,"engine identity")
					check(profile.get("stats") is Dictionary,"source stats preserved")
					if pitching:
						check(profile["pitches"] is Dictionary and profile["source_pitches"] is Array,"pitch adapter")
						for kind in profile["pitches"]:
							check(kind in Catalog.ENGINE_PITCHES,"supported pitch")
							var spec := Legacy.pitch_spec(profile,kind)
							var original: Dictionary = profile.get("pitchDetails",{}).get(kind.to_lower(),{})
							if original.has("speed"):
								check(spec.get("speed")==original["speed"],"individual pitch speed preserved")
							if original.has("breakScale"):
								check(spec.get("break_scale")==original["breakScale"],"individual break scale connected")
							var sim := Sim.new()
							sim.start_pitch(kind,Vector2(0,1),Sim.RELEASE,1.0,float(spec.get("speed",0.0)),float(spec.get("break_scale",1.0)),profile.get("hand")=="L")
							check(sim.pitch_kmh>0.0 and sim.pitch_bend.is_finite(),"individual pitch physics finite")
						check(not Legacy.pitches(profile).is_empty(),"playable repertoire")
					else:
						check(profile["positions"] is Array,"field positions")
						for key in ["contact","power","run","field","arm"]:
							check(profile.has(key),"batter ability "+key)
				for idx in order:
					check(idx>=0 and idx<profiles.size(),"engine lineup index")
			for role in ["b","p","rb","rp"]:
				total+=club["roles"][role].size()
	check(total==1725,"membership count")
	check(engine_profiles==1715,"active engine profiles")
	check(Catalog.ENGINE_PITCHES.size()==21 and Sim.PITCHES.size()==21,"all Web pitch identifiers")
	var rng := RandomNumberGenerator.new()
	rng.seed = 603
	for id in Catalog.ENGINE_PITCHES:
		check(id in PitchLog.KINDS and WebPitch.TYPES.has(id.to_lower()),"pitch registry agreement "+id)
		var right := Sim.new()
		var left := Sim.new()
		right.start_pitch(id,Vector2(0,1),Sim.RELEASE,1.0,132.5,1.2,false)
		left.start_pitch(id,Vector2(0,1),Sim.RELEASE,1.0,132.5,1.2,true)
		check(right.pitch_name==id and left.pitch_name==id,"exact pitch identity "+id)
		check(is_equal_approx(right.pitch_kmh,132.5) and is_equal_approx(left.pitch_kmh,132.5),"individual speed "+id)
		check(is_equal_approx(right.pitch_bend.x,-left.pitch_bend.x) and is_equal_approx(right.pitch_bend.y,left.pitch_bend.y),"handed bend "+id)
		check(is_equal_approx(right.spin.length(),float(right.pitch_rpm)*TAU/60.0),"spin magnitude "+id)
		check(is_equal_approx(right.spin.y,-left.spin.y),"spin handedness "+id)
		var allowed: Array[String] = [id]
		check(Intelligence.cpu_pitch(rng,0,0,2,0.0,"",allowed)["kind"]==id,"CPU repertoire "+id)
		var game := State.new()
		check(game.apply("STRIKE"),"pitch fixture")
		check(game.record_pitch({"side":0,"batter":0,"inning":1,"balls":0,"strikes":0,"outs":0,"kind":id,"kmh":132.5,"x":0.0,"y":1.0,"projected":false,"swing":true,"exit":0.0,"angle":0.0,"direction":0.0,"distance":0.0,"event":"STRIKE"}),"pitch ledger "+id)
		check(game.pitch_log.size()==1,"one ledger entry "+id)
		var restored := State.new()
		check(restored.restore(game.snapshot()),"pitch snapshot "+id)
		check(restored.pitch_log.size()==1 and restored.pitch_log[0]["kind"]==id,"restored pitch identity "+id)
		check(Legacy.adaptation_bonus(restored.pitch_log,0,0,id,true)==Legacy.adaptation_bonus(game.pitch_log,0,0,id,true),"restored adaptation parity "+id)
	var memory_game := State.new()
	var memory_details := {"inning":1,"balls":0,"strikes":0,"outs":0,"kind":"FAST","kmh":148.0,"x":0.0,"y":1.0,"projected":false,"swing":true,"exit":0.0,"angle":0.0,"direction":0.0,"distance":0.0}
	check(memory_game.apply("STRIKE") and memory_game.record_pitch(memory_details),"adaptation first committed pitch")
	memory_details["strikes"] = 1
	check(memory_game.apply("STRIKE") and memory_game.record_pitch(memory_details),"adaptation second committed pitch")
	var memory_restored := State.new()
	check(memory_restored.restore(memory_game.snapshot()),"adaptation snapshot restore")
	var memory_id := int(memory_game.pitch_log[0].get("batter_id",-1)) if not memory_game.pitch_log.is_empty() else -1
	check(memory_id>=0 and Legacy.adaptation_bonus(memory_game.pitch_log,0,memory_id,"FAST",true)==2.0,"nonzero adaptation before save")
	check(Legacy.adaptation_bonus(memory_restored.pitch_log,0,memory_id,"FAST",true)==2.0,"nonzero adaptation after restore")
	check(observed_split_profiles>0 and unknown_split_profiles>0 and observed_split_profiles+unknown_split_profiles==1715,"observed and missing splits separated")
	check(Catalog.evidence({"contact":80,"matchupEvidence":{"estimated":true,"splits":{"R":{"avg":0.3}}}})["observed_splits"]==null,"estimated split not observed")
	check(Catalog.evidence({"stats":{"ab":0,"h":null},"sourceUrl":"fixture"})["source_stats"]=={"ab":0,"h":null},"zero and unknown preserved")
	print("NIGHTBALL evidence profiles: observed splits ",observed_split_profiles," / unknown ",unknown_split_profiles)
	check(kits==68 and patterns.size()==5,"68 uniform presets / five patterns")
	check(Catalog.uniform_kit({},true).is_empty(),"missing uniform safe fallback")
	var fixture := {"membership_key":"test/b/1","id":"legacy-alias","source_id":"web-id","hand":"R","contact":70,"power":70,"stats":{"avg":0.25,"slg":0.4,"pa":200,"rbi":40},"matchupEvidence":{"estimated":false,"splits":{"L":{"estimated":false,"source":"fixture","ab":120,"pa":null,"avg":0.35,"slg":null}}}}
	var saved_fixture := fixture.duplicate(true)
	var adjusted := Legacy.matchup_profile(fixture,{"hand":"L"},7,true)
	check(is_equal_approx(float(adjusted["contact"]),81.0) and is_equal_approx(float(adjusted["power"]),70.0),"Web observed split and late clutch")
	check(adjusted["matchup_basis"]=="source_split_derived_rating","observed adjustment provenance")
	var fallback := Legacy.matchup_profile(fixture,{"hand":"R"},1,false)
	check(fallback["contact"]==66.0 and fallback["power"]==68.0 and fallback["matchup_source"]==null,"missing split game estimate")
	check(fixture==saved_fixture,"matchup does not mutate base data")
	check(Legacy.matchup_profile({"contact":70},{"hand":"L"},7,true)=={"contact":70},"legacy ratings unchanged")
	check(Forms.pitching(fixture)==Forms.pitching({"id":"web-id"}) and Forms.batting(fixture)==Forms.batting({"id":"web-id"}),"source ID form fallback")
	check(Forms.batting({"id":"web-id","battingForm":"open"})=="open","explicit form priority")
	var matched := 0
	for slot in range(6):
		for pitching in [false,true]:
			var old := Legacy.players(slot,pitching)
			for index in range(old.size()):
				var row := Catalog.player_at(catalog,slot,"p" if pitching else "b",index)
				check(row.get("legacy_id")==old[index]["id"],"legacy id "+str(slot)+"/"+str(index))
				var raw: Dictionary = row.get("raw",{})
				check(raw.get("name")==old[index]["name"],"legacy name")
				var imported_number := number_key(raw.get("no"))
				var legacy_number := number_key(old[index]["no"])
				check(not imported_number.is_empty() and imported_number==legacy_number,"legacy number %s: %s vs %s" % [str(old[index]["id"]),str(raw.get("no")),str(old[index]["no"])])
				matched+=1
	check(matched==180,"legacy count")
	check(Catalog.club_at(catalog,-1).is_empty(),"negative slot")
	check(Catalog.club_at(catalog,34).is_empty(),"out of range slot")
	check(Catalog.player_at(catalog,0,"b",-1).is_empty(),"negative player index")
	var legacy_before := State.new().snapshot()
	check(Clubs.enable_imported_preview(catalog),"preview enable")
	for slot in range(34):
		var id := slot+6
		var club := Catalog.club_at(catalog,slot)
		check(Clubs.preview_valid(id) and not Clubs.valid(id),"preview only ID")
		var game := State.new()
		var opponent := 6+((slot+1)%34)
		check(game.configure_imported_preview(id,opponent),"preview match configuration")
		var batter := game.batter_profile(0,0)
		var pitcher := game.pitcher_profile(1,0)
		check(not batter.is_empty() and not pitcher.is_empty(),"match engine profiles")
		check(batter.get("source_id")==Catalog.engine_players(club)[game.batting_order[0][0]]["source_id"],"starting batter identity")
		check(Clubs.kit(id,true)["shirt"]==Catalog.uniform_kit(club,true)["shirt"],"match kit")
		check(Legacy.defense_order(id,game.batting_order[0]).size()==8,"match defense")
		check(State.new().restore(game.snapshot()),"matching imported identity restores")
		check(game.condition_seed_for(0).is_empty(),"unseeded exhibition")
		var seeded := State.new()
		check(seeded.configure_imported_preview(id,opponent,"fixture/2026/001"),"seeded imported fixture")
		var restored := State.new()
		check(restored.restore(seeded.snapshot()),"seeded snapshot restore")
		check(restored.condition_seed_for(0)=="fixture/2026/001","fixture seed preserved")
		var seeded_batter := seeded.batter_profile(0,0)
		check(Legacy.condition_for(seeded_batter,seeded.condition_seed_for(0))==Legacy.condition_for(restored.batter_profile(0,0),restored.condition_seed_for(0)),"seeded batter reproducible")
		seeded.season_bat[0][str(seeded.batting_order[0][0])] = 3
		check(seeded.condition_seed_for(0).is_empty(),"no duplicate season form")
		var bad_seed := restored.snapshot()
		bad_seed["condition_seed"] = 123
		check(not State.new().restore(bad_seed),"invalid seed rejected")
		var old_seed := restored.snapshot()
		old_seed.erase("condition_seed")
		var old_state := State.new()
		check(old_state.restore(old_seed) and old_state.condition_seed_for(0).is_empty(),"old imported save neutral")
		var wrong := game.snapshot()
		wrong["imported_identity"] = "wrong-catalog"
		check(not State.new().restore(wrong),"wrong imported identity rejected")
		wrong.erase("imported_identity")
		check(not State.new().restore(wrong),"missing imported identity rejected")
		check(not Save.save(game),"persistent writer rejects preview IDs")
		check(Clubs.display_row(id)[0]==club["meta"]["name"],"imported display name")
	Clubs.disable_imported_preview()
	check(not Clubs.preview_valid(6) and Legacy.players(6).is_empty(),"preview disabled")
	check(State.new().restore(legacy_before),"legacy restore after preview")
	if failures==0:
		print("NIGHTBALL native roster catalog: PASS (34 clubs, 1725 memberships, 180 legacy)")
	quit(0 if failures==0 else 1)
