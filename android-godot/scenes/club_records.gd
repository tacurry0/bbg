extends Control
const ThemeStyle = preload("res://ui/visual_theme.gd")
const Style = preload("res://ui/broadcast_style.gd")
const Clubs = preload("res://engine/clubs.gd")
const Rosters = preload("res://engine/rosters.gd")
const Save = preload("res://engine/match_save.gd")
const Archive = preload("res://engine/match_archive.gd")
const League = preload("res://engine/league.gd")
const Season = preload("res://engine/season.gd")
const Disk = preload("res://engine/disk_store.gd")
const Lineups = preload("res://engine/lineup_store.gd")
const Box = preload("res://engine/box_score.gd")
const Intelligence = preload("res://engine/match_intelligence.gd")
const Detail = preload("res://ui/clubhouse_panel.gd")
var body: VBoxContainer
var detail: Detail
var tab: int = 0
var club: int = 1
var pitching: bool = false
var sort_mode: int = 0
var message: String = ""
var history_limit: int = 25
var selected_year: int = -1
var season_page: int = 0

func _ready() -> void:
	theme = ThemeStyle.make()
	tab = clampi(int(get_tree().get_meta("club_records_tab",0)),0,4)
	var background := ColorRect.new()
	background.color = Color("#081e35")
	background.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(background)
	background.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var margin := MarginContainer.new()
	add_child(margin)
	margin.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	for side in ["left","right","top","bottom"]:
		margin.add_theme_constant_override("margin_"+side,18)
	var main := VBoxContainer.new()
	main.add_theme_constant_override("separation",12)
	margin.add_child(main)
	var top := HBoxContainer.new()
	main.add_child(top)
	var title := line("NIGHTBALL CLUB",36,Style.LIGHT)
	title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	top.add_child(title)
	top.add_child(action("ホーム",go_home))
	var tabs := HBoxContainer.new()
	main.add_child(tabs)
	for i in range(5):
		var b := action(["大会","履歴","通算","名鑑","ペナント"][i],select_tab.bind(i))
		b.add_theme_font_size_override("font_size",20)
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		tabs.add_child(b)
	var scroll := ScrollContainer.new()
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	main.add_child(scroll)
	body = VBoxContainer.new()
	body.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	body.add_theme_constant_override("separation",12)
	scroll.add_child(body)
	detail = Detail.new()
	add_child(detail)
	detail.home_requested.connect(go_home)
	render()

func go_home() -> void:
	Save.active_slot = Save.exhibition_slot
	get_tree().change_scene_to_file("res://scenes/menu.tscn")

func line(value: String,px: int = 23,tint: Color = Color.WHITE) -> Label:
	var l := Label.new()
	l.text = value
	l.add_theme_font_override("font",Style.font())
	l.add_theme_font_size_override("font_size",px)
	l.add_theme_color_override("font_color",tint)
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	return l

func action(value: String,callback: Callable) -> Button:
	var b := Button.new()
	b.text = value
	b.custom_minimum_size.y = 60
	b.add_theme_font_size_override("font_size",23)
	b.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	Style.button(b,false)
	b.pressed.connect(callback)
	return b

func select_tab(index: int) -> void:
	tab = index
	message = ""
	sort_mode = 0
	render()

func clear_body() -> void:
	for child in body.get_children():
		body.remove_child(child)
		child.queue_free()

func panel(title: String) -> VBoxContainer:
	var p := PanelContainer.new()
	p.add_theme_stylebox_override("panel",ThemeStyle.style(Color("#102f50"),Color("#477da3"),15,12))
	body.add_child(p)
	var content := VBoxContainer.new()
	content.add_theme_constant_override("separation",8)
	p.add_child(content)
	content.add_child(line(title,28,Style.YELLOW))
	return content

func options(values: Array,selected: int) -> OptionButton:
	var b := OptionButton.new()
	b.custom_minimum_size.y = 60
	b.fit_to_longest_item = false
	b.add_theme_font_size_override("font_size",23)
	for value in values:
		b.add_item(str(value))
	b.select(selected)
	return b

func names() -> Array:
	var values: Array = []
	for row in Clubs.CLUBS:
		values.append(row[0])
	return values

func render() -> void:
	clear_body()
	if not message.is_empty():
		body.add_child(line(message,22,Style.YELLOW))
	match tab:
		0: render_league()
		1: render_history()
		2: render_players(true)
		3: render_players(false)
		4: render_season()

func render_league() -> void:
	var cup := League.load_cup()
	var games := Archive.entries()
	var done := League.completed(cup,games)
	var p := panel("6 CLUB LEAGUE  /  総当たり大会")
	p.add_child(line("6球団・全15試合。自分の5試合は実際にプレイ。他球団同士は簡易CPUシミュレーション。通常試合と独立したセーブ。",21,Style.LIGHT))
	if Archive.index().is_empty():
		p.add_child(line("履歴を読み込めません。データ保護のため大会の開始を停止しました。"))
		return
	if cup.is_empty() or done==5:
		if not cup.is_empty():
			var winner: Dictionary = League.standings(cup,games)[0]
			p.add_child(line("大会終了  /  優勝 "+str(Clubs.CLUBS[int(winner["club"])][0]),29,Style.YELLOW))
		if cup.is_empty() and Disk.exists(League.PATH):
			p.add_child(line("大会データを読み込めません。上書きは停止しました。"))
		else:
			var team := options(names(),club)
			p.add_child(team)
			var innings := options(["3回制","5回制","9回制"],0)
			p.add_child(innings)
			var level := options(Intelligence.DIFFICULTY,1)
			p.add_child(level)
			p.add_child(line("球団別に保存したオーダーを大会開始時に固定します。",19,Style.LIGHT))
			p.add_child(action("新しい大会を開始",func(): create_cup(team.selected,int([3,5,9][innings.selected]),level.selected)))
	if cup.is_empty():
		return
	p.add_child(line("YOU: %s  /  %d / 5試合終了" % [Clubs.CLUBS[int(cup["club"])][0],done],26))
	if done<5:
		var pair: Array = League.fixtures(int(cup["club"]))[done][0]
		var next = Save.load_slot(Save.CUP_SLOT)
		var match_id := League.fixture_id(cup,done)
		p.add_child(line("第%d節  %s 対 %s" % [done+1,Clubs.CLUBS[int(pair[0])][1],Clubs.CLUBS[int(pair[1])][1]],26,Style.LIGHT))
		p.add_child(action("大会の試合を再開" if next!=null and next.match_id==match_id and not next.finished else "次の大会試合へ",play_cup))
	var ranking := panel("STANDINGS  /  順位表")
	ranking.add_child(line("順位  球団    勝-敗-分   勝点   得失点",21,Style.LIGHT))
	var place := 0
	for row in League.standings(cup,games):
		place += 1
		ranking.add_child(line("%d   %s   %d-%d-%d    %d点   %+d%s" % [place,Clubs.CLUBS[int(row["club"])][1],row["w"],row["l"],row["d"],row["pts"],row["rf"]-row["ra"],"  YOU" if int(row["club"])==int(cup["club"]) else ""],23,Style.YELLOW if int(row["club"])==int(cup["club"]) else Color.WHITE))
	ranking.add_child(line("勝3・引分1。勝点、得失点差、得点、球団ID順。同じ節のCPU戦は自分の試合終了後に確定表示。",18,Style.LIGHT))
	var schedule := panel("SCHEDULE  /  全日程")
	var rounds := League.fixtures(int(cup["club"]))
	for i in range(5):
		schedule.add_child(line("第%d節" % (i+1),23,Style.LIGHT))
		for j in range(3):
			var pair: Array = rounds[i][j]
			var value := "未実施"
			if i<done:
				var score: Array = Archive.find(League.fixture_id(cup,i),games)["scores"] if j==0 else League.cpu_score(cup,i,pair)
				value = "%d - %d" % [score[0],score[1]]
			schedule.add_child(line("%s  %s  %s%s" % [Clubs.CLUBS[int(pair[0])][1],value,Clubs.CLUBS[int(pair[1])][1],"  YOU" if j==0 else "  CPU簡易"],22))

func create_cup(team: int,innings: int,level: int) -> void:
	var old := League.load_cup()
	if (not old.is_empty() and League.completed(old,Archive.entries())<5) or (old.is_empty() and Disk.exists(League.PATH)):
		message = "進行中の大会は上書きできません。"
	elif not Save.preserve_finished(Save.CUP_SLOT):
		message = "前回の大会試合を履歴保存できません。"
	else:
		var cup := League.create(team,innings,level,Lineups.get_order(team,false),Lineups.get_order(team,true))
		message = "大会を開始しました。" if not cup.is_empty() and Disk.write(League.PATH,cup) else "大会の保存に失敗しました。"
	render()

func play_cup() -> void:
	var cup := League.load_cup()
	if cup.is_empty() or not Save.preserve_finished(Save.CUP_SLOT):
		message = "大会データまたは履歴の保存エラー"
		render()
		return
	var done := League.completed(cup,Archive.entries())
	if done>=5:
		render()
		return
	var expected := League.fixture_id(cup,done)
	var existing = Save.load_slot(Save.CUP_SLOT)
	if existing!=null and existing.match_id==expected and existing.finished:
		message = "終了済み試合の履歴保存を確認してください。"
		render()
		return
	if existing!=null and existing.match_id!=expected and not existing.finished:
		message = "別の未完了大会試合があるため上書きできません。"
		render()
		return
	Save.active_slot = Save.CUP_SLOT
	if existing==null or existing.match_id!=expected:
		if not Save.save(League.make_game(cup,done)):
			Save.active_slot = Save.exhibition_slot
			message = "試合を保存できませんでした。"
			render()
			return
	get_tree().change_scene_to_file("res://scenes/match.tscn")

func render_history() -> void:
	var games := Archive.entries()
	var p := panel("MATCH HISTORY  /  試合履歴")
	p.add_child(line("終了済み %d試合  /  実際にプレイした試合のみ" % games.size(),24,Style.LIGHT))
	if Archive.index().is_empty():
		p.add_child(line("履歴データを読み込めません。"))
		return
	if games.is_empty():
		p.add_child(line("試合を最後までプレイするとここに保存されます。"))
		return
	for i in range(games.size()-1,maxi(-1,games.size()-history_limit-1),-1):
		var row: Dictionary = games[i]
		var caption := "%s  %d - %d  %s" % [Clubs.CLUBS[int(row["clubs"][0])][1],row["scores"][0],row["scores"][1],Clubs.CLUBS[int(row["clubs"][1])][1]]
		p.add_child(action(caption,show_result.bind(str(row["id"]))))
		p.add_child(line("%s  /  %d球%s" % [Time.get_date_string_from_unix_time(int(row["ended"])),row["pitches"],"  個人成績は一部" if row["stats_from_pitch"]>0 else ""],19,Style.LIGHT))
	if games.size()>history_limit:
		p.add_child(action("さらに表示",func(): history_limit+=25; render()))

func show_result(id: String) -> void:
	var game = Archive.load_game(id)
	if game==null:
		message = "試合の詳細データを読み込めません。"
		render()
		return
	detail.present_result(game,0)
	detail.close_button.text = "履歴へ戻る"

func render_players(totals: bool) -> void:
	var p := panel("CAREER TOTALS  /  通算成績" if totals else "PLAYER DATABASE  /  選手名鑑")
	var team := options(names(),club)
	p.add_child(team)
	team.item_selected.connect(func(index: int): club=index; render())
	var role := options(["野手","投手"],1 if pitching else 0)
	p.add_child(role)
	role.item_selected.connect(func(index: int): pitching=index==1; sort_mode=0; render())
	var sort := options((["登録順","奪三振","投球回"] if pitching else ["登録順","安打","本塁打","打点"]) if totals else (["登録順","制球","スタミナ","変化量"] if pitching else ["登録順","ミート","パワー","走力","守備"]),sort_mode)
	p.add_child(sort)
	sort.item_selected.connect(func(index: int): sort_mode=index; render())
	var games := Archive.entries()
	var stats := Archive.totals(games,club,pitching) if totals else {}
	var earned := Archive.earned_run_totals(games,club) if totals and pitching else {}
	var roster := Rosters.players(club,pitching)
	var ids: Array = range(roster.size())
	var key := ""
	if sort_mode>0:
		var keys := (["","k","outs"] if pitching else ["","h","hr","rbi"]) if totals else (["","control","stamina","movement"] if pitching else ["","contact","power","run","field"])
		key = keys[sort_mode]
		ids.sort_custom(func(a: int,b: int):
			var av := int(stats.get(str(a),{}).get(key,0)) if totals else int(roster[a].get(key,0))
			var bv := int(stats.get(str(b),{}).get(key,0)) if totals else int(roster[b].get(key,0))
			return a<b if av==bv else av>bv)
	if totals:
		p.add_child(line("保存した終了済み%d試合の選手ID付き実績。CPU簡易戦は含みません。旧セーブの未記録分は補完しません。" % games.size(),19,Style.LIGHT))
	else:
		p.add_child(line("6球団180選手。2026-11-05固定ゲーム用能力値（推定を含む）。現行登録ではありません。",19,Style.LIGHT))
	for id in ids:
		var profile: Dictionary = roster[id]
		if totals and not stats.has(str(id)):
			continue
		p.add_child(line("#%d  %s  %s" % [profile["no"],profile["name"],profile.get("pos","")],25,Style.LIGHT))
		if totals:
			var row: Dictionary = stats[str(id)]
			var value := "%s回  %d球  奪三振%d  被安打%d  四球%d  登板中失点%d" % [Box.innings(int(row["outs"])),row["pitches"],row["k"],row["h"],row["bb"],row["r"]] if pitching else "%s  %d打数%d安打  %d本  %d打点  %d盗塁" % [Box.avg(row),row["ab"],row["h"],row["hr"],row["rbi"],row["sb"]]
			p.add_child(line(value,21))
			if pitching:
				var er: Dictionary = earned.get(str(id),{"er":0,"er_unknown":int(row["r"])})
				var unknown := int(er["er_unknown"])
				p.add_child(line("自責点 %d  /  防御率 %s%s" % [er["er"],Archive.era_text(int(row["outs"]),int(er["er"]),unknown),"  (判定不明%d)" % unknown if unknown>0 else ""],20,Style.LIGHT))
		else:
			p.add_child(line(Rosters.summary(profile,pitching),21))
	if totals and stats.is_empty():
		p.add_child(line("集計対象の選手成績はまだありません。",23))

func season_setup(parent: VBoxContainer,years: Array) -> void:
	var team := options(names(),club if years.is_empty() else int(years.back()["club"]))
	team.disabled = not years.is_empty()
	parent.add_child(team)
	var rounds := options(["10試合 / ショート","30試合 / 標準","60試合 / ロング"],0)
	parent.add_child(rounds)
	var innings := options(["3回制","5回制","9回制"],0)
	parent.add_child(innings)
	var level := options(Intelligence.DIFFICULTY,1)
	parent.add_child(level)
	parent.add_child(line("同じ球団を次年度へ引き継ぎ、実績によってゲーム内能力が変化します。年度初めに疲労はリセット。",19,Style.LIGHT))
	parent.add_child(action("ペナント開始" if years.is_empty() else "次年度へ進む",func(): create_season(team.selected,int(Season.LENGTHS[rounds.selected]),int([3,5,9][innings.selected]),level.selected)))

func render_season() -> void:
	var data := Season.load_all()
	var p := panel("PENNANT  /  ペナントレース")
	p.add_child(line("6球団年間リーグ。自球団の試合は3Dでプレイ。他球団同士は簡易シミュレーション。大会とは独立したセーブ。",21,Style.LIGHT))
	if data.is_empty() or Archive.index().is_empty():
		p.add_child(line("年度・履歴データを読み込めません。上書きは停止しています。",22,Style.YELLOW))
		return
	var years: Array = data["years"]
	var games := Archive.entries()
	if years.is_empty():
		season_setup(p,years)
		return
	var year_names: Array = []
	for s in years:
		year_names.append("%d年度  /  %s" % [s["year"],Clubs.CLUBS[int(s["club"])][1]])
	if selected_year<0 or selected_year>=years.size():
		selected_year = years.size()-1
	var selector := options(year_names,selected_year)
	p.add_child(selector)
	selector.item_selected.connect(func(index: int): selected_year=index; season_page=0; render())
	var s: Dictionary = years[selected_year]
	var history := Season.played(s,games)
	var done := history.size()
	var total := int(s["rounds"])
	var user := int(s["club"])
	var current := selected_year==years.size()-1
	p.add_child(line("%d年度  /  %s  /  %d・%d試合終了" % [s["year"],Clubs.CLUBS[user][0],done,total],26,Style.YELLOW))
	if done==total:
		var winner: Dictionary = Season.standings(s,games)[0]
		p.add_child(line("シーズン終了  /  優勝 "+str(Clubs.CLUBS[int(winner["club"])][0]),27,Style.YELLOW))
		if current:
			season_setup(p,years)
	elif current:
		var pair: Array = Season.schedule(s,done)[0]
		var next = Save.load_slot(Save.SEASON_SLOT)
		var resume: bool = next!=null and next.match_id==Season.fixture_id(s,done) and not next.finished
		p.add_child(line("第%d節  %s 対 %s" % [done+1,Clubs.CLUBS[user][1],Clubs.CLUBS[int(pair[1])][1]],25,Style.LIGHT))
		p.add_child(action("ペナント試合を再開" if resume else "次の試合を開始",play_season))
		if not resume:
			render_rotation(s,history)
	var ranking := panel("PENNANT STANDINGS  /  年間順位")
	ranking.add_child(line("順位  球団    勝-敗-分   勝点   得失点",21,Style.LIGHT))
	var place := 0
	for row in Season.standings(s,games):
		place += 1
		ranking.add_child(line("%d   %s   %d-%d-%d    %d点   %+d%s" % [place,Clubs.CLUBS[int(row["club"])][1],row["w"],row["l"],row["d"],row["pts"],row["rf"]-row["ra"],"  YOU" if int(row["club"])==user else ""],23,Style.YELLOW if int(row["club"])==user else Color.WHITE))
	ranking.add_child(line("勝3・引分1、得失点差・得点・球団IDで同点順位を決定。CPU同士は簡易結果のみ。",18,Style.LIGHT))
	var awards := panel("PLAYER TITLES  /  球団内個人タイトル")
	awards.add_child(line("実際のプレイ試合で記録した自球団の実績のみ。リーグ全選手の順位ではありません。",19,Style.LIGHT))
	for spec in [["avg","首位打者",false],["hr","本塁打王",false],["rbi","打点王",false],["sb","盗塁王",false],["k","最多奪三振",true],["outs","最多投球回",true]]:
		var leaders := Season.leaders(s,games,str(spec[0]),bool(spec[2]))
		awards.add_child(line(str(spec[1]),23,Style.LIGHT))
		if leaders.is_empty():
			awards.add_child(line("対象記録なし",20))
		for i in range(mini(3,leaders.size())):
			var row: Dictionary = leaders[i]
			var profile := Rosters.player(user,int(row["id"]),bool(spec[2]))
			var value := "%.3f" % row["value"] if spec[0]=="avg" else (Box.innings(int(row["value"])) if spec[0]=="outs" else str(int(row["value"])))
			awards.add_child(line("%d. %s   %s" % [i+1,profile["name"],value],22,Style.YELLOW if i==0 else Color.WHITE))
	awards.add_child(line("打率の対象は3打数か消化試合数の大きい方以上。タイトルは簡易基準。",18,Style.LIGHT))
	var schedule := panel("SEASON SCHEDULE  /  日程・結果")
	var pages := maxi(1,ceili(float(total)/10.0))
	season_page = clampi(season_page,0,pages-1)
	var nav := HBoxContainer.new()
	schedule.add_child(nav)
	var previous := action("前の10節",move_schedule.bind(-1))
	previous.disabled = season_page==0
	nav.add_child(previous)
	var page_label := line("%d / %d" % [season_page+1,pages],22)
	page_label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	nav.add_child(page_label)
	var forward := action("次の10節",move_schedule.bind(1))
	forward.disabled = season_page>=pages-1
	nav.add_child(forward)
	for r in range(season_page*10,mini(total,season_page*10+10)):
		schedule.add_child(line("第%d節" % (r+1),22,Style.LIGHT))
		var pairs := Season.schedule(s,r)
		for j in range(3):
			var pair: Array = pairs[j]
			var value := "未実施"
			if r<done:
				var score: Array = history[r]["scores"] if j==0 else League.cpu_score(s,r,pair)
				value = "%d - %d" % [score[0],score[1]]
			var caption := "%s  %s  %s%s" % [Clubs.CLUBS[int(pair[0])][1],value,Clubs.CLUBS[int(pair[1])][1],"  YOU" if j==0 else "  CPU簡易"]
			if j==0 and r<done:
				schedule.add_child(action(caption,show_result.bind(str(history[r]["id"]))))
			else:
				schedule.add_child(line(caption,21))

func move_schedule(delta: int) -> void:
	season_page += delta
	render()

func render_rotation(s: Dictionary,history: Array) -> void:
	var user := int(s["club"])
	var r := history.size()
	var workload := Season.fatigue(history,user)
	var p := panel("ROSTER CONDITION  /  次戦の調子・投手起用")
	p.add_child(line("投手の持越疲労は直近3節の投球数から計算。先発・救援枠を試合前に変更できます。",19,Style.LIGHT))
	var batting := Lineups.get_order(user,false)
	var pitching_order := Lineups.get_order(user,true)
	var recommend := Season.cpu_order(s,r,user,true,workload)
	p.add_child(action("疲労・調子から投手を自動選択",func(): save_rotation(user,batting,recommend)))
	for slot in range(3):
		var list := OptionButton.new()
		list.custom_minimum_size.y = 60
		list.fit_to_longest_item = false
		list.add_theme_font_size_override("font_size",21)
		for id in range(Rosters.players(user,true).size()):
			var profile := Rosters.player(user,id,true)
			list.add_item("%s  疲労%d%%  補正%+d" % [profile["name"],int(workload.get(str(id),0)),Season.condition(s,r,user,id,true)])
		list.select(int(pitching_order[slot]))
		p.add_child(line(["先発","救援1","救援2"][slot],20,Style.YELLOW))
		p.add_child(list)
		list.item_selected.connect(func(id: int):
			var order := Lineups.get_order(user,true)
			var old := int(order[slot])
			var duplicate := order.find(id)
			if duplicate>=0:
				order[duplicate]=old
			order[slot]=id
			save_rotation(user,batting,order))
	p.add_child(line("野手の調子  /  現在の打順",23,Style.YELLOW))
	for slot in range(9):
		var id := int(batting[slot])
		var player := Rosters.player(user,id)
		p.add_child(line("%d番  %s  補正%+d（年度%+d）" % [slot+1,player["name"],Season.condition(s,r,user,id,false),int(s["growth_bat"].get(str(id),0))],21))
	p.add_child(action("能力・調子から野手を自動編成",func(): save_rotation(user,Season.cpu_order(s,r,user,false,{}),pitching_order)))

func save_rotation(user: int,batting: Array,pitching_order: Array) -> void:
	message = "次戦のオーダーを保存しました。" if Lineups.save_order(user,batting,pitching_order) else "オーダー保存エラー"
	render()

func create_season(team: int,rounds: int,innings: int,level: int) -> void:
	var data := Season.load_all()
	if data.is_empty() or Archive.index().is_empty() or not Save.preserve_finished(Save.SEASON_SLOT):
		message = "年度・履歴データ保存エラー"
		render()
		return
	var s := Season.create(team,rounds,innings,level,Lineups.get_order(team,false),Lineups.get_order(team,true),data["years"],Archive.entries())
	if s.is_empty():
		message = "進行中の年度を上書きできません。"
	else:
		data["years"].append(s)
		if Disk.write(Season.PATH,data):
			selected_year = data["years"].size()-1
			season_page = 0
			message = "新年度を開始しました。"
		else:
			message = "年度保存エラー"
	render()

func play_season() -> void:
	var data := Season.load_all()
	if data.is_empty() or data["years"].is_empty() or not Save.preserve_finished(Save.SEASON_SLOT):
		message = "年度・履歴データ保存エラー"
		render()
		return
	var s: Dictionary = data["years"].back()
	var games := Archive.entries()
	var r := Season.played(s,games).size()
	if r>=int(s["rounds"]):
		render()
		return
	var id := Season.fixture_id(s,r)
	var current = Save.load_slot(Save.SEASON_SLOT)
	if current!=null and (current.match_id==id and current.finished or current.match_id!=id and not current.finished):
		message = "前の試合の保存を確認してください。"
		render()
		return
	Save.active_slot = Save.SEASON_SLOT
	if current==null or current.match_id!=id:
		var user := int(s["club"])
		var game := Season.make_game(s,games,Lineups.get_order(user,false),Lineups.get_order(user,true))
		if game==null or not Save.save(game):
			Save.active_slot = Save.exhibition_slot
			message = "ペナント試合の保存に失敗しました。"
			render()
			return
	get_tree().change_scene_to_file("res://scenes/match.tscn")
