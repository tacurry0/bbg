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
signal substitution_requested(slot: int,id: int,kind: String)
signal home_requested

func clear_body() -> void:
	for child in body.get_children():
		body.remove_child(child)
		child.queue_free()

func action(value: String, callback: Callable) -> Button:
	var b := Button.new()
	b.text = value
	b.custom_minimum_size.y = 60
	b.add_theme_font_size_override("font_size",23)
	Style.button(b,false)
	b.pressed.connect(callback)
	return b

func select_box() -> OptionButton:
	var b := OptionButton.new()
	b.custom_minimum_size.y = 62
	b.add_theme_font_size_override("font_size",23)
	b.fit_to_longest_item = false
	b.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	return b

func present_bench(state: State,user_side: int) -> void:
	match_state = state
	side = user_side
	mode = "BENCH"
	close_button.text = "試合に戻る"
	render_bench()
	show()

func render_bench(message: String = "") -> void:
	clear_body()
	body.add_child(line("DUGOUT  /  ベンチ・選手交代",29,Style.YELLOW))
	body.add_child(line(str(Clubs.CLUBS[match_state.clubs[side]][0]),26,Style.LIGHT))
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
	body.add_child(apply_button)
	choice_kind.item_selected.connect(func(_index: int): rebuild_choices())
	rebuild_choices()
	body.add_child(line("出場中の打順",24,Style.YELLOW))
	for slot in range(9):
		var profile := match_state.batter_profile(side,slot)
		var state_text := " 走者" if side==match_state.half and slot in match_state.bases else ""
		body.add_child(line("%d番  #%d %s   %s%s" % [slot+1,profile["no"],profile["name"],profile.get("pos",""),state_text],22))
	body.add_child(line("使用可能な控え  %d人" % match_state.bench_candidates(side).size(),24,Style.YELLOW))
	for id in match_state.bench_candidates(side):
		var profile := Rosters.player(match_state.clubs[side],id)
		body.add_child(line("#%d %s  %s  ミ%d パ%d 走%d" % [profile["no"],profile["name"],profile.get("pos",""),profile["contact"],profile["power"],profile["run"]],21))
	body.add_child(line("投手陣（登録した3枠）",24,Style.YELLOW))
	for i in range(3):
		var profile := match_state.pitcher_profile(side,i)
		var availability := "登板済み" if i<match_state.pitcher_slots[side] else ("登板中" if i==match_state.pitcher_slots[side] else "待機")
		body.add_child(line("#%d %s  %s" % [profile["no"],profile["name"],availability],22))
	body.add_child(line("守備位置は交代後の選手適性から再編成。投手交代は試合画面の継投ボタンを使用。",18,Style.LIGHT))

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

func present_result(state: State,user_side: int) -> void:
	match_state = state
	side = user_side
	mode = "RESULT"
	close_button.text = "スコア画面へ"
	render_result()
	show()

func row_bat(id: int) -> void:
	var profile := Rosters.player(match_state.clubs[side],id) if match_state.roster_mode else match_state.batter_profile(side,id)
	var row := match_state.player_stats(side,id,false)
	var participation := " 交代済" if id in match_state.retired[side] else ""
	body.add_child(line("#%d %s%s    %s" % [profile["no"],profile["name"],participation,Box.avg(row)],24,Style.LIGHT))
	body.add_child(line("%d打数 %d安打 %d本 %d打点 %d得点\n四球%d 三振%d 盗塁%d 盗塁死%d 犠打%d 犠飛%d" % [row["ab"],row["h"],row["hr"],row["rbi"],row["r"],row["bb"],row["k"],row["sb"],row["cs"],row["sh"],row["sf"]],20))

func render_result() -> void:
	clear_body()
	body.add_child(line("FINAL SCORE  /  試合結果",30,Style.YELLOW))
	body.add_child(line("%s  %d — %d  %s" % [Clubs.CLUBS[match_state.clubs[0]][1],match_state.scores[0],match_state.scores[1],Clubs.CLUBS[match_state.clubs[1]][1]],38))
	var board := InningBoard.new()
	body.add_child(board)
	board.update_state(match_state)
	var tabs := HBoxContainer.new()
	body.add_child(tabs)
	for team in range(2):
		var tab := action(str(Clubs.CLUBS[match_state.clubs[team]][1])+" 成績",switch_side.bind(team))
		tab.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		tabs.add_child(tab)
	if match_state.stats_from_pitch>0:
		body.add_child(line("個人成績は更新後（%d球目以降）の記録のみ。旧記録の選手別成績は補完しません。" % (match_state.stats_from_pitch+1),20,Style.YELLOW))
	body.add_child(line("打者成績  /  "+str(Clubs.CLUBS[match_state.clubs[side]][0]),25,Style.YELLOW))
	var ids: Array = match_state.batting_order[side].duplicate() if match_state.roster_mode else range(9)
	for id in match_state.retired[side]:
		if not id in ids:
			ids.append(id)
	for id in ids:
		row_bat(int(id))
	body.add_child(line("投手成績",25,Style.YELLOW))
	for slot in range(match_state.pitcher_slots[side]+1):
		var id := match_state.pitcher_id(side,slot)
		var p := match_state.pitcher_profile(side,slot)
		var row := match_state.player_stats(side,id,true)
		body.add_child(line("#%d %s    %s 回" % [p["no"],p["name"],Box.innings(int(row["outs"]))],24,Style.LIGHT))
		body.add_child(line("%d球  対打者%d  被安打%d  被本塁打%d\n四球%d  奪三振%d  登板中失点%d" % [row["pitches"],row["bf"],row["h"],row["hr"],row["bb"],row["k"],row["r"]],20))
	body.add_child(line("登板中失点はその投手の登板中に入った得点。自責点・勝敗投手は未算出。",18,Style.LIGHT))
	body.add_child(action("ホームへ戻る",func(): home_requested.emit()))

func switch_side(team: int) -> void:
	side = team
	render_result()
