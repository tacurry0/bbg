extends Control
const ThemeStyle = preload("res://ui/visual_theme.gd")
const Style = preload("res://ui/broadcast_style.gd")
const Clubs = preload("res://engine/clubs.gd")
const Rosters = preload("res://engine/rosters.gd")
const Save = preload("res://engine/match_save.gd")
const Archive = preload("res://engine/match_archive.gd")
const League = preload("res://engine/league.gd")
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

func _ready() -> void:
	theme = ThemeStyle.make()
	tab = clampi(int(get_tree().get_meta("club_records_tab",0)),0,3)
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
	for i in range(4):
		var b := action(["大会","履歴","通算","名鑑"][i],select_tab.bind(i))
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
		else:
			p.add_child(line(Rosters.summary(profile,pitching),21))
	if totals and stats.is_empty():
		p.add_child(line("集計対象の選手成績はまだありません。",23))
