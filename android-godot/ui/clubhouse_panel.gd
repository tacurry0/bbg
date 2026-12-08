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
var timeout_draft: Dictionary = {}
var timeout_rate := 1.0
var timeout_sound := true
var timeout_settings_status: Label
var history_filter := 0
var history_page := 0
signal timeout_requested(action_id: String)
signal timeout_settings_requested(options: Dictionary,rate: float,sound: bool)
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
	if tactics_options.has("pitcher"):
		var relief := action("投手交代・継投",emit_tactic.bind("pitcher"))
		relief.name = "BenchRelief"
		body.add_child(relief)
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
func present_timeout(state: State,user_side: int,can_leave: bool,unfinished: bool,message: String="",can_edit: bool=false,fast_forward: bool=false,fast_request: int=-1) -> void:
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
	body.add_child(line("ホームへ戻る場合は投球・打球・走者・送球の途中状態も同じ保存枠に記録します。" if unfinished else "ホームへ戻っても、対戦設定の保存枠から試合を再開できます。",22,Style.LIGHT))
	if not can_leave:
		body.add_child(line("保存できない状態です。試合に戻り、処理を確定してください。",22,Style.YELLOW))
	if not message.is_empty():
		body.add_child(line(message,23,Color("#ad332e")))
	var controls := add_section("試合メニュー")
	var fast := action("自動進行を止めて操作に戻る" if fast_forward or fast_request==1 else "残りを自動で高速進行",func(): timeout_requested.emit("fast_toggle"))
	fast.name = "TimeoutFastForward"
	controls.add_child(fast)
	if fast_request>=0:
		controls.add_child(line("現在のプレーを確定してから切り替えます。",20,Style.LIGHT))
	for item in [["settings","試合中設定"],["guide","遊び方"],["roster","選手・打順"],["records","投球履歴・成績"],["bench","選手交代・ベンチ"],["tactics","守備・走塁の作戦"],["restart","最初からやり直す"]]:
		var b := action(str(item[1]),timeout_requested.emit.bind(str(item[0])))
		b.name = "Timeout_"+str(item[0])
		b.disabled = str(item[0]) in ["bench","tactics"] and not can_edit
		controls.add_child(b)
	if not can_edit:
		controls.add_child(line("交代・作戦変更はプレー確定後に利用できます。記録と打順はいつでも確認できます。",20,Style.LIGHT))
	show()
	reset_scroll()

func timeout_subpage(next_mode: String,title: String) -> void:
	mode = next_mode
	header_title.text = title
	close_button.text = "戻る"
	if is_instance_valid(result_home_button):
		result_home_button.hide()
	clear_body()
	show()
	reset_scroll()

func timeout_check(parent: VBoxContainer,key: String,title: String) -> void:
	var b := CheckButton.new()
	b.name = "TimeoutControl_"+key
	b.text = title
	b.custom_minimum_size.y = 68
	b.add_theme_font_size_override("font_size",23)
	b.button_pressed = bool(timeout_draft.get(key,false))
	b.toggled.connect(func(value: bool): timeout_draft[key] = value)
	parent.add_child(b)

func timeout_speed(parent: VBoxContainer,key: String,title: String) -> void:
	var b := CheckButton.new()
	b.text = title
	b.custom_minimum_size.y = 68
	b.add_theme_font_size_override("font_size",23)
	b.button_pressed = int(timeout_draft.get(key,1))==2
	b.toggled.connect(func(value: bool): timeout_draft[key] = 2 if value else 1)
	parent.add_child(b)

func timeout_offset(parent: VBoxContainer,key: String,title: String,maximum: float) -> void:
	var caption := line("%s  %.0f px" % [title,float(timeout_draft.get(key,0.0))],22)
	parent.add_child(caption)
	var slider := HSlider.new()
	slider.min_value = 0
	slider.max_value = maximum
	slider.step = 4
	slider.value = float(timeout_draft.get(key,0.0))
	slider.custom_minimum_size.y = 52
	slider.value_changed.connect(func(value: float):
		timeout_draft[key] = value
		caption.text = "%s  %.0f px" % [title,value]
	)
	parent.add_child(slider)

func timeout_percent(parent: VBoxContainer,key: String,title: String,minimum: int=0,maximum: int=100,step: int=1) -> void:
	var caption := line("%s  %d%%" % [title,int(timeout_draft.get(key,100))],22)
	parent.add_child(caption)
	var slider := HSlider.new()
	slider.name = "TimeoutControl_"+key
	slider.min_value = minimum
	slider.max_value = maximum
	slider.step = step
	slider.value = float(timeout_draft.get(key,100))
	slider.custom_minimum_size.y = 52
	slider.value_changed.connect(func(value: float):
		timeout_draft[key] = roundi(value)
		caption.text = "%s  %d%%" % [title,roundi(value)]
	)
	parent.add_child(slider)

func present_timeout_settings(options: Dictionary,rate: float,sound: bool) -> void:
	timeout_subpage("SETTINGS","試合中設定")
	timeout_draft = options.duplicate(true)
	timeout_rate = rate
	timeout_sound = sound
	var input := add_section("操作・照準")
	timeout_check(input,"left_handed","左親指で操作")
	timeout_offset(input,"shift","指から横への距離",140.0)
	timeout_offset(input,"lift","指から上への距離",160.0)
	timeout_check(input,"release_action","指を離して打つ・投げる")
	timeout_check(input,"auto_pitch","打撃時のCPU投球を自動開始")
	var guide := add_section("ガイド・振動")
	timeout_check(guide,"timing_guide","タイミングリング")
	timeout_check(guide,"batting_assist","打撃アシスト（手前で減速）")
	timeout_check(guide,"timing_sound","離すタイミングの音")
	timeout_check(guide,"audio_cues","判定・打球の音響ガイド")
	timeout_check(guide,"arrival_guide","到達位置のガイド")
	timeout_check(guide,"show_trace","前の投球位置")
	timeout_check(guide,"vibration","振動")
	timeout_check(guide,"timing_haptic","タイミングの短い振動")
	var display := add_section("表示サイズ")
	timeout_percent(display,"hud_scale","スコア・選手情報",75,120,5)
	timeout_percent(display,"controls_scale","操作ボタン",75,120,5)
	var running := add_section("走塁方式")
	timeout_check(running,"manual_running","手動走塁（次のプレーから）")
	var sound_levels := add_section("サウンド")
	timeout_percent(sound_levels,"sound_volume","全体音量")
	timeout_percent(sound_levels,"crowd_volume","観客・歓声音量")
	timeout_check(sound_levels,"character_voice","キャラクター専用ボイス")
	timeout_percent(sound_levels,"character_volume","キャラクターボイス音量")
	timeout_check(sound_levels,"stadium_dj","球場アナウンス")
	timeout_check(sound_levels,"tts","ホームラン英語音声（DJがOFFでも再生）")
	timeout_percent(sound_levels,"dj_volume","アナウンス音量")
	timeout_percent(sound_levels,"cheer_volume","応援音量")
	timeout_percent(sound_levels,"results_volume","結果曲音量")
	timeout_percent(sound_levels,"overlap_volume","相手の応援と重なるとき")
	var tempo := add_section("プレイ速度")
	timeout_speed(tempo,"field_speed","打球後を2倍速")
	timeout_speed(tempo,"defense_speed","自動守備を2倍速")
	var speed := select_box()
	for i in range(3):
		speed.add_item(["打撃速度 45%","打撃速度 65%","打撃速度 100%"][i],i)
	speed.select(0 if rate<0.55 else (1 if rate<0.9 else 2))
	speed.item_selected.connect(func(index: int): timeout_rate = float([0.45,0.65,1.0][index]))
	tempo.add_child(speed)
	var audio_button := CheckButton.new()
	audio_button.text = "試合の音"
	audio_button.button_pressed = sound
	audio_button.custom_minimum_size.y = 68
	audio_button.add_theme_font_size_override("font_size",23)
	audio_button.toggled.connect(func(value: bool): timeout_sound = value)
	tempo.add_child(audio_button)
	body.add_child(line("操作・表示・音量・走塁方式は次回にも保存。打撃速度と音のON/OFFはこの試合内。球場や画質は対戦設定で変更できます。",20,Style.LIGHT))
	timeout_settings_status = line("",22,Color("#ad332e"))
	body.add_child(timeout_settings_status)
	var apply := action("保存して適用",func(): timeout_settings_requested.emit(timeout_draft.duplicate(true),timeout_rate,timeout_sound))
	apply.name = "TimeoutSettingsApply"
	Chrome.primary(apply)
	body.add_child(apply)

func present_timeout_guide() -> void:
	timeout_subpage("GUIDE","遊び方")
	for item in [["打撃","照準を球に合わせてスイング。ミート・強振・バントを選べます。自動投球をOFFにした場合は次の投球を押します。"],["投球","球種とコースを選択。設定に合わせて指を離すか、投げるボタンで投球します。"],["守備","打球が飛んだら塁をタップして送球。守備シフト・牽制・敬遠は投球の合間に選べます。自動守備も利用できます。"],["走塁","手動走塁時は走者を選び進塁・帰塁。盗塁の予約・タッチアップも投球前に指定できます。"],["判定・交代","ABS・リクエストは表示されたボタンで決定。ベンチの交代・継投はプレーの合間に実行します。"],["中断・結果","タイム中は進行が止まります。保存してホームへ戻ると中断したプレーから再開できます。終了時は結果と履歴を保存します。"]]:
		var section := add_section(str(item[0]))
		section.add_child(line(str(item[1]),23))

func present_timeout_roster(state: State,user_side: int) -> void:
	match_state = state
	result_user_side = user_side
	side = user_side
	timeout_subpage("ROSTER","選手・打順")
	render_timeout_roster()

func render_timeout_roster() -> void:
	clear_body()
	tabs([str(Clubs.display_row(match_state.clubs[0])[1]),str(Clubs.display_row(match_state.clubs[1])[1])],side,select_timeout_roster_side)
	body.add_child(line("現在の打順",25,Style.YELLOW))
	for slot in range(9):
		var p := match_state.batter_profile(side,slot)
		var section := add_section("")
		section.add_child(line("%d番  #%d %s  %s" % [slot+1,p["no"],p["name"],str(p.get("pos",""))],24))
		section.add_child(line(Rosters.summary(p,false),20,Style.LIGHT))
	body.add_child(line("投手陣",25,Style.YELLOW))
	for slot in range(match_state.pitcher_staff_size(side)):
		var p := match_state.pitcher_profile(side,slot)
		var availability := "登板済" if slot<match_state.pitcher_slots[side] else ("登板中" if slot==match_state.pitcher_slots[side] else "待機")
		body.add_child(line("#%d %s / %s" % [p["no"],p["name"],availability],23))

func select_timeout_roster_side(team: int) -> void:
	side = clampi(team,0,1)
	render_timeout_roster()
	reset_scroll()

func present_timeout_records(state: State,user_side: int) -> void:
	match_state = state
	normal_result = true
	result_user_side = user_side
	side = user_side
	result_tab = 3
	history_filter = 0
	history_page = 0
	timeout_subpage("RECORDS","投球履歴・成績")
	render_result()

func present_restart(state: State) -> void:
	match_state = state
	timeout_subpage("RESTART","再戦" if state.finished else "最初からやり直す")
	body.add_child(line("同じ対戦カード・イニング・難易度で新しい試合を開始します。",26))
	body.add_child(line("保存済みの試合結果は履歴に残します。" if state.finished else "現在の中断試合を上書きします。この試合の途中経過は履歴に残りません。",23,Style.LIGHT))
	body.add_child(line("打順と先発投手は対戦設定に保存されている編成から開始します。",21))
	var confirm := action("新しい試合を開始",func(): timeout_requested.emit("confirm_restart"))
	confirm.name = "TimeoutConfirmRestart"
	Chrome.primary(confirm)
	body.add_child(confirm)

func present_result(state: State,user_side: int,ordinary: bool=false) -> void:
	match_state = state
	normal_result = ordinary
	side = user_side
	mode = "RESULT"
	result_user_side = user_side
	result_tab = 0
	history_filter = 0
	history_page = 0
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
	var banner := line(("FINAL  /  "+outcome) if mode=="RESULT" else "%d回%s / 試合中" % [match_state.inning,"表" if match_state.half==0 else "裏"],32)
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
	tabs(["概要","打者成績","投手成績","投球履歴"] if normal_result else ["概要","打者成績","投手成績"],result_tab,select_result_tab)
	if normal_result and mode=="RESULT":
		var again := action("もう一度プレイ",func(): timeout_requested.emit("restart"))
		again.name = "ResultRematch"
		body.add_child(again)
	if match_state.stats_from_pitch>0:
		body.add_child(line("個人成績は更新後（%d球目以降）の記録のみ。旧記録は補完しません。" % (match_state.stats_from_pitch+1),20,Style.YELLOW))
	if result_tab==3 and normal_result:
		render_full_history()
		return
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
			summary.add_child(line("確定投球  %d球" % match_state.pitches,23))
			summary.add_child(line("盗塁死  %d — %d" % [match_state.caught_stealing[0],match_state.caught_stealing[1]],23))
			body.add_child(line("試合結果・履歴を保存済み" if mode=="RESULT" else "現在までに確定した成績",22,Style.LIGHT))
			if mode=="RESULT":
				var decision := match_state.result_decision()
				var awards := add_section("勝敗投手・活躍した選手")
				var draw := match_state.scores[0]==match_state.scores[1]
				awards.add_child(line("勝利投手  "+str(decision.get("winner","—" if draw else "不明")),25))
				awards.add_child(line("敗戦投手  "+str(decision.get("loser","—" if draw else "不明")),25))
				var heroes := match_state.result_heroes()
				for index in range(heroes.size()):
					var hero: Dictionary = heroes[index]
					var row: Dictionary = hero["stats"]
					var detail := "%s回 / %d奪三振 / %d失点" % [Box.innings(int(row["outs"])),row["k"],row["r"]] if bool(hero["pitching"]) else "%d打数 %d安打 %d本 %d打点" % [row["ab"],row["h"],row["hr"],row["rbi"]]
					awards.add_child(line(("%s  " % ("MVP" if index==0 else str(index+1)+"位"))+str(Clubs.display_row(match_state.clubs[int(hero["side"])])[1])+" "+str(hero["name"]),24,Style.YELLOW))
					awards.add_child(line(detail,21))
				if heroes.is_empty():
					awards.add_child(line("活躍選手の記録なし",21))
				var interview := match_state.result_interview(result_user_side)
				if not interview.is_empty():
					var card := add_section("ヒーローインタビュー")
					card.add_child(line(str(interview["name"])+"  /  "+str(interview["role"]),24,Style.YELLOW))
					card.add_child(line("「"+str(interview["comment"])+"」",21))
					card.add_child(line(str(interview["stat"]),20,Style.LIGHT))
				awards.add_child(line("Web版v323の活躍選手算出基準。旧セーブの不明な記録は推定しません。",20,Style.LIGHT))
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
		body.add_child(line("失点は走者の責任投手に記録。自責点とは異なります。" if normal_result else "登板中失点はその投手の登板中に入った得点。自責点・勝敗投手は未算出。",18,Style.LIGHT))

func render_full_history() -> void:
	tabs(["全投球","自チーム攻撃","相手攻撃"],history_filter,select_history_filter)
	var rows: Array[Dictionary] = []
	for i in range(match_state.pitch_log.size()-1,-1,-1):
		var row: Dictionary = match_state.pitch_log[i]
		if history_filter==0 or int(row["side"])==(result_user_side if history_filter==1 else 1-result_user_side):
			rows.append(row)
	var max_page := maxi(0,ceili(float(rows.size())/30.0)-1)
	history_page = clampi(history_page,0,max_page)
	body.add_child(line("確定記録 %d球 / %dページ中 %dページ" % [rows.size(),max_page+1,history_page+1],22))
	if rows.is_empty():
		body.add_child(line("該当する投球記録はありません。",22))
	var nav := HBoxContainer.new()
	body.add_child(nav)
	var newer := action("新しい記録へ",step_history.bind(-1))
	var older := action("古い記録へ",step_history.bind(1))
	newer.disabled = history_page==0
	older.disabled = history_page>=max_page
	for b in [newer,older]:
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		nav.add_child(b)
	for i in range(history_page*30,mini(rows.size(),history_page*30+30)):
		var row: Dictionary = rows[i]
		var card := add_section("")
		card.add_child(line("%d球目  %d回%s  %d番 / %s" % [int(row["number"]),int(row["inning"]),"表" if int(row["side"])==0 else "裏",int(row["batter"])+1,ThemeStyle.event_text(str(row["event"]))],23))
		card.add_child(line("%s  %.0f km/h  B%d S%d O%d" % [str(row["kind"]),float(row["kmh"]),int(row["balls"]),int(row["strikes"]),int(row["outs"])],21,Style.LIGHT))
		if float(row["exit"])>0.0:
			card.add_child(line("打球 %.0f km/h / %.1f m / %.0f°" % [float(row["exit"]),float(row["distance"]),float(row["angle"])],20))

func select_history_filter(index: int) -> void:
	history_filter = clampi(index,0,2)
	history_page = 0
	render_result()
	reset_scroll()

func step_history(delta: int) -> void:
	history_page = maxi(0,history_page+delta)
	render_result()
	reset_scroll()

func select_result_tab(index: int) -> void:
	result_tab = clampi(index,0,3 if normal_result else 2)
	render_result()
	reset_scroll()

func switch_side(team: int) -> void:
	side = clampi(team,0,1)
	render_result()
	reset_scroll()
