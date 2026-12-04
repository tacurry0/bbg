extends Control
## Current saved match, not generated or simulated statistics.
const MatchSave = preload("res://engine/match_save.gd")
const PitchLog = preload("res://engine/pitch_log.gd")
const Rosters = preload("res://engine/rosters.gd")
const Archive = preload("res://engine/match_archive.gd")
const Clubs = preload("res://engine/clubs.gd")
var game_select: OptionButton
var count_select: OptionButton
var player_select: OptionButton
const VisualTheme = preload("res://ui/visual_theme.gd")
const NAMES := {"FAST":"直球", "SLIDER":"スライダー", "FORK":"フォーク", "CURVE":"カーブ", "CHANGE":"チェンジ", "CUTTER":"カット"}
var side_select: OptionButton
var kind_select: OptionButton
var content: VBoxContainer
var state

func _ready() -> void:
	theme = VisualTheme.make()
	state = MatchSave.load_match()
	var bg := ColorRect.new()
	bg.color = Color("#081b27")
	bg.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(bg)
	bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var margin := MarginContainer.new()
	add_child(margin)
	margin.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	for edge in ["left", "right", "top", "bottom"]:
		margin.add_theme_constant_override("margin_" + edge, 28)
	var main := VBoxContainer.new()
	main.add_theme_constant_override("separation", 14)
	margin.add_child(main)
	var nav := HBoxContainer.new()
	main.add_child(nav)
	var heading := make_label("NIGHTBALL LAB", 40, VisualTheme.ACCENT)
	heading.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	nav.add_child(heading)
	var back := Button.new()
	back.text = "ホーム"
	back.custom_minimum_size = Vector2(124, 58)
	back.pressed.connect(func(): get_tree().change_scene_to_file("res://scenes/menu.tscn"))
	nav.add_child(back)
	main.add_child(make_label("試合データ分析  /  保存中・終了済み試合",24))
	game_select = OptionButton.new()
	game_select.fit_to_longest_item = false
	game_select.custom_minimum_size.y = 58
	game_select.add_item("選択中のセーブ")
	game_select.set_item_metadata(0,"")
	var games := Archive.entries()
	for i in range(games.size()-1,-1,-1):
		var row: Dictionary = games[i]
		game_select.add_item("%s %d-%d %s  /  %s" % [Clubs.CLUBS[int(row["clubs"][0])][1],row["scores"][0],row["scores"][1],Clubs.CLUBS[int(row["clubs"][1])][1],Time.get_date_string_from_unix_time(int(row["ended"]))])
		game_select.set_item_metadata(game_select.item_count-1,row["id"])
	main.add_child(game_select)
	game_select.item_selected.connect(select_game)
	var filters := HBoxContainer.new()
	main.add_child(filters)
	side_select = OptionButton.new()
	side_select.add_item("自分の打撃", 0)
	side_select.add_item("自分の投球", 1)
	side_select.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	side_select.custom_minimum_size.y = 62
	filters.add_child(side_select)
	kind_select = OptionButton.new()
	kind_select.add_item("全球種")
	kind_select.set_item_metadata(0, "")
	for key in PitchLog.KINDS:
		kind_select.add_item(str(NAMES[key]))
		kind_select.set_item_metadata(kind_select.item_count - 1, key)
	kind_select.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	kind_select.custom_minimum_size.y = 62
	filters.add_child(kind_select)
	side_select.item_selected.connect(change_side)
	kind_select.item_selected.connect(_on_filter)
	var more := HBoxContainer.new()
	main.add_child(more)
	count_select = OptionButton.new()
	for title in ["全カウント","初球","2ストライク","3ボール"]:
		count_select.add_item(title)
	count_select.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	count_select.custom_minimum_size.y = 54
	more.add_child(count_select)
	count_select.item_selected.connect(_on_filter)
	player_select = OptionButton.new()
	player_select.fit_to_longest_item = false
	player_select.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	player_select.custom_minimum_size.y = 54
	more.add_child(player_select)
	player_select.item_selected.connect(_on_filter)
	update_players()
	var scroll := ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	main.add_child(scroll)
	content = VBoxContainer.new()
	content.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	content.add_theme_constant_override("separation", 13)
	scroll.add_child(content)
	render()

func make_label(value: String, size_px: int = 24, tint: Color = VisualTheme.PALE) -> Label:
	var l := Label.new()
	l.text = value
	l.add_theme_font_size_override("font_size", size_px)
	l.modulate = tint
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	return l

func panel(parent: Control, bg: Color = Color("#122a3c")) -> VBoxContainer:
	var card := PanelContainer.new()
	card.add_theme_stylebox_override("panel", VisualTheme.style(bg, Color("#34556b"), 15, 15))
	parent.add_child(card)
	var body := VBoxContainer.new()
	body.add_theme_constant_override("separation", 10)
	card.add_child(body)
	return body

func metric(parent: HBoxContainer, caption_text: String, value: String) -> void:
	var card := PanelContainer.new()
	card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	card.add_theme_stylebox_override("panel", VisualTheme.style(Color("#173347"), Color("#3a6275"), 12, 10))
	parent.add_child(card)
	var inner := VBoxContainer.new()
	card.add_child(inner)
	var heading := make_label(caption_text, 19, Color("#9fbfce"))
	heading.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	inner.add_child(heading)
	var number_label := make_label(value, 34, VisualTheme.ACCENT)
	number_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	inner.add_child(number_label)

func select_game(index: int) -> void:
	var id := str(game_select.get_item_metadata(index))
	state = MatchSave.load_match() if id.is_empty() else Archive.load_game(id)
	update_players()
	render()

func change_side(_index: int) -> void:
	update_players()
	render()

func update_players() -> void:
	player_select.clear()
	player_select.add_item("全選手",-1)
	# The default item ID is implicit; use metadata to avoid ambiguity.
	player_select.set_item_metadata(0,-1)
	if state!=null and state.roster_mode:
		var pitching := side_select.get_selected_id()==1
		for id in range(Rosters.players(state.clubs[0],pitching).size()):
			var p := Rosters.player(state.clubs[0],id,pitching)
			player_select.add_item("#%d %s" % [p["no"],p["name"]])
			player_select.set_item_metadata(player_select.item_count-1,id)
	player_select.select(0)

func _on_filter(_index: int) -> void:
	render()

func render() -> void:
	for child in content.get_children():
		content.remove_child(child)
		child.queue_free()
	if state == null or state.pitch_log.is_empty():
		var empty := panel(content)
		empty.add_child(make_label("まだ分析できる投球がありません", 30, VisualTheme.ACCENT))
		empty.add_child(make_label("対CPU戦で投球を確定すると、自動で記録されます。v0.4以前の試合の投球履歴は復元できません。", 23))
		return
	var side := side_select.get_selected_id()
	var selected_kind: String = str(kind_select.get_item_metadata(kind_select.selected))
	var rows: Array[Dictionary] = []
	var player_id := int(player_select.get_item_metadata(player_select.selected))
	for row in PitchLog.filter(state.pitch_log,side,selected_kind):
		if count_select.selected==1 and (row["balls"]!=0 or row["strikes"]!=0):
			continue
		if count_select.selected==2 and row["strikes"]!=2:
			continue
		if count_select.selected==3 and row["balls"]!=3:
			continue
		if player_id>=0 and int(row.get("batter_id" if side==0 else "pitcher_id",-1))!=player_id:
			continue
		rows.append(row)
	var s := PitchLog.summarize(rows)
	var meta := panel(content)
	meta.add_child(make_label("YOU %d  —  %d CPU   /   %s" % [state.scores[0], state.scores[1], "試合終了" if state.finished else "%d回%s" % [state.inning, "表" if state.half == 0 else "裏"]], 28, VisualTheme.ACCENT))
	meta.add_child(make_label("記録 %d / 総投球 %d   •   抽出 %d球" % [state.pitch_log.size(), state.pitches, rows.size()],21,Color("#9fbfce")))
	meta.add_child(make_label("盗塁 %d  /  盗塁死 %d  （球種に関係なく試合全体）" % [state.steals[side],state.caught_stealing[side]],21,Color("#9fbfce")))
	if rows.is_empty():
		meta.add_child(make_label("選択した条件の記録はありません。", 23))
		return
	var overview := panel(content)
	overview.add_child(make_label("RESULTS  /  成績", 27, VisualTheme.ACCENT))
	var batting_avg := "—" if int(s["ab"]) == 0 else "%.3f" % (float(s["hits"]) / float(s["ab"]))
	var contact_rate := "—" if int(s["swings"]) == 0 else "%.0f%%" % (float(s["contacts"]) / float(s["swings"]) * 100.0)
	var first := HBoxContainer.new()
	overview.add_child(first)
	metric(first, "打率" if side == 0 else "被打率", batting_avg)
	metric(first, "安打" if side == 0 else "被安打", str(s["hits"]))
	metric(first, "コンタクト率" if side == 0 else "被コンタクト", contact_rate)
	overview.add_child(make_label("打数 %d    本塁打 %d    四球 %d    三振 %d" % [s["ab"], s["hr"], s["walks"], s["strikeouts"]], 22))
	if not selected_kind.is_empty():
		overview.add_child(make_label("球種別打率は打席を終えた球種で集計。", 19, Color("#9fbfce")))
	var contact := panel(content)
	contact.add_child(make_label("CONTACT  /  打球分析", 27, VisualTheme.ACCENT))
	var second := HBoxContainer.new()
	contact.add_child(second)
	var average := "—" if int(s["contacts"]) == 0 else "%.1f" % (float(s["exit_sum"]) / float(s["contacts"]))
	metric(second, "平均速度 km/h", average)
	metric(second, "最高速度 km/h", "—" if int(s["contacts"]) == 0 else "%.1f" % s["exit_max"])
	contact.add_child(make_label("最大飛距離  %s" % ("—" if float(s["distance_max"]) == 0.0 else "%.1f m" % s["distance_max"]), 23))
	for i in range(3):
		var label_text: String = ["一塁側", "センター", "三塁側"][i]
		var lane := HBoxContainer.new()
		contact.add_child(lane)
		var caption_label := make_label(label_text, 21)
		caption_label.custom_minimum_size.x = 128
		lane.add_child(caption_label)
		var bar := ProgressBar.new()
		bar.max_value = maxf(1.0, float(s["contacts"]))
		bar.value = float(s["directions"][i])
		bar.show_percentage = false
		bar.custom_minimum_size.y = 26
		bar.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		bar.add_theme_stylebox_override("background", VisualTheme.style(Color("#243f50"), Color("#243f50"), 7, 0))
		bar.add_theme_stylebox_override("fill", VisualTheme.style(Color("#82d4ad"), Color("#82d4ad"), 7, 0))
		lane.add_child(bar)
		lane.add_child(make_label(str(s["directions"][i]), 21))
	contact.add_child(make_label("打球方向は接触時の角度。飛距離は着地測定値または本塁打の推定値。未測定は除外。", 18, Color("#9fbfce")))
	var heat := panel(content)
	heat.add_child(make_label("PITCH MAP  /  9分割コース", 27, VisualTheme.ACCENT))
	heat.add_child(make_label("捕手側から見たプレート座標（上段＝高め）", 20, Color("#9fbfce")))
	var grid := GridContainer.new()
	grid.columns = 3
	grid.add_theme_constant_override("h_separation", 6)
	grid.add_theme_constant_override("v_separation", 6)
	heat.add_child(grid)
	var max_count := 1
	for n in s["zones"]:
		max_count = maxi(max_count, int(n))
	for i in range(9):
		var n: int = s["zones"][i]
		var cell := PanelContainer.new()
		cell.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		cell.custom_minimum_size = Vector2(0, 72)
		var tint := Color("#172e42").lerp(Color("#297b73"), float(n) / float(max_count))
		cell.add_theme_stylebox_override("panel", VisualTheme.style(tint, Color("#527483"), 9, 5))
		grid.add_child(cell)
		var number_label := make_label(str(n), 32)
		number_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		number_label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		cell.add_child(number_label)
	heat.add_child(make_label("ゾーン外 %d球   /   到達前接触等の推定位置 %d球" % [s["outside"], s["projected"]], 21))
	var recent := panel(content)
	recent.add_child(make_label("PITCH HISTORY  /  直近12球", 27, VisualTheme.ACCENT))
	for i in range(rows.size() - 1, maxi(-1, rows.size() - 13), -1):
		var row: Dictionary = rows[i]
		var result_text := VisualTheme.event_text(str(row["event"]))
		var line := "%d回%s  %d番  B%d S%d O%d  /  %s %.0f km/h\n%s%s" % [row["inning"], "表" if side == 0 else "裏", int(row["batter"]) + 1, row["balls"], row["strikes"], row["outs"], NAMES[row["kind"]], row["kmh"], result_text, "  打球 %.0f km/h" % row["exit"] if float(row["exit"]) > 0.0 else ""]
		if state.roster_mode and row.has("batter_id"):
			var batter := Rosters.player(state.clubs[side],int(row["batter_id"]))
			var pitcher := Rosters.player(state.clubs[1-side],int(row["pitcher_id"]),true)
			line += "\n%s 対 %s" % [pitcher["name"],batter["name"]]
		elif state.roster_mode:
			line += "\n旧記録：打順・投手枠のみ"
		recent.add_child(make_label(line, 21))
	content.add_child(make_label("1試合につき最大4096球。選手別フィルタは選手ID付きの記録のみ対象。終了済み試合は履歴から選択できます。", 20, Color("#9fbfce")))
