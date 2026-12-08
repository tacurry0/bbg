extends "res://scenes/practice.gd"
## Player is the away side. Bat in the top; pitch in the bottom.
const Clubs = preload("res://engine/clubs.gd")
const Rosters = preload("res://engine/rosters.gd")
var active_batter: Dictionary = {}
var active_pitcher: Dictionary = {}
var current_repertoire: Array[String] = []
const MatchState = preload("res://engine/match_state.gd")
const Intelligence = preload("res://engine/match_intelligence.gd")
const CountStrip = preload("res://ui/count_strip.gd")
const PlayerCard = preload("res://ui/player_card.gd")
var pitcher_card: PlayerCard
var batter_card: PlayerCard
var pitcher_meta: Label
var normal_match_hud := false
var hud_detail_button: Button
var hud_role: Label
var settings_button: Button
var pitch_hint: Label
var pitch_detail_label: Label
var normal_shift_buttons: Array[Button] = []
var normal_live_hint: Label
var normal_auto_stop_requested := false
var normal_fast_forward := false
var fast_forward_request := -1
var live_checkpoint_restored := false
const LiveCheckpoint = preload("res://engine/live_checkpoint.gd")
var interruption_warning := ""
var final_audio_played := false
# These delays follow the existing result lock; pitch/field simulation clocks stay intact.
const NORMAL_PREPARE_DELAY := 0.35
# Web v323 game.js prepare()/update(): the interactive batting style window is 900 ms.
const NORMAL_AUTO_PITCH_DELAY := 0.90
# Web v323 game.js update(): auto defense aim phase > 480 ms.
const NORMAL_AUTO_DEFENSE_DELAY := 0.48
var pitch_touch_owner: int = FieldGesture.NONE
var pitch_touch_direct := false
var contact_pose_advanced := false
var contact_fx_age := 1.0
var contact_fx_origin := Vector3.ZERO
var contact_fx_tint := Color.WHITE
var count_strip: CountStrip
const FieldPlay = preload("res://engine/field_play.gd")
const MatchSave = preload("res://engine/match_save.gd")
const MatchArchive = preload("res://engine/match_archive.gd")
const NormalLineups = preload("res://engine/lineup_store.gd")
const BASE_POS: Array[Vector3] = [
	Vector3.ZERO, Vector3(-19.4, 0, 19.4), Vector3(0, 0, 38.8),
	Vector3(19.4, 0, 19.4), Vector3.ZERO
]
const BLUE := Color("#2765a6")
const RED := Color("#bd3e56")
var state: MatchState = MatchState.new()
const ImportedSave = preload("res://engine/imported_match_save.gd")
var imported_session := false
var imported_slot := 0
var imported_setup_venue := false
var derived_session := false
const SpecialParks = preload("res://engine/special_park_catalog.gd")
var field := FieldPlay.new()
var active_play: bool = false
var pitch_pending: bool = false
var cpu_decided: bool = false
var cpu_will_swing: bool = false
var cpu_will_bunt: bool = false
var cpu_bunt_result: String = ""
var cpu_manager_power_mul: float = 1.0
var cpu_aim := Vector2.ZERO
var cpu_swing_progress: float = 1.0
var role_label: Label
const InningBoard = preload("res://ui/inning_board.gd")
const AtBatChart = preload("res://ui/atbat_chart.gd")
var inning_board: InningBoard
var atbat_chart: AtBatChart
var break_panel: PanelContainer
var break_title: Label
var break_next: Label
var break_action: Button
var runner_model: Node3D
var base_models: Array[Node3D] = []
var save_failed: bool = false
var archive_save_failed := false
var review_focus_suspended := false
var base_review_save_blocked := false
var user_side: int = 0
var batter_aim := Vector2(0.0, 1.02)
var base_snapshot: Array[int] = []
var relief_button: Button
var planned_plate := Vector2.ZERO
var did_swing: bool = false
var hit_direction: float = 0.0
var cpu_power: bool = false
var auto_defense: bool = false
var auto_defense_button: Button
var half_wait: bool = false
const Tactics = preload("res://engine/tactics.gd")
var bunt_button: Button
var run_mode_button: Button
var steal_button: Button
var advance_button: Button
var hold_button: Button
var shift_button: Button
var position_buttons: Array[Button] = []
var selected_fielder: int = 1
var fielder_offsets: Dictionary = {}
const FIELDER_NAMES := ["投手","一塁","三塁","二塁","遊撃","右翼","中堅","左翼","捕手"]
var throw_button: Button
var bunt_attempt: bool = false
var manual_run: bool = false
var steal_origin: int = -1
var defense_shift: int = 0
var throw_choice: int = -1
var defense_base_buttons: Array[Button] = []
const RunnerMap = preload("res://ui/runner_map.gd")
var runner_map: RunnerMap
var group_advance: Button
var group_return: Button
const PlayerDetail = preload("res://ui/player_detail.gd")
var detail_panel: PlayerDetail
var tag_button: Button
var return_button: Button
var pickoff_button: Button
var replay_speed_button: Button
var tag_mode: int = 0
const Clubhouse = preload("res://ui/clubhouse_panel.gd")
const BoxScore = preload("res://engine/box_score.gd")
var clubhouse: Clubhouse
var bench_button: Button
var intentional_walk_button: Button
const ABSReview = preload("res://engine/abs_review.gd")
const ABSZone = preload("res://ui/abs_zone.gd")
var abs_zone: Control
var abs_panel: PanelContainer
var abs_label: Label
var abs_challenge_button: Button
var abs_accept_button: Button
var abs_call := ""
var abs_truth := ""
var abs_clock := 0.0
var abs_review_result := false
var base_review_origin := -1
var base_review_truth := false
var base_review_call := false
var steal_review_roll := -1.0
var steal_call_roll := -1.0
var steal_cpu_roll := -1.0
var base_review_clock := 0.0
var announced_pa: String = ""

var review_clip: ReplayTape

func stop_review_clip() -> void:
	if review_clip!=null:
		review_clip.stop(ball,camera,replay_actors())
		review_clip = null

func begin_review_clip() -> void:
	stop_review_clip()
	stop_cinematic()
	# Capture the actual last visible state before taking an independent excerpt.
	if replay.recording:
		replay.capture_review_boundary(ball,camera,replay_actors())
	review_clip = replay.review_excerpt(0.75)
	if review_clip.start(ball,camera,replay_actors()):
		review_clip.speed = 0.5
		review_clip.alternate_angle = true
	else:
		review_clip = null

func tick_review_clip(dt: float) -> void:
	if review_clip!=null and not review_clip.tick(dt,ball,camera,replay_actors()):
		stop_review_clip()

var cinematic_left := 0.0
var cinematic_duration := 1.0
var cinematic_origin := Transform3D.IDENTITY
var cinematic_target := Transform3D.IDENTITY
var cinematic_fov := 49.0

func begin_cinematic(position: Vector3,focus: Vector3,duration: float) -> void:
	stop_cinematic()
	cinematic_origin = camera.transform
	cinematic_fov = camera.fov
	cinematic_target = Transform3D(Basis.looking_at(focus-position,Vector3.UP),position)
	cinematic_duration = duration
	cinematic_left = duration

func stop_cinematic() -> void:
	if cinematic_left>0.0:
		camera.transform = cinematic_origin
		camera.fov = cinematic_fov
	cinematic_left = 0.0

func tick_cinematic(dt: float) -> void:
	if cinematic_left<=0.0:
		return
	var progress := 1.0-cinematic_left/cinematic_duration
	var blend := sin(PI*progress)
	camera.transform = cinematic_origin.interpolate_with(cinematic_target,blend)
	camera.fov = lerpf(cinematic_fov,58.0,blend)
	if cinematic_left<=dt:
		stop_cinematic()
	else:
		cinematic_left -= dt

var result_motion_left := 0.0
# Web v323 keeps the result phase active for 720ms (850ms for a foul).
var result_wait_left := 0.0
var source_sound_cursor := 0
var miss_elapsed := 0.0
var miss_mitt_played := false
var result_motion_actor: Athlete
var result_motion_kind := ""
func present_result_motion(actor: Athlete,kind: String) -> void:
	result_motion_actor = actor
	result_motion_kind = kind
	result_motion_left = 0.92
func tick_result_motion(delta: float) -> void:
	if result_motion_left<=0.0 or not is_instance_valid(result_motion_actor):
		return
	result_motion_left = maxf(0.0,result_motion_left-delta)
	result_motion_actor.pose(result_motion_kind,(0.92-result_motion_left)/0.92 if result_motion_kind.begins_with("field_") else 0.92-result_motion_left)
	if result_motion_left<=0.0:
		result_motion_actor.pose("ready",0.0)

func _ready() -> void:
	if get_tree().has_meta("imported_match_session"):
		var candidate: Variant = get_tree().get_meta("imported_match_session")
		get_tree().remove_meta("imported_match_session")
		if candidate is MatchState and candidate.clubs.any(func(id): return not Clubs.valid(id)) and candidate.clubs.all(func(id): return Clubs.preview_valid(id)):
			state = candidate
			imported_session = true
			imported_slot = clampi(int(get_tree().get_meta("imported_match_slot",0)),0,2)
			imported_setup_venue = bool(get_tree().get_meta("imported_match_setup_venue",false))
			derived_session = state.clubs.any(func(id): return int(id)>=40)
			var home := Clubs.imported_club(state.clubs[1])
			var venue := GraphicsSettings.ParkCatalog.index_for_id(str(home.get("meta",{}).get("park","")))
			if venue>=0 and not imported_setup_venue:
				graphics_options = graphics_options.duplicate(true)
				graphics_options["park"] = venue
			if derived_session and not imported_setup_venue:
				var special := SpecialParks.load_catalog(str(Clubs.preview_catalog.get("web_commit","")))
				var special_home := SpecialParks.by_id(special,str(home.get("meta",{}).get("park","")))
				if not special_home.is_empty():
					graphics_options = graphics_options.duplicate(true)
					graphics_options["special_park"] = special_home
	for key in ["imported_match_slot","imported_match_setup_venue"]:
		if get_tree().has_meta(key):
			get_tree().remove_meta(key)
	if not imported_session:
		Clubs.disable_imported_preview()
	if not imported_session:
		var restored = MatchSave.load_match()
		if restored != null:
			state = restored
	user_side = state.user_side
	# Only ordinary exhibition slots receive the new layout.
	normal_match_hud = imported_session or MatchSave.active_slot in [0,1,2]
	if normal_match_hud:
		practice_speed = 1.0
		graphics_options["mascot"] = 0
	# A completed primary checkpoint can survive an earlier archive failure.
	# Repair only its own archive; never clear or replace existing histories.
	if normal_match_hud and state.finished:
		archive_save_failed = not record_completed_match()
	graphics_options = graphics_options.duplicate(true)
	graphics_options["normal_match_visual"] = normal_match_hud
	var interrupted: Dictionary = {}
	if normal_match_hud and not state.finished:
		var envelope := LiveCheckpoint.read_for(normal_save_name(),state)
		interrupted = LiveCheckpoint.decode(envelope)
		if not envelope.is_empty() and interrupted.is_empty():
			interruption_warning = "中断データが破損しています。直前の確定状態から再開します。"
		var venue: Variant = interrupted.get("venue",{})
		if venue is Dictionary and interrupted.get("id")==state.match_id and interrupted.get("pitches")==state.pitches:
			for key in ["park","weather","lighting","mascot"]:
				var maximum := GraphicsSettings.ParkCatalog.names().size()-1 if key=="park" else (GraphicsSettings.MASCOTS.size()-1 if key=="mascot" else (1 if key=="lighting" else 2))
				var v: Variant = venue.get(key)
				if v is int and v>=0 and v<=maximum:
					graphics_options[key] = v
	rng.randomize()
	build_field()
	build_ui()
	build_abs_panel()
	if normal_match_hud:
		manual_run = bool(control_options.get("manual_running",false))
		audio.apply_normal_settings(control_options)
		audio.set_enabled(bool(control_options.get("sound_enabled",true)))
		if is_instance_valid(sound_toggle):
			sound_toggle.set_pressed_no_signal(audio.enabled)
	runner_model = player(Vector3.ZERO, RED, "runner", 9)
	runner_model.visible = false
	for i in range(3):
		var model := player(BASE_POS[i + 1], RED, "runner", i + 1)
		model.visible = false
		base_models.append(model)
	reset_field()
	refresh()
	status.text = "登録球団対戦" if imported_session else ("再開  /  %s" % VisualTheme.event_text(state.last_event) if state.pitches > 0 else "プレイボール")
	if normal_match_hud and not state.finished and state.pending_review.is_empty() and state.pending_base_review.is_empty():
		present_ready_instruction()
	if state.pitches==0 and not state.finished:
		begin_cinematic(Vector3(0,32,-26),Vector3(0,0,48),1.4)
		var lineup_names: PackedStringArray = []
		for slot in range(9):
			lineup_names.append(str(state.batter_profile(state.half,slot).get("name","")))
		highlight.present("INTRO",Clubs.display_row(state.clubs[0])[1]+"  VS  "+Clubs.display_row(state.clubs[1])[1],"先発 "+str(active_pitcher["name"])+" / 打順 "+ "・".join(lineup_names),BroadcastStyle.LIGHT,1.4)
	if state.finished:
		show_final()
	RenderingServer.set_default_clear_color(Color("#9abdd4"))
	var resumed_live := false
	if not interrupted.is_empty():
		resumed_live = restore_normal_interruption(interrupted)
		if not resumed_live:
			interruption_warning = "中断データを復元できません。直前の確定状態から再開します。"
	if not resumed_live:
		if not state.pending_base_review.is_empty():
			present_base_review()
		elif not state.pending_review.is_empty():
			restore_pending_review()
	if not interruption_warning.is_empty():
		status.text = interruption_warning
		flash(interruption_warning,false)

func batting() -> bool:
	return state.half == user_side

func pitching_view() -> bool:
	return not batting()

func forecast_aim() -> Vector2:
	return planned_plate if sim.phase == "pitch" else aim

func replay_actors() -> Array[Node3D]:
	var actors := super.replay_actors()
	actors.append(runner_model)
	actors.append_array(base_models)
	return actors

func build_ui() -> void:
	super.build_ui()
	role_label = pitcher_detail
	home_button.text = "中断" if normal_match_hud else "戻る"
	if normal_match_hud:
		if home_button.pressed.is_connected(exit_to_menu):
			home_button.pressed.disconnect(exit_to_menu)
		home_button.pressed.connect(request_normal_exit)
	relief_button = small_button("継投",60,21)
	BroadcastStyle.place(relief_button,hud_root,Vector2(1,0),Rect2(-180,355,164,60))
	block_controls.append(relief_button)
	relief_button.pressed.connect(change_pitcher)
	score_body.get_parent().hide()
	pitcher_body.get_parent().hide()
	batter_body.get_parent().hide()
	count_strip = CountStrip.new()
	BroadcastStyle.place(count_strip,hud_root,Vector2.ZERO,Rect2(16,100,260,200))
	pitcher_card = PlayerCard.new()
	BroadcastStyle.place(pitcher_card,hud_root,Vector2(1,0),Rect2(-416,100,400,132))
	batter_card = PlayerCard.new()
	BroadcastStyle.place(batter_card,hud_root,Vector2(0,1),Rect2(16,-151,392,132))
	pitcher_meta = hud_label("",20)
	pitcher_meta.add_theme_stylebox_override("normal",BroadcastStyle.gloss("dark",Vector2(258,45)))
	BroadcastStyle.place(pitcher_meta,hud_root,Vector2(1,0),Rect2(-274,239,258,45))
	block_controls.append_array([count_strip,pitcher_card,batter_card,pitcher_meta])
	speed_select.hide()
	auto_defense_button = small_button("自動守備 OFF",52,20)
	auto_defense_button.toggle_mode = true
	BroadcastStyle.place(auto_defense_button,hud_root,Vector2(1,0),Rect2(-229,291,213,60))
	block_controls.append(auto_defense_button)
	auto_defense_button.toggled.connect(on_auto_defense_toggled)
	atbat_chart = AtBatChart.new()
	BroadcastStyle.place(atbat_chart,hud_root,Vector2(1,0),Rect2(-172,422,156,164))
	break_panel = PanelContainer.new()
	break_panel.add_theme_stylebox_override("panel",BroadcastStyle.box(Color("#061d3df8"),BroadcastStyle.LIGHT,20,14))
	BroadcastStyle.place(break_panel,hud_root,Vector2(0.5,0.5),Rect2(-336,-230,672,460))
	break_panel.z_index = 30
	var body := VBoxContainer.new()
	body.add_theme_constant_override("separation",12)
	break_panel.add_child(body)
	break_title = hud_label("",34,BroadcastStyle.YELLOW)
	body.add_child(break_title)
	inning_board = InningBoard.new()
	body.add_child(inning_board)
	break_next = hud_label("",25,BroadcastStyle.LIGHT)
	break_next.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	body.add_child(break_next)
	break_action = small_button("PLAY",70,29)
	break_action.pressed.connect(on_board_action)
	body.add_child(break_action)
	break_panel.hide()
	block_controls.append(break_panel)
	status.anchor_left = 0.0
	status.anchor_right = 0.0
	status.offset_left = 16
	status.offset_right = 478
	feedback.anchor_left = 0.0
	feedback.anchor_right = 0.0
	feedback.offset_left = 16
	feedback.offset_right = 478
	status.add_theme_font_size_override("font_size",22)
	feedback.add_theme_font_size_override("font_size",18)
	pitch_grid.offset_top = 382
	pitch_grid.offset_bottom = 790
	build_tactics()
	detail_panel = PlayerDetail.new()
	hud_root.add_child(detail_panel)
	detail_panel.closed.connect(func(): refresh())
	block_controls.append(detail_panel)
	pitcher_card.inspect_requested.connect(open_player_detail.bind(true))
	batter_card.inspect_requested.connect(open_player_detail.bind(false))
	bench_button = small_button("ベンチ",68,21)
	bench_button.custom_minimum_size.x = 88
	navigation.add_child(bench_button)
	bench_button.pressed.connect(open_bench)
	clubhouse = Clubhouse.new()
	hud_root.add_child(clubhouse)
	clubhouse.closed.connect(on_clubhouse_closed)
	clubhouse.substitution_requested.connect(commit_substitution)
	clubhouse.pitcher_requested.connect(commit_pitcher_change)
	clubhouse.home_requested.connect(exit_to_menu)
	clubhouse.tactical_requested.connect(apply_bench_tactic)
	clubhouse.timeout_requested.connect(on_timeout_action)
	clubhouse.timeout_settings_requested.connect(apply_timeout_settings)
	block_controls.append(clubhouse)
	if normal_match_hud:
		configure_normal_hud()

# Presentation only: keep the existing input callbacks and field projection.
func hud_bounds(node: Control,anchor: Vector2,bounds: Rect2) -> void:
	node.anchor_left = anchor.x
	node.anchor_right = anchor.x
	node.anchor_top = anchor.y
	node.anchor_bottom = anchor.y
	node.offset_left = bounds.position.x
	node.offset_top = bounds.position.y
	node.offset_right = bounds.end.x
	node.offset_bottom = bounds.end.y

func configure_normal_hud() -> void:
	var bar := navigation.get_parent() as HBoxContainer
	var brand := bar.get_child(0) as Control
	# Actual 720px capture had a wordmark only ~100px wide and six
	# oversized controls. Reserve space for the brand without hiding actions.
	brand.custom_minimum_size = Vector2(158,72)
	brand.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	hud_role = hud_label("攻撃",18,BroadcastStyle.LIGHT)
	hud_role.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	bar.add_child(hud_role)
	bar.move_child(hud_role,1)
	hud_role.hide()
	home_button.text = "中断"
	replay_button.hide()
	pause_button.hide()
	pad_toggle.text = "照準"
	bench_button.text = "交代"
	hud_detail_button = small_button("詳細",68,21)
	hud_detail_button.name = "NormalMatchDetails"
	hud_detail_button.custom_minimum_size.x = 90
	hud_detail_button.toggle_mode = true
	navigation.add_child(hud_detail_button)
	for child in navigation.get_children():
		var button := child as Button
		if button!=null:
			button.custom_minimum_size = Vector2(64,60)
			button.add_theme_font_size_override("font_size",18)
	hud_detail_button.hide()
	settings_button = small_button("設定",64,20)
	settings_button.name = "NormalMatchSettings"
	navigation.add_child(settings_button)
	settings_button.pressed.connect(open_normal_settings)
	top_panel.offset_bottom = 92
	hud_detail_button.toggled.connect(func(_expanded: bool):
		cancel_inputs()
		idle_clock = 0.0
		refresh()
	)
	# Web v323 game-hud.css: fixed broadcast corners, independent of thumb.
	count_strip.compact = false
	count_strip.web_normal = true
	count_strip.user_side = user_side
	hud_bounds(count_strip,Vector2.ZERO,Rect2(16,106,268,206))
	pitcher_card.compact = false
	batter_card.compact = false
	pitcher_card.web_normal = true
	batter_card.web_normal = true
	hud_bounds(pitcher_card,Vector2(1,0),Rect2(-404,106,388,132))
	hud_bounds(batter_card,Vector2(0,1),Rect2(16,-167,388,132))
	hud_bounds(status,Vector2(1,0),Rect2(-408,234,392,50))
	hud_bounds(feedback,Vector2(1,0),Rect2(-408,286,392,40))
	status.add_theme_font_size_override("font_size",20)
	feedback.add_theme_font_size_override("font_size",16)
	for label in [status,feedback]:
		label.add_theme_stylebox_override("normal",BroadcastStyle.box(Color("#0b1e34ed"),Color("#6386a4"),8,3))
		label.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	status.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	feedback.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	feedback.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	hud_bounds(pitcher_meta,Vector2.ZERO,Rect2(16,310,258,45))
	hud_bounds(auto_defense_button,Vector2(1,0),Rect2(-154,372,138,50))
	auto_defense_button.add_theme_font_size_override("font_size",20)
	hud_bounds(relief_button,Vector2(1,0),Rect2(-180,396,164,50))
	hud_bounds(shift_button,Vector2(1,0),Rect2(-188,452,172,60))
	hud_bounds(throw_button,Vector2(1,0),Rect2(-188,690,172,60))
	hud_bounds(pickoff_button,Vector2(1,0),Rect2(-188,756,172,60))
	hud_bounds(intentional_walk_button,Vector2(1,0),Rect2(-188,822,172,60))
	pitch_grid.set_compact(true)
	pitch_hint = hud_label("",20,BroadcastStyle.LIGHT)
	pitch_hint.name = "NormalPitchHint"
	pitch_hint.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	pitch_hint.add_theme_stylebox_override("normal",BroadcastStyle.box(Color("#0d2038d9"),Color("#6486a1"),9,3))
	BroadcastStyle.place(pitch_hint,hud_root,Vector2(0,1),Rect2(16,-174,414,32))
	pitch_hint.hide()
	var speed_panel := pitch_caption.get_parent().get_parent() as Control
	hud_bounds(speed_panel,Vector2.ONE,Rect2(-248,-160,232,141))
	pitch_detail_label = hud_label("",16,BroadcastStyle.LIGHT)
	pitch_detail_label.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	pitch_caption.get_parent().add_child(pitch_detail_label)
	pitch_detail_label.hide()
	# The active-play controls occupy the bottom safe strip rather than the
	# infield. Put baserunning commands under the player's action thumb.
	var action_anchor := Vector2(0 if left_handed else 1,1)
	var action_x := 16.0 if left_handed else -246.0
	# Keep the fallback action above the delivered-speed panel for either
	# hand; leave a separate strip for the three batting style buttons.
	var primary_x := 12.0 if left_handed else -198.0
	hud_bounds(swing_button,action_anchor,Rect2(primary_x,-258,186,72))
	hud_bounds(batting_actions,action_anchor,Rect2(primary_x,-451,186,178))
	# The real 720x1472 capture found a 156x10 intersection of the
	# old -219px next-pitch row with the restored Web batter card.
	hud_bounds(pitch_button,Vector2(0.5,1),Rect2(-112,-244,224,62))
	var map_anchor := Vector2(1 if left_handed else 0,1)
	hud_bounds(runner_map,map_anchor,Rect2(-216 if left_handed else 16,-212,200,200))
	runner_map.normal_compact = true
	for i in range(defense_base_buttons.size()):
		var b := defense_base_buttons[i]
		hud_bounds(b,Vector2(0.5,1),Rect2(-334.0+170.0*float(i),-84,158,68))
		b.add_theme_font_size_override("font_size",24)
		b.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	for i in range(3):
		var b: Button = [advance_button,hold_button,return_button][i]
		hud_bounds(b,action_anchor,Rect2(action_x,-208.0+66.0*float(i),230,60))
		b.add_theme_font_size_override("font_size",23)
	hud_bounds(group_advance,Vector2(0.5,1),Rect2(-110,-208,104,60))
	hud_bounds(group_return,Vector2(0.5,1),Rect2(6,-208,104,60))
	normal_live_hint = hud_label("",22,BroadcastStyle.LIGHT)
	normal_live_hint.name = "NormalLiveControls"
	normal_live_hint.add_theme_stylebox_override("normal",BroadcastStyle.box(Color("#0d2038e8"),Color("#6486a1"),9,3))
	BroadcastStyle.place(normal_live_hint,hud_root,Vector2(0.5,1),Rect2(-320,-264,640,42))
	normal_live_hint.hide()
	# Web has a reachable field-speed chip; keep the existing callback and
	# persisted settings, rather than hiding tempo inside the optional aim pad.
	tempo_button.reparent(hud_root,false)
	tempo_button.add_theme_font_size_override("font_size",20)
	hud_bounds(tempo_button,Vector2(1,0),Rect2(-154,430,138,50))
	tempo_button.add_theme_font_size_override("font_size",20)
	tempo_button.toggle_mode = true
	block_controls.append(tempo_button)
	# Web v304 direct alignment controls, not a repeated cycle.
	for i in range(3):
		var button := tactical_button(["長打警戒","前進","俊足警戒"][i],Vector2(1,0),Rect2(-154,592+62*i,138,56),select_normal_shift.bind(i))
		button.toggle_mode = true
		button.add_theme_font_size_override("font_size",20)
		button.hide()
		normal_shift_buttons.append(button)

# Place the pitch deck below the score cube, as in the Web stage.
# A compact alternative is used only when camera projection demands it.
func normal_palette_area(dimensions: Vector2,upper: bool) -> Rect2:
	if upper:
		return Rect2(Vector2(28,359),dimensions)
	var x := hud_root.size.x-dimensions.x-16.0 if left_handed else 16.0
	var floor_y := hud_root.size.y-468.0 if pad_open else hud_root.size.y-240.0
	return Rect2(Vector2(x,floor_y-dimensions.y),dimensions)

func normal_palette_hits_zone(area: Rect2,display_scale: float=1.0,with_hint: bool=true) -> bool:
	var factor := hud_root.get_global_transform().get_scale()
	var hint_height := 36.0 if with_hint else 0.0
	var local_area := Rect2(area.position-Vector2(0,hint_height),area.size*display_scale+Vector2(0,hint_height))
	var global_area := Rect2(hud_root.get_global_rect().position+local_area.position*factor,local_area.size*factor)
	return pitch_zone_rect().grow(16.0).intersects(global_area)

func apply_normal_hud() -> void:
	if not normal_match_hud:
		return
	var usable := not save_failed and not replay.active and not half_wait and not state.finished and not detail_open() and not paused_play and abs_call.is_empty() and state.pending_base_review.is_empty()
	var summary := usable and not active_play and loose_recovery_event.is_empty()
	var quiet := summary and idle_for_action()
	if not quiet:
		hud_detail_button.set_pressed_no_signal(false)
	var details := quiet and hud_detail_button.button_pressed
	hud_role.text = "攻撃" if batting() else "守備"
	if is_instance_valid(settings_button):
		settings_button.disabled = state.finished or normal_review_open()
	hud_detail_button.text = "詳細 ON" if details else "詳細"
	hud_detail_button.disabled = not quiet
	pitcher_card.visible = summary
	batter_card.visible = summary
	pitcher_meta.visible = details
	atbat_chart.visible = summary and (details or not atbat_chart.rows.is_empty())
	if atbat_chart.visible:
		var chart_anchor := Vector2.ZERO if batting() else Vector2(1,0)
		var chart_bounds := Rect2(16,365 if details else 322,156,164) if batting() else Rect2(-172,518 if details else 824,156,164)
		if atbat_chart.anchor_left!=chart_anchor.x or atbat_chart.offset_top!=chart_bounds.position.y:
			hud_bounds(atbat_chart,chart_anchor,chart_bounds)
	relief_button.visible = details and not batting()
	shift_button.visible = shift_button.visible and details
	refresh_normal_shifts(quiet and not details and not batting() and not auto_defense)
	throw_button.visible = throw_button.visible and details
	pickoff_button.visible = pickoff_button.visible and details
	intentional_walk_button.visible = intentional_walk_button.visible and details
	for b in position_buttons:
		b.visible = b.visible and details
	run_mode_button.visible = run_mode_button.visible and quiet
	steal_button.visible = steal_button.visible and quiet
	tag_button.visible = tag_button.visible and quiet
	auto_defense_button.visible = usable and not batting() and (quiet or auto_defense)
	auto_defense_button.disabled = not usable or (not quiet and not auto_defense)
	if auto_defense:
		auto_defense_button.text = "次球から手動" if normal_auto_stop_requested else "自動守備 ON"
		auto_defense_button.tooltip_text = "タップで次球から手動に切替（もう一度タップで取消）"
	else:
		auto_defense_button.text = "自動守備 OFF"
		auto_defense_button.tooltip_text = "次の投球から自動守備"
	var speed_panel := pitch_caption.get_parent().get_parent() as Control
	# v323 never reveals the delivered type/speed to the batting player
	# during the pitch. Native manual pitching retains its nominal preview.
	var actual_pitch_visible := sim.pitch_kmh>0.0 and (result_wait_left>0.0 or sim.phase=="miss" or (not batting() and sim.phase=="pitch"))
	speed_panel.visible = summary and (actual_pitch_visible or (normal_manual_pitch() and quiet))
	# Actual 720x1472 v0.34 render showed the free-floating readiness
	# copy over the scoreboard and crossing the pitch hint. Idle guidance
	# now belongs to the pitch hint/action buttons, not a second banner.
	var show_call := usable and (active_play or result_wait_left>0.0 or sim.phase=="miss" or (batting() and quiet and bool(control_options.get("auto_pitch",true))))
	status.visible = show_call or save_failed
	feedback.visible = status.visible
	# Actual contact PNG showed an ellipsis hiding the second measurement
	# line. Use a dedicated two-line rectangle, then a separate feedback row.
	var status_top := 106.0 if active_play else 246.0
	var status_width := 388.0 if active_play else 232.0
	var status_height := 76.0 if active_play else 44.0
	var feedback_height := 44.0 if active_play else 68.0
	status.autowrap_mode = TextServer.AUTOWRAP_OFF if active_play else TextServer.AUTOWRAP_WORD_SMART
	status.text_overrun_behavior = TextServer.OVERRUN_NO_TRIMMING if active_play else TextServer.OVERRUN_TRIM_ELLIPSIS
	if status.offset_top!=status_top or status.size.x!=status_width or status.offset_bottom!=status_top+status_height:
		hud_bounds(status,Vector2(1,0),Rect2(-status_width-16.0,status_top,status_width,status_height))
		hud_bounds(feedback,Vector2(1,0),Rect2(-status_width-16.0,status_top+status_height+6.0,status_width,feedback_height))
	bottom_panel.visible = pad_open and summary and field_aim_allowed()
	# In manual batting the optional pad must not steal the next-pitch
	# button: use the free middle strip between pad and swing controls.
	var next_bounds := Rect2(-112,-244,224,62)
	if batting() and bottom_panel.visible:
		next_bounds = Rect2(-145 if left_handed else -35,-244,180,62)
	if pitch_button.offset_left!=next_bounds.position.x or pitch_button.offset_top!=next_bounds.position.y or pitch_button.offset_right!=next_bounds.end.x:
		hud_bounds(pitch_button,Vector2(0.5,1),next_bounds)
	pad_toggle.disabled = not usable or active_play or not loose_recovery_event.is_empty()
	tempo_button.visible = usable and not details and (quiet or active_play or auto_defense)
	tempo_button.disabled = not usable or details or (not quiet and not active_play and not auto_defense)
	var can_change_bat := usable and batting() and field_aim_allowed()
	for button in [contact_button,strong_button,bunt_button]:
		button.disabled = not can_change_bat
	count_strip.user_side = user_side
	# Web v238: the opposing repertoire is a small read-only reference.
	# Do not expose the selected CPU pitch, even after the actual pitch
	# is prepared. Defense retains its full-size actionable deck.
	var opponent := batting()
	var read_only := summary and not details and opponent and (quiet or pending or sim.phase=="pitch" or sim.phase=="miss")
	pitch_grid.visible = read_only or (quiet and not opponent and not auto_defense and not details)
	if pitch_grid.visible:
		var display_scale := 0.70 if opponent else 1.0
		pitch_grid.scale = Vector2.ONE*display_scale
		if gesture.pointer==FieldGesture.NONE and not aim_pad.input_active():
			var directional := not (pad_open and not opponent)
			pitch_grid.set_normal_directional(directional)
			if directional and normal_palette_hits_zone(normal_palette_area(pitch_grid.compact_dimensions(),true),display_scale,not opponent):
				pitch_grid.set_normal_directional(false)
			var dimensions := pitch_grid.compact_dimensions()
			var area := normal_palette_area(dimensions,true)
			if normal_palette_hits_zone(area,display_scale,not opponent):
				if not opponent:
					area = normal_palette_area(dimensions,false)
			if pitch_grid.position!=area.position or pitch_grid.size!=dimensions or pitch_grid.anchor_top!=0.0 or pitch_grid.anchor_left!=0.0:
				hud_bounds(pitch_grid,Vector2.ZERO,area)
		if opponent and (pitch_grid.interactive or pitch_grid.show_selected):
			pitch_grid.update_state(kind.selected,false,false)
		if atbat_chart.visible and atbat_chart.get_global_rect().intersects(pitch_grid.get_global_rect()):
			if opponent:
				hud_bounds(atbat_chart,Vector2.ZERO,Rect2(16,pitch_grid.position.y+pitch_grid.size.y*display_scale+10,156,164))
			else:
				atbat_chart.hide()
	update_normal_pitch_hint()
	if summary and batting() and not details:
		if sim.phase=="pitch" and not did_swing:
			swing_button.text = "バント" if bunt_button.button_pressed else "スイング"
		else:
			swing_button.text = "投球待ち" if pending or idle_for_action() else "判定待ち"
	if normal_manual_pitch() and summary and (pending or pitch_pending):
		swing_button.text = "投球中"
	if not summary or details:
		pitch_button.hide()
		swing_button.hide()
		batting_actions.hide()
	# An interrupted third strike has its own action; do not let a generic HUD
	# refresh remove the only way to run or throw while the ball is loose.
	if usable and loose_recovery_event=="STRIKE" and loose_recovery_manual:
		var action := swing_button if batting() else pitch_button
		action.show()
		action.disabled = false
		action.text = "一塁へ走る" if batting() else "一塁送球"
	if save_failed and not half_wait and not state.finished and not paused_play and not replay.active and not detail_open() and abs_call.is_empty() and state.pending_base_review.is_empty() and result_wait_left<=0.0 and not pending and not pitch_pending and not active_play:
		pitch_button.show()
		pitch_button.disabled = false
		pitch_button.text = "保存を再試行"
	refresh_normal_live_controls()
	apply_normal_display_scale()
	if normal_fast_forward:
		hud_role.text = "高速進行"
		for button in [swing_button,pitch_button,batting_actions,pitch_grid,run_mode_button,steal_button,tag_button,auto_defense_button,bench_button,relief_button,pad_toggle]:
			button.hide()
		if save_failed and not half_wait and not state.finished and not paused_play and not detail_open():
			pitch_button.show()
			pitch_button.disabled = false
			pitch_button.text = "保存を再試行"
		status.show()
		feedback.show()
		if not save_failed:
			feedback.text = "4倍速 / TIME OUTから手動に戻せます"
	else:
		pad_toggle.show()

func apply_normal_display_scale() -> void:
	var hud_factor := float(control_options.get("hud_scale",100))/100.0
	var button_factor := float(control_options.get("controls_scale",100))/100.0
	for item in [count_strip,pitcher_card,batter_card]:
		var node := item as Control
		node.pivot_offset = Vector2(node.size.x if node==pitcher_card else 0.0,node.size.y if node==batter_card else 0.0)
		node.scale = Vector2.ONE*hud_factor
	for item in [swing_button,pitch_button,batting_actions,advance_button,hold_button,return_button]:
		var node := item as Control
		node.pivot_offset = Vector2(node.size.x*node.anchor_left,node.size.y)
		node.scale = Vector2.ONE*button_factor

func step_pitch_for_player(delta: float) -> void:
	# Web v323 slows the pitch in its .62–1.12 travel window only.
	if normal_match_hud and bool(control_options.get("batting_assist",false)) and sim.pitch_progress()>0.62 and sim.pitch_progress()<1.12:
		delta *= 0.76
	super.step_pitch_for_player(delta)

func update_timing_cue() -> void:
	var before := timing_cue_sent
	super.update_timing_cue()
	if normal_match_hud and not before and timing_cue_sent and bool(control_options.get("timing_sound",false)) and not normal_fast_forward:
		audio.guide_cue("timing")

func refresh_normal_live_controls() -> void:
	if not normal_match_hud or not is_instance_valid(normal_live_hint):
		return
	var live := active_play and not paused_play and not replay.active and not half_wait and not state.finished and not detail_open() and abs_call.is_empty() and state.pending_base_review.is_empty()
	normal_live_hint.visible = live and (field.manual_running if batting() else not auto_defense)
	if not live:
		var empty: Array[int] = []
		runner_map.set_defense_bases(empty)
		return
	# Larger Web-style defensive diamond: direct base taps are easier
	# while the four native fallback commands remain in the bottom row.
	var map_size := 200.0 if batting() else 280.0
	var map_top := -212.0 if batting() else -380.0
	var map_anchor := Vector2(1 if left_handed else 0,1)
	if runner_map.offset_top!=map_top or runner_map.size.x!=map_size or runner_map.anchor_left!=map_anchor.x:
		hud_bounds(runner_map,map_anchor,Rect2(-map_size-16.0 if left_handed else 16.0,map_top,map_size,map_size))
	runner_map.defense_view = not batting()
	if batting():
		var empty: Array[int] = []
		runner_map.set_defense_bases(empty)
		runner_map.set_defense_destination(-1)
		if field.manual_running:
			normal_live_hint.text = "タッチアップ中" if field.tag_attempt else ("判定待ち" if not field.outcome.is_empty() else ("走者を選択して進塁・帰塁" if runner_map.selected_slots.is_empty() else "%d人選択中 / 進塁・帰塁" % runner_map.selected_slots.size()))
			# Bounds are phase-specific, not recalculated on every physics tick.
			if normal_live_hint.offset_top!=-264.0 or normal_live_hint.anchor_left!=0.5:
				hud_bounds(normal_live_hint,Vector2(0.5,1),Rect2(-320,-264,640,42))
		return
	if auto_defense:
		var empty: Array[int] = []
		runner_map.set_defense_bases(empty)
		return
	var choices := 0
	var legal_bases: Array[int] = []
	var destination := -1
	for i in range(defense_base_buttons.size()):
		var b := defense_base_buttons[i]
		var enabled := field.outcome.is_empty() and (field.can_queue_relay(i) if field.possession else field.valid_throw_destination(i))
		b.disabled = not enabled
		if enabled:
			choices += 1
			legal_bases.append(i+1)
		var queued := field.queued_throw==i if field.possession else throw_choice==i
		var in_flight := field.possession and field.throw_duration>0.0 and not field.source_cutoff and field.selected_throw==i
		b.set_pressed_no_signal(queued or in_flight)
		if queued or (in_flight and destination<0):
			destination = i
		b.text = Tactics.BASE_NAMES[i]+("・予約" if queued else ("・送球中" if in_flight else ""))
		b.tooltip_text = "送球先を指定" if enabled else "現在は送球できない塁"
	runner_map.set_defense_bases(legal_bases)
	runner_map.set_defense_destination(destination+1 if destination>=0 else -1)
	normal_live_hint.text = (Tactics.BASE_NAMES[destination]+("へ送球中" if field.possession and field.throw_duration>0.0 and field.queued_throw<0 else "へ送球予約")) if destination>=0 else ("塁をタップして送球先指定" if choices>0 else ("送球中" if field.possession else "捕球・送球待ち"))
	var command_anchor := Vector2(0 if left_handed else 1,1)
	var command_x := 16.0 if left_handed else -396.0
	if normal_live_hint.offset_top!=-144.0 or normal_live_hint.anchor_left!=command_anchor.x:
		hud_bounds(normal_live_hint,command_anchor,Rect2(command_x,-144,380,42))

# Direct target touches are literal; thumb-offset gestures beginning outside
# the strike zone retain the configured correction for the entire gesture.
# The same aiming convention now applies to both batting and pitching in
# ordinary exhibition, without changing the swing/throw collision model.
func normal_manual_pitch() -> bool:
	return normal_match_hud and not batting() and not auto_defense and not normal_fast_forward

func pitch_zone_rect() -> Rect2:
	var bounds := Rect2(camera.unproject_position(PlateView.point(Vector2(-0.216,0.50))),Vector2.ZERO)
	for x in [-0.216,0.216]:
		for y in [0.50,1.38]:
			bounds = bounds.expand(camera.unproject_position(PlateView.point(Vector2(x,y))))
	return bounds

func field_move(point: Vector2,touch: bool) -> void:
	if normal_match_hud and field_aim_allowed() and (batting() or normal_manual_pitch()):
		# An intentional aim must use the actual plate camera, not an intro.
		if idle_for_action():
			stop_cinematic()
		if touch and gesture.pointer!=FieldGesture.NONE:
			if pitch_touch_owner!=gesture.pointer:
				pitch_touch_owner = gesture.pointer
				pitch_touch_direct = pitch_zone_rect().has_point(point)
		# Mouse/pen-like non-touch input never receives mobile thumb correction.
		super.field_move(point,touch and not pitch_touch_direct)
		return
	super.field_move(point,touch)

func field_release(id: int,point: Vector2,touch: bool,canceled: bool = false) -> bool:
	var owned := gesture.owns(id)
	var handled := super.field_release(id,point,touch,canceled)
	if owned:
		pitch_touch_owner = FieldGesture.NONE
		pitch_touch_direct = false
	return handled

func cancel_inputs() -> void:
	pitch_touch_owner = FieldGesture.NONE
	pitch_touch_direct = false
	if is_instance_valid(runner_map) and normal_match_hud:
		runner_map.cancel_live_inputs()
	super.cancel_inputs()

func set_player_aim(value: Vector2) -> void:
	if normal_match_hud and not field_aim_allowed():
		# The delivery target is already locked. Do not let an optional pad
		# show a different course during the actual pitch.
		aim_pad.set_aim(aim)
		return
	super.set_player_aim(value)
	if normal_match_hud and is_instance_valid(overlay) and is_instance_valid(ball):
		update_overlay(false)
		if normal_manual_pitch():
			update_normal_pitch_hint()
			update_speed_panel()

func update_normal_pitch_hint() -> void:
	if not is_instance_valid(pitch_hint):
		return
	pitch_hint.visible = pitch_grid.visible and pitch_grid.interactive and idle_for_action()
	if not pitch_hint.visible:
		return
	var selected := selected_pitch()
	var method := "離して投球" if bool(control_options.get("release_action",true)) else "狙って投げる"
	var preview := selected_pitch_preview()
	var movement := pitch_break_label(preview,selected)
	pitch_hint.text = "%s / %s / %s" % [movement,method,aim_course_text()]
	pitch_hint.tooltip_text = "%s / %s / %s / %s / 約%d km/h" % [str(PITCH_NAMES.get(selected,selected)),movement,method,aim_course_text(),roundi(float(preview.get("kmh",0.0)))]
	var dimensions := pitch_grid.compact_dimensions()
	hud_bounds(pitch_hint,Vector2.ZERO,Rect2(pitch_grid.position-Vector2(0,36),Vector2(dimensions.x,32)))

# Nominal profile values only, matching Web pitchSpec before randomized delivery.
# No RNG consumption, prediction of the actual pitch, or changed physics.
func selected_pitch_preview() -> Dictionary:
	return nominal_pitch_preview(selected_pitch(),active_pitcher)

func nominal_pitch_preview(kind_id: String,profile: Dictionary) -> Dictionary:
	var id := kind_id.to_lower()
	if profile.is_empty() or not BallSim.WebPitch.TYPES.has(id):
		return {}
	var specs: Dictionary = profile.get("pitches",{})
	var detail: Dictionary = specs.get(id.to_upper(),{})
	var fast: Dictionary = specs.get("FAST",{})
	var velocity := float(profile.get("velocity",148.0))
	return BallSim.WebPitch.spec(id,velocity,float(profile.get("movement",82.0)),str(profile.get("hand","R"))=="L",detail,float(fast.get("speed",velocity)))

static func pitch_break_label(preview: Dictionary,kind_id: String = "") -> String:
	# v323 renders the fastball as the central straight-pitch choice;
	# its small baseline rise is not a breaking-ball level.
	if kind_id.to_upper()=="FAST":
		return "直球"
	if preview.is_empty():
		return "球種選択"
	var bend := Vector2(float(preview["bx"]),float(preview["by"]))
	if bend.length()<0.001:
		return "直球"
	var direction := ""
	# Web direction is screen x/y (positive y is down), with mirrored handedness.
	if absf(bend.x)>=bend.length()*0.33:
		direction += "右" if bend.x>0.0 else "左"
	if absf(bend.y)>=bend.length()*0.33:
		direction += "下" if bend.y>0.0 else "上"
	var level := clampi(roundi(bend.length()*82.0/23.4),1,7)
	return "%s変化%d" % [direction,level]

func aim_zone_text() -> String:
	return "ゾーン内" if absf(aim.x)<=0.216 and aim.y>=0.50 and aim.y<=1.38 else "ゾーン外"

# Actual aim coordinates, not a prediction of random pitch scatter.
func aim_course_text() -> String:
	var vertical := "高め" if aim.y>1.0866667 else ("低め" if aim.y<0.7933333 else "中央")
	return aim_zone_text()+"・"+vertical

static func pitch_break_arrow(preview: Dictionary,kind_id: String) -> String:
	if kind_id.to_upper()=="FAST":
		return "↑"
	if preview.is_empty():
		return ""
	var direction := Vector2(float(preview["bx"]),float(preview["by"]))
	if direction.length()<0.001:
		return "↑"
	var sector := posmod(roundi(direction.angle()/(PI/4.0)),8)
	return ["→","↘","↓","↙","←","↖","↑","↗"][sector]

func update_speed_panel() -> void:
	super.update_speed_panel()
	if not normal_match_hud:
		return
	# Preserve the delivered pitch information through a whiff. Never
	# display the next nominal pitch as the previous actual delivery.
	if sim.phase=="miss" and sim.pitch_kmh>0.0:
		pitch_caption.text = str(PITCH_NAMES.get(sim.pitch_name,sim.pitch_name))
		speed_value.text = "%.0f km/h" % sim.pitch_kmh
	var aiming := normal_manual_pitch() and idle_for_action() and (view_prepared or sim.phase=="idle")
	speed_value.add_theme_font_size_override("font_size",24 if aiming else 36)
	if is_instance_valid(pitch_detail_label):
		pitch_detail_label.visible = aiming or sim.pitch_kmh>0.0
		pitch_detail_label.text = delivered_pitch_detail() if sim.pitch_kmh>0.0 else ""
	if aiming:
		pitch_caption.text = str(PITCH_NAMES.get(selected_pitch(),selected_pitch()))
		var preview := selected_pitch_preview()
		speed_value.text = "約%d km/h" % roundi(float(preview["kmh"])) if not preview.is_empty() else aim_zone_text()
		if is_instance_valid(pitch_detail_label):
			pitch_detail_label.text = pitch_break_label(preview,selected_pitch())

# v323 pitch-detail uses actual delivered bend (20.4 cm per unit) and rpm.
func delivered_pitch_detail() -> String:
	return "変化%dcm / %drpm" % [roundi(sim.pitch_bend.length()*20.4),sim.pitch_rpm]

func update_overlay(live_hit: bool) -> void:
	super.update_overlay(live_hit)
	if not is_instance_valid(overlay):
		return
	if normal_match_hud and not live_hit and not field_aim_allowed() and not (normal_manual_pitch() and (pending or sim.phase=="pitch")):
		# After a committed swing/result/review, never show an actionable batting cursor.
		overlay.enabled = false
	overlay.manual_pitch_feedback = normal_manual_pitch()
	overlay.pitch_target_locked = pending
	overlay.pitch_released = not pending and sim.phase in ["pitch","miss"]
	var tracking := normal_match_hud and live_hit and active_play and not replay.active and not paused_play and not detail_open() and abs_call.is_empty() and state.pending_base_review.is_empty()
	overlay.live_ball_hint = tracking and not field.possession and sim.phase=="hit"
	overlay.live_throw_hint = tracking and field.possession and field.throw_duration>0.0
	overlay.live_ball_world = ball.position
	overlay.contact_flash = tracking and contact_fx_age<0.18
	overlay.contact_age = contact_fx_age
	overlay.contact_origin = contact_fx_origin
	overlay.contact_tint = contact_fx_tint
	if overlay.manual_pitch_feedback:
		overlay.show_forecast = false
		if pending:
			overlay.aim = batter_aim
			overlay.progress = clampf(elapsed/Athlete.Forms.windup_seconds((pitcher as Athlete).from_set),0.0,1.0)
	overlay.queue_redraw()

# Presentation hooks only: no changes to contact calculation or fixed steps.
func swing_start_phase() -> float:
	return 0.62 if normal_match_hud and contact_pose_advanced else super.swing_start_phase()

func animate_visuals(dt: float,live_hit: bool) -> void:
	contact_fx_age = minf(1.0,contact_fx_age+dt) if live_hit else 1.0
	super.animate_visuals(dt,live_hit)

func contact_description(angle: float,bunt: bool) -> String:
	if bunt:
		return "バント"
	return "ゴロ" if angle<8.0 else ("ライナー" if angle<=22.0 else "フライ")

func contact_quality_text(quality: float,timing_ms: float,bunt: bool) -> String:
	if bunt:
		return "バントで当てた"
	var timing := "ジャスト" if absf(timing_ms)<=9.0 else ("タイミング早め" if timing_ms>0.0 else "タイミング遅め")
	var quality_text := "芯で捉えた" if quality>=0.80 else ("まずまずの当たり" if quality>=0.55 else "詰まった当たり")
	return quality_text+" / "+timing

# hit_direction uses the same native world-to-field conversion as pitch_log.
static func contact_direction_text(direction: float) -> String:
	return "中方向" if absf(direction)<10.0 else ("右方向" if direction>0.0 else "左方向")

func normal_contact_metrics() -> String:
	return "打球 %.0f km/h %+.0f° %s" % [sim.exit_kmh,sim.launch_angle,contact_direction_text(hit_direction)]

func normal_contact_result_feedback(was_attack: bool) -> String:
	var metrics := normal_contact_metrics()
	if not was_attack:
		return metrics
	if bunt_attempt:
		return metrics+"\nバント"
	var timing := "ジャスト" if absf(sim.timing_ms)<=9.0 else ("早め" if sim.timing_ms>0.0 else "遅め")
	return metrics+"\n%s %+.0fms / ミート %.1fcm" % [timing,sim.timing_ms,sim.contact_error*100.0]

func normal_miss_feedback() -> String:
	if sim.miss_reason=="AIM":
		return "ミートのずれ %.1fcm / %+.0fms" % [sim.contact_error*100.0,sim.timing_ms]
	return "%s（%+.0f ms）" % ["振り遅れ" if sim.miss_reason=="LATE" else "振り早め",sim.timing_ms]

func present_normal_contact() -> void:
	# Contact has already been computed. Show the ball at its actual flight
	# origin immediately instead of leaving it at the last pitching position.
	ball.position = render_ball_position()
	contact_pose_advanced = not bunt_attempt
	if contact_pose_advanced:
		(batter_model as Athlete).pose("swing",swing_start_phase())
	contact_fx_origin = ball.position
	contact_fx_age = 0.0
	contact_fx_tint = Color("#ffdf84") if not bunt_attempt and sim.contact_quality>=0.80 else Color("#e0f5ff")
	status.text = "%s %.0f km/h\n%+.0f° %s" % [contact_description(sim.launch_angle,bunt_attempt),sim.exit_kmh,sim.launch_angle,contact_direction_text(hit_direction)]
	if batting():
		feedback.text = contact_quality_text(sim.contact_quality,sim.timing_ms,bunt_attempt)
		last_feedback = feedback.text
	else:
		feedback.text = "捕球・送球を確認"
		last_feedback = feedback.text
	# Avoid a second large contact caption over the action. The actual
	# field outcome still uses the existing event banner and result clock.
	if banner_tween!=null and banner_tween.is_valid():
		banner_tween.kill()
	event_banner.hide()
	update_overlay(true)

func detail_open() -> bool:
	return (is_instance_valid(detail_panel) and detail_panel.visible) or (is_instance_valid(clubhouse) and clubhouse.visible)

func open_player_detail(pitching: bool) -> void:
	if not tactics_idle() or detail_open():
		return
	cancel_inputs()
	idle_clock = 0.0
	var side := 1-state.half
	var profile := state.pitcher_profile(side,state.pitcher_slots[side]) if pitching else state.batter_profile(state.half,state.lineup[state.half])
	var row := state.player_stats(side if pitching else state.half,state.pitcher_id(side,state.pitcher_slots[side]) if pitching else state.batter_id(state.half,state.lineup[state.half]),pitching)
	var game_line := "今試合  %s回  %d球  奪三振%d" % [BoxScore.innings(int(row["outs"])),row["pitches"],row["k"]] if pitching else "今試合  %d打数%d安打  %d本  %d打点" % [row["ab"],row["h"],row["hr"],row["rbi"]]
	var id := state.pitcher_id(side,state.pitcher_slots[side]) if pitching else state.batter_id(state.half,state.lineup[state.half])
	var defense_row := state.defense_stats(side if pitching else state.half,id,pitching)
	game_line += "  失点%d 自責%d%s 暴投%d 失策%d" % [row["r"],row["er"],"＋不明" if row["er_unknown"]>0 else "",defense_row["wild_pitches"],defense_row["errors"]] if pitching else "  失策%d 捕逸%d" % [defense_row["errors"],defense_row["passed_balls"]]
	if state.stats_from_pitch>0:
		game_line = "更新後の記録  "+game_line
	highlight.dismiss()
	detail_panel.present(profile,pitching,state.roster_mode,current_fatigue(side) if pitching else 0.0,game_line)

func open_bench() -> void:
	if normal_match_hud and (paused_play or save_failed or normal_review_open()):
		return
	if state.finished or detail_open() or pending or pitch_pending or active_play or paused_play or replay.active:
		return
	cancel_inputs()
	idle_clock = 0.0
	highlight.dismiss()
	clubhouse.present_bench(state,user_side,normal_bench_options())

func normal_bench_options() -> Dictionary:
	var options := {}
	if not half_wait and idle_for_action():
		if batting():
			options["run"] = run_mode_button.text
			if state.can_steal(0) or state.can_steal(1) or steal_origin>=0:
				options["steal"] = steal_button.text
			if state.bases[2]>=0 and state.outs<2:
				options["tag"] = tag_button.text
		elif not auto_defense:
			options["shift"] = shift_button.text
			options["throw"] = throw_button.text
			options["ibb"] = "申告敬遠"
			if normal_match_hud and state.can_relieve(user_side):
				options["pitcher"] = "投手交代・継投"
			if normal_match_hud and state.can_pickoff():
				options["pickoff"] = "一塁牽制"
	return options

func apply_bench_tactic(action: String) -> void:
	if not clubhouse.visible or clubhouse.mode!="BENCH":
		return
	if normal_match_hud and paused_play:
		if not normal_timeout_can_edit():
			return
		clubhouse.hide()
		super.toggle_pause()
	else:
		clubhouse.dismiss()
	match action:
		"run": cycle_run_mode()
		"steal": cycle_steal()
		"tag": cycle_tag()
		"shift": cycle_shift()
		"throw": cycle_throw()
		"ibb": intentional_walk()
		"pitcher": change_pitcher()
		"pickoff": attempt_pickoff()

func intentional_walk() -> void:
	if not tactics_idle() or batting() or auto_defense:
		return
	commit_intentional_walk()

func commit_intentional_walk() -> bool:
	var before := state.snapshot()
	if not state.apply_intentional_walk():
		return false
	if not commit_session_state():
		state.restore(before)
		status.text = "保存エラー / 敬遠取消"
		return false
	cancel_inputs()
	cancel_steal()
	idle_clock = 0.0
	announced_pa = ""
	sim.phase = "idle"
	reset_field()
	view_prepared = true
	status.text = "申告敬遠" + (" / 押し出し" if state.last_scored>0 else "")
	flash(status.text,true)
	refresh()
	if state.finished:
		show_final()
	return true

func normal_review_open() -> bool:
	return not abs_call.is_empty() or not state.pending_base_review.is_empty()

func normal_timeout_can_edit() -> bool:
	return normal_match_hud and not normal_fast_forward and idle_for_action() and not half_wait and not save_failed and not replay.active and not normal_review_open() and loose_recovery_event.is_empty()

func show_normal_timeout(message: String="") -> void:
	clubhouse.present_timeout(state,user_side,true,pending or pitch_pending or active_play or not loose_recovery_event.is_empty(),message,normal_timeout_can_edit(),normal_fast_forward,fast_forward_request)
	refresh()

func on_clubhouse_closed() -> void:
	if normal_match_hud and paused_play:
		if clubhouse.mode=="TIMEOUT":
			super.toggle_pause()
		else:
			show_normal_timeout()
	elif normal_match_hud and state.finished and clubhouse.mode=="RESTART":
		open_result()
	else:
		refresh()

func on_timeout_action(action_id: String) -> void:
	if not normal_match_hud or not clubhouse.visible or normal_review_open():
		return
	if action_id=="confirm_restart":
		if clubhouse.mode=="RESTART" and (paused_play or state.finished):
			restart_normal_match()
		return
	if action_id=="restart" and (clubhouse.mode=="TIMEOUT" or (clubhouse.mode=="RESULT" and state.finished)):
		clubhouse.present_restart(state)
		return
	if not paused_play or clubhouse.mode!="TIMEOUT":
		return
	match action_id:
		"fast_toggle":
			fast_forward_request = 0 if normal_fast_forward or fast_forward_request==1 else 1
			if not pending and not pitch_pending and not active_play and loose_recovery_event.is_empty():
				apply_fast_forward_request()
			show_normal_timeout("自動進行を切り替えます。")
		"settings":
			var options := control_options.duplicate(true)
			options["manual_running"] = manual_run
			clubhouse.present_timeout_settings(options,practice_speed,audio.enabled)
		"guide":
			clubhouse.present_timeout_guide()
		"roster":
			clubhouse.present_timeout_roster(state,user_side)
		"records":
			clubhouse.present_timeout_records(state,user_side)
		"bench","tactics":
			if normal_timeout_can_edit():
				clubhouse.present_bench(state,user_side,normal_bench_options())
				if action_id=="tactics":
					clubhouse.select_bench_tab(1)
				clubhouse.close_button.text = "タイムへ戻る"

func layout_normal_handed_controls() -> void:
	var action_anchor := Vector2(0 if left_handed else 1,1)
	var primary_x := 12.0 if left_handed else -198.0
	var action_x := 16.0 if left_handed else -246.0
	var map_anchor := Vector2(1 if left_handed else 0,1)
	hud_bounds(swing_button,action_anchor,Rect2(primary_x,-258,186,72))
	hud_bounds(batting_actions,action_anchor,Rect2(primary_x,-451,186,178))
	hud_bounds(bottom_panel,map_anchor,Rect2(-315 if left_handed else 12,-452,303,284))
	hud_bounds(runner_map,map_anchor,Rect2(-216 if left_handed else 16,-212,200,200))
	var other_x := -239.0 if left_handed else 12.0
	for i in range(3):
		var b: Button = [advance_button,hold_button,return_button][i]
		hud_bounds(b,action_anchor,Rect2(action_x,-208.0+66.0*float(i),230,60))
	for i in range(3):
		var b: Button = [run_mode_button,steal_button,tag_button][i]
		hud_bounds(b,map_anchor,Rect2(other_x,-232.0-54.0*float(i),227,50))

func apply_timeout_settings(options: Dictionary,rate: float,sound: bool) -> void:
	if not normal_match_hud or not paused_play or not clubhouse.visible or clubhouse.mode!="SETTINGS":
		return
	options["sound_enabled"] = sound
	if not ControlSettings.save(options):
		clubhouse.timeout_settings_status.text = "操作設定を保存できませんでした。"
		return
	cancel_inputs()
	control_options = options.duplicate(true)
	left_handed = bool(control_options["left_handed"])
	practice_speed = 1.0 if normal_match_hud else clampf(rate,0.45,1.0)
	sound_toggle.set_pressed_no_signal(sound)
	audio.apply_normal_settings(control_options)
	audio.set_enabled(sound)
	manual_run = bool(options.get("manual_running",manual_run))
	layout_normal_handed_controls()
	idle_clock = 0.0
	show_normal_timeout("設定を適用しました。")

# v323 restart uses the configured lineup, not the exhausted game bullpen.
# The new game has its own ID; existing archive and other slots stay intact.
func fresh_normal_match() -> MatchState:
	if not normal_match_hud:
		return null
	var next := MatchState.new(state.scheduled_innings,state.max_innings-state.scheduled_innings)
	if imported_session and not next.configure_imported_preview(state.clubs[0],state.clubs[1]):
		return null
	next.clubs.assign(state.clubs)
	next.match_id = MatchSave.new_id()
	next.user_side = user_side
	next.difficulty = state.difficulty
	next.gameplay_difficulty = state.gameplay_difficulty
	next.cpu_adjustments = state.cpu_adjustments.duplicate()
	next.tiebreak = state.tiebreak
	next.umpire_profile = state.umpire_profile
	next.roster_mode = state.roster_mode
	if next.roster_mode:
		for side in range(2):
			var club := next.clubs[side]
			var bats := NormalLineups.get_order(club,false)
			var arms := Rosters.expanded_pitching_staff(club,NormalLineups.get_order(club,true))
			if not Rosters.valid_order(bats,club) or arms.is_empty():
				return null
			next.batting_order[side] = bats
			next.pitching_order[side] = arms
	if not MatchState.new().restore(next.snapshot()):
		return null
	return next

func save_normal_rematch(next: MatchState) -> bool:
	if not normal_match_hud or next==null or next.finished or next.pitches!=0 or next.match_id==state.match_id:
		return false
	if state.finished and not record_completed_match():
		return false
	return ImportedSave.save(next,imported_slot,imported_setup_venue,false) if imported_session else MatchSave.save(next,false)

func restart_normal_match() -> void:
	var next := fresh_normal_match()
	var packed := load("res://scenes/match.tscn") as PackedScene
	if next==null or packed==null or not save_normal_rematch(next):
		clubhouse.body.add_child(clubhouse.line("新しい試合を保存できませんでした。現在の試合を保持します。",23,Color("#ad332e")))
		return
	cancel_inputs()
	if imported_session:
		get_tree().set_meta("imported_match_session",next)
		get_tree().set_meta("imported_match_slot",imported_slot)
		get_tree().set_meta("imported_match_setup_venue",imported_setup_venue)
	get_tree().change_scene_to_packed(packed)

func open_normal_settings() -> void:
	if not normal_match_hud or state.finished or normal_review_open():
		return
	if not paused_play:
		toggle_pause()
	if clubhouse.visible and clubhouse.mode=="TIMEOUT":
		on_timeout_action("settings")

func request_normal_exit() -> void:
	if normal_review_open():
		return
	if state.finished:
		if not detail_open():
			on_board_action()
		return
	if not detail_open():
		toggle_pause()

func toggle_pause() -> void:
	if not normal_match_hud:
		super.toggle_pause()
		return
	if state.finished or normal_review_open():
		return
	if clubhouse.visible and clubhouse.mode=="TIMEOUT":
		clubhouse.dismiss()
		return
	if detail_open():
		return
	if replay.active:
		toggle_replay()
		return
	if not paused_play:
		super.toggle_pause()
	var saved := save_normal_interruption()
	show_normal_timeout("" if saved else "中断データを保存できませんでした。再試行してください。")

func handle_game_focus_lost() -> void:
	if not normal_match_hud:
		super.handle_game_focus_lost()
		return
	action_touch = -1
	cancel_inputs()
	if normal_review_open():
		review_focus_suspended = true
		save_normal_interruption()
		return
	if not state.finished and not paused_play and not detail_open():
		toggle_pause()
	elif not state.finished and not replay.active:
		save_normal_interruption()

func handle_game_focus_gained() -> void:
	review_focus_suspended = false

func handle_game_back() -> void:
	if normal_match_hud:
		# Back never silently accepts a pending ABS or base review.
		if normal_review_open():
			cancel_inputs()
			return
		if replay.active:
			toggle_replay()
			return
		if state.finished and not detail_open():
			on_board_action()
			return
	if not abs_call.is_empty():
		accept_abs_call()
		return
	if is_instance_valid(detail_panel) and detail_panel.visible:
		detail_panel.dismiss()
	elif is_instance_valid(clubhouse) and clubhouse.visible:
		if not clubhouse.close_open_selector():
			clubhouse.dismiss()
	else:
		super.handle_game_back()

func commit_substitution(slot: int,id: int,kind: String) -> void:
	if not clubhouse.visible or clubhouse.mode!="BENCH" or pending or pitch_pending or active_play or replay.active or state.finished:
		return
	if normal_match_hud and paused_play and not normal_timeout_can_edit():
		return
	var before := state.snapshot()
	if not state.substitute(user_side,slot,id,kind):
		clubhouse.render_bench("現在の状況では交代できません。")
		return
	if not commit_session_state():
		state.restore(before)
		clubhouse.render_bench("保存に失敗しました。交代を取り消しました。")
		return
	replay.frames.clear()
	replay.recording = false
	replay_button.disabled = true
	announced_pa = ""
	sim.phase = "idle"
	idle_clock = 0.0
	reset_field()
	ball.position = (pitcher as Athlete).release_point()
	view_prepared = true
	status.text = "%s  /  %s" % [str({"PH":"代打","PR":"代走","DEF":"守備交代"}[kind]),state.batter_profile(user_side,slot)["name"]]
	clubhouse.hide()
	if normal_match_hud and paused_play:
		super.toggle_pause()
	flash(status.text,true)
	highlight.present("CHANGE",status.text,"選手交代",BroadcastStyle.LIGHT,1.2)
	refresh()

func open_result() -> void:
	if not state.finished or replay.active or detail_open():
		return
	cancel_inputs()
	if normal_match_hud and (save_failed or archive_save_failed):
		return
	clubhouse.present_result(state,user_side,normal_match_hud)

func build_tactics() -> void:
	bunt_button = small_button("バント",55,24)
	bunt_button.toggle_mode = true
	bunt_button.button_group = contact_button.button_group
	batting_actions.offset_top -= 60
	batting_actions.add_child(bunt_button)
	bunt_button.pressed.connect(func(): power.button_pressed=false; swing_style_changed())
	contact_button.pressed.connect(swing_style_changed)
	strong_button.pressed.connect(swing_style_changed)
	block_controls.append(bunt_button)
	var side := 1.0 if left_handed else 0.0
	var x := -239.0 if left_handed else 12.0
	run_mode_button = tactical_button("走塁:自動",Vector2(side,1),Rect2(x,-232,227,50),cycle_run_mode)
	steal_button = tactical_button("盗塁なし",Vector2(side,1),Rect2(x,-286,227,50),cycle_steal)
	advance_button = tactical_button("進塁",Vector2(side,1),Rect2(x,-232,227,50),change_run_limit.bind(1))
	hold_button = tactical_button("止まる",Vector2(side,1),Rect2(x,-286,227,50),change_run_limit.bind(-1))
	shift_button = tactical_button("守備:通常",Vector2(1,0),Rect2(-172,594,156,60),cycle_shift)
	position_buttons.append(tactical_button("位置:一塁",Vector2(0,0),Rect2(16,594,148,48),cycle_fielder))
	for i in range(4):
		var directions: Array[Vector2] = [Vector2(-2,0),Vector2(2,0),Vector2(0,-2),Vector2(0,2)]
		position_buttons.append(tactical_button(["←","→","前","後"][i],Vector2(0,0),Rect2(16+(i%2)*76,650+floori(float(i)/2)*52,72,48),nudge_fielder.bind(directions[i])))
	position_buttons.append(tactical_button("配置リセット",Vector2(0,0),Rect2(16,754,148,48),clear_fielder_offsets))
	for b in position_buttons:
		b.hide()
	throw_button = tactical_button("送球:自動",Vector2(1,0),Rect2(-172,660,156,60),cycle_throw)
	tag_button = tactical_button("タッチアップ:自動",Vector2(side,1),Rect2(x,-340,227,50),cycle_tag)
	return_button = tactical_button("帰塁",Vector2(side,1),Rect2(x,-340,227,50),return_runner)
	pickoff_button = tactical_button("一塁牽制",Vector2(1,0),Rect2(-172,726,156,60),attempt_pickoff)
	intentional_walk_button = tactical_button("申告敬遠",Vector2(1,0),Rect2(-172,792,156,60),intentional_walk)
	replay_speed_button = tactical_button("再生 0.72×",Vector2(1,0),Rect2(-204,355,188,60),cycle_replay_speed)
	runner_map = RunnerMap.new()
	BroadcastStyle.place(runner_map,hud_root,Vector2(0.5,1),Rect2(-85,-375,170,170))
	runner_map.hide()
	runner_map.runner_command.connect(command_map_runner)
	runner_map.defense_command.connect(command_map_defense)
	block_controls.append(runner_map)
	group_advance = tactical_button("選択進塁",Vector2(0.5,1),Rect2(-85,-432,82,48),command_selected_runners.bind(true))
	group_return = tactical_button("選択帰塁",Vector2(0.5,1),Rect2(3,-432,82,48),command_selected_runners.bind(false))
	group_advance.hide()
	group_return.hide()
	runner_map.selection_changed.connect(refresh_tactics)
	# Web diamond orientation: first right, second top, third left, home bottom.
	var diamond: Array[Vector2] = [Vector2(-70,-110),Vector2(-132,-172),Vector2(-194,-110),Vector2(-132,-48)]
	for i in range(4):
		var base_button := tactical_button(Tactics.BASE_NAMES[i],Vector2(1,1),Rect2(diamond[i]+Vector2(-12,-190),Vector2(60,60)),select_throw_base.bind(i))
		base_button.toggle_mode = true
		base_button.hide()
		defense_base_buttons.append(base_button)
	for b in [run_mode_button,steal_button,advance_button,hold_button,shift_button,throw_button,tag_button,return_button,pickoff_button,replay_speed_button]:
		b.hide()

func tactical_button(value: String,anchor: Vector2,bounds: Rect2,action: Callable) -> Button:
	var b := small_button(value,int(bounds.size.y),20)
	BroadcastStyle.place(b,hud_root,anchor,bounds)
	b.pressed.connect(action)
	block_controls.append(b)
	return b

func swing_style_changed() -> void:
	refresh_tactics()
	if normal_match_hud and batting() and field_aim_allowed():
		# The aim guide must reflect the selected style in this input event,
		# not after the next physics frame or the next delivery.
		update_overlay(false)

func tactics_idle() -> bool:
	return idle_for_action() and not paused_play and not replay.active and not half_wait and not detail_open() and (not normal_match_hud or not save_failed)

func cycle_run_mode() -> void:
	if not tactics_idle() or not batting():
		return
	manual_run = not manual_run
	if normal_match_hud:
		control_options["manual_running"] = manual_run
		ControlSettings.save(control_options)
	refresh_tactics()

func cycle_steal() -> void:
	if not tactics_idle() or not batting():
		return
	var choices: Array[int] = [-1]
	for origin in [0,1]:
		if state.can_steal(origin):
			choices.append(origin)
	steal_origin = choices[(choices.find(steal_origin)+1)%choices.size()]
	refresh_tactics()

func cycle_fielder() -> void:
	if not tactics_idle() or batting() or auto_defense:
		return
	selected_fielder = selected_fielder%7+1
	refresh_tactics()

func nudge_fielder(delta: Vector2) -> void:
	if not tactics_idle() or batting() or auto_defense:
		return
	if field.adjust_fielder(selected_fielder,delta):
		fielder_offsets[selected_fielder] = Vector2(fielder_offsets.get(selected_fielder,Vector2.ZERO))+delta
		fielders[selected_fielder].position = stadium.map_point(field.positions[selected_fielder])
	refresh_tactics()

func clear_fielder_offsets() -> void:
	if not tactics_idle() or batting() or auto_defense:
		return
	fielder_offsets.clear()
	reset_field()
	ball.position = (pitcher as Athlete).release_point()
	refresh_tactics()

func normal_shift_ids() -> Array[int]:
	var available := Tactics.available_alignments(state.bases,state.outs)
	return [2,1,available.back()]

func refresh_normal_shifts(show_buttons: bool) -> void:
	var ids := normal_shift_ids()
	for i in range(normal_shift_buttons.size()):
		var button := normal_shift_buttons[i]
		button.visible = show_buttons
		button.disabled = not show_buttons or not tactics_idle() or gesture.pointer!=FieldGesture.NONE or aim_pad.input_active()
		button.text = "ゲッツー" if ids[i]==4 else Tactics.ALIGNMENTS[ids[i]]
		button.set_pressed_no_signal(defense_shift==ids[i])

func select_normal_shift(index: int) -> void:
	if not normal_match_hud or index<0 or index>=normal_shift_buttons.size():
		return
	if not tactics_idle() or batting() or auto_defense or normal_details_open() or gesture.pointer!=FieldGesture.NONE or aim_pad.input_active():
		refresh_normal_shifts(false if batting() or auto_defense or normal_details_open() else tactics_idle())
		return
	var ids := normal_shift_ids()
	defense_shift = 0 if defense_shift==ids[index] else ids[index]
	fielder_offsets.clear()
	reset_field()
	ball.position = (pitcher as Athlete).release_point()
	refresh_tactics()

func cycle_shift() -> void:
	if not tactics_idle() or batting() or auto_defense:
		return
	var choices := Tactics.available_alignments(state.bases,state.outs)
	defense_shift = choices[(choices.find(defense_shift)+1)%choices.size()]
	fielder_offsets.clear()
	reset_field()
	ball.position = (pitcher as Athlete).release_point()
	refresh_tactics()

func command_map_defense(bag: int) -> void:
	if not normal_match_hud or not bag in runner_map.defense_bases:
		return
	select_throw_base(bag-1)

func select_throw_base(choice: int) -> void:
	if choice<0 or choice>=4:
		return
	if loose_recovery_event=="STRIKE" and not batting() and choice==0:
		loose_throw_pressed = true
		return
	if not active_play or batting() or paused_play or replay.active or half_wait or state.finished or auto_defense or detail_open():
		return
	if normal_match_hud and (not abs_call.is_empty() or not state.pending_base_review.is_empty() or not field.outcome.is_empty()):
		return
	var accepted := false
	if field.possession:
		accepted = field.queue_relay(choice)
	elif field.set_throw_choice(choice):
		throw_choice = choice
		accepted = true
	if normal_match_hud and accepted:
		vibrate_feedback(12)
	refresh_tactics()

func cycle_throw() -> void:
	if batting() or paused_play or replay.active or half_wait or state.finished or auto_defense or (field.possession and not tactics_idle()):
		return
	var choices: Array[int] = [-1,0]
	for destination in range(1,4):
		if Tactics.forced(state.bases,destination):
			choices.append(destination)
	var choice := choices[(choices.find(throw_choice)+1)%choices.size()]
	if field.set_throw_choice(choice):
		throw_choice = choice
	elif tactics_idle():
		# Previous play can still be marked done; next delivery uses this setting.
		throw_choice = choice
	refresh_tactics()

func normal_runner_commands_allowed() -> bool:
	return batting() and active_play and not paused_play and not replay.active and not detail_open() and not half_wait and not state.finished and field.manual_running and not field.tag_attempt and field.outcome.is_empty() and abs_call.is_empty() and state.pending_base_review.is_empty()

func command_selected_runners(advance: bool) -> void:
	if not batting() or not active_play or paused_play or replay.active or detail_open() or field.tag_attempt:
		return
	if normal_match_hud and not normal_runner_commands_allowed():
		return
	var selected: Array[int] = []
	for slot in runner_map.selected_slots:
		if not normal_match_hud or field.source_slot_live_or_false(slot):
			selected.append(slot)
	var changed := field.command_group(selected,advance)
	if normal_match_hud and changed>0:
		vibrate_feedback(12)
	refresh_tactics()

func command_map_runner(slot: int,destination: int) -> void:
	if not batting() or not active_play or paused_play or replay.active or detail_open() or field.tag_attempt:
		return
	if normal_match_hud and (not normal_runner_commands_allowed() or not field.source_slot_live_or_false(slot)):
		return
	if slot==0:
		command_map_batter(destination)
	else:
		var accepted := field.command_existing_runner(slot,destination)
		if normal_match_hud and accepted:
			vibrate_feedback(12)
	refresh_tactics()

func command_map_batter(destination: int) -> void:
	if not batting() or not active_play or paused_play or replay.active or detail_open() or field.tag_attempt:
		return
	if normal_match_hud and (not normal_runner_commands_allowed() or not field.source_slot_live_or_false(0)):
		return
	var accepted := false
	if destination<float(field.runner_progress):
		if destination==floori(field.runner_progress):
			accepted = field.request_return()
	else:
		accepted = field.set_run_limit(destination)
	if normal_match_hud and accepted:
		vibrate_feedback(12)
	refresh_tactics()

func change_run_limit(delta: int) -> void:
	if not batting() or not active_play or paused_play or replay.active:
		return
	if normal_match_hud and not normal_batter_runner_available():
		return
	var accepted := field.set_run_limit(field.run_limit+delta)
	if normal_match_hud and accepted:
		vibrate_feedback(12)
	refresh_tactics()

func cycle_tag() -> void:
	if not batting() or not tactics_idle() or state.bases[2]<0 or state.outs>=2:
		return
	tag_mode = (tag_mode+1)%3
	refresh_tactics()

func normal_batter_runner_available() -> bool:
	return normal_runner_commands_allowed() and field.source_slot_live_or_false(0)

func return_runner() -> void:
	if batting() and active_play and not paused_play and not replay.active:
		if normal_match_hud and not normal_batter_runner_available():
			return
		var accepted := field.request_return()
		if normal_match_hud and accepted:
			vibrate_feedback(12)
		refresh_tactics()

func attempt_pickoff() -> void:
	if batting() or not tactics_idle() or auto_defense or not state.can_pickoff():
		return
	cancel_inputs()
	var before := state.snapshot()
	var old_half := state.half
	var runner := state.batter_profile(state.half,state.bases[0])
	var control := float(state.pitcher_profile(user_side,state.pitcher_slots[user_side]).get("control",65))
	var result := Tactics.pickoff_result(control,Rosters.run_speed(runner),rng.randf(),state.bases[1]<0)
	if not state.commit_pickoff(result):
		return
	if not commit_session_state():
		state.restore(before)
		status.text = "牽制を保存できませんでした"
		refresh()
		return
	# This is a between-pitch action, not a fake pitch or a stale replay.
	replay.frames.clear()
	replay.recording = false
	replay_button.disabled = true
	sim.phase = "idle"
	idle_clock = 0.0
	if old_half!=state.half and not state.finished:
		half_wait = true
		defense_shift = 0
		throw_choice = -1
		set_auto_defense(false)
	reset_field()
	ball.position = (pitcher as Athlete).release_point()
	view_prepared = true
	status.text = VisualTheme.event_text(state.last_event)
	flash(status.text,result=="PICKOFF_OUT")
	audio.cue("tactical")
	refresh()

func cycle_replay_speed() -> void:
	if not replay.active:
		return
	replay.speed = 1.0 if is_equal_approx(replay.speed,0.72) else (0.5 if is_equal_approx(replay.speed,1.0) else 0.72)
	status.text = "リプレイ  /  %.2f×" % replay.speed
	refresh_tactics()

func refresh_tactics() -> void:
	if is_instance_valid(bunt_button):
		bunt_button.text = "バント（2S）" if state.strikes==2 else "バント"
		bunt_button.tooltip_text = "2ストライクからのファウルバントは三振" if state.strikes==2 else "バントを選択して打撃"
	if is_instance_valid(intentional_walk_button):
		intentional_walk_button.visible = not batting() and not auto_defense and not state.finished
		intentional_walk_button.disabled = not tactics_idle()
	if not is_instance_valid(bunt_button):
		return
	var open := not paused_play and not replay.active and not half_wait and not state.finished and not detail_open()
	var attack := batting()
	var idle := tactics_idle()
	bunt_button.visible = open and attack and not active_play
	bunt_button.disabled = not open or active_play
	if bunt_button.button_pressed and attack:
		swing_button.text = "バント"
	run_mode_button.visible = open and attack and not active_play and not pad_open
	run_mode_button.disabled = not idle
	run_mode_button.text = "走塁:手動" if manual_run else "走塁:自動"
	steal_button.visible = open and attack and not active_play and not pad_open and (state.can_steal(0) or state.can_steal(1) or steal_origin>=0)
	steal_button.disabled = not idle
	steal_button.text = "盗塁なし" if steal_origin<0 else ("二盗予約" if steal_origin==0 else "三盗予約")
	runner_map.visible = open and active_play and (attack or (normal_match_hud and not auto_defense))
	runner_map.set_interactive(runner_map.visible and attack and field.manual_running and not field.tag_attempt and (not normal_match_hud or normal_runner_commands_allowed()))
	group_advance.visible = runner_map.interactive and (not normal_match_hud or not runner_map.selected_slots.is_empty())
	group_return.visible = group_advance.visible
	group_advance.disabled = runner_map.selected_slots.is_empty()
	group_return.disabled = runner_map.selected_slots.is_empty()
	advance_button.visible = open and attack and active_play and field.manual_running
	hold_button.visible = advance_button.visible
	advance_button.disabled = field.tag_attempt or field.run_limit>=4
	hold_button.disabled = field.tag_attempt or field.run_limit<=1 or float(field.run_limit-1)+0.001<field.runner_progress
	advance_button.text = "進塁 → "+Tactics.BASE_NAMES[field.run_limit] if field.run_limit<4 else "本塁まで"
	hold_button.text = "止まる:"+Tactics.BASE_NAMES[field.run_limit-1]
	shift_button.visible = open and not attack and not active_play
	shift_button.disabled = not idle or auto_defense
	shift_button.text = Tactics.ALIGNMENTS[defense_shift]
	for b in position_buttons:
		b.visible = shift_button.visible and not auto_defense
		b.disabled = not idle
	if not position_buttons.is_empty():
		position_buttons[0].text = "位置:"+FIELDER_NAMES[selected_fielder]
	for i in range(defense_base_buttons.size()):
		var b := defense_base_buttons[i]
		b.visible = open and not attack and active_play and not auto_defense
		b.disabled = not field.can_queue_relay(i) if field.possession else not field.valid_throw_destination(i)
		b.set_pressed_no_signal(field.queued_throw==i if field.possession else throw_choice==i)
	throw_button.visible = open and not attack and not active_play
	throw_button.disabled = auto_defense or (field.possession and not idle)
	throw_button.text = "送球:自動" if throw_choice<0 else "送球:"+Tactics.BASE_NAMES[throw_choice]
	tag_button.visible = open and attack and not active_play and not pad_open and state.bases[2]>=0 and state.outs<2
	tag_button.disabled = not idle
	tag_button.text = ["タッチアップ:自動","タッチアップ:積極","タッチアップ:停止"][tag_mode]
	return_button.visible = advance_button.visible and not field.tag_attempt
	return_button.disabled = not field.can_return()
	if normal_match_hud and not normal_batter_runner_available():
		advance_button.disabled = true
		hold_button.disabled = true
		return_button.disabled = true
	pickoff_button.visible = open and not attack and not active_play and state.bases[0]>=0
	pickoff_button.disabled = not idle or auto_defense or not state.can_pickoff()
	replay_speed_button.visible = replay.active
	replay_speed_button.text = "再生 %.2f×" % replay.speed
	if is_instance_valid(bench_button):
		bench_button.visible = not state.finished and not replay.active and not active_play and not detail_open()
		bench_button.disabled = pending or pitch_pending or paused_play or detail_open() or (normal_match_hud and (save_failed or normal_review_open()))
	if field.tag_attempt:
		advance_button.hide()
		hold_button.hide()
		return_button.hide()
	apply_normal_hud()

func toggle_pad(value: bool) -> void:
	super.toggle_pad(value)
	refresh_tactics()

func visual_bunt() -> bool:
	return (bunt_attempt and swing_left>0.0) or (batting() and is_instance_valid(bunt_button) and bunt_button.button_pressed and not active_play and (pending or sim.phase=="pitch" or view_prepared))

func field_actor(index: int) -> Athlete:
	return catcher if index==FieldPlay.CATCHER else fielders[index] as Athlete

func contact_has_source_landing() -> bool:
	return field.contact_read_initialized and not field.source_starts.is_empty()

func reset_field() -> void:
	if normal_match_hud and is_instance_valid(runner_map):
		runner_map.clear_play()
	field.reset()
	source_sound_cursor = 0
	field.source_live_rules = true
	active_batter = state.batter_profile(state.half,state.lineup[state.half])
	active_pitcher = state.pitcher_profile(1-state.half,state.pitcher_slots[1-state.half])
	var defense: Array[Dictionary] = []
	if state.roster_mode:
		defense = Rosters.defense_order(state.clubs[1-state.half],state.batting_order[1-state.half])
	var field_profiles: Array[Dictionary] = [Rosters.pitcher_fielding_profile(active_pitcher,state.condition_seed_for(1-state.half))]
	for i in range(1,8):
		field_profiles.append(Rosters.fielder_condition_profile(Rosters.defense_at(defense[i],["C","1B","3B","2B","SS","RF","CF","LF"][i]),state.condition_seed_for(1-state.half)) if state.roster_mode else {})
	# Append the same catcher who is already used in the pitching/replay scene.
	field_profiles.append(Rosters.fielder_condition_profile(Rosters.defense_at(defense[0],"C"),state.condition_seed_for(1-state.half)) if state.roster_mode else {})
	field.configure(Rosters.run_speed(active_batter),field_profiles)
	field.source_field_skill = Intelligence.web_cpu_skill(state.difficulty,int(state.cpu_adjustments["field"])) if batting() or normal_fast_forward else 0.0
	field.source_run_skill = NAN if batting() and not normal_fast_forward else Intelligence.web_cpu_skill(state.difficulty,int(state.cpu_adjustments["run"]))
	field.source_run_advanced = (not batting() or normal_fast_forward) and state.difficulty==4
	field.source_run_risk = float([0.23,0.08,-0.12][clampi(state.gameplay_tier(),0,2)])
	field.field_seed = int(state.match_id.hash())+state.pitches*65537
	sim.configure_park(stadium.park_data,stadium.effective_weather==2)
	var speeds: Array[float] = []
	for i in range(3):
		speeds.append(Rosters.run_speed(state.batter_profile(state.half,maxi(0,state.bases[i]))))
	if throw_choice>0 and state.bases[throw_choice-1]<0:
		throw_choice = -1
	if not defense_shift in Tactics.available_alignments(state.bases,state.outs):
		defense_shift = 0
	field.position_limit = func(candidate: Vector3) -> bool: return stadium.accepts_fielder_position(candidate)
	var alignment := Intelligence.alignment(state.bases,state.outs,state.inning,state.scheduled_innings,state.scores[1-state.half]-state.scores[state.half],Rosters.power_scale(active_batter),Intelligence.legacy_tier(state.difficulty)) if batting() or normal_fast_forward else defense_shift
	field.configure_tactics(alignment,state.bases,speeds,batting() and manual_run and not normal_fast_forward,-1 if batting() or auto_defense or normal_fast_forward else throw_choice,state.outs,tag_mode if batting() and not normal_fast_forward else 0)
	field.cpu_tactics_level = Intelligence.legacy_tier(state.difficulty) if batting() or normal_fast_forward else 0
	field.cpu_runner_level = 0 if batting() and not normal_fast_forward else Intelligence.legacy_tier(state.difficulty)
	if not batting() and not auto_defense and not normal_fast_forward:
		for index in fielder_offsets.keys():
			field.adjust_fielder(int(index),fielder_offsets[index])
	for i in range(fielders.size()):
		fielders[i].position = stadium.map_point(field.positions[i])+Vector3.UP*(.16 if i==0 else 0.0)
		fielders[i].rotation = Vector3(0, PI, 0)
		(fielders[i] as Athlete).pose("ready", 0.0)
		(fielders[i] as Athlete).set_kit(Clubs.kit(state.clubs[1-state.half],state.half == 0))
	for i in range(1,fielders.size()):
		if state.roster_mode:
			(fielders[i] as Athlete).set_player_identity(int(defense[i]["no"]))
			(fielders[i] as Athlete).set_motion_profile(defense[i])
		else:
			(fielders[i] as Athlete).set_player_identity(i+2)
			(fielders[i] as Athlete).set_motion_profile({"no":i+2})
	catcher.position = stadium.map_point(field.positions[FieldPlay.CATCHER])
	catcher.rotation.y = 0.0
	catcher.pose("catch",0.0)
	catcher.set_player_identity(int(defense[0]["no"]) if state.roster_mode else 2)
	catcher.set_motion_profile(defense[0] if state.roster_mode else {"no":2})
	(pitcher as Athlete).set_player_identity(int(active_pitcher["no"]),str(active_pitcher["hand"]),int(active_pitcher["no"])%3 if state.roster_mode else 0)
	current_repertoire = Rosters.pitches(active_pitcher)
	pitch_grid.set_repertoire(current_repertoire,active_pitcher["hand"] == "L")
	if not selected_pitch() in current_repertoire:
		for i in range(kind.item_count):
			if kind.get_item_metadata(i) == current_repertoire[0]:
				kind.select(i)
				break
	(batter_model as Athlete).set_kit(Clubs.kit(state.clubs[state.half],state.half == 1))
	(batter_model as Athlete).set_player_identity(int(active_batter["no"]),str(active_batter["hand"]))
	(pitcher as Athlete).set_motion_profile(active_pitcher if state.roster_mode else {})
	(batter_model as Athlete).set_motion_profile(active_batter if state.roster_mode else {})
	(pitcher as Athlete).from_set = state.bases.any(func(value): return value>=0)
	(runner_model as Athlete).set_player_identity(int(active_batter["no"]))
	(runner_model as Athlete).set_motion_profile(active_batter)
	catcher.set_kit(Clubs.kit(state.clubs[1-state.half],state.half == 0))
	stadium.set_crowd_colors(Clubs.kit(state.clubs[1],true)["cap"],Clubs.kit(state.clubs[0],false)["cap"])
	var appearance := int(graphics_options.get("mascot",0))
	if derived_session:
		for i in range(fielders.size()):
			var profile: Dictionary = active_pitcher if i==0 else defense[i]
			(fielders[i] as Athlete).set_mascot(Clubs.mascot_for(state.clubs[1-state.half],profile))
		catcher.set_mascot(Clubs.mascot_for(state.clubs[1-state.half],defense[0]))
		for actor in [batter_model,runner_model]:
			(actor as Athlete).set_mascot(Clubs.mascot_for(state.clubs[state.half],active_batter))
	elif appearance>0:
		for actor in fielders:
			(actor as Athlete).set_mascot(GraphicsSettings.mascot_kind(appearance,(actor as Athlete).player_no))
		for actor in [batter_model,catcher,runner_model]:
			(actor as Athlete).set_mascot(GraphicsSettings.mascot_kind(appearance,(actor as Athlete).player_no))
	(runner_model as Athlete).set_kit(Clubs.kit(state.clubs[state.half],state.half == 1))
	runner_model.visible = false
	base_snapshot = state.bases.duplicate()
	for i in range(3):
		(base_models[i] as Athlete).set_kit(Clubs.kit(state.clubs[state.half],state.half == 1))
		base_models[i].position = BASE_POS[i + 1]
		base_models[i].visible = state.bases[i] != -1
		if state.bases[i] != -1:
			(base_models[i] as Athlete).set_player_identity(int(state.batter_profile(state.half,state.bases[i])["no"]))
			(base_models[i] as Athlete).set_motion_profile(state.batter_profile(state.half,state.bases[i]))
			if derived_session:
				(base_models[i] as Athlete).set_mascot(Clubs.mascot_for(state.clubs[state.half],state.batter_profile(state.half,state.bases[i])))
		(base_models[i] as Athlete).pose("ready", 0.0)
	reset_camera()
	frame_batter()
	(pitcher as Athlete).pose("ready",0.0)
	if not batting():
		# Same unobstructed catcher-side camera for both phases.
		catcher.hide()
		aim_pad.set_pitching(false)
	aim_pad.set_observed(Vector2.ZERO, false)

func recolor(model: Node3D, color: Color) -> void:
	var actor := model as Athlete
	if actor != null:
		actor.set_uniform(color)

func cpu_substitution() -> void:
	if not state.roster_mode or Intelligence.legacy_tier(state.difficulty)<3 or state.balls!=0 or state.strikes!=0 or state.inning<maxi(2,state.scheduled_innings-2):
		return
	var side := 1-user_side
	var lead := state.scores[side]-state.scores[1-side]
	var candidates: Array[int] = state.bench_candidates(side)
	if candidates.size()<=1:
		return
	var best_gain := 12.0 if state.difficulty==3 else 8.0
	var best_slot := -1
	var best_id := -1
	var best_kind := ""
	for slot in range(9):
		var kind := "DEF" if batting() and lead>0 else ("PH" if not batting() and lead<=1 and slot==state.lineup[side] else ("PR" if not batting() and absi(lead)<=1 and slot in state.bases else ""))
		if kind.is_empty() or not state.can_substitute(side,slot,kind):
			continue
		var old := state.batter_profile(side,slot)
		for id in candidates:
			var incoming := Rosters.player(state.clubs[side],id)
			var gain := Intelligence.substitution_gain(old,incoming,kind)
			if gain>best_gain:
				best_gain = gain
				best_slot = slot
				best_id = id
				best_kind = kind
	if best_slot>=0:
		var before := state.snapshot()
		if state.substitute(side,best_slot,best_id,best_kind) and not commit_session_state():
			state.restore(before)

func start() -> void:
	if normal_match_hud and (paused_play or replay.active or detail_open() or normal_details_open() or not abs_call.is_empty() or not state.pending_base_review.is_empty()):
		return
	if loose_recovery_event=="STRIKE" and not batting():
		loose_throw_pressed = true
		return
	if normal_match_hud and not loose_recovery_event.is_empty():
		return
	if paused_play or replay.active or detail_open() or state.finished or pending or active_play or pitch_pending or sim.phase == "pitch" or result_wait_left>0.0:
		return
	if normal_match_hud and save_failed:
		retry_normal_save()
		return
	result_wait_left = 0.0
	if half_wait:
		half_wait = false
		reset_field()
		view_prepared = true
		status.text = "プレイボール"
		idle_clock = 0.0
		if normal_match_hud:
			present_ready_instruction()
		refresh()
		return
	stop_cinematic()
	stadium.clear_celebration_fx()
	idle_clock = 0.0
	view_prepared = false
	# CPU uses the same bullpen limits as the player; substitutions are
	# made only between plate appearances, before a new delivery.
	var defense_side := 1-state.half
	if batting() or normal_fast_forward:
		web_cpu_relief(defense_side)
	cpu_substitution()
	reset_field()
	if web_cpu_wants_ibb() and commit_intentional_walk():
		return
	did_swing = false
	contact_pose_advanced = false
	contact_fx_age = 1.0
	bunt_attempt = false
	if not batting() or normal_fast_forward or not state.can_steal(steal_origin):
		steal_origin = -1
	if not batting() or normal_fast_forward:
		for origin in [1,0]:
			if not state.can_steal(origin):
				continue
			var runner := state.batter_profile(state.half,state.bases[origin])
			var catch_arm := 65.0
			if state.roster_mode:
				catch_arm = float(Rosters.defense_at(Rosters.defense_order(state.clubs[1-state.half],state.batting_order[1-state.half])[0],"C").get("arm",65))
			var chance := Tactics.steal_probability(Rosters.run_speed(runner),catch_arm,0.48,origin)
			if Intelligence.should_steal(chance,state.outs,state.scores[state.half]-state.scores[1-state.half],state.inning,state.scheduled_innings,Intelligence.legacy_tier(state.difficulty),rng.randf()):
				steal_origin = origin
				break
	hit_direction = 0.0
	pending = true
	elapsed = 0.0
	sim.phase = "idle"
	sim.position = (pitcher as Athlete).release_point()
	ball.position = render_ball_position()
	feedback.text = " "
	swing_left = 0.0
	begin_recording()
	pitch_pending = true
	cpu_decided = false
	cpu_will_swing = false
	cpu_will_bunt = false
	cpu_bunt_result = ""
	cpu_manager_power_mul = 1.0
	# Capture the pitching target at the start of the delivery.
	batter_aim = aim
	status.text = "打撃準備" if normal_match_hud and batting() else "投球準備"
	if normal_manual_pitch():
		# One confirmation only after the common delivery has actually begun.
		vibrate_feedback(18)
	var pa_key := "%d:%d:%d:%d" % [state.inning,state.half,state.lineup[state.half],state.batter_id(state.half,state.lineup[state.half])]
	if announced_pa!=pa_key and state.balls==0 and state.strikes==0:
		announced_pa = pa_key
		if normal_match_hud and not normal_fast_forward:
			audio.announce("now-batting")
			var source_id := str(active_batter.get("source_id",active_batter.get("id","")))
			if not source_id.is_empty():
				audio.announce("player-"+source_id,false,web_club_id(state.half))
		var batter_number := state.lineup[state.half]+1
		highlight.present("INTRO","%d番  %s" % [batter_number,active_batter["name"]],"#%d   %s打  /  %s" % [active_batter["no"],"左" if active_batter["hand"]=="L" else "右",str(active_batter.get("trait","標準"))],BroadcastStyle.LIGHT,0.72)
	else:
		highlight.dismiss()
	refresh()
	if normal_manual_pitch():
		update_overlay(false)


# Source-level CPU plan reads only completed pitches, not current user input.
func web_club_id(side: int) -> String:
	var id := state.clubs[side]
	if Clubs.valid(id):
		return str(Rosters.Database.DATA[id]["id"])
	return str(Clubs.imported_club(id).get("id",""))

func web_pitch_log_row(row: Dictionary) -> Dictionary:
	var point := BallSim.logical_pitch_point(Vector2(float(row.get("x",0)),float(row.get("y",BallSim.ZONE_CENTER_Y))))
	var event := str(row.get("event",""))
	var result := event.to_lower()
	if event in ["BALL","WALK"]:
		result = "ball"
	elif event in ["STRIKE","STRIKEOUT"]:
		result = "miss" if bool(row.get("swing",false)) else "strike"
	return {"id":str(row.get("kind","")).to_lower(),"x":float(row.get("target_x",point.x)),"y":float(row.get("target_y",point.y)),"result":result}

func web_pitch_fatigue(side: int) -> float:
	var arm := state.pitcher_profile(side,state.pitcher_slots[side])
	var workload := Intelligence.web_pitch_workload(state.pitch_log,1-side,state.pitcher_id(side,state.pitcher_slots[side]),state.pitcher_pitches[side])
	return Intelligence.web_pitch_fatigue(workload,float(arm.get("stamina",65)),side==user_side,state.carried_fatigue(side))

func web_cpu_plan() -> Dictionary:
	var side := state.half
	var arm_id := state.pitcher_id(1-side,state.pitcher_slots[1-side])
	var batter_id := state.batter_id(side,state.lineup[side])
	var recent: Array = []
	var plate: Array = []
	var scout: Array = []
	var at_start := state.balls==0 and state.strikes==0
	var advanced := (batting() or normal_fast_forward) and state.difficulty==4
	for i in range(state.pitch_log.size()-1,-1,-1):
		var row: Dictionary = state.pitch_log[i]
		if int(row.get("side",-1))!=side:
			at_start = true
			continue
		var row_batter := int(row.get("batter_id",row.get("batter",-1)))
		var row_arm := int(row.get("pitcher_id",row.get("pitcher",-1)))
		var mapped := web_pitch_log_row(row)
		if i>=state.pitch_log.size()-20 and row_arm==arm_id and recent.size()<3:
			recent.push_front(mapped)
		if not at_start:
			if row_batter!=batter_id or int(row.get("inning",-1))!=state.inning or not str(row.get("event","")) in ["BALL","STRIKE","FOUL"]:
				at_start = true
			elif plate.size()<4:
				plate.push_front(mapped)
		if advanced and row_batter==batter_id and scout.size()<24:
			scout.push_front(mapped)
		if at_start and (recent.size()>=3 or i<state.pitch_log.size()-20) and (not advanced or scout.size()>=24):
			break
	var kinds: Array[String] = []
	var usage := {}
	# Preserve the source repertoire order where present, without enabling
	# pitches that are not registered in this save-compatible native roster.
	var source_order: Array = active_pitcher.get("source_pitches",active_pitcher.get("all_pitches",current_repertoire))
	for raw_id in source_order:
		var id := str(raw_id).to_upper()
		if id in current_repertoire and not id.to_lower() in kinds:
			kinds.append(id.to_lower())
	for id in current_repertoire:
		if not id.to_lower() in kinds:
			kinds.append(id.to_lower())
		var spec := Rosters.pitch_spec(active_pitcher,id)
		if spec.get("usage") is float or spec.get("usage") is int:
			usage[id.to_lower()] = spec["usage"]
	var hand := str(active_batter.get("hand","R"))
	if hand=="S":
		hand = "R" if str(active_pitcher.get("hand","R"))=="L" else "L"
	var plan := Intelligence.web_cpu_pitch_plan(rng.randf,{
		"balls":state.balls,"strikes":state.strikes,"inning":state.inning,"total":state.scheduled_innings,
		"lead":state.scores[side]-state.scores[1-side],"bases":state.bases,
		"batter":Intelligence.web_cpu_profile(active_batter),"hand":hand,
		"control":float(active_pitcher.get("control",65)),"condition":Rosters.condition_for(active_pitcher,state.condition_seed_for(1-side)),
		"fatigue":web_pitch_fatigue(1-side),"skill":Intelligence.web_cpu_skill(state.difficulty,int(state.cpu_adjustments["pitch"])) if batting() or normal_fast_forward else 0.0,
		"advanced":advanced,"kinds":kinds,"usage":usage,"plate":plate,"recent":recent,"scout":scout
	})
	var logical: Vector2 = plan["target"]
	plan["target"] = Vector2(logical.x*BallSim.ZONE_HALF_WIDTH,BallSim.ZONE_CENTER_Y-logical.y*BallSim.ZONE_HALF_HEIGHT)
	return plan

func web_cpu_relief(side: int) -> void:
	if not state.can_relieve(side):
		return
	var slot := state.pitcher_slots[side]
	var current := state.pitcher_profile(side,slot)
	var manager := Intelligence.web_manager_for(web_club_id(side))
	if state.difficulty==4:
		manager["hook"] = float(manager["hook"])*0.88
	var has_closer := false
	for candidate in state.relief_candidates(side):
		if str(state.pitcher_profile(side,candidate).get("role","SP"))=="CP":
			has_closer = true
	var record := state.player_stats(side,state.pitcher_id(side,slot),true)
	var decision := Intelligence.web_relief_decision(manager,{
		"role":str(current.get("role","SP")),"pitches":state.pitcher_pitches[side],"runs":int(record["r"]),
		"stamina":float(current.get("stamina",65)),"inning":state.inning,"total":state.scheduled_innings,
		"lead":state.scores[side]-state.scores[1-side],"has_closer":has_closer
	})
	if not bool(decision["change"]):
		return
	# Preserve the existing three registered pitcher slots and all used IDs.
	var best_slot := slot+1
	var best_rank := -INF
	for candidate in state.relief_candidates(side):
		var profile := state.pitcher_profile(side,candidate)
		var role := str(profile.get("role","SP"))
		var rank := float(profile.get("movement",65))+float(profile.get("control",65))+(45.0 if role==str(decision["prefer"]) else 0.0)-(65.0 if bool(decision["protect_closer"]) and role=="CP" else 0.0)-(25.0 if role=="SP" else 0.0)
		if rank>best_rank:
			best_rank = rank
			best_slot = candidate
	state.relieve(side,best_slot)

func web_cpu_wants_ibb() -> bool:
	if state.balls!=0 or state.strikes!=0 or state.outs>=3 or not (batting() or auto_defense or normal_fast_forward):
		return false
	var side := state.half
	var next := state.batter_profile(side,(state.lineup[side]+1)%9)
	var power := float(active_batter.get("power",65))
	var contact := float(active_batter.get("contact",65))
	var manager := Intelligence.web_manager_for(web_club_id(1-side))
	var tactics := Intelligence.web_manager_tactics(manager,{
		"balls":state.balls,"strikes":state.strikes,"outs":state.outs,"inning":state.inning,"total":state.scheduled_innings,
		"lead":state.scores[side]-state.scores[1-side],"bases":state.bases,"power":power,"contact":contact,
		"threat":power+contact,"next_threat":float(next.get("power",65))+float(next.get("contact",65))
	})
	var chance := float(tactics["ibb"])
	return chance>0.0 and rng.randf()<chance

func release_pitch() -> void:
	pending = false
	var pitch_type: String
	var target: Vector2
	var tired := web_pitch_fatigue(1-state.half)
	if batting() or auto_defense or normal_fast_forward:
		var plan := web_cpu_plan()
		pitch_type = str(plan["kind"])
		target = plan["target"]
	else:
		pitch_type = selected_pitch()
		var spread := Intelligence.control_spread(tired)*Rosters.control_scale(Rosters.pitcher_condition_profile(active_pitcher,state.condition_seed_for(1-state.half)))
		target = batter_aim + Vector2(rng.randfn(0, spread), rng.randfn(0, spread))
	if not pitch_type in current_repertoire:
		pitch_type = current_repertoire[0]
	var base_ms: float = [1150.0,900.0,760.0][state.gameplay_tier()]
	if not batting():
		var cost := float(Intelligence.WEB_PITCH_COSTS.get(pitch_type.to_lower(),1.65))
		tired = clampf(tired+cost*0.90/maxf(1.0,float(active_pitcher.get("stamina",65))),0.0,1.0)
	var delivery := BallSim.WebPitch.delivery_spec(active_pitcher,pitch_type.to_lower(),tired,rng.randf(),base_ms)
	begin_delivery(pitch_type,target,1.0,0.0,1.0,active_pitcher["hand"]=="L",base_ms,delivery)
	# Web creates the CPU batting plan with the pitch, before the first flight frame.
	if not batting() or normal_fast_forward:
		cpu_bat()
	var projection := sim.projected_plate()
	planned_plate = Vector2(projection.x, projection.y)
	status.text = "投球  /  %s" % str(PITCH_NAMES.get(pitch_type,pitch_type)) if not batting() else ("到達予測を狙おう  /  %d%%" % roundi(batting_rate()*100.0) if batting_rate()<0.99 else "ボールを見極めよう")
	refresh()

func swing() -> void:
	if loose_recovery_event=="STRIKE" and batting():
		loose_run_pressed = true
		return
	if normal_fast_forward or paused_play or replay.active or detail_open() or not batting() or sim.phase != "pitch" or not pitch_pending:
		return
	attempt_swing(aim, power.button_pressed)

func effective_batter() -> Dictionary:
	return matchup_batter_profile(active_batter,active_pitcher,sim.pitch_name)

# Read-only: use the current roster, including when the next batter has
# already advanced in the score state but models have not reset.
func matchup_batter_profile(batter: Dictionary,arm: Dictionary,pitch_type: String) -> Dictionary:
	var condition := Rosters.condition_for(batter,state.condition_seed_for(state.half))
	var adaptation := Rosters.adaptation_bonus(state.pitch_log,state.half,state.batter_id(state.half,state.lineup[state.half]),pitch_type,not batting() or normal_fast_forward)
	# The source applies the same no-evidence platoon formula to ordinary
	# players. Keep the legacy saved profile/API neutral, but not live contact.
	if not batter.has("membership_key"):
		var effective := batter.duplicate(true)
		var hand := str(batter.get("hand","R"))
		var platoon := 3 if hand=="S" or hand!=str(arm.get("hand","R")) else -4
		effective["contact"] = clampf(float(batter.get("contact",65))+float(platoon)+condition*3.0+adaptation,10.0,99.0)
		effective["power"] = clampf(float(batter.get("power",65))+floorf(float(platoon)/2.0+0.5)+condition*3.0,10.0,99.0)
		return effective
	return Rosters.matchup_profile(batter,arm,state.inning,state.bases[1]>=0 or state.bases[2]>=0,condition,adaptation)

func attempt_swing(target: Vector2, strong: bool, force_bunt: bool = false) -> void:
	if sim.phase != "pitch":
		return
	if normal_match_hud and did_swing:
		return
	if normal_match_hud and batting():
		cancel_inputs()
	did_swing = true
	contact_pose_advanced = false
	contact_fx_age = 1.0
	cancel_steal()
	bunt_attempt = force_bunt or (batting() and not normal_fast_forward and bunt_button.button_pressed)
	swing_left = SWING_DURATION
	(batter_model as Athlete).pose("bunt" if bunt_attempt else "swing",0.36)
	var timing_limit := batting_timing_limit() if batting() and not normal_fast_forward else 1.05
	var effective := effective_batter()
	var risp := state.bases[1]>=0 or state.bases[2]>=0
	var clutch_cursor := Rosters.clutch_aim_scale(effective,risp)>1.0
	var cpu_skill := NAN if batting() and not normal_fast_forward else Intelligence.web_cpu_skill(state.difficulty,int(state.cpu_adjustments["bat"]))
	var career_form := str(active_batter.get("careerForm",""))
	var hit := sim.web_bunt(rng.randf_range(-0.3,0.3)) if bunt_attempt else sim.swing(
		target,strong,Rosters.contact_scale(effective),Rosters.power_scale(effective),timing_limit,
		str(active_batter["hand"])=="L",float(effective.get("power",65)),not batting() or normal_fast_forward,0.0,0.0,
		effective.has("membership_key") and str(effective.get("trait",""))=="長距離砲",
		Rosters.clutch_contact(effective,risp),state.gameplay_tier(),float(effective.get("contact",65)),clutch_cursor,cpu_skill,career_form)
	if batting():
		swing_feedback(hit)
	if hit:
		if field.source_live_rules:
			field.start_source_contact(sim)
		hit_direction = rad_to_deg(atan2(-sim.velocity.x, sim.velocity.z))
		(batter_model as Athlete).face("happy")
		active_play = true
		audio.cue("bunt" if bunt_attempt else "hit")
		runner_model.visible = false
		if normal_match_hud:
			present_normal_contact()
		else:
			flash("BUNT" if bunt_attempt else ("NICE CONTACT" if sim.exit_kmh>=140.0 else "CONTACT"),true)
			status.text = "%.1f km/h  •  %.1f deg" % [sim.exit_kmh, sim.launch_angle]
		if batting():
			vibrate_feedback(35)
		refresh()
	else:
		audio.cue("miss")
		(batter_model as Athlete).face("surprise")
		# Web miss phase keeps the pitch moving and commits only after 330 ms.
		miss_elapsed = 0.0
		miss_mitt_played = sim.crossed_plate
		if miss_mitt_played:
			audio.cue("mitt")
		sim.phase = "miss"
		if normal_match_hud and batting():
			status.text = "空振り"
			feedback.text = normal_miss_feedback()
			last_feedback = feedback.text
		refresh()

func cpu_recent_pitches(target: Vector2) -> Dictionary:
	var repeat := 0
	var location_repeat := 0
	var seen := 0
	var batter_id := state.batter_id(state.half,state.lineup[state.half])
	for i in range(state.pitch_log.size()-1,-1,-1):
		var row: Dictionary = state.pitch_log[i]
		if int(row.get("side",-1))!=state.half or int(row.get("batter_id",-1))!=batter_id or int(row.get("inning",-1))!=state.inning:
			break
		# The previous terminal pitch belongs to the preceding plate appearance.
		if not str(row.get("event","")) in ["BALL","STRIKE","FOUL"]:
			break
		var previous_target := Vector2.ZERO
		if row.has("target_x") and row.has("target_y"):
			previous_target = Vector2(float(row["target_x"]),float(row["target_y"]))
		else:
			previous_target = BallSim.logical_pitch_point(Vector2(float(row.get("x",0.0)),float(row.get("y",BallSim.ZONE_CENTER_Y))))
		if str(row.get("kind","")).to_lower()==sim.pitch_id:
			repeat += 1
		if previous_target.distance_to(target)<0.4:
			location_repeat += 1
		seen += 1
		if seen>=4:
			break
	return {"repeat":repeat,"location_repeat":location_repeat}

func cpu_bat() -> void:
	if (batting() and not normal_fast_forward) or sim.phase != "pitch":
		return
	if not cpu_decided:
		cpu_decided = true
		var target := BallSim.logical_pitch_point(sim.pitch_target)
		var effective := effective_batter()
		var discipline := Intelligence.web_cpu_discipline(Intelligence.web_cpu_profile(active_batter))
		var history := cpu_recent_pitches(target)
		var repeat := int(history["repeat"])
		var location_repeat := int(history["location_repeat"])
		var edge := maxf(absf(target.x),absf(target.y))
		var break_amount := sim.pitch_bend.length()
		var skill := Intelligence.web_cpu_skill(state.difficulty,int(state.cpu_adjustments["bat"]))
		var is_strike := absf(target.x)<=1.06 and absf(target.y)<=1.06
		var odds := Intelligence.web_cpu_swing_odds({
			"balls":state.balls,"strikes":state.strikes,"edge":edge,"is_strike":is_strike,
			"walk":float(discipline["walk"]),"contact":float(effective.get("contact",65)),
			"repeat":repeat,"location_repeat":location_repeat,"break_amount":break_amount,"skill":skill
		})
		cpu_will_swing = rng.randf()<odds
		var manager := Intelligence.web_manager_for(web_club_id(state.half))
		cpu_manager_power_mul = float(manager.get("power_mul",1.0))
		var tactics := Intelligence.web_manager_tactics(manager,{
			"balls":state.balls,"strikes":state.strikes,"outs":state.outs,"outs_needed":3,
			"inning":state.inning,"total":state.scheduled_innings,
			"lead":state.scores[state.half]-state.scores[1-state.half],"bases":state.bases,
			"run":float(effective.get("run",65)),"contact":float(effective.get("contact",65)),
			"power":float(effective.get("power",65))
		})
		cpu_will_bunt = edge<1.18 and rng.randf()<float(tactics["bunt"])
		if cpu_will_bunt:
			cpu_will_swing = false
		var contact := float(effective.get("contact",65))
		var k_rate := float(discipline["strikeout"])
		var error := Intelligence.web_cpu_aim_error(contact,k_rate,break_amount,sim.pitch_kmh,repeat,location_repeat,skill)
		var aim_logical := target+Vector2(rng.randf_range(-error,error),rng.randf_range(-error,error))-Vector2(sim.pitch_bend.x*0.16,sim.pitch_bend.y*0.12)
		cpu_aim = Vector2(aim_logical.x*BallSim.ZONE_HALF_WIDTH,BallSim.ZONE_CENTER_Y-aim_logical.y*BallSim.ZONE_HALF_HEIGHT)
		cpu_swing_progress = Intelligence.web_cpu_time(rng,k_rate,break_amount,sim.pitch_kmh,repeat,skill)
	if cpu_will_bunt and sim.pitch_progress()+0.00000001>=cpu_swing_progress:
		cpu_will_bunt = false
		cpu_bunt_result = Intelligence.web_bunt_result(rng)
		attempt_swing(cpu_aim,false,true)
	elif cpu_will_swing and sim.pitch_progress()+0.00000001>=cpu_swing_progress:
		cpu_will_swing = false
		var effective := effective_batter()
		var target := BallSim.logical_pitch_point(sim.pitch_target)
		var edge := maxf(absf(target.x),absf(target.y))
		var trailing := state.scores[state.half]<state.scores[1-state.half]
		var power_chance := clampf((0.50 if float(effective.get("power",65))>80.0 else 0.27)*cpu_manager_power_mul+(0.10 if state.balls>=2 and state.strikes==0 else 0.0)-(0.16 if state.strikes==2 else 0.0)-(0.09 if edge>0.85 else 0.0)+(0.06 if trailing and state.inning>=maxi(3,state.scheduled_innings-1) else 0.0),0.04,0.8)
		var protect := state.difficulty==4 and state.strikes==2
		cpu_power = not protect and rng.randf()<power_chance
		attempt_swing(cpu_aim,cpu_power)

func step_cpu_pitch(delta: float) -> void:
	# Split at the scheduled source-clock boundary instead of sampling a z
	# threshold after a whole frame. Do not integrate a new batted ball here.
	cpu_bat()
	if sim.phase!="pitch":
		return
	if (cpu_will_swing or cpu_will_bunt) and cpu_swing_progress<1.24:
		var until := maxf(0.0,sim.pitch_duration*cpu_swing_progress-sim.flight_time)
		if until<=delta:
			if until>0.0:
				sim.step(until)
			cpu_bat()
			if sim.phase=="pitch" and delta>until:
				sim.step(delta-until)
			return
	sim.step(delta)
	cpu_bat()

func cancel_steal() -> void:
	if steal_origin>=0 and steal_origin<base_models.size():
		base_models[steal_origin].position = BASE_POS[steal_origin+1]
		(base_models[steal_origin] as Athlete).pose("ready",0.0)
	steal_origin = -1

func show_steal_lead() -> void:
	if steal_origin<0 or not state.can_steal(steal_origin):
		return
	var progress := clampf((elapsed-0.40)*0.25,0.0,0.10) if pending else clampf(0.10+sim.flight_time*0.26,0.10,0.26)
	var model := base_models[steal_origin] as Athlete
	var start_pos := BASE_POS[steal_origin+1]
	var end_pos := BASE_POS[steal_origin+2]
	model.position = start_pos.lerp(end_pos,progress)
	var heading := end_pos-start_pos
	model.rotation.y = atan2(heading.x,heading.z)
	model.pose("run",visual_clock)

func resolve_steal(pitch_event: String, half_before: int) -> String:
	var origin := steal_origin
	# A walk, strikeout, foul or ball in play is outside this first steal model.
	if origin<0 or not pitch_event in ["BALL","STRIKE"] or half_before!=state.half or not state.can_steal(origin):
		cancel_steal()
		return ""
	var profile := state.batter_profile(state.half,state.bases[origin])
	var catcher_profile: Dictionary = Rosters.defense_at(Rosters.defense_order(state.clubs[1-state.half],state.batting_order[1-state.half])[0],"C") if state.roster_mode else {}
	var chance := Tactics.steal_probability(Rosters.run_speed(profile),float(catcher_profile.get("arm",65)),sim.flight_time,origin)
	var roll := steal_review_roll if steal_review_roll>=0.0 else rng.randf()
	steal_review_roll = -1.0
	var truth := roll<chance
	var call_roll := steal_call_roll if steal_call_roll>=0.0 else rng.randf()
	var cpu_roll := steal_cpu_roll if steal_cpu_roll>=0.0 else rng.randf()
	var success := ABSReview.base_call(truth,absf(roll-chance),call_roll)
	# Close steal decisions are reviewed before changing the base state.
	var disadvantaged := 1-state.half if success else state.half
	if disadvantaged!=user_side and state.base_challenges_left[disadvantaged]>0 and absf(roll-chance)<0.06 and cpu_roll<0.65:
		success = state.resolve_base_review(disadvantaged,success,truth,origin+2)
	if disadvantaged==user_side and state.base_challenges_left[user_side]>0 and absf(roll-chance)<0.06:
		var safe_candidate := MatchState.new()
		var out_candidate := MatchState.new()
		var boundary := state.snapshot()
		boundary["pending_review"] = {}
		if safe_candidate.restore(boundary) and out_candidate.restore(boundary) and safe_candidate.commit_steal(origin,true) and out_candidate.commit_steal(origin,false):
			if state.prepare_base_review(user_side,origin+2,success,truth,safe_candidate.snapshot(),out_candidate.snapshot()):
				steal_origin = -1
				return "リクエスト判定保留"
	if not state.commit_steal(origin,success):
		cancel_steal()
		return ""
	var model := base_models[origin] as Athlete
	model.position = BASE_POS[origin+2]
	model.visible = success
	model.pose("ready",0.0)
	steal_origin = -1
	return "盗塁成功" if success else "盗塁失敗"

func defense_error_player(side: int) -> int:
	var actor := field.throwing_error_actor if field.throwing_error_actor>=0 else field.error_actor
	if actor<0:
		return -1
	if actor==0:
		return state.last_pitcher_id
	if actor==FieldPlay.CATCHER:
		return defense_catcher_player(side)
	if state.roster_mode:
		var order := Rosters.defense_order(state.clubs[1-side],state.batting_order[1-side])
		return Rosters.profile_id(state.clubs[1-side],order[actor]) if actor<order.size() else -1
	return actor+1

func defense_catcher_player(side: int) -> int:
	if state.roster_mode:
		var order := Rosters.defense_order(state.clubs[1-side],state.batting_order[1-side])
		return Rosters.profile_id(state.clubs[1-side],order[0])
	return 1

var loose_recovery_event := ""
var loose_recovery_kind := ""
var loose_recovery_elapsed := 0.0
var loose_recovery_target := Vector3.ZERO
var loose_catcher_start := Vector3.ZERO
var loose_throw_clock := 0.0
var loose_throw_duration := 0.0
var loose_throw_origin := Vector3.ZERO
var loose_uncaught_safe := false
var loose_run_pressed := false
var loose_throw_pressed := false
var loose_runner_distance := 0.0
var loose_recovery_manual := false

func detect_loose_pitch(event: String) -> String:
	if not event in ["BALL","STRIKE"] or not sim.crossed_plate:
		return ""
	if event=="STRIKE" and not state.can_uncaught_third_strike():
		return ""
	if event=="BALL" and state.bases==[-1,-1,-1]:
		return ""
	var skill := 65.0
	if state.roster_mode:
		var defense := Rosters.defense_order(state.clubs[1-state.half],state.batting_order[1-state.half])
		skill = float(Rosters.defense_at(defense[0],"C").get("field",65))
	return field.loose_pitch_kind(sim.last_plate,skill)

func begin_loose_recovery(event: String,kind: String) -> void:
	if normal_match_hud:
		cancel_inputs()
	loose_recovery_event = event
	loose_recovery_kind = kind
	loose_recovery_elapsed = 0.0
	loose_throw_clock = 0.0
	loose_throw_duration = 0.0
	loose_uncaught_safe = false
	loose_run_pressed = false
	loose_throw_pressed = false
	loose_runner_distance = 0.0
	loose_recovery_manual = event=="STRIKE" and not normal_fast_forward and (manual_run if batting() else not auto_defense)
	if loose_recovery_manual:
		if batting():
			swing_button.show()
			swing_button.disabled = false
			swing_button.text = "一塁へ走る"
		else:
			pitch_button.show()
			pitch_button.disabled = false
			pitch_button.text = "一塁送球"
	loose_catcher_start = catcher.position
	loose_recovery_target = Vector3(clampf(sim.last_plate.x*3.0,-5.0,5.0),0,-5.5 if kind=="wild_pitch" else -3.0)
	catcher.show()
	ball.position = loose_recovery_target+Vector3.UP*0.04
	status.text = "暴投 / 回収中" if kind=="wild_pitch" else "捕逸 / 回収中"
	if normal_match_hud:
		refresh()

func tick_loose_recovery(dt: float) -> void:
	loose_recovery_elapsed += dt
	if loose_recovery_event=="STRIKE" and (not loose_recovery_manual or not batting() or loose_run_pressed):
		loose_runner_distance = minf(27.44,loose_runner_distance+Rosters.run_speed(active_batter)*dt)
		runner_model.show()
		runner_model.position = stadium.map_point(field.FIRST*loose_runner_distance/27.44)
		(runner_model as Athlete).pose("run",loose_recovery_elapsed)
	if loose_throw_duration<=0.0:
		catcher.position = catcher.position.move_toward(loose_recovery_target,5.4*dt)
		catcher.pose("run",loose_recovery_elapsed)
		ball.position = loose_recovery_target+Vector3.UP*0.04
		if catcher.position.distance_to(loose_recovery_target)>0.4:
			return
		if loose_recovery_event=="STRIKE":
			if loose_recovery_manual and not batting() and not loose_throw_pressed and loose_recovery_elapsed<6.0:
				catcher.pose("catch",1.0)
				return
			loose_throw_origin = catcher.position+Vector3.UP
			loose_throw_duration = 0.23+loose_throw_origin.distance_to(stadium.map_point(field.FIRST))/27.0
			return
	else:
		loose_throw_clock += dt
		ball.position = loose_throw_origin.lerp(stadium.map_point(field.FIRST)+Vector3.UP,clampf(loose_throw_clock/loose_throw_duration,0.0,1.0))
		if loose_throw_clock<loose_throw_duration:
			return
		loose_uncaught_safe = loose_runner_distance>=27.44-0.01
	var event := loose_recovery_event
	loose_recovery_event = ""
	catcher.position = loose_catcher_start
	catcher.pose("catch",0.0)
	finish_pitch(event)
	loose_recovery_kind = ""

func finish_pitch(event: String) -> void:
	if not pitch_pending:
		return
	remember_pitch()
	var live_result := active_play
	pitch_pending = false
	active_play = false
	pending = false
	sim.phase = "done"
	cancel_inputs()
	idle_clock = 0.0
	var half_before := state.half
	var inning_before := state.inning
	var balls_before := state.balls
	var strikes_before := state.strikes
	var outs_before := state.outs
	var resolved := event
	var advance_mask := 0
	var cpu_bunt := bunt_attempt and (not batting() or normal_fast_forward) and not cpu_bunt_result.is_empty()
	if bunt_attempt:
		if event=="FOUL" and state.strikes==2:
			resolved = "STRIKE"
		elif cpu_bunt and event!="FOUL":
			match cpu_bunt_result:
				"sacrifice":
					var occupied_mask := 0
					for i in range(3):
						if state.bases[i]>=0:
							occupied_mask |= 1<<i
					if state.outs<2 and occupied_mask>0:
						resolved = "SAC"
						advance_mask = occupied_mask
					else:
						resolved = "OUT"
				"buntout":
					resolved = "OUT"
				"buntsingle":
					resolved = "SINGLE"
		elif event=="OUT" and state.outs<2 and not field.source_auto_throw and not field.mixed_relay and field.tag_mask==0 and field.relay_force_mask==0 and field.possession and field.selected_throw<=0 and field.safe_bases==1:
			advance_mask = field.sacrifice_mask()
			if advance_mask>0:
				resolved = "SAC"
	var loose_kind := loose_recovery_kind if not loose_recovery_kind.is_empty() else detect_loose_pitch(resolved)
	var error_bases := clampi(field.safe_bases,1,3) if resolved=="ERROR" else 1
	var destinations: Array[int] = []
	if (field.manual_running or field.source_auto_throw) and not cpu_bunt and resolved in ["SINGLE","DOUBLE","TRIPLE","ERROR"]:
		destinations = field.completed_runner_destinations(int({"SINGLE":1,"DOUBLE":2,"TRIPLE":3,"ERROR":error_bases}[resolved]))
	elif (not batting() or normal_fast_forward) and Intelligence.legacy_tier(state.difficulty)>=3 and resolved in ["SINGLE","DOUBLE","TRIPLE"]:
		var speeds: Array[float] = []
		for slot in state.bases:
			speeds.append(Rosters.run_speed(state.batter_profile(state.half,maxi(0,slot))))
		destinations = Intelligence.runner_destinations(state.bases,speeds,int({"SINGLE":1,"DOUBLE":2,"TRIPLE":3}[resolved]),field.arrival,state.outs,Intelligence.legacy_tier(state.difficulty))
		for i in range(3):
			if state.bases[i]>=0 and field.base_targets[i]==i+1:
				destinations[i] = i+1
	if not destinations.is_empty() and not state.valid_runner_destinations(destinations,int({"SINGLE":1,"DOUBLE":2,"TRIPLE":3,"ERROR":error_bases}.get(resolved,1))):
		destinations.clear()
	var applied := false
	if not loose_kind.is_empty():
		applied = state.apply_uncaught_third_strike(loose_uncaught_safe,loose_kind) if resolved=="STRIKE" else state.apply_loose_ball(loose_kind)
	elif field.source_auto_throw and not field.out_timeline.is_empty() and not cpu_bunt:
		applied = state.apply_live_outs(field.out_timeline,field.source_live_destinations(),field.live_home_times(),resolved)
	elif field.mixed_relay and not cpu_bunt:
		applied = state.apply_live_outs(field.out_timeline,field.live_out_destinations(),field.live_home_times())
	else:
		applied = state.apply(resolved,field.extra_advance,field.selected_throw,advance_mask,destinations,field.tag_out_slot,field.runs_before_tag() if field.tag_out_slot>=0 else 0,field.relay_force_mask,field.relay_first_out,field.tag_mask,error_bases)
	if not applied:
		return
	var location := Vector2(sim.last_plate.x, sim.last_plate.y) if sim.crossed_plate else planned_plate
	var target_logical := BallSim.logical_pitch_point(sim.pitch_target)
	state.record_pitch({
		"target_x":target_logical.x,"target_y":target_logical.y,
		"defense_play":{"throws":field.throw_history.filter(func(bag): return bag>=0),"force_mask":field.relay_force_mask,"tag_slot":field.tag_out_slot,"tag_mask":field.tag_mask,"batter_out":field.relay_first_out,"runs":state.last_scored,"outs_timeline":field.out_timeline.duplicate(true),"misfield":field.error_actor,"recovery":field.recovery_actor,"overthrow":field.throwing_error_actor,"loose_pitch":loose_kind,"uncaught_safe":loose_uncaught_safe if resolved=="STRIKE" and not loose_kind.is_empty() else false,"error_player":defense_error_player(half_before) if resolved=="ERROR" else -1,"error_pitcher":(field.throwing_error_actor if field.throwing_error_actor>=0 else field.error_actor)==0,"catcher_player":defense_catcher_player(half_before) if loose_kind=="passed_ball" else -1},
		"inning": inning_before, "balls": balls_before, "strikes": strikes_before, "outs": outs_before,
		"kind": sim.pitch_name, "kmh": sim.pitch_kmh, "x": location.x, "y": location.y,
		"projected": not sim.crossed_plate, "swing": did_swing, "exit": sim.exit_kmh,
		"angle": sim.launch_angle, "direction": hit_direction, "distance": sim.distance
	})
	if event in ["BALL","STRIKE"] and sim.crossed_plate:
		feedback.text = "%s  %.0f km/h" % [str(PITCH_NAMES.get(sim.pitch_name,sim.pitch_name)),sim.pitch_kmh] if sim.miss_reason.is_empty() else feedback.text
	var pitch_event := state.last_event
	if normal_match_hud and not normal_fast_forward:
		audio.normal_event(pitch_event,web_club_id(half_before),half_before!=user_side)
	# Web v323 result phase: 850ms foul, 620ms live-ball outcome, 720ms pitch call.
	result_wait_left = 0.85 if pitch_event=="FOUL" else (0.62 if live_result else 0.72)
	cpu_bunt_result = ""
	cpu_will_bunt = false
	var steal_result := ""
	if not loose_kind.is_empty():
		cancel_steal()
	else:
		steal_result = resolve_steal(pitch_event,half_before)
	steal_review_roll = -1.0
	state.pending_review.clear()
	steal_call_roll = -1.0
	steal_cpu_roll = -1.0
	save_failed = not commit_session_state()
	if not state.pending_base_review.is_empty():
		present_base_review()
		return
	status.text = VisualTheme.event_text(pitch_event)
	# Keep actual contact measurements through the result lock, not the next
	# pitch's nominal values. Neither result timing nor scoring is changed.
	if normal_match_hud and (live_result or event=="FOUL") and sim.exit_kmh>0.0:
		feedback.text = normal_contact_result_feedback(half_before==user_side)
		# Only show the measured home-run distance after the result is decided.
		if pitch_event=="HR" and sim.distance>0.0:
			feedback.text = "%.1fm / " % sim.distance+normal_contact_metrics()
	var call_text := VisualTheme.event_text(pitch_event)
	if not state.finished and state.inning>=state.scheduled_innings and state.half==1 and state.outs==2:
		highlight.present("LAST","LAST OUT","最終回  /  2アウト",BroadcastStyle.LIGHT,0.8)
	if not loose_kind.is_empty():
		call_text = "暴投" if loose_kind=="wild_pitch" else "捕逸"
		if resolved=="STRIKE":
			call_text += " / 振り逃げ成功" if loose_uncaught_safe else " / 三振アウト"
		status.text += " / "+call_text
	if not steal_result.is_empty():
		status.text += " / "+steal_result
		call_text = steal_result
	if pitch_event == "HR":
		call_text = "%dラン ホームラン  %.1f m" % [maxi(1,state.last_scored),sim.distance] if state.last_scored>1 else "ホームラン  %.1f m" % sim.distance
		if field.inside_park:
			call_text = "ランニングホームラン"
	if state.last_event in ["HR","DOUBLE","TRIPLE","SINGLE"]:
		(batter_model as Athlete).face("happy")
		(pitcher as Athlete).face("surprise")
	elif state.last_event == "STRIKEOUT":
		(batter_model as Athlete).face("surprise")
		(pitcher as Athlete).face("happy")
	flash(call_text,pitch_event in ["HR","DOUBLE","TRIPLE","SINGLE","SAC","SF","DOUBLE_PLAY"] or steal_result=="盗塁成功")
	if field.catch_actor>=0 and field.catch_actor<field.positions.size() and field.catch_action in ["jump","dive","wall","robbery","stop"]:
		present_result_motion(field_actor(field.catch_actor),"field_"+field.catch_action)
	if pitch_event=="STRIKEOUT":
		(batter_model as Athlete).face("sad")
		present_result_motion(pitcher as Athlete,"celebrate")
		highlight.present("K","STRIKEOUT",str(active_pitcher["name"]),BroadcastStyle.LIGHT,1.0)
		audio.cue("strikeout")
	elif pitch_event in ["SAC","FORCE_OUT","FC_SAFE","DOUBLE_PLAY","SF","TAG_DOUBLE"] or not steal_result.is_empty():
		audio.cue("tactical")
	if bunt_attempt and pitch_event not in ["BALL","STRIKE","FOUL"]:
		contact_button.set_pressed_no_signal(true)
		bunt_button.set_pressed_no_signal(false)
		power.button_pressed = false
	if pitch_event=="HR":
		audio.cue("home_run")
		stadium.celebrate(1.0)
		stadium.home_run_fx()
		begin_cinematic(Vector3(12,8,-12),Vector3(0,1,12),1.1)
		present_result_motion(batter_model as Athlete,"celebrate")
		highlight.present("HR","HOME RUN  /  %d点" % maxi(1,state.last_scored),"%.1f m  /  打球 %.0f km/h" % [sim.distance,sim.exit_kmh],BroadcastStyle.YELLOW,1.5)
	elif state.last_scored>0:
		audio.cue("cheer")
		stadium.celebrate(0.6)
	if state.last_scored > 0:
		status.text += "   +%d 得点" % state.last_scored
		if batting():
			vibrate_feedback(55)
	if save_failed:
		status.text += "  /  保存エラー"
	if not state.finished and half_before != state.half:
		previous_pitch_valid = false
		half_wait = true
		defense_shift = 0
		throw_choice = -1
		tag_mode = 0
		steal_origin = -1
		set_auto_defense(false)
		status.text += "  /  攻守交代"
	refresh()
	if state.finished:
		show_final()
		if half_before==1 and state.last_scored>0 and state.scores[1]>state.scores[0]:
			break_title.text = "サヨナラ  /  "+final_title()
			stadium.celebrate(1.0)

func called_pitch() -> String:
	return ABSReview.truth(sim.last_plate,sim.crossed_plate)

func build_abs_panel() -> void:
	abs_panel = PanelContainer.new()
	BroadcastStyle.place(abs_panel,hud_root,Vector2(0.5,0.5),Rect2(-225,-220,450,440))
	var content := VBoxContainer.new()
	content.add_theme_constant_override("separation",12)
	abs_panel.add_child(content)
	abs_label = Label.new()
	abs_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	abs_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	abs_label.add_theme_font_size_override("font_size",25)
	content.add_child(abs_label)
	abs_zone = ABSZone.new()
	abs_zone.custom_minimum_size = Vector2(0,175)
	content.add_child(abs_zone)
	abs_challenge_button = small_button("ABS チャレンジ",55,24)
	content.add_child(abs_challenge_button)
	abs_challenge_button.pressed.connect(request_abs_challenge)
	abs_accept_button = small_button("判定を受け入れる",55,24)
	content.add_child(abs_accept_button)
	abs_accept_button.pressed.connect(accept_abs_call)
	abs_panel.hide()

func offer_abs_call(call: String) -> bool:
	if not sim.crossed_plate or did_swing:
		return false
	abs_truth = call
	var human := ABSReview.umpire(sim.last_plate,true,state.pitches+1,state.umpire_profile)
	abs_call = human
	steal_review_roll = rng.randf()
	steal_call_roll = rng.randf()
	steal_cpu_roll = rng.randf()
	state.pending_review = {"pitch":state.pitches+1,"call":human,"truth":call,"reviewed":false,"kind":sim.pitch_name,"x":sim.last_plate.x,"y":sim.last_plate.y,"kmh":sim.pitch_kmh,"flight":sim.flight_time,"roll":steal_review_roll,"call_roll":steal_call_roll,"cpu_roll":steal_cpu_roll,"steal":steal_origin}
	commit_session_state()
	abs_clock = 0.0
	abs_review_result = false
	var cpu_side := 1-user_side
	if ABSReview.eligible(cpu_side,state.half,human) and ABSReview.cpu_challenges(sim.last_plate,human,call,state.pitches+1,Intelligence.legacy_tier(state.difficulty),state.challenges_left[cpu_side],state.balls,state.strikes):
		show_abs_review(cpu_side)
		return true
	if state.challenges_left[user_side]<=0 or not ABSReview.eligible(user_side,state.half,human) or auto_defense or normal_fast_forward:
		abs_call = ""
		resolve_reviewed_pitch(human)
		return true
	cancel_inputs()
	abs_label.text = "球審：%s\n%s / 残り %d回" % [ABSReview.UMPIRES[state.umpire_profile],VisualTheme.event_text(human),state.challenges_left[user_side]]
	abs_zone.present(sim.last_plate,false,false)
	abs_challenge_button.show()
	abs_accept_button.show()
	abs_panel.show()
	return true

func show_abs_review(side: int) -> void:
	if abs_call.is_empty() or abs_review_result:
		return
	var original := abs_call
	var corrected := state.resolve_abs_review(side,original,abs_truth)
	if corrected.is_empty():
		return
	abs_review_result = true
	abs_label.text = "%s ABS / %s → %s\n%s / 残り %d回" % ["YOU" if side==user_side else "CPU",VisualTheme.event_text(original),VisualTheme.event_text(corrected),"判定変更" if corrected!=original else "判定維持",state.challenges_left[side]]
	abs_zone.present(sim.last_plate,true,corrected=="STRIKE")
	begin_review_clip()
	if review_clip==null:
		begin_cinematic(Vector3(3.5,2.1,-3.5),sim.last_plate,1.2)
	abs_call = corrected
	state.pending_review["call"] = corrected
	state.pending_review["reviewed"] = true
	commit_session_state()
	abs_challenge_button.hide()
	abs_accept_button.text = "試合再開"
	abs_panel.show()
	abs_clock = 0.0

func restore_pending_review() -> void:
	var row: Dictionary = state.pending_review
	abs_call = str(row["call"])
	abs_truth = str(row["truth"])
	abs_review_result = bool(row["reviewed"])
	abs_clock = 0.0
	sim.last_plate = Vector3(float(row["x"]),float(row["y"]),0)
	sim.crossed_plate = true
	sim.pitch_name = str(row["kind"])
	sim.pitch_kmh = float(row["kmh"])
	sim.flight_time = float(row["flight"])
	sim.phase = "done"
	pitch_pending = true
	did_swing = false
	steal_origin = int(row.get("steal",-1))
	steal_review_roll = float(row["roll"])
	steal_call_roll = float(row.get("call_roll",0.5))
	steal_cpu_roll = float(row.get("cpu_roll",0.5))
	abs_label.text = "判定再開：%s / 残り%d回" % [VisualTheme.event_text(abs_call),state.challenges_left[user_side]]
	abs_zone.present(sim.last_plate,abs_review_result,abs_call=="STRIKE")
	abs_challenge_button.visible = not abs_review_result and ABSReview.eligible(user_side,state.half,abs_call)
	abs_accept_button.text = "試合再開" if abs_review_result else "判定を受け入れる"
	abs_panel.show()

func present_base_review() -> void:
	base_review_save_blocked = false
	if normal_match_hud:
		cancel_inputs()
		refresh()
	var row: Dictionary = state.pending_base_review
	base_review_clock = 0.0
	var bag := clampi(int(row["bag"]),1,3)
	var focus: Vector3 = BASE_POS[bag]
	begin_review_clip()
	if review_clip==null:
		begin_cinematic(focus+Vector3(5,4,-5),focus,1.5)
	abs_zone.hide()
	abs_label.text = "%d塁 / %s\nリクエスト残り%d回" % [int(row["bag"]),"セーフ" if row["call"] else "アウト",state.base_challenges_left[user_side]]
	abs_challenge_button.text = "リクエスト"
	abs_challenge_button.show()
	abs_accept_button.text = "判定を受け入れる"
	abs_panel.show()

func complete_base_review(requested: bool) -> void:
	if state.pending_base_review.is_empty():
		return
	var row := state.pending_base_review.duplicate(true)
	var before := state.snapshot()
	if not state.commit_base_review(requested):
		return
	if not commit_session_state():
		state.restore(before)
		status.text = "保存エラー / 判定再試行"
		if normal_match_hud:
			# Do not retry a failed disk write every physics frame or silently
			# accept a different call. Leave both explicit decision buttons.
			base_review_save_blocked = true
			abs_label.text = "保存できませんでした / 判定未確定\n空き容量を確認し、判定ボタンで再試行"
		return
	base_review_save_blocked = false
	stop_review_clip()
	stop_cinematic()
	abs_panel.hide()
	abs_zone.show()
	abs_challenge_button.text = "ABS チャレンジ"
	pitch_pending = false
	active_play = false
	pending = false
	sim.phase = "done"
	reset_field()
	half_wait = not state.finished and int(before["half"])!=state.half
	status.text = ("判定変更" if row["call"]!=row["truth"] else "判定維持") if requested else "判定確定"
	refresh()
	if state.finished:
		show_final()

func request_abs_challenge() -> void:
	if not state.pending_base_review.is_empty():
		complete_base_review(true)
		return
	show_abs_review(user_side)

func resolve_reviewed_pitch(resolved: String) -> void:
	var loose := detect_loose_pitch(resolved)
	if not loose.is_empty():
		begin_loose_recovery(resolved,loose)
	else:
		finish_pitch(resolved)

func accept_abs_call() -> void:
	if not state.pending_base_review.is_empty():
		complete_base_review(false)
		return
	if abs_call.is_empty():
		return
	stop_review_clip()
	stop_cinematic()
	var resolved := abs_call
	abs_call = ""
	abs_panel.hide()
	abs_accept_button.text = "判定を受け入れる"
	resolve_reviewed_pitch(resolved)

func show_final() -> void:
	if normal_match_hud and not final_audio_played:
		final_audio_played = true
		if not normal_fast_forward:
			audio.normal_final(state.scores[user_side]>state.scores[1-user_side])
	status.text = final_title()
	if state.scores[0]!=state.scores[1]:
		(batter_model as Athlete).face("happy" if state.scores[state.half]>state.scores[1-state.half] else "sad")
		(pitcher as Athlete).face("happy" if state.scores[1-state.half]>state.scores[state.half] else "sad")
	role_label.modulate = VisualTheme.PALE
	role_label.text = "HITS %d–%d  /  ERR %d–%d" % [state.hits[0],state.hits[1],state.errors[0],state.errors[1]]
	pitch_button.hide()
	swing_button.hide()
	pitch_button.disabled = true
	swing_button.disabled = true
	update_break_board()

func final_title() -> String:
	if state.scores[0]==state.scores[1]:
		return "試合終了  /  引き分け"
	return "試合終了  /  "+("勝利！" if state.scores[user_side]>state.scores[1-user_side] else "敗戦")

func retry_normal_save() -> void:
	if not normal_match_hud or not (save_failed or archive_save_failed) or pending or pitch_pending or active_play or paused_play or replay.active or detail_open() or not abs_call.is_empty() or not state.pending_base_review.is_empty() or (result_wait_left>0.0 and not state.finished):
		return
	save_failed = not commit_session_state()
	idle_clock = 0.0
	refresh()
	if not half_wait and not state.finished:
		present_ready_instruction()

func on_board_action() -> void:
	if normal_match_hud and (save_failed or archive_save_failed):
		retry_normal_save()
		return
	if state.finished:
		open_result()
	elif half_wait:
		start()

func update_break_board() -> void:
	break_panel.visible = (half_wait or state.finished) and not replay.active and not detail_open()
	if break_panel.visible and is_instance_valid(highlight):
		highlight.dismiss()
	atbat_chart.visible = not break_panel.visible and not replay.active and not state.finished and not active_play
	if not break_panel.visible:
		return
	inning_board.update_state(state)
	if state.finished:
		break_title.text = final_title()
		break_next.text = "%s   %d  —  %d   %s\n安打 %d - %d   失策 %d - %d" % [Clubs.display_row(state.clubs[0])[1],state.scores[0],state.scores[1],Clubs.display_row(state.clubs[1])[1],state.hits[0],state.hits[1],state.errors[0],state.errors[1]]
		break_action.text = "詳細リザルト"
		if normal_match_hud:
			if save_failed:
				break_next.text += "\n試合保存に失敗しました。再試行してください。"
			elif archive_save_failed:
				break_next.text += "\n試合は保存済み / 履歴保存を再試行してください。"
			else:
				break_next.text += "\n試合結果・履歴 保存済み"
	else:
		if normal_match_hud:
			var ended_inning := state.inning if state.half==1 else maxi(1,state.inning-1)
			break_title.text = "%d回%s 終了 / 攻守交代" % [ended_inning,"表" if state.half==1 else "裏"]
		else:
			break_title.text = "INNING BREAK  /  攻守交代"
		var next_batter := state.batter_profile(state.half,state.lineup[state.half])
		break_next.text = "次は %d回%s  /  %s\n%d番  %s" % [state.inning,"表" if state.half==0 else "裏","攻撃" if batting() else "守備",state.lineup[state.half]+1,next_batter["name"]]
		if normal_match_hud:
			break_next.text = "%s  %d - %d  %s\n" % [Clubs.display_row(state.clubs[0])[1],state.scores[0],state.scores[1],Clubs.display_row(state.clubs[1])[1]]+break_next.text
		break_action.text = "攻撃開始" if batting() else "守備開始"
		if normal_match_hud:
			break_action.text = "次の攻撃へ" if batting() else "次の守備へ"
	if normal_match_hud and (save_failed or archive_save_failed):
		break_action.text = "保存を再試行" if save_failed else "履歴保存を再試行"
	break_action.disabled = paused_play or replay.active or (half_wait and not state.finished and result_wait_left>0.0)

func refresh() -> void:
	if normal_match_hud:
		home_button.text = "結果" if state.finished else "中断"
		home_button.disabled = normal_review_open()
		pause_button.disabled = state.finished or normal_review_open()
	hud.text = "%d回%s   %s\n%s %d  –  %d %s" % [state.inning, "表" if state.half == 0 else "裏", "攻撃" if batting() else "守備", Clubs.display_row(state.clubs[0])[1],state.scores[0],state.scores[1],Clubs.display_row(state.clubs[1])[1]]
	stadium.update_board("%d  —  %d" % [state.scores[0], state.scores[1]], "%s %d   B%d S%d O%d" % ["TOP" if state.half == 0 else "BOT", state.inning, state.balls, state.strikes, state.outs])
	var pitching_side := 1-state.half
	var pressure := 0.28*float(state.bases.count(-1)<3)+0.24*float(state.bases[1]>=0 or state.bases[2]>=0)+0.20*float(state.strikes==2)+0.16*float(state.inning>=state.scheduled_innings and absi(state.scores[0]-state.scores[1])<=1)
	if is_instance_valid(audio):
		audio.set_tension(pressure)
	var tired := current_fatigue(pitching_side)
	var display_pitcher := state.pitcher_profile(pitching_side,state.pitcher_slots[pitching_side])
	var display_batter := state.batter_profile(state.half,state.lineup[state.half])
	pitcher_name.text = "%s  #%d" % [display_pitcher["name"],display_pitcher["no"]]
	batter_name.text = "%d番 %s" % [state.lineup[state.half]+1,display_batter["name"]]
	batter_detail.text = "ミ%d パ%d  %s打" % [display_batter["contact"],display_batter["power"],"左" if display_batter["hand"] == "L" else "右"] if state.roster_mode else "安打 %d   得点 %d" % [state.hits[state.half],state.scores[state.half]]
	role_label.text = "体力 %d%%   %d球" % [roundi((1.0 - tired) * 100.0), state.pitcher_pitches[pitching_side]]
	role_label.modulate = Color("#ffbd7b") if tired >= 0.62 else VisualTheme.PALE
	refresh_relief()
	count_strip.set_state(state.balls,state.strikes,state.outs,state.bases)
	var marks: Array[String] = []
	var team_colors: Array[Color] = []
	for side in range(2):
		var kit := Clubs.kit(state.clubs[side],side==1)
		marks.append(str(kit["mark"]))
		team_colors.append(kit["cap"])
	count_strip.user_side = user_side
	count_strip.set_game(state.inning,state.half,state.scores,marks,team_colors)
	var card_pitcher := Rosters.pitcher_condition_profile(display_pitcher,state.condition_seed_for(pitching_side)) if normal_match_hud else display_pitcher
	var card_batter := matchup_batter_profile(display_batter,display_pitcher,sim.pitch_name if pitch_pending and sim.phase=="pitch" else "") if normal_match_hud and state.roster_mode else display_batter
	if normal_match_hud:
		pitcher_card.condition_level = clampi(roundi(Rosters.condition_for(display_pitcher,state.condition_seed_for(pitching_side))),-2,2)
		batter_card.condition_level = clampi(roundi(Rosters.condition_for(display_batter,state.condition_seed_for(state.half))),-2,2)
		if state.roster_mode:
			card_batter = card_batter.duplicate()
			card_batter["pos"] = Rosters.assigned_position(state.clubs[state.half],state.batting_order[state.half],state.batter_id(state.half,state.lineup[state.half]))
	pitcher_card.update_player(card_pitcher,"P",true,state.roster_mode,1.0-tired)
	pitcher_meta.text = "体力 %d%%  /  %d球" % [roundi((1.0-tired)*100.0),state.pitcher_pitches[pitching_side]]
	batter_card.update_player(card_batter,str(state.lineup[state.half]+1),false,state.roster_mode)
	if normal_match_hud:
		pitcher_card.tooltip_text = "調子："+pitcher_card.condition_text()+" / 現在の制球・体力 / タップで選手詳細"
		batter_card.tooltip_text = "調子："+batter_card.condition_text()+" / 現在の対戦補正を反映 / タップで選手詳細"
	atbat_chart.normal_match = normal_match_hud
	atbat_chart.update_state(state)
	if normal_match_hud:
		# All available pitches expose their own nominal Web break direction
		# and level before selection, without consuming delivery randomness.
		var cues: Dictionary = {}
		var angles: Dictionary = {}
		var levels: Dictionary = {}
		for id in current_repertoire:
			var preview := nominal_pitch_preview(id,display_pitcher)
			cues[id] = pitch_break_arrow(preview,id)+" "+pitch_break_label(preview,id).replace("変化","")
			angles[id] = -PI*0.5 if id=="FAST" or preview.is_empty() else Vector2(float(preview["bx"]),float(preview["by"])).angle()
			levels[id] = 1 if preview.is_empty() else clampi(roundi(Vector2(float(preview["bx"]),float(preview["by"])).length()*82.0/23.4),1,7)
		pitch_grid.compact_levels = levels
		pitch_grid.compact_cues = cues
		pitch_grid.compact_angles = angles
	refresh_controls()
	update_tempo_button()
	if half_wait:
		pitch_grid.hide()
		batting_actions.hide()
		pitch_button.hide()
		pitch_button.disabled = true
		swing_button.disabled = true
	else:
		pitch_button.text = "次の投球"
	if auto_defense:
		swing_button.disabled = true
	if auto_defense or half_wait or state.finished:
		pitch_grid.update_state(kind.selected,false,not batting())
	auto_defense_button.visible = not batting() and not state.finished
	auto_defense_button.disabled = paused_play or replay.active or half_wait
	if state.finished:
		auto_defense_button.hide()
		pitch_grid.hide()
		batting_actions.hide()
		show_final()
	update_break_board()
	refresh_tactics()

func current_fatigue(side: int) -> float:
	return web_pitch_fatigue(side)

func refresh_relief() -> void:
	if not is_instance_valid(relief_button):
		return
	relief_button.visible = not batting() and not state.finished
	relief_button.disabled = not tactics_idle() or auto_defense or batting() or not state.can_relieve(user_side)
	relief_button.text = "継投%d" % (state.pitcher_staff_size(user_side)-1-state.pitcher_slots[user_side])

func change_pitcher() -> void:
	if not tactics_idle() or auto_defense or batting() or not state.can_relieve(user_side):
		return
	cancel_inputs()
	idle_clock = 0.0
	clubhouse.present_pitchers(state,user_side)

func commit_pitcher_change(slot: int) -> void:
	if not clubhouse.visible or clubhouse.mode!="PITCHERS" or paused_play or half_wait or auto_defense or batting() or replay.active or pending or pitch_pending or active_play or result_wait_left>0.0:
		return
	var before := state.snapshot()
	if not state.relieve(user_side,slot):
		clubhouse.present_pitchers(state,user_side,"現在の状況では交代できません。")
		return
	if not commit_session_state():
		state.restore(before)
		clubhouse.present_pitchers(state,user_side,"保存に失敗しました。交代を取り消しました。")
		return
	clubhouse.hide()
	reset_field()
	status.text = "投手交代  /  %s" % state.pitcher_profile(user_side,state.pitcher_slots[user_side])["name"]
	refresh()

	
func toggle_replay() -> void:
	if detail_open() or not abs_call.is_empty() or not state.pending_base_review.is_empty() or pending or pitch_pending or active_play:
		return
	stop_cinematic()
	super.toggle_replay()
	refresh_relief()
	auto_defense_button.disabled = replay.active or paused_play or half_wait
	update_break_board()
	refresh_tactics()

func normal_details_open() -> bool:
	return normal_match_hud and is_instance_valid(hud_detail_button) and hud_detail_button.button_pressed

func field_aim_allowed() -> bool:
	if normal_fast_forward:
		return false
	var permitted := super.field_aim_allowed() and not detail_open() and not state.finished and not active_play and not half_wait and not auto_defense
	if not permitted:
		return false
	if not normal_match_hud:
		return batting() or idle_for_action()
	if save_failed or normal_details_open() or not loose_recovery_event.is_empty() or not abs_call.is_empty() or not state.pending_base_review.is_empty() or result_wait_left>0.0:
		return false
	# v323 binds the field pointer to an actionable phase; no gesture can
	# start during a whiff, reviewed call, or locked result and fire next pitch.
	if batting():
		return idle_for_action() or (pitch_pending and not did_swing and (pending or sim.phase=="pitch"))
	return idle_for_action()

func idle_for_action() -> bool:
	return super.idle_for_action() and result_wait_left<=0.0 and not pitch_pending and not active_play and not state.finished and state.pending_base_review.is_empty()

func present_ready_instruction() -> void:
	if not normal_match_hud:
		return
	# The actual result lock and physics clock remain unchanged. Only replace
	# the previous call once the field is ready for the next delivery.
	if save_failed:
		status.text = "保存できませんでした"
		feedback.text = "空き容量を確認してください"
		return
	if batting():
		status.text = "次の投球を待つ" if bool(control_options.get("auto_pitch",true)) else "次の投球で開始"
		if not bool(control_options.get("auto_pitch",true)):
			feedback.text = "次の投球 → 照準 → "+("離す" if bool(control_options.get("release_action",true)) else "スイング")
		else:
			feedback.text = "照準を合わせて離す" if bool(control_options.get("release_action",true)) else "照準を合わせてスイング"
	else:
		status.text = "自動守備" if auto_defense else "球種を選び、コースを狙う"
		feedback.text = "次の投球を自動で開始" if auto_defense else ("離して投球" if bool(control_options.get("release_action",true)) else "投げるボタンで投球")

func prepare_input_view() -> void:
	if view_prepared or not idle_for_action():
		return
	reset_field()
	ball.position = (pitcher as Athlete).release_point()
	view_prepared = true
	if normal_match_hud:
		present_ready_instruction()
		refresh()

func auto_should_start() -> bool:
	return not half_wait and (auto_defense if not batting() else bool(control_options["auto_pitch"]))

func on_auto_defense_toggled(value: bool) -> void:
	if normal_fast_forward:
		auto_defense_button.set_pressed_no_signal(auto_defense)
		return
	if normal_match_hud and auto_defense and not tactics_idle() and not half_wait and not state.finished:
		normal_auto_stop_requested = not normal_auto_stop_requested
		auto_defense_button.set_pressed_no_signal(true)
		apply_normal_hud()
		return
	set_auto_defense(value)

func set_auto_defense(value: bool) -> void:
	normal_auto_stop_requested = false
	auto_defense = value and not batting() and not state.finished and not half_wait
	if auto_defense:
		throw_choice = -1
		field.set_throw_choice(-1)
	cancel_inputs()
	idle_clock = 0.0
	auto_defense_button.set_pressed_no_signal(auto_defense)
	auto_defense_button.text = "自動守備 ON" if auto_defense else "自動守備 OFF"
	update_tempo_button()
	if normal_match_hud and tactics_idle():
		present_ready_instruction()
	refresh()

func apply_fast_forward_request() -> void:
	if fast_forward_request<0:
		return
	normal_fast_forward = fast_forward_request==1
	fast_forward_request = -1
	set_auto_defense(normal_fast_forward)
	idle_clock = 0.0

func tick_auto_start(delta: float) -> void:
	if normal_match_hud and not pending and not pitch_pending and not active_play and loose_recovery_event.is_empty() and not normal_review_open() and result_wait_left<=0.0:
		apply_fast_forward_request()
	if normal_fast_forward:
		if save_failed or state.finished or paused_play or detail_open() or replay.active or result_wait_left>0.0:
			return
		if half_wait:
			start()
			return
		if idle_for_action():
			if not batting() and not auto_defense:
				set_auto_defense(true)
			idle_clock += delta
			if idle_clock>=(NORMAL_AUTO_PITCH_DELAY if batting() else NORMAL_AUTO_DEFENSE_DELAY):
				start()
		return
	if normal_match_hud:
		if save_failed:
			idle_clock = 0.0
			return
		if normal_auto_stop_requested and tactics_idle():
			set_auto_defense(false)
			present_ready_instruction()
			return
		if not tactics_idle() or hud_detail_button.button_pressed or (not auto_defense and not field_aim_allowed()):
			idle_clock = 0.0
			return
		idle_clock += delta
		if not auto_defense and idle_clock>=NORMAL_PREPARE_DELAY:
			prepare_input_view()
		var delay := NORMAL_AUTO_DEFENSE_DELAY if auto_defense else NORMAL_AUTO_PITCH_DELAY
		if auto_should_start():
			# Show the actual ready-window countdown, never advance the clock
			# during a review, tactics overlay or locked result.
			if not save_failed and (view_prepared or auto_defense):
				var ready_label := "自動守備" if auto_defense else "次の投球を待つ"
				var ready_feedback := "投球開始まで %.1f秒" % maxf(0.0,delay-idle_clock)
				if status.text!=ready_label:
					status.text = ready_label
				if feedback.text!=ready_feedback:
					feedback.text = ready_feedback
			if idle_clock>=delay:
				start()
		return
	if not auto_defense:
		super.tick_auto_start(delta)
		return
	if not idle_for_action() or half_wait:
		idle_clock = 0.0
		return
	idle_clock += delta
	if idle_clock < 0.9:
		return
	# The common release path generates the source plan once; no second scatter.
	start()

func select_pitch_index(index: int) -> void:
	if index < 0 or index >= kind.item_count or (not current_repertoire.is_empty() and not str(kind.get_item_metadata(index)) in current_repertoire):
		return
	if normal_match_hud and (not normal_manual_pitch() or not tactics_idle() or normal_details_open() or gesture.pointer!=FieldGesture.NONE or aim_pad.input_active()):
		# ButtonGroup can change its pressed visuals before the callback.
		# Restore the committed selection if another gesture owns the aim.
		pitch_grid.update_state(kind.selected,pitch_grid.interactive,not batting())
		return
	super.select_pitch_index(index)
	if normal_manual_pitch():
		update_normal_pitch_hint()
		update_speed_panel()

func primary_action() -> void:
	if normal_fast_forward:
		if save_failed:
			retry_normal_save()
		return
	if normal_match_hud and (paused_play or replay.active or detail_open() or normal_details_open() or not abs_call.is_empty() or not state.pending_base_review.is_empty()):
		return
	if loose_recovery_event=="STRIKE":
		if batting():
			loose_run_pressed = true
		else:
			loose_throw_pressed = true
		return
	if half_wait:
		start()
	elif not auto_defense:
		super.primary_action()

func slide_pose(actor: Athlete) -> String:
	return "slide_head" if str(actor.gait["slide"])=="head" else "slide"

# Presentation-only pace adjustment from Web stadium3d.js.
func runner_visual_pace(slot: int) -> float:
	var command := field.source_slot_command(slot)
	var distance := absf(float(command)-field.source_slot_progress(slot))*27.44
	var brake := 1.0 if command==1 and slot==0 else clampf(0.42+distance/4.0,0.42,1.0)
	var speed := field.runner_speed if slot==0 else field.base_speeds[slot-1]
	return brake*clampf(speed/7.45,0.62,1.18)

func update_runners(dt: float) -> void:
	catcher.show()
	for i in range(field.positions.size()):
		var model := field_actor(i)
		var target := stadium.map_point(field.positions[i])+Vector3.UP*(.16 if i==0 else 0.0)
		var direction := target-model.position
		var to_ball := stadium.map_point(sim.position)-model.position
		var running := direction.length_squared()>0.0001
		if field.contact_read_initialized and not field.source_starts.is_empty() and (field.use_source_live_motion() or field.source_auto_throw):
			var source_moving: bool = field.source_running[i]
			var throwing: bool = field.possession and field.throw_duration>0.0
			var holding: bool = field.holder==i and field.possession
			var receiving: bool = throwing and i==field.receiver
			var chasing: bool = not field.possession and i==field.target
			var face_direction := field.move_directions[i] if source_moving else Vector3.ZERO
			var visible_ball: Vector3 = field.throw_pos if field.possession else sim.position
			var ball_direction := visible_ball-field.positions[i]
			if holding and throwing:
				face_direction = field.throw_target-field.positions[i]
			elif not source_moving:
				face_direction = ball_direction
			if Vector2(face_direction.x,face_direction.z).length_squared()>0.0001:
				model.rotation.y = atan2(face_direction.x,face_direction.z)
			var action := field.source_actions[i]
			var age: float = field.elapsed-field.source_action_times[i]
			var intercept_gap: float = field.positions[i].distance_to(field.predicted) if chasing else INF
			var lift := model.pose_source_fielder(visual_clock,source_moving,clampf(field.move_speeds[i]/6.65,0.35,1.27),{"action":action,"age":age,"chasing":chasing,"holding":holding,"throwing":throwing,"receiving":receiving,"distance":Vector2(ball_direction.x,ball_direction.z).length(),"ball_height":visible_ball.y,"intercept_gap":intercept_gap,"airborne":not sim.landed and not sim.bounced_wall and sim.launch_angle>=8.0,"release":clampf(field.throw_time/maxf(0.07,field.throw_release),0.0,1.0),"receive_ready":clampf(1.0-(field.throw_release+field.throw_duration-field.throw_time)*2.5,0.0,1.0),"pickup_style":field.source_pickup_styles[i],"throw_style":field.source_throw_style})
			if not field.possession and not throwing and field.outcome.is_empty():
				model.head.rotation.y = clampf(wrapf(atan2(ball_direction.x,ball_direction.z)-model.rotation.y,-PI,PI),-0.95,0.95)
				model.head.rotation.x = -clampf(atan2(visible_ball.y-1.2,maxf(1.0,Vector2(ball_direction.x,ball_direction.z).length())),-0.18,0.72)
			model.position = target+Vector3.UP*lift
			continue
		if i==field.catch_actor and field.catch_action in ["jump","dive","wall","robbery","stop"] and not field.possession:
			if Vector2(to_ball.x,to_ball.z).length_squared()>0.01:
				model.rotation.y = atan2(to_ball.x,to_ball.z)
			var action := "field_"+field.catch_action
			model.pose(action,minf(1.0,model.pose_time+dt/0.92) if model.current_pose==action else 0.20)
		elif field.recovery_active and i==field.error_actor:
			model.pose("field_bobble",clampf(1.0-(field.recovery_until-field.elapsed)/0.35,0.0,1.0))
		elif i==field.holder and field.possession:
			var to_base := stadium.map_point(field.throw_target)-model.position
			if Vector2(to_base.x,to_base.z).length_squared()>0.01:
				model.rotation.y = lerp_angle(model.rotation.y,atan2(to_base.x,to_base.z),1.0-exp(-dt*22.0))
			if field.source_auto_throw and field.throw_duration<=0.0:
				if running:
					model.rotation.y = lerp_angle(model.rotation.y,atan2(direction.x,direction.z),1.0-exp(-dt*18.0))
				model.pose("run" if running else "ready",visual_clock)
			elif field.self_cover:
				model.pose("run" if running else "ready",visual_clock)
			else:
				var phase := field.throw_time/maxf(0.001,field.throw_release) if field.throw_time<=field.throw_release else 1.0+(field.throw_time-field.throw_release)/0.28
				model.pose("field_throw",minf(2.0,phase))
		elif i==field.holder:
			# A catch already resolved by FieldPlay; choose a visible glove pose.
			if Vector2(to_ball.x,to_ball.z).length_squared()>0.01:
				model.rotation.y = atan2(to_ball.x,to_ball.z)
			model.pose("field_high" if sim.position.y>=0.90 else "field_low",1.0)
		elif i==field.target and Vector2(to_ball.x,to_ball.z).length()<2.2 and sim.position.y<=2.4:
			if Vector2(to_ball.x,to_ball.z).length_squared()>0.01:
				model.rotation.y = lerp_angle(model.rotation.y,atan2(to_ball.x,to_ball.z),1.0-exp(-dt*20.0))
			var reach := 1.0-smoothstep(0.6,2.2,Vector2(to_ball.x,to_ball.z).length())
			model.pose("field_low" if sim.landed or sim.position.y<0.90 else "field_high",reach)
		elif running:
			model.rotation.y = lerp_angle(model.rotation.y,atan2(direction.x,direction.z),1.0-exp(-dt*18.0))
			model.pose("run",visual_clock)
		else:
			model.pose("ready",visual_clock)
		model.position = target
	var leg := clampi(int(field.runner_progress),0,3)
	var u := clampf(field.runner_progress-float(leg),0.0,1.0)
	runner_model.position = BASE_POS[leg].lerp(BASE_POS[leg+1],u)
	var heading := BASE_POS[leg+1]-BASE_POS[leg]
	if field.returning:
		heading = -heading
	runner_model.rotation.y = atan2(heading.x,heading.z)
	# Keep a single visible representation of the batter while he leaves the box.
	var running_batter := (field.elapsed>=0.15 if field.use_source_live_motion() else field.runner_progress*27.44>=1.0) and not field.tag_attempt
	runner_model.visible = running_batter and not field.source_retired_batter
	batter_model.visible = not running_batter and not field.source_retired_batter
	var slide := field.possession and leg>=1 and u>0.90 and not field.returning
	if field.use_source_live_motion():
		var runner := runner_model as Athlete
		var lift := runner.pose_source_runner(visual_clock,field.source_runner_running[0],field.elapsed-field.source_slide_times[0],false,0.0,runner_visual_pace(0))
		runner.position.y += lift
	elif slide:
		(runner_model as Athlete).pose(slide_pose(runner_model as Athlete),smoothstep(0.90,1.0,u))
	elif field.manual_running and is_equal_approx(field.runner_progress,float(field.run_limit)):
		(runner_model as Athlete).pose("ready",0.0)
	else:
		(runner_model as Athlete).pose("run",visual_clock)
	var markers: Array[float] = []
	var marker_slots: Array[int] = []
	if not field.tag_attempt and not field.source_retired_batter and (not normal_match_hud or field.runner_progress<3.999999):
		markers.append(field.runner_progress)
		marker_slots.append(0)
	for i in range(3):
		if field.occupied[i]>=0 and ((field.tag_mask | field.source_retired_mask | field.relay_force_mask) & (1<<i))==0:
			var progress := 3.0+field.tag_progress if i==2 and field.tag_attempt else field.base_progress[i]
			if not normal_match_hud or progress<3.999999:
				markers.append(progress)
				marker_slots.append(i+1)
	runner_map.update_positions(markers,marker_slots)
	if normal_match_hud:
		var states: Dictionary = {}
		var reading := field.contact_read_initialized and field.contact_catchable and not sim.landed and not sim.bounced_wall and not field.possession and field.outs_before<2 and sim.launch_angle>=8.0
		for i in range(marker_slots.size()):
			var slot: int = marker_slots[i]
			if field.tag_attempt and slot==3:
				states[slot] = "tag"
			elif reading and slot>0 and not field.source_runner_running[slot]:
				states[slot] = "read"
			else:
				var remaining := float(field.source_slot_command(slot))-markers[i]
				if absf(remaining)>0.001 and field.source_runner_running[slot]:
					states[slot] = "return" if remaining<0.0 else "advance"
		runner_map.set_runner_states(states)
	if field.tag_attempt:
		batter_model.hide()
		var runner := base_models[2] as Athlete
		runner.position = BASE_POS[3].lerp(BASE_POS[4],field.tag_progress)
		var path := BASE_POS[4]-BASE_POS[3]
		runner.rotation.y = atan2(path.x,path.z)
		if field.tag_progress>0.90:
			runner.pose(slide_pose(runner),smoothstep(0.90,1.0,field.tag_progress))
		else:
			runner.pose("run",visual_clock)
		return
	for i in range(3):
		if ((field.tag_mask | field.source_retired_mask | field.relay_force_mask) & (1<<i))!=0:
			base_models[i].hide()
		if field.occupied[i]>=0 and ((field.tag_mask | field.source_retired_mask | field.relay_force_mask) & (1<<i))==0:
			var runner_leg := mini(3,floori(field.base_progress[i]))
			var target := BASE_POS[runner_leg].lerp(BASE_POS[runner_leg+1],field.base_progress[i]-float(runner_leg))
			var delta_pos := target-base_models[i].position
			if field.use_source_live_motion():
				var actor := base_models[i] as Athlete
				if Vector2(delta_pos.x,delta_pos.z).length_squared()>0.000001:
					actor.rotation.y = atan2(delta_pos.x,delta_pos.z)
				var reading := not sim.landed and not field.possession and field.contact_catchable and field.outs_before<2
				var to_ball := sim.position-target
				var gaze := wrapf(atan2(to_ball.x,to_ball.z)-actor.rotation.y,-PI,PI)
				var lift := actor.pose_source_runner(visual_clock,field.source_runner_running[i+1],field.elapsed-field.source_slide_times[i+1],reading,gaze,runner_visual_pace(i+1))
				actor.position = target+Vector3.UP*lift
			else:
				if delta_pos.length_squared()>0.001:
					base_models[i].rotation.y = atan2(delta_pos.x,delta_pos.z)
					(base_models[i] as Athlete).pose("run",visual_clock)
				else:
					(base_models[i] as Athlete).pose("ready",visual_clock)
				base_models[i].position = target

func update_tempo_button() -> void:
	super.update_tempo_button()
	if normal_match_hud and is_instance_valid(tempo_button):
		tempo_button.set_pressed_no_signal(ControlSettings.speed_steps(control_options,tempo_key())==2)

func tempo_key() -> String:
	return "defense_speed" if auto_defense and not batting() else "field_speed"

func live_speed_steps() -> int:
	if auto_defense and not batting() and not half_wait:
		return ControlSettings.speed_steps(control_options,"defense_speed")
	return field_speed_steps() if active_play else 1

func offer_compound_request(event: String) -> bool:
	# Review the final retirement only; earlier recorded retirements remain intact.
	var timeline: Array = field.out_timeline.duplicate(true)
	if timeline.is_empty():
		return false
	var last: Dictionary = timeline.back()
	var slot := int(last["slot"])
	var bag := int(last.get("bag",maxi(1,field.selected_throw+1)))
	if bag<1 or bag>3 or slot<0 or slot>3:
		return false
	var progress := field.runner_progress if slot==0 else field.base_progress[slot-1]
	var margin := float(last.get("progress",progress))-float(bag)
	if absf(margin)>0.10 or (last["kind"]=="tag" and slot==0):
		return false
	var safe_timeline := timeline.duplicate(true)
	safe_timeline.pop_back()
	# The reviewed runner is placed on the contested bag for the safe alternative.
	# Restore the measured progress immediately; the live field remains unchanged.
	if slot==0:
		field.runner_progress = maxf(progress,float(bag))
	else:
		field.base_progress[slot-1] = maxf(progress,float(bag))
	var safe_dest := field.review_destinations(safe_timeline)
	if slot==0:
		field.runner_progress = progress
	else:
		field.base_progress[slot-1] = progress
	var out_dest := field.review_destinations(timeline)
	if safe_dest.size()!=4 or out_dest.size()!=4:
		return false
	var call := ABSReview.base_call(false,margin,rng.randf())
	var disadvantaged := 1-state.half if call else state.half
	if state.base_challenges_left[disadvantaged]<=0:
		return false
	var safe_candidate := MatchState.new()
	var out_candidate := MatchState.new()
	var boundary := state.snapshot()
	if not safe_candidate.restore(boundary) or not out_candidate.restore(boundary):
		return false
	var home_times := field.live_home_times()
	if not out_candidate.apply_live_outs(timeline,out_dest,home_times,event if field.source_auto_throw else ""):
		return false
	if safe_timeline.is_empty():
		var batter_base := safe_dest[0]
		if batter_base<1 or batter_base>3 or not safe_candidate.apply(["SINGLE","DOUBLE","TRIPLE"][batter_base-1],false,-1,0,safe_dest.slice(1)):
			return false
	elif not safe_candidate.apply_live_outs(safe_timeline,safe_dest,home_times,field.source_result_for(safe_timeline,safe_dest[0]) if field.source_auto_throw else ""):
		return false
	var details := {"inning":state.inning,"balls":state.balls,"strikes":state.strikes,"outs":state.outs,"kind":sim.pitch_name,"kmh":sim.pitch_kmh,"x":sim.last_plate.x,"y":sim.last_plate.y,"projected":not sim.crossed_plate,"swing":did_swing,"exit":sim.exit_kmh,"angle":sim.launch_angle,"direction":hit_direction,"distance":sim.distance}
	if not safe_candidate.record_pitch(details) or not out_candidate.record_pitch(details):
		return false
	if not state.prepare_base_review(disadvantaged,bag,call,false,safe_candidate.snapshot(),out_candidate.snapshot()):
		return false
	if not commit_session_state():
		state.pending_base_review.clear()
		return false
	pitch_pending = false
	active_play = false
	if disadvantaged!=user_side:
		complete_base_review(rng.randf()<0.65)
	else:
		present_base_review()
	return true

func offer_field_request(event: String) -> bool:
	# A cutoff reception or settled play is not a close call at a base.
	if field.source_auto_throw and (field.throw_history.is_empty() or field.throw_history.back()<0):
		return false
	if field.possession and not field.tag_attempt and not field.out_timeline.is_empty() and (field.mixed_relay or field.tag_mask!=0 or field.relay_force_mask!=0):
		if offer_compound_request(event):
			return true
	if field.mixed_relay or field.relay_force_mask!=0 or field.tag_mask!=0 or field.tag_attempt or not field.possession or not event in ["OUT","SINGLE","FORCE_OUT","FC_SAFE"]:
		return false
	var bag := maxi(1,field.selected_throw+1)
	if bag>3 or (bag==1 and field.safe_bases!=1):
		return false
	var eta := field.batter_eta(1) if bag==1 else field.runner_times[bag-2]
	var margin := field.arrival+0.04-eta
	if field.manual_running:
		margin = (field.runner_progress-1.0) if bag==1 else (field.base_progress[bag-2]-float(bag))
	if absf(margin)>0.10:
		return false
	var truth := event in ["SINGLE","FC_SAFE"]
	var call := ABSReview.base_call(truth,margin,rng.randf())
	var disadvantaged := 1-state.half if call else state.half
	if disadvantaged!=user_side or state.base_challenges_left[user_side]<=0:
		return false
	var safe_candidate := MatchState.new()
	var out_candidate := MatchState.new()
	var boundary := state.snapshot()
	if not safe_candidate.restore(boundary) or not out_candidate.restore(boundary):
		return false
	var sacrifice := field.sacrifice_mask() if bunt_attempt and bag==1 and state.outs<2 else 0
	if not safe_candidate.apply("SINGLE" if bag==1 else "FC_SAFE",false,bag-1) or not out_candidate.apply("SAC" if sacrifice>0 else ("OUT" if bag==1 else "FORCE_OUT"),false,bag-1,sacrifice):
		return false
	var details := {"inning":state.inning,"balls":state.balls,"strikes":state.strikes,"outs":state.outs,"kind":sim.pitch_name,"kmh":sim.pitch_kmh,"x":sim.last_plate.x,"y":sim.last_plate.y,"projected":not sim.crossed_plate,"swing":did_swing,"exit":sim.exit_kmh,"angle":sim.launch_angle,"direction":hit_direction,"distance":sim.distance}
	if not safe_candidate.record_pitch(details) or not out_candidate.record_pitch(details):
		return false
	if not state.prepare_base_review(user_side,bag,call,truth,safe_candidate.snapshot(),out_candidate.snapshot()):
		return false
	if not commit_session_state():
		state.pending_base_review.clear()
		return false
	pitch_pending = false
	active_play = false
	present_base_review()
	return true

func _physics_process(delta: float) -> void:
	# Four ordinary timesteps, never enlarge the collision integration step.
	var count := 4 if normal_fast_forward else 1
	for i in range(count):
		tick_match_frame(delta)
		if state.finished or paused_play or detail_open() or save_failed or not normal_fast_forward:
			break

func tick_match_frame(delta: float) -> void:
	if not is_instance_valid(ball) or not is_instance_valid(camera) or not is_instance_valid(aim_pad):
		return
	if not state.pending_base_review.is_empty():
		if normal_match_hud and review_focus_suspended:
			return
		tick_review_clip(delta)
		tick_cinematic(delta)
		base_review_clock += delta
		if base_review_clock>=(0.15 if normal_fast_forward else 5.0) and not (normal_match_hud and base_review_save_blocked):
			complete_base_review(false)
		return
	if not abs_call.is_empty():
		if normal_match_hud and review_focus_suspended:
			return
		tick_review_clip(delta)
		tick_cinematic(delta)
		abs_clock += delta
		if abs_clock>= (0.15 if normal_fast_forward else (2.0 if abs_review_result else 5.0)):
			accept_abs_call()
		return
	if paused_play or detail_open():
		return
	if tick_replay(delta):
		return
	if state.finished:
		tick_cinematic(delta)
		tick_result_motion(delta)
		capture_replay(delta, true)
		return
	var steps := live_speed_steps()
	if not loose_recovery_event.is_empty():
		for i in range(steps):
			if loose_recovery_event.is_empty():
				break
			tick_loose_recovery(delta)
		capture_replay(delta*float(steps),loose_recovery_event.is_empty())
		return
	var play_delta := delta*float(steps)
	var ready_delta := play_delta
	if result_wait_left>0.0:
		# Do not count the consumed result-lock interval again in the next
		# ready window. Keep exact 900/480ms pacing at either field speed.
		if normal_match_hud:
			ready_delta = maxf(0.0,play_delta-result_wait_left)
		result_wait_left = maxf(0.0,result_wait_left-play_delta)
		if result_wait_left<=0.0:
			# The result phase locked the buttons in finish_pitch().
			# Unlock the next action and tactics at its actual clock boundary.
			refresh()
	tick_auto_start(ready_delta)
	if pending:
		elapsed += play_delta
		if elapsed >= Athlete.Forms.windup_seconds((pitcher as Athlete).from_set):
			release_pitch()
	if sim.phase == "pitch":
		if batting() and not normal_fast_forward:
			step_pitch_for_player(delta)
		else:
			for i in range(steps):
				if sim.phase!="pitch":
					break
				step_cpu_pitch(delta)
		aim_pad.set_observed(pitch_destination,batting() and sim.phase=="pitch" and batting_rate()<0.99 and bool(control_options.get("arrival_guide",true)))
		if pitch_pending and not active_play and sim.phase == "done":
			audio.cue("mitt")
			var call := called_pitch()
			if offer_abs_call(call):
				return
			resolve_reviewed_pitch(call)
	elif sim.phase=="miss" and pitch_pending:
		miss_elapsed += delta
		if sim.flight_time<sim.pitch_duration*1.24:
			sim.step_pitch(delta)
			sim.phase = "miss"
			sim.result = "MISS"
		if sim.crossed_plate and not miss_mitt_played:
			miss_mitt_played = true
			audio.cue("mitt")
		if miss_elapsed>0.330:
			finish_pitch("STRIKE")
	elif active_play:
		var had_possession := field.possession
		var old_relay := field.relay_stage
		var outcome := ""
		# Run identical integration steps at 2x, never double dt. Stop
		# at the first resolved play so score/log/save cannot be duplicated.
		play_delta = 0.0
		for i in range(steps):
			if field.use_source_live_motion():
				outcome = field.update_source_tick(sim,delta)
			else:
				if not field.possession and sim.phase=="hit":
					sim.step(delta)
				outcome = field.update(sim,delta)
			play_delta += delta
			if not outcome.is_empty():
				break
		if not had_possession and field.tag_attempt:
			flash("TAG UP  /  本塁へ",true)
		elif field.relay_stage!=old_relay:
			flash("DOUBLE PLAY  /  一塁へ",false)
		while source_sound_cursor<field.source_sound_events.size():
			audio.cue_live(str(field.source_sound_events[source_sound_cursor]["kind"]))
			source_sound_cursor += 1
		update_runners(play_delta)
		if had_possession!=field.possession or field.manual_running:
			refresh_tactics()
		elif normal_match_hud:
			refresh_normal_live_controls()
		var p: Vector3 = stadium.map_point(field.throw_pos) if field.possession else render_ball_position()
		ball.position = p
		var focus_runner := Vector3.INF
		var selected := false
		if is_instance_valid(runner_map) and not runner_map.selected_slots.is_empty():
			var slot := int(runner_map.selected_slots[0])
			if field.source_slot_live_or_false(slot):
				focus_runner = field.runner_world(field.source_slot_progress(slot))
				selected = true
		if not focus_runner.is_finite() and not field.tag_attempt and not field.source_retired_batter and field.runner_progress<3.999:
			focus_runner = field.runner_world(field.runner_progress)
		if not focus_runner.is_finite():
			for slot in range(1,4):
				if field.source_slot_live(slot) and absf(field.source_slot_progress(slot)-float(field.source_slot_command(slot)))>0.00001:
					focus_runner = field.runner_world(field.source_slot_progress(slot))
					break
		var throwing: bool = field.possession and field.throw_duration>0.0
		var context := {"landing":field.source_landing if contact_has_source_landing() else Vector3.INF,"runner":focus_runner,"selected":selected,"returning":field.possession,"bag":-1 if field.source_cutoff else field.selected_throw,"max_travel":field.source_depth,"forward_speed":0.0 if field.possession else sim.velocity.z}
		follow_camera(p,delta,stadium.map_point(field.throw_target) if throwing else Vector3.INF,context)
		if not outcome.is_empty():
			if outcome in ["OUT","DOUBLE_PLAY","FORCE_OUT","TAG_DOUBLE","SF"] and field.source_sound_events.is_empty():
				audio.cue("mitt")
			if offer_field_request(outcome):
				return
			finish_pitch(outcome)
	else:
		aim_pad.set_observed(Vector2.ZERO, false)
	if not active_play and not field.possession:
		ball.position = render_ball_position()
	if pending or sim.phase=="pitch":
		show_steal_lead()
	animate_visuals(play_delta, active_play)
	if not pending and not pitch_pending and not active_play:
		tick_cinematic(delta)
		tick_result_motion(delta)
	else:
		result_motion_left = 0.0
	capture_replay(play_delta, not pitch_pending and not pending and sim.phase == "done")

func record_completed_match() -> bool:
	return ImportedSave.record(state) if imported_session else MatchArchive.record(state)

func commit_session_state() -> bool:
	# Primary and history are separate commits: a failed archive must not
	# cause a caller to roll back a state already written to the primary slot.
	var saved := ImportedSave.save(state,imported_slot,imported_setup_venue,not normal_match_hud) if imported_session else MatchSave.save(state,not normal_match_hud)
	if normal_match_hud and saved:
		archive_save_failed = state.finished and not record_completed_match()
	return saved

func exit_to_menu() -> void:
	if normal_match_hud:
		save_failed = not (commit_session_state() if state.finished else save_normal_interruption())
		if save_failed or archive_save_failed:
			if clubhouse.visible and clubhouse.mode=="TIMEOUT":
				show_normal_timeout("保存できませんでした。空き容量を確認して再試行してください。")
			elif clubhouse.visible:
				clubhouse.dismiss()
			refresh()
			return
		if imported_session:
			Clubs.disable_imported_preview()
		get_tree().change_scene_to_file("res://scenes/menu.tscn")
		return
	if imported_session:
		if not loose_recovery_event.is_empty():
			status.text = "プレー確定後に保存してください"
			return
		if not commit_session_state():
			status.text = "保存エラー / 再試行"
			if normal_match_hud:
				save_failed = true
				refresh()
			return
		Clubs.disable_imported_preview()
		get_tree().change_scene_to_file("res://scenes/menu.tscn")
		return
	# A pending ABS decision is a resumable save boundary.
	if not loose_recovery_event.is_empty():
		status.text = "プレー確定後に保存してください"
		return
	# An unfinished pitch is discarded; the last committed result is saved.
	if not commit_session_state():
		status.text = "保存エラー / 再試行" if normal_match_hud else "SAVE ERROR  /  RETRY"
		if normal_match_hud:
			save_failed = true
			update_break_board()
		return
	if MatchSave.active_slot in [MatchSave.CUP_SLOT,MatchSave.SEASON_SLOT]:
		get_tree().set_meta("club_records_tab",4 if MatchSave.active_slot==MatchSave.SEASON_SLOT else 0)
		get_tree().change_scene_to_file("res://scenes/club_records.tscn")
	else:
		get_tree().change_scene_to_file("res://scenes/menu.tscn")

func human_timing_window() -> float:
	return BallSim.web_timing_window(state.gameplay_tier(),false,NAN,str(active_batter.get("careerForm","")))

func timing_cue_in_window() -> bool:
	# The Web bunt has no narrow swing window; do not present a false cue.
	return not visual_bunt() and absf(sim.web_timing_offset())<=human_timing_window()

func timing_guide_approach() -> float:
	return (-sim.web_timing_offset()-human_timing_window())/(6.0/BallSim.RELEASE.z)

func timing_guide_visible() -> bool:
	return not visual_bunt() and sim.web_timing_offset()<=human_timing_window() and timing_guide_approach()<=1.0

func batting_cursor_radii() -> Vector2:
	var effective := effective_batter()
	var risp := state.bases[1]>=0 or state.bases[2]>=0
	return BallSim.web_bat_radii(float(effective.get("contact",65)),power.button_pressed,Rosters.clutch_aim_scale(effective,risp)>1.0)

func normal_save_name() -> String:
	return ImportedSave.slot_name(derived_session,imported_slot) if imported_session else MatchSave.name_for(MatchSave.active_slot)

func interruption_actors() -> Array[Node3D]:
	var actors: Array[Node3D] = []
	actors.assign(fielders)
	actors.append(batter_model)
	actors.append(catcher)
	actors.append(runner_model)
	actors.append_array(base_models)
	return actors

func capture_normal_interruption() -> Dictionary:
	var poses: Array[Dictionary] = []
	for node in interruption_actors():
		var actor := node as Athlete
		poses.append({"transform":actor.transform,"visible":actor.visible,"pose":actor.current_pose,"time":actor.pose_time})
	return {"id":state.match_id,"pitches":state.pitches,"half":state.half,"inning":state.inning,
		"scene":LiveCheckpoint.values(self,LiveCheckpoint.SCENE_KEYS),
		"ball":LiveCheckpoint.values(sim,LiveCheckpoint.BALL_KEYS),
		"field":LiveCheckpoint.values(field,LiveCheckpoint.FIELD_KEYS),
		"venue":{"park":int(graphics_options.get("park",0)),"lighting":int(graphics_options.get("lighting",0)),"weather":int(graphics_options.get("weather",0)),"mascot":int(graphics_options.get("mascot",0))},
		"park_id":str(sim.park_data.get("id","")),"rng":rng.state,
		"poses":poses,"camera":camera.transform,"fov":camera.fov,"ball_transform":ball.transform,
		"power":power.button_pressed,"bunt":bunt_button.button_pressed,"kind":selected_pitch(),
		"sound":audio.enabled,"status":status.text,"feedback":feedback.text,
		"runner_selected":runner_map.selected_slots.duplicate() if is_instance_valid(runner_map) else []}

func save_normal_interruption() -> bool:
	if not normal_match_hud or state.finished:
		return commit_session_state()
	if state.match_id.is_empty() and not commit_session_state():
		return false
	var envelope := LiveCheckpoint.encode(capture_normal_interruption())
	if envelope.is_empty():
		return false
	return ImportedSave.save(state,imported_slot,imported_setup_venue,false,envelope) if imported_session else MatchSave.save(state,false,envelope)

func restore_normal_interruption(data: Dictionary) -> bool:
	if not normal_match_hud or state.finished or data.get("id")!=state.match_id or data.get("pitches")!=state.pitches or data.get("half")!=state.half or data.get("inning")!=state.inning or data.get("park_id")!=str(sim.park_data.get("id","")):
		return false
	if not LiveCheckpoint.compatible(self,LiveCheckpoint.SCENE_KEYS,data.get("scene")) or not LiveCheckpoint.compatible(sim,LiveCheckpoint.BALL_KEYS,data.get("ball")) or not LiveCheckpoint.compatible(field,LiveCheckpoint.FIELD_KEYS,data.get("field")):
		return false
	var saved_scene: Dictionary = data["scene"]
	var saved_ball: Dictionary = data["ball"]
	var saved_field: Dictionary = data["field"]
	var saved_selected: Variant = data.get("runner_selected",[])
	if not saved_selected is Array or saved_selected.size()>4:
		return false
	var selected_seen := {}
	for slot in saved_selected:
		if not slot is int or slot<0 or slot>3 or selected_seen.has(slot):
			return false
		selected_seen[slot] = true
	if not saved_scene["manual_run"] and not saved_selected.is_empty():
		return false
	if not saved_ball["phase"] in ["idle","pitch","hit","miss","done"] or saved_field["positions"].size()!=9 or saved_field["occupied"].size()!=3 or saved_field["base_targets"].size()!=3 or saved_field["base_progress"].size()!=3 or saved_field["source_runner_running"].size()!=4:
		return false
	if not data.get("rng") is int or not data.get("camera") is Transform3D or not data.get("ball_transform") is Transform3D or not data.get("fov") is float or not data.get("poses") is Array or not data.get("power") is bool or not data.get("bunt") is bool:
		return false
	var actors := interruption_actors()
	if data["poses"].size()!=actors.size():
		return false
	for row in data["poses"]:
		if not row is Dictionary or not row.get("transform") is Transform3D or not row.get("visible") is bool or not row.get("pose") is String or not row.get("time") is float:
			return false
	stop_cinematic()
	highlight.dismiss()
	if not state.pending_base_review.is_empty():
		present_base_review()
	elif not state.pending_review.is_empty() and not str(saved_scene["abs_call"]).is_empty():
		restore_pending_review()
	LiveCheckpoint.apply_values(self,LiveCheckpoint.SCENE_KEYS,saved_scene)
	LiveCheckpoint.apply_values(sim,LiveCheckpoint.BALL_KEYS,saved_ball)
	LiveCheckpoint.apply_values(field,LiveCheckpoint.FIELD_KEYS,saved_field)
	rng.state = int(data["rng"])
	for i in range(actors.size()):
		var actor := actors[i] as Athlete
		var row: Dictionary = data["poses"][i]
		actor.pose(str(row["pose"]),float(row["time"]))
		actor.transform = row["transform"]
		actor.visible = bool(row["visible"])
	camera.transform = data["camera"]
	camera.fov = float(data["fov"])
	ball.transform = data["ball_transform"]
	power.set_pressed_no_signal(bool(data["power"]))
	bunt_button.set_pressed_no_signal(bool(data["bunt"]))
	contact_button.set_pressed_no_signal(not power.button_pressed and not bunt_button.button_pressed)
	strong_button.set_pressed_no_signal(power.button_pressed and not bunt_button.button_pressed)
	for i in range(kind.item_count):
		if kind.get_item_metadata(i)==data.get("kind"):
			kind.select(i)
			break
	aim_pad.set_aim(aim)
	sound_toggle.set_pressed_no_signal(bool(data.get("sound",true)))
	audio.set_enabled(sound_toggle.button_pressed)
	status.text = str(data.get("status","中断から再開"))
	feedback.text = str(data.get("feedback",""))
	# Replay tape is presentation-only; a new clip begins at the restored frame.
	if pitch_pending or active_play or pending:
		begin_recording()
	refresh()
	review_focus_suspended = false
	live_checkpoint_restored = true
	if paused_play:
		show_normal_timeout("中断した試合を復元しました。")
	if not saved_selected.is_empty():
		runner_map.selected_slots.assign(saved_selected)
		runner_map.queue_redraw()
	update_overlay(active_play)
	return true
