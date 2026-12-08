extends "res://ui/player_detail.gd"
const State = preload("res://engine/match_state.gd")
const Clubs = preload("res://engine/clubs.gd")
const Box = preload("res://engine/box_score.gd")
const InningBoard = preload("res://ui/inning_board.gd")
var match_state: State
var side: int = 0
var mode: String = "BENCH"
var choice_slot: OptionButton
var choice_player: OptionButton
var choice_kind: OptionButton
var apply_button: Button
var bench_tab: int = 0
var result_tab: int = 1
var tactics_options: Dictionary = {}
var result_user_side: int = 0
var result_home_button: Button
var normal_result := false
signal tactical_requested(action: String)
signal substitution_requested(slot: int,id: int,kind: String)
signal pitcher_requested(slot: int)
signal home_requested

func clear_body() -> void:
	for child in body.get_children():
		body.remove_child(child)
		child.queue_free()

func action(value: String, callback: Callable) -> Button:
	return Chrome.button(value,callback,23,true)

func select_box() -> OptionButton:
	var b := OptionButton.new()
	b.custom_minimum_size.y = 62
	b.add_theme_font_size_override("font_size",23)
	b.fit_to_longest_item = false
	b.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	return b

func present_bench(state: State,user_side: int,options: Dictionary = {}) -> void:
	match_state = state
	side = user_side
	mode = "BENCH"
	bench_tab = 0
	tactics_options = options.duplicate()
	header_title.text = "ベンチ・作戦"
	close_button.text = "試合に戻る"
	if is_instance_valid(result_home_button):
		result_home_button.hide()
	render_bench()
	show()
	reset_scroll()

func present_pitchers(state: State,user_side: int,message: String = "") -> void:
	match_state = state
	side = user_side
	mode = "PITCHERS"
	header_title.text = "投手交代"
	close_button.text = "試合に戻る"
	if is_instance_valid(result_home_button):
		result_home_button.hide()
	clear_body()
	body.add_child(line(message if not message.is_empty() else "未登板の投手を選ぶと交代します。交代済み投手は再登板できません。",22))
	var current := state.pitcher_profile(side,state.pitcher_slots[side])
	body.add_child(line("登板中  "+str(current["name"]),25,Style.YELLOW))
	for slot in state.relief_candidates(side):
		var profile := state.pitcher_profile(side,slot)
		var card := add_section("")
		var b := action("#%d  %s  %sへ交代" % [int(profile["no"]),profile["name"],profile.get("role","")],request_pitcher.bind(slot))
		b.name = "ReliefChoice_"+str(slot)
		card.add_child(b)
		card.add_child(line(Rosters.summary(profile,true),20,Style.LIGHT))
	show()
	reset_scroll()

func request_pitcher(slot: int) -> void:
	pitcher_requested.emit(slot)

func tabs(labels: Array,selected: int,callback: Callable) -> void:
	var row := HBoxContainer.new()
	body.add_child(row)
	for i in range(labels.size()):
		var b := action(str(labels[i]),callback.bind(i))
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		if i==selected:
			Chrome.primary(b)
		row.add_child(b)

func select_bench_tab(index: int) -> void:
	bench_tab = clampi(index,0,2)
	render_bench()
	reset_scroll()

func render_bench(message: String = "") -> void:
	clear_body()
	body.add_child(line(str(Clubs.display_row(match_state.clubs[side])[0]),28,Style.LIGHT))
	tabs(["選手交代","作戦","投球履歴"],bench_tab,select_bench_tab)
	if bench_tab==1:
		render_tactics()
		return
	if bench_tab==2:
		render_history()
		return
	body.add_child(line(message if not message.is_empty() else "投球の合間に交代できます。交代済みの選手は再出場できません。",21,Style.LIGHT))
	if not match_state.roster_mode:
		body.add_child(line("標準選手モードでは選手交代は利用できません。",23))
		return
	choice_kind = select_box()
	var kinds := ["PH","PR"] if side==match_state.half else ["DEF"]
	for kind in kinds:
		choice_kind.add_item(str({"PH":"代打","PR":"代走","DEF":"守備交代"}[kind]))
		choice_kind.set_item_metadata(choice_kind.item_count-1,kind)
	body.add_child(choice_kind)
	choice_slot = select_box()
	body.add_child(choice_slot)
	choice_player = select_box()
	body.add_child(choice_player)
	apply_button = action("選手交代を確定",request_change)
	Chrome.primary(apply_button)
	body.add_child(apply_button)
	choice_kind.item_selected.connect(func(_index: int): rebuild_choices())
	rebuild_choices()
	body.add_child(line("出場中の打順",24,Style.YELLOW))
	for slot in range(9):
		var profile := match_state.batter_profile(side,slot)
		var state_text := " 走者" if side==match_state.half and slot in match_state.bases else ""
		var card := add_section("")
		card.add_child(line("%d番  #%d %s   %s%s" % [slot+1,profile["no"],profile["name"],profile.get("pos",""),state_text],23))
		card.add_child(line(Rosters.summary(profile,false),19,Style.LIGHT))
	body.add_child(line("使用可能な控え  %d人" % match_state.bench_candidates(side).size(),24,Style.YELLOW))
	for id in match_state.bench_candidates(side):
		var profile := Rosters.player(match_state.clubs[side],id)
		var card := add_section("")
		card.add_child(line("#%d %s  %s" % [profile["no"],profile["name"],profile.get("pos","")],23))
		card.add_child(line("ミ%d  パ%d  走%d" % [profile["contact"],profile["power"],profile["run"]],20,Style.LIGHT))
	body.add_child(line("投手陣（登録%d人）" % match_state.pitcher_staff_size(side),24,Style.YELLOW))
	for i in range(match_state.pitcher_staff_size(side)):
		var profile := match_state.pitcher_profile(side,i)
		var availability := "登板済み" if i<match_state.pitcher_slots[side] else ("登板中" if i==match_state.pitcher_slots[side] else "待機")
		body.add_child(line("#%d %s  %s" % [profile["no"],profile["name"],availability],22))
	body.add_child(line("守備位置は交代後の選手適性から再編成。投手交代は試合画面の継投ボタンを使用。",18,Style.LIGHT))

func render_tactics() -> void:
	body.add_child(line("投球前に利用できる既存の作戦を変更します。変更後は試合画面に戻ります。",22))
	if tactics_options.is_empty():
		body.add_child(line("現在変更できる作戦はありません。",23,Style.LIGHT))
	for key in tactics_options:
		var b := action(str(tactics_options[key])+"  ›",emit_tactic.bind(str(key)))
		body.add_child(b)

func emit_tactic(key: String) -> void:
	if tactics_options.has(key):
		tactical_requested.emit(key)

func render_history() -> void:
	body.add_child(line("確定済みの投球記録  /  最新30球",25,Style.LIGHT))
	if match_state.pitch_log.is_empty():
		body.add_child(line("まだ記録された投球がありません。",22))
	for i in range(match_state.pitch_log.size()-1,maxi(-1,match_state.pitch_log.size()-31),-1):
		var pitch: Dictionary = match_state.pitch_log[i]
		var card := add_section("")
		card.add_child(line("%d球目   %d回%s   %s" % [int(pitch["number"]),int(pitch["inning"]),"表" if int(pitch["side"])==0 else "裏",ThemeStyle.event_text(str(pitch["event"]))],23))
		card.add_child(line("%s  %.0f km/h    B%d S%d O%d" % [str(pitch["kind"]),float(pitch["kmh"]),int(pitch["balls"]),int(pitch["strikes"]),int(pitch["outs"])],20,Style.LIGHT))

func rebuild_choices() -> void:
	choice_slot.clear()
	choice_player.clear()
	var kind := str(choice_kind.get_item_metadata(choice_kind.selected))
	for slot in range(9):
		if match_state.can_substitute(side,slot,kind):
			var profile := match_state.batter_profile(side,slot)
			choice_slot.add_item("%d番 %s" % [slot+1,profile["name"]],slot)
	for id in match_state.bench_candidates(side):
		var p := Rosters.player(match_state.clubs[side],id)
		choice_player.add_item("#%d %s  %s" % [p["no"],p["name"],p["pos"]],id)
	apply_button.disabled = choice_slot.item_count==0 or choice_player.item_count==0
	if choice_slot.item_count>0:
		choice_slot.select(0)
	if choice_player.item_count>0:
		choice_player.select(0)

func request_change() -> void:
	if apply_button.disabled:
		return
	substitution_requested.emit(choice_slot.get_selected_id(),choice_player.get_selected_id(),str(choice_kind.get_item_metadata(choice_kind.selected)))

func ensure_home_action() -> void:
	if not is_instance_valid(result_home_button):
		result_home_button = action("ホームへ",func(): home_requested.emit())
		result_home_button.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		result_home_button.custom_minimum_size.y = 88
		Chrome.primary(result_home_button)
		footer_actions.add_child(result_home_button)

# Web v323 TIME OUT: stop the match before offering a deliberate leave.
func present_timeout(state: State,user_side: int,can_leave: bool,unfinished: bool,message: String="") -> void:
	match_state = state
	side = user_side
	mode = "TIMEOUT"
	header_title.text = "タイム / 一時停止"
	close_button.text = "試合を再開"
	ensure_home_action()
	result_home_button.text = "保存してホームへ"
	result_home_button.disabled = not can_leave
	result_home_button.show()
	clear_body()
	var summary := add_section("現在の試合")
	summary.add_child(line("%d回%s / %d回制 / %s" % [state.inning,"表" if state.half==0 else "裏",state.scheduled_innings,"攻撃" if state.half==side else "守備"],28,Style.YELLOW))
	summary.add_child(line("%s   %d — %d   %s" % [Clubs.display_row(state.clubs[0])[1],state.scores[0],state.scores[1],Clubs.display_row(state.clubs[1])[1]],30))
	summary.add_child(line("B%d  S%d  O%d  /  確定投球 %d球" % [state.balls,state.strikes,state.outs,state.pitches],24))
	body.add_child(line("再開すると中断したプレーをそのまま続けます。",23))
	body.add_child(line("ホームへ戻る場合は確定済みの試合状態を保存します。未確定の投球・打球は保存されません。" if unfinished else "ホームへ戻っても、対戦設定の保存枠から試合を再開できます。",22,Style.LIGHT))
	if not can_leave:
		body.add_child(line("振り逃げ・捕逸などの処理を確定してから中断してください。",22,Style.YELLOW))
	if not message.is_empty():
		body.add_child(line(message,23,Color("#ad332e")))
	show()
	reset_scroll()

func present_result(state: State,user_side: int,ordinary: bool=false) -> void:
	match_state = state
	normal_result = ordinary
	side = user_side
	mode = "RESULT"
	result_user_side = user_side
	result_tab = 0
	header_title.text = "試合結果"
	close_button.text = "スコア画面へ"
	ensure_home_action()
	result_home_button.text = "ホームへ"
	result_home_button.disabled = false
	result_home_button.show()
	render_result()
	show()
	reset_scroll()

func row_bat(id: int) -> void:
	var profile := Rosters.player(match_state.clubs[side],id) if match_state.roster_mode else match_state.batter_profile(side,id)
	var row := match_state.player_stats(side,id,false)
	var participation := " 交代済" if id in match_state.retired[side] else ""
	var card := add_section("")
	card.add_child(line("#%d %s%s    %s" % [profile["no"],profile["name"],participation,Box.avg(row)],24,Style.LIGHT))
	card.add_child(line("%d打数 %d安打 %d本 %d打点 %d得点\n四球%d 三振%d 盗塁%d 盗塁死%d 犠打%d 犠飛%d" % [row["ab"],row["h"],row["hr"],row["rbi"],row["r"],row["bb"],row["k"],row["sb"],row["cs"],row["sh"],row["sf"]],20))

func render_result() -> void:
	clear_body()
	var final := PanelContainer.new()
	final.add_theme_stylebox_override("panel",Style.box(Color("#0a2242"),Style.LIGHT,16,14))
	body.add_child(final)
	var content := VBoxContainer.new()
	final.add_child(content)
	var outcome := "引き分け" if match_state.scores[0]==match_state.scores[1] else ("勝利！" if match_state.scores[result_user_side]>match_state.scores[1-result_user_side] else "敗戦")
	var banner := line("FINAL  /  "+outcome,32)
	banner.add_theme_color_override("font_color",Style.YELLOW)
	banner.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	content.add_child(banner)
	var versus := HBoxContainer.new()
	content.add_child(versus)
	for team in range(2):
		var club: Array = Clubs.display_row(match_state.clubs[team])
		var team_column := VBoxContainer.new()
		team_column.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		versus.add_child(team_column)
		var mark := line(str(club[2]),34)
		mark.add_theme_color_override("font_color",Color(club[5]))
		mark.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		team_column.add_child(mark)
		var score := line(str(match_state.scores[team]),56)
		score.add_theme_color_override("font_color",Style.YELLOW if match_state.scores[team]>match_state.scores[1-team] else Color.WHITE)
		score.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		team_column.add_child(score)
		var name_label := line(str(club[0]),23)
		name_label.add_theme_color_override("font_color",Color.WHITE)
		name_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		team_column.add_child(name_label)
		var role := line("YOU" if team==result_user_side else "CPU",18)
		role.add_theme_color_override("font_color",Style.LIGHT)
		role.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		team_column.add_child(role)
	var board := InningBoard.new()
	body.add_child(board)
	board.update_state(match_state)
	tabs(["概要","打者成績","投手成績"],result_tab,select_result_tab)
	if match_state.stats_from_pitch>0:
		body.add_child(line("個人成績は更新後（%d球目以降）の記録のみ。旧記録は補完しません。" % (match_state.stats_from_pitch+1),20,Style.YELLOW))
	if result_tab==0:
		var summary := add_section("試合の概要")
		summary.add_child(line("安打   %d — %d" % [match_state.hits[0],match_state.hits[1]],25))
		summary.add_child(line("失策   %d — %d" % [match_state.errors[0],match_state.errors[1]],25))
		summary.add_child(line("盗塁   %d — %d" % [match_state.steals[0],match_state.steals[1]],25))
		var highlights := add_section("本塁打")
		var found := false
		for team in range(2):
			var ids: Array = match_state.batting_order[team].duplicate() if match_state.roster_mode else range(9)
			for id in match_state.retired[team]:
				if not id in ids:
					ids.append(id)
			for id in ids:
				var row := match_state.player_stats(team,id,false)
				if int(row["hr"])>0:
					found = true
					var profile := Rosters.player(match_state.clubs[team],int(id)) if match_state.roster_mode else match_state.batter_profile(team,int(id))
					highlights.add_child(line("%s  %s   %d本" % [Clubs.display_row(match_state.clubs[team])[1],profile["name"],row["hr"]],23))
		if not found:
			highlights.add_child(line("記録された本塁打なし",22))
		if normal_result:
			body.add_child(line("試合結果・履歴を保存済み",22,Style.LIGHT))
			body.add_child(line("自責点は投手成績で確認できます。勝敗投手・MVPは未算出。",20,Style.LIGHT))
		else:
			body.add_child(line("勝敗投手・自責点・MVPは未算出。",20,Style.LIGHT))
		return
	tabs([str(Clubs.display_row(match_state.clubs[0])[1]),str(Clubs.display_row(match_state.clubs[1])[1])],side,switch_side)
	if result_tab==1:
		body.add_child(line("打者成績  /  "+str(Clubs.display_row(match_state.clubs[side])[0]),25,Style.YELLOW))
		var ids: Array = match_state.batting_order[side].duplicate() if match_state.roster_mode else range(9)
		for id in match_state.retired[side]:
			if not id in ids:
				ids.append(id)
		for id in ids:
			row_bat(int(id))
	else:
		body.add_child(line("投手成績  /  "+str(Clubs.display_row(match_state.clubs[side])[0]),25,Style.YELLOW))
		for slot in range(match_state.pitcher_slots[side]+1):
			var id := match_state.pitcher_id(side,slot)
			var p := match_state.pitcher_profile(side,slot)
			var row := match_state.player_stats(side,id,true)
			var card := add_section("")
			card.add_child(line("#%d %s    %s 回" % [p["no"],p["name"],Box.innings(int(row["outs"]))],24,Style.LIGHT))
			card.add_child(line("%d球  対打者%d  被安打%d  被本塁打%d\n四球%d  奪三振%d  登板中失点%d" % [row["pitches"],row["bf"],row["h"],row["hr"],row["bb"],row["k"],row["r"]],20))
			if normal_result:
				var er_text := str(row["er"]) if int(row["er_unknown"])==0 else "%d（不明%d）" % [row["er"],row["er_unknown"]]
				card.add_child(line("自責点 "+er_text,20))
		body.add_child(line("登板中失点はその投手の登板中に入った得点。勝敗投手は未算出。" if normal_result else "登板中失点はその投手の登板中に入った得点。自責点・勝敗投手は未算出。",18,Style.LIGHT))

func select_result_tab(index: int) -> void:
	result_tab = clampi(index,0,2)
	render_result()
	reset_scroll()

func switch_side(team: int) -> void:
	side = clampi(team,0,1)
	render_result()
	reset_scroll()
