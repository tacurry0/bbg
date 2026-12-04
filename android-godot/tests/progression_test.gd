extends SceneTree
const State = preload("res://engine/match_state.gd")
const Save = preload("res://engine/match_save.gd")
const Disk = preload("res://engine/disk_store.gd")
const Archive = preload("res://engine/match_archive.gd")
const League = preload("res://engine/league.gd")
const Season = preload("res://engine/season.gd")
const Lineups = preload("res://engine/lineup_store.gd")
const Rosters = preload("res://engine/rosters.gd")
var failed: bool = false

func check(ok: bool,label: String) -> void:
	if not ok:
		failed = true
		push_error(label)

func _initialize() -> void:
	call_deferred("run")

func finish_game(state: State) -> void:
	state.apply("HR")
	for i in range(3):
		state.apply("OUT")
	for i in range(3):
		state.apply("OUT")

func run() -> void:
	for club in range(6):
		var pairs := {}
		var opponents := {}
		var rounds := League.fixtures(club)
		check(rounds.size()==5,"five league rounds")
		for round_pairs in rounds:
			var seen := {}
			check(round_pairs[0][0]==club,"user is away side")
			opponents[round_pairs[0][1]]=true
			for pair in round_pairs:
				seen[pair[0]]=true
				seen[pair[1]]=true
				var key := "%d:%d" % [mini(pair[0],pair[1]),maxi(pair[0],pair[1])]
				check(not pairs.has(key),"no duplicate fixture")
				pairs[key]=true
			check(seen.size()==6,"every club plays once per round")
		check(pairs.size()==15 and opponents.size()==5,"complete round robin")
	var lineup: Array = [8,7,6,5,4,3,2,1,0]
	check(Lineups.save_order(2,lineup,[3,4,5]) and Lineups.get_order(2,false)==lineup and Lineups.get_order(2,true)==[3,4,5],"per-club order persists")
	check(not Lineups.save_order(2,[0,0,1,2,3,4,5,6,7],[3,4,5]),"invalid lineup rejected")
	var cup := League.create(2,3,1,lineup,[3,4,5])
	check(not cup.is_empty() and League.valid(cup),"cup creation")
	check(Disk.write(League.PATH,cup) and League.load_cup()==cup,"cup config round trip")
	var opponent_pair: Array = League.fixtures(2)[0][1]
	check(League.cpu_score(cup,0,opponent_pair)==League.cpu_score(League.load_cup(),0,opponent_pair),"deterministic CPU results")
	var match_state := League.make_game(cup,0)
	check(match_state.batting_order[0]==lineup and match_state.match_id==League.fixture_id(cup,0),"fixture identity and frozen lineup")
	Save.active_slot = Save.CUP_SLOT
	check(Save.save(match_state),"cup initial save")
	var initial_count := Archive.entries().size()
	var user_id := match_state.match_id
	match_state.apply("HR")
	for i in range(3):
		match_state.apply("OUT")
	for inning_index in range(2):
		for i in range(3):
			match_state.apply("OUT")
		for i in range(3):
			match_state.apply("OUT")
	for i in range(3):
		match_state.apply("OUT")
	check(match_state.finished,"completed real tournament game")
	check(Save.save(match_state) and Save.save(match_state),"completed match can be re-saved")
	var games := Archive.entries()
	check(games.size()==initial_count+1,"archive deduplicates repeat saves")
	check(League.completed(cup,games)==1,"one real fixture advances one round")
	var archived = Archive.load_game(user_id)
	check(archived!=null and archived.snapshot()==match_state.snapshot(),"archive is full snapshot")
	var standings := League.standings(cup,games)
	var match_count := 0
	var points := 0
	for row in standings:
		match_count += int(row["w"])+int(row["l"])+int(row["d"])
		points += int(row["pts"])
	check(match_count==6 and points>=6 and points<=9,"three matches in completed round")
	var batting := Archive.totals(games,2,false)
	check(int(batting.get("8",{}).get("hr",0))>=1,"actual player home run in career totals")
	Save.active_slot = 1
	var first := State.new(3)
	first.apply("SINGLE")
	check(Save.save(first),"save second exhibition slot")
	Save.active_slot = 2
	var second := State.new(5)
	second.apply("DOUBLE")
	check(Save.save(second),"save third exhibition slot")
	var first_loaded = Save.load_slot(1)
	var second_loaded = Save.load_slot(2)
	check(first_loaded!=null and second_loaded!=null and first_loaded.scheduled_innings==3 and second_loaded.scheduled_innings==5 and first_loaded.match_id!=second_loaded.match_id,"independent exhibition saves")
	check(Save.load_slot(Save.CUP_SLOT).match_id==user_id,"cup slot independent")
	var legacy := second.snapshot()
	legacy.erase("match_id")
	check(Disk.write(Save.name_for(2),legacy),"legacy format written")
	var old = Save.load_slot(2)
	var old_again = Save.load_slot(2)
	check(old!=null and old_again!=null and State.valid_match_id(old.match_id) and old.match_id==old_again.match_id and old.scores==second.scores,"legacy stable identity migration")
	test_season()
	Save.active_slot = Save.exhibition_slot
	var packed := load("res://scenes/club_records.tscn") as PackedScene
	check(packed!=null,"club hub loads")
	if packed!=null:
		var screen = packed.instantiate()
		root.add_child(screen)
		await process_frame
		for i in range(5):
			screen.select_tab(i)
			await process_frame
			check(screen.body.get_child_count()>0,"hub tab renders "+str(i))
		screen.select_tab(1)
		screen.show_result(user_id)
		check(screen.detail.visible,"historical scorecard opens")
		screen.free()
	print("NIGHTBALL progression tests: ","FAIL" if failed else "PASS")
	quit(1 if failed else 0)

func test_season() -> void:
	var s := Season.create(2,10,3,1,[0,1,2,3,4,5,6,7,8],[0,1,2],[],[])
	check(not s.is_empty() and Season.valid_year(s),"season config valid")
	check(Disk.write(Season.PATH,{"version":1,"years":[s]}),"year data persists")
	var data := Season.load_all()
	check(not data.is_empty() and data["years"][0]==s,"season config roundtrip")
	var game := Season.make_game(s,[],[0,1,2,3,4,5,6,7,8],[0,1,2])
	check(game!=null and game.roster_mode and game.season_bat[0].size()==16 and game.season_arm[1].size()==14,"season conditions for entire rosters")
	Save.active_slot = Save.SEASON_SLOT
	check(Save.save(game),"independent season save")
	var restored = Save.load_slot(Save.SEASON_SLOT)
	check(restored!=null and restored.snapshot()==game.snapshot(),"season modifiers survive resume")
	game.apply("HR")
	for i in range(18):
		game.apply("OUT")
	check(game.finished and Save.save(game),"played season fixture archived")
	var games := Archive.entries()
	var history := Season.played(s,games)
	check(history.size()==1 and Season.standings(s,games).size()==6,"season standings advance from actual archive")
	if history.is_empty():
		return
	check(history[0]["id"]==game.match_id,"cup and exhibition games excluded")
	var next := Season.make_game(s,games,[0,1,2,3,4,5,6,7,8],[0,1,2])
	check(next!=null and next.match_id!=game.match_id and next.carried_fatigue(0)>0.0,"pitcher workload carried to next fixture")
	var leaders := Season.leaders(s,games,"hr",false)
	check(not leaders.is_empty() and leaders[0]["id"]==0,"title leaderboard actual batter stats")
	check(Season.create(2,10,3,1,[0,1,2,3,4,5,6,7,8],[0,1,2],[s],games).is_empty(),"cannot skip unfinished year")
	var complete := history.duplicate(true)
	for i in range(1,10):
		var row: Dictionary = history[0].duplicate(true)
		row["id"] = Season.fixture_id(s,i)
		row["clubs"] = Season.schedule(s,i)[0]
		complete.append(row)
	var next_year := Season.create(2,10,3,1,[0,1,2,3,4,5,6,7,8],[0,1,2],[s],complete)
	check(not next_year.is_empty() and int(next_year["year"])==2 and int(next_year["growth_bat"]["0"])==2 and int(next_year["growth_bat"]["15"])==-1,"year transition and bounded game progression")
	check(Save.load_slot(Save.CUP_SLOT)!=null,"season does not overwrite cup")
