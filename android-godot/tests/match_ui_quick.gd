extends SceneTree
const State = preload("res://engine/match_state.gd")
const ClubhouseUI = preload("res://ui/clubhouse_panel.gd")
const Save = preload("res://engine/match_save.gd")
const PlateView = preload("res://visual/plate_view.gd")
const Controls = preload("res://engine/control_settings.gd")
var failed := false
var normal_hud_cases := 0
var normal_hud_hands := 0
var normal_tempo_complete := false
var normal_runner_gesture_complete := false
func _initialize() -> void:
	call_deferred("run")
func check(ok: bool, message: String) -> void:
	if not ok:
		failed = true
		push_error(message)
func settle() -> void:
	for i in range(3):
		await process_frame
func run() -> void:
	var state := State.new(3,3)
	state.roster_mode = true
	var panel := ClubhouseUI.new()
	root.add_child(panel)
	await settle()
	for dimensions in [Vector2i(640,1136),Vector2i(780,1690),Vector2i(824,1800)]:
		root.size = dimensions
		await settle()
		panel.present_bench(state,0,{"run":"走塁:自動"})
		await settle()
		check(panel.choice_player.item_count==7,"bench available players")
		check(root.get_visible_rect().grow(2).encloses(panel.close_button.get_global_rect()),"bench close reachable")
		var snapshot := state.snapshot()
		panel.select_bench_tab(1)
		panel.select_bench_tab(2)
		check(state.snapshot()==snapshot,"bench tabs read only")
		panel.dismiss()
		check(not panel.visible,"bench close")
		state.finished = true
		panel.present_result(state,0)
		await settle()
		check(panel.result_home_button.visible,"fixed home button")
		check(root.get_visible_rect().grow(2).encloses(panel.result_home_button.get_global_rect()),"result home reachable")
		snapshot = state.snapshot()
		panel.select_result_tab(1)
		panel.switch_side(1)
		panel.select_result_tab(2)
		check(state.snapshot()==snapshot,"result tabs read only")
		panel.dismiss()
		state.finished = false
	panel.free()
	await check_normal_hud()
	await check_normal_tempo()
	await check_runner_gesture()
	check(normal_hud_cases==6 and normal_hud_hands==2 and normal_tempo_complete and normal_runner_gesture_complete,"every normal-match fixture must run to completion")
	print("NORMAL_MATCH_UI_COVERAGE "+JSON.stringify({"screen_hand_cases":normal_hud_cases,"completed_hands":normal_hud_hands,"tempo_completed":normal_tempo_complete,"runner_gesture_completed":normal_runner_gesture_complete}))
	print("NIGHTBALL match UI: ","FAIL" if failed else "PASS")
	quit(1 if failed else 0)

# Exercise the actual match scene without starting or committing a pitch.
func check_normal_hud() -> void:
	Save.active_slot = 0
	for left in [false,true]:
		# CI uses a dedicated temporary XDG_DATA_HOME. Start each fixture with
		# a fresh persisted checkpoint so _ready cannot restore another case's
		# interrupted state. The real restoration tests remain independent.
		check(Save.save(State.new(3,3),false),"fresh HUD fixture checkpoint")
		var game = load("res://scenes/match.tscn").instantiate()
		game.control_options["auto_pitch"] = false
		game.control_options["left_handed"] = left
		game.control_options["shift"] = 64.0
		game.control_options["lift"] = 80.0
		game.control_options["vibration"] = false
		game.control_options["release_action"] = false
		game.graphics_options["quality"] = 0
		root.add_child(game)
		game.set_physics_process(false)
		game.stop_cinematic()
		game.highlight.dismiss()
		# _ready() may restore a persisted review/timeout from the user's slot.
		# This fixture tests a fresh normal HUD, so isolate it from that overlay.
		game.clubhouse.hide()
		game.detail_panel.hide()
		game.paused_play = false
		game.half_wait = false
		game.normal_fast_forward = false
		game.fast_forward_request = -1
		game.active_play = false
		game.pending = false
		game.pitch_pending = false
		game.save_failed = false
		game.archive_save_failed = false
		game.replay.active = false
		game.loose_recovery_event = ""
		game.abs_call = ""
		game.state = State.new(3,3)
		game.user_side = 0
		game.reset_field()
		game.sim.phase = "idle"
		game.refresh()
		await settle()
		check(game.normal_match_hud and not game.count_strip.compact and game.count_strip.web_normal and not game.pitcher_card.compact and game.pitcher_card.web_normal and game.batter_card.web_normal,"Web v323 score cube and broadcast player cards")
		var top_actions: Array[String] = []
		for child in game.navigation.get_children():
			if child is Button and child.visible:
				top_actions.append(str(child.text))
		check(top_actions.size()==4 and top_actions.has("中断") and top_actions.has("照準") and top_actions.has("交代") and top_actions.has("設定"),"normal topbar is reduced to four deliberate actions")
		check(not game.replay_button.visible and not game.pause_button.visible and not game.hud_detail_button.visible and not game.hud_role.visible,"secondary controls no longer crowd the Web-style topbar")
		var before_gameplay := {"pitches":game.state.pitches,"balls":game.state.balls,"strikes":game.state.strikes,"outs":game.state.outs,"half":game.state.half,"inning":game.state.inning,"scores":game.state.scores.duplicate(),"bases":game.state.bases.duplicate()}
		game.settings_button.pressed.emit()
		await settle()
		var settings_open: bool = game.paused_play and game.clubhouse.visible and game.clubhouse.mode=="SETTINGS"
		var after_settings := {"pitches":game.state.pitches,"balls":game.state.balls,"strikes":game.state.strikes,"outs":game.state.outs,"half":game.state.half,"inning":game.state.inning,"scores":game.state.scores.duplicate(),"bases":game.state.bases.duplicate()}
		check(settings_open and after_settings==before_gameplay,"topbar settings opens TIME OUT settings without consuming a pitch")
		if settings_open:
			game.clubhouse.close_button.pressed.emit()
			await settle()
			check(game.paused_play and game.clubhouse.mode=="TIMEOUT","settings returns to TIME OUT")
			game.clubhouse.close_button.pressed.emit()
			await settle()
			check(not game.paused_play and {"pitches":game.state.pitches,"balls":game.state.balls,"strikes":game.state.strikes,"outs":game.state.outs,"half":game.state.half,"inning":game.state.inning,"scores":game.state.scores.duplicate(),"bases":game.state.bases.duplicate()}==before_gameplay,"TIME OUT resume preserves the same pitch state")
		for dimensions in [Vector2i(640,1136),Vector2i(780,1690),Vector2i(824,1800)]:
			root.size = dimensions
			game.state.half = 0
			game.reset_field()
			game.refresh()
			await settle()
			check(game.pitch_grid.visible and not game.pitch_grid.interactive and not game.pitch_grid.show_selected and is_equal_approx(game.pitch_grid.scale.x,0.70) and not game.atbat_chart.visible and game.batter_card.visible,"Web batting shows only a compact read-only opposing repertoire")
			for pitch in game.pitch_keys:
				if pitch.visible:
					check(pitch.disabled and not pitch.button_pressed and pitch.mouse_filter==Control.MOUSE_FILTER_IGNORE,"opponent deck never reveals or chooses CPU pitch")
			var batting_speed_panel := game.pitch_caption.get_parent().get_parent() as Control
			check(not batting_speed_panel.visible,"no hidden delivery information before batting")
			var next_rect: Rect2 = game.pitch_button.get_global_rect()
			check(game.pitch_button.visible and root.get_visible_rect().grow(2).encloses(next_rect) and not next_rect.intersects(game.batter_card.get_global_rect()) and not next_rect.intersects(game.swing_button.get_global_rect()) and not next_rect.intersects(game.run_mode_button.get_global_rect()),"manual next pitch clears batter and other controls on every screen and hand")
			game.pad_toggle.button_pressed = true
			await settle()
			next_rect = game.pitch_button.get_global_rect()
			check(game.bottom_panel.visible and game.pitch_button.visible and not next_rect.intersects(game.bottom_panel.get_global_rect()) and not next_rect.intersects(game.swing_button.get_global_rect()) and not next_rect.intersects(game.batter_card.get_global_rect()),"manual next pitch clears optional batting pad")
			game.pad_toggle.button_pressed = false
			await settle()
			check(game.hud_role.text=="攻撃" and game.count_strip.user_side==0 and game.run_mode_button.visible,"attack header and reachable running mode")
			check(game.tempo_button.visible and game.tempo_button.get_parent()==game.hud_root and not game.bottom_panel.visible,"speed reachable without optional aim pad")
			game.result_wait_left = 0.2
			check(not game.field_aim_allowed(),"batting result cannot start a new field gesture")
			game.result_wait_left = 0.0
			var bat_target := Vector2(-0.08,1.03)
			var bat_point: Vector2 = game.camera.unproject_position(PlateView.point(bat_target))
			check(game.field_press(31,bat_point,true),"batting touch uses same direct zone")
			check(game.pitch_touch_direct and game.aim.distance_to(bat_target)<0.0001 and game.overlay.aim.distance_to(bat_target)<0.0001,"batting direct aim and immediate display")
			check(game.field_release(31,bat_point,true,true) and not game.pending,"cancelled batting aim does not trigger pitch")
			game.state.half = 1
			game.reset_field()
			game.sim.phase = "idle"
			game.refresh()
			await settle()
			check(game.hud_role.text=="守備" and game.pitch_grid.visible and game.pitch_grid.interactive and is_equal_approx(game.pitch_grid.scale.x,1.0),"full-size selectable bank on defense")
			check(not game.shift_button.visible and game.normal_shift_buttons.size()==3 and not game.intentional_walk_button.visible,"Web direct defense shift controls replace cycle in primary HUD")
			var alignment_snapshot: Dictionary = game.state.snapshot()
			game.normal_shift_buttons[0].pressed.emit()
			check(game.defense_shift==2 and game.normal_shift_buttons[0].button_pressed,"deep shift direct selection")
			game.normal_shift_buttons[1].pressed.emit()
			check(game.defense_shift==1 and game.normal_shift_buttons[1].button_pressed and not game.normal_shift_buttons[0].button_pressed,"infield shift direct selection")
			game.normal_shift_buttons[1].pressed.emit()
			check(game.defense_shift==0 and game.state.snapshot()==alignment_snapshot,"second tap clears shift without changing game state")
			await settle()
			var view := root.get_visible_rect().grow(2)
			var score_rect: Rect2 = game.count_strip.get_global_rect()
			var pitcher_rect: Rect2 = game.pitcher_card.get_global_rect()
			var batter_rect: Rect2 = game.batter_card.get_global_rect()
			var result_panel := game.pitch_caption.get_parent().get_parent() as Control
			var result_rect: Rect2 = result_panel.get_global_rect()
			check(view.encloses(score_rect) and view.encloses(pitcher_rect) and view.encloses(batter_rect) and view.encloses(result_rect),"all four Web HUD corners inside safe viewport")
			check(score_rect.get_center().x<pitcher_rect.get_center().x and batter_rect.get_center().x<result_rect.get_center().x and batter_rect.position.y>pitcher_rect.end.y and not score_rect.intersects(pitcher_rect) and not batter_rect.intersects(result_rect),"score and pitcher top, batter and pitch result bottom for both hands")
			var deck: Rect2 = game.pitch_grid.get_global_rect()
			check(not deck.intersects(score_rect) and not deck.intersects(pitcher_rect) and not deck.intersects(batter_rect) and not deck.intersects(result_rect),"pitch deck clear of broadcast corners")
			if not game.normal_palette_hits_zone(game.normal_palette_area(game.pitch_grid.compact_dimensions(),true)):
				check(game.pitch_grid.position.is_equal_approx(Vector2(28,359)),"unobstructed pitch deck follows Web upper-left")
			var aim_point: Vector2 = game.camera.unproject_position(PlateView.point(Vector2(0.0,0.94)))
			check(game.field_contains(aim_point),"center plate not blocked by HUD "+str(dimensions)+" left="+str(left))
			check(game.pitch_hint.visible and game.pitch_hint.text.contains("狙って投げる"),"manual pitch hint respects saved release setting")
			check(not game.status.visible and not game.feedback.visible,"manual ready screen has no duplicate upper instructions")
			check(not game.pitch_hint.get_global_rect().intersects(score_rect) and not game.pitch_hint.get_global_rect().intersects(pitcher_rect),"pitch hint clears both upper cards")
			for shift in game.normal_shift_buttons:
				check(not shift.get_global_rect().intersects(deck) and not shift.get_global_rect().intersects(game.pitch_hint.get_global_rect()),"direct shift stays clear of deck and hint")
			game.pad_toggle.button_pressed = true
			await settle()
			check(game.bottom_panel.visible and game.pitch_hint.visible and not game.pitch_hint.get_global_rect().intersects(game.bottom_panel.get_global_rect()) and not game.pitch_grid.get_global_rect().intersects(game.bottom_panel.get_global_rect()),"optional pad retains distinct pitch bank and cue")
			game.pad_toggle.button_pressed = false
			await settle()
			var nominal: Dictionary = game.selected_pitch_preview()
			check(float(nominal.get("kmh",0.0))>0.0 and game.speed_value.text.contains("km/h"),"nominal selected pitch speed is available")
			check(game.pitch_break_label({"bx":0.55,"by":0.25})=="右下変化2" and game.pitch_break_label({"bx":-0.55,"by":0.25})=="左下変化2","mirrored v323 break direction and level")
			check(game.pitch_break_label({"bx":0.0,"by":-0.13},"FAST")=="直球","fastball nominal rise does not count as breaking level")
			check(game.pitch_break_arrow({"bx":0.55,"by":0.25},"SLIDER")=="↘" and game.pitch_break_arrow({"bx":-0.55,"by":0.25},"SLIDER")=="↙" and game.pitch_break_arrow({},"FAST")=="↑","nominal Web break arrows mirror correctly")
			check(game.count_strip.compact_mark_color(Color.WHITE).get_luminance()<0.38,"bright team marks readable against white badge")
			check(game.field_press(21,aim_point,true),"direct zone touch starts aim")
			check(game.pitch_touch_direct and game.aim.distance_to(Controls.AIM_CENTER)<0.0001,"direct zone touch ignores thumb offset")
			var desired := Vector2(0.15,1.10)
			var release_point: Vector2 = game.camera.unproject_position(PlateView.point(desired))
			game.field_move(release_point,true)
			check(game.aim.distance_to(desired)<0.0001 and game.overlay.aim.distance_to(desired)<0.0001,"direct drag updates projected target immediately")
			check(game.aim_course_text()=="ゾーン内・高め" and game.pitch_hint.tooltip_text.contains("高め"),"pitch target cue follows actual vertical location")
			var committed_pitch: int = game.kind.selected
			var ring_before: Dictionary = game.pitch_grid.ring_positions.duplicate()
			for alternate in range(game.pitch_grid.ids.size()):
				if alternate!=committed_pitch and game.pitch_grid.keys[alternate].visible:
					game.pitch_grid.keys[alternate].set_pressed_no_signal(true)
					game.select_pitch_index(alternate)
					check(game.kind.selected==committed_pitch and game.pitch_grid.selected==committed_pitch and game.pitch_grid.keys[committed_pitch].button_pressed and game.pitch_grid.ring_positions==ring_before,"second finger cannot switch pitch during owned aim")
					break
			check(not game.field_release(22,aim_point,true),"second finger cannot release pitch")
			check(game.field_release(21,release_point,true) and not game.pending and game.pitch_touch_owner==-1,"release-action OFF aims only")
			# Keep the configured thumb correction when a gesture begins
			# outside the strike zone. Check both hands and every screen ratio.
			var offset := Controls.adjusted(Vector2.ZERO,root.get_visible_rect().size.x,game.control_options,true)
			var far_target := Vector2(0.0,0.62)
			var finger: Vector2 = game.camera.unproject_position(PlateView.point(far_target))-offset
			check(not game.pitch_zone_rect().has_point(finger),"thumb fixture begins outside zone")
			check(game.gesture.begin(23),"thumb gesture owner")
			game.field_move(finger,true)
			check(not game.pitch_touch_direct and game.aim.distance_to(far_target)<0.0001,"legacy thumb correction retained outside zone")
			check(game.field_release(23,finger,true,true) and not game.pending and not game.field_release(23,finger,true),"cancelled/stale release cannot pitch")
			check(game.field_press(-2,aim_point,false),"mouse aim acquires gesture")
			check(game.aim.distance_to(Controls.AIM_CENTER)<0.0001,"mouse input never receives mobile thumb correction")
			check(game.field_release(-2,aim_point,false,true) and not game.pending,"mouse cancellation cannot pitch")
			check(view.encloses(game.count_strip.get_global_rect()) and view.encloses(game.swing_button.get_global_rect()),"score and primary action on screen")
			check(not game.swing_button.get_global_rect().intersects(result_rect) and not game.swing_button.get_global_rect().intersects(batter_rect),"manual pitch action clears both lower cards on all screen ratios and hands")
			var visible_count := 0
			for key in game.pitch_keys:
				if key.is_visible_in_tree():
					visible_count += 1
					check(view.encloses(key.get_global_rect()) and not key.get_global_rect().intersects(game.swing_button.get_global_rect()),"available pitch fits clear of primary action")
			check(visible_count==game.current_repertoire.size(),"all available pitches preserved")
			game.pitch_grid.set_normal_directional(true)
			check(game.pitch_grid.ring_active() and game.pitch_grid.ring_positions.size()==visible_count and game.pitch_grid.ring_arrows.size()==visible_count,"every repertoire pitch has its own arrow and pill")
			if visible_count==4 and ["FAST","SLIDER","CURVE","CHANGE"].all(func(id: String): return game.current_repertoire.has(id)):
				check(game.pitch_grid.ring_positions["FAST"]==Vector2(272,81) and game.pitch_grid.ring_positions["SLIDER"]==Vector2(96,248) and game.pitch_grid.ring_positions["CURVE"]==Vector2(429,333) and game.pitch_grid.ring_positions["CHANGE"]==Vector2(227,425),"four-pitch deck matches Web v323 source positions")
			var source_dimensions: Vector2 = game.pitch_grid.compact_dimensions()
			check(source_dimensions.x==528.0 and source_dimensions.y in [408.0,464.0],"source deck uses 528px width and 408/464px height")
			var seen_rects: Array[Rect2] = []
			for key in game.pitch_keys:
				if key.visible:
					var bounds: Rect2 = Rect2(key.position,key.size)
					check(Rect2(Vector2.ZERO,source_dimensions).grow(0.1).encloses(bounds),"ring pill fits source deck")
					for prior in seen_rects:
						check(not bounds.intersects(prior),"ring pills never overlap")
					check(key.text.find("\n")==-1 and key.size==game.pitch_grid.NORMAL_PILL_SIZE,"Web ring names are single-line, 192x76 touch targets")
					seen_rects.append(bounds)
			game.pitch_grid.set_normal_directional(false)
			game.refresh()
			for i in range(game.pitch_grid.ids.size()):
				var id: String = game.pitch_grid.ids[i]
				if id in game.current_repertoire:
					var cue: String = str(game.pitch_grid.compact_cues.get(id,""))
					check(not cue.is_empty() and (game.pitch_grid.keys[i].text==game.pitch_grid.NAMES[id] if game.pitch_grid.ring_active() else game.pitch_grid.keys[i].text.ends_with("\n"+cue)),"ring separates name from arrow; fallback exposes nominal direction")
			check(game.contact_direction_text(-25.0)=="左方向" and game.contact_direction_text(25.0)=="右方向" and game.contact_direction_text(0.0)=="中方向","contact spray uses native field direction")
			check(game.pitcher_card.compact_rating_text().contains("体"),"pitcher card contains actual stamina percentage")
			var profile_snapshot: Dictionary = game.state.snapshot()
			var adjusted: Dictionary = game.matchup_batter_profile({"hand":"R","contact":65,"power":65},{"hand":"L"},"")
			check(float(adjusted["contact"])==68.0 and float(adjusted["power"])==67.0 and game.state.snapshot()==profile_snapshot,"HUD can read the actual platoon modifier without changing game state")
			game.sim.exit_kmh = 137.0
			game.sim.launch_angle = 17.0
			game.sim.timing_ms = 14.0
			game.sim.contact_error = 0.04
			check(game.normal_contact_result_feedback(true).contains("137 km/h") and game.normal_contact_result_feedback(true).contains("早め +14ms") and not game.normal_contact_result_feedback(false).contains("ミート"),"actual contact measurements and only own swing timing")
			game.sim.exit_kmh = 0.0
			var snapshot: Dictionary = game.state.snapshot()
			game.hud_detail_button.button_pressed = true
			await settle()
			check(game.atbat_chart.visible and game.pitcher_meta.visible and game.shift_button.visible,"secondary controls can be opened")
			check(not game.swing_button.visible and not game.pitch_grid.visible and not game.field_aim_allowed(),"expanded tactics own the action surface")
			game.start()
			check(not game.pending and not game.pitch_pending and game.state.snapshot()==snapshot,"no accidental pitch while tactics open")
			game.hud_detail_button.button_pressed = false
			await settle()
			check(not game.atbat_chart.visible and game.state.snapshot()==snapshot,"HUD toggling preserves game state")
			game.active_play = true
			game.refresh()
			await settle()
			check(not game.pitch_grid.visible and not game.pitcher_card.visible and not game.batter_card.visible and not game.swing_button.visible,"live ball leaves field visible")
			check(game.normal_live_hint.visible and game.runner_map.visible and game.runner_map.defense_view and not game.runner_map.interactive,"manual defense shows opponent runners without running input")
			check(view.encloses(game.runner_map.get_global_rect()) and not game.runner_map.get_global_rect().intersects(game.normal_live_hint.get_global_rect()),"defensive map and throw guidance separated")
			for base_button in game.defense_base_buttons:
				check(base_button.visible and view.encloses(base_button.get_global_rect()) and not base_button.get_global_rect().intersects(game.runner_map.get_global_rect()),"four reachable throw destinations clear of opponent map")
			check(1 in game.runner_map.defense_bases and game.runner_map.size.x==280.0,"larger defensive diamond has a directly actionable first base")
			var canceled_tap := InputEventScreenTouch.new()
			canceled_tap.index = 40
			canceled_tap.position = game.runner_map.local_from_map(game.runner_map.BASES[1])
			canceled_tap.pressed = true
			game.runner_map._gui_input(canceled_tap)
			check(game.runner_map.defense_pointer==40,"defense map acquires own pointer")
			var throw_before: int = game.throw_choice
			game.cancel_inputs()
			canceled_tap.pressed = false
			game.runner_map._gui_input(canceled_tap)
			check(game.runner_map.defense_pointer==-1 and game.throw_choice==throw_before,"scene cancellation prevents stale throw release")
			var tap := InputEventScreenTouch.new()
			tap.index = 41
			tap.position = game.runner_map.local_from_map(game.runner_map.BASES[1])
			tap.pressed = true
			game.runner_map._gui_input(tap)
			tap.pressed = false
			game.runner_map._gui_input(tap)
			check(game.defense_base_buttons[0].text.contains("予約"),"diamond tap reserves throw through production callback")
			check(game.runner_map.defense_destination==1 and game.normal_live_hint.text.contains(game.Tactics.BASE_NAMES[0]),"selected throw base also highlighted on diamond")
			game.field.possession = true
			game.field.throw_duration = 0.5
			game.sim.phase = "hit"
			game.update_overlay(true)
			check(game.overlay.live_throw_hint and not game.overlay.live_ball_hint,"actual throw visibility marker, not contact forecast")
			game.field.possession = false
			game.field.throw_duration = 0.0
			game.sim.phase = "idle"
			game.active_play = false
			game.refresh()
			normal_hud_cases += 1
		# The actual runner map must remove retired slots and stale pointers.
		game.state.half = 0
		game.reset_field()
		game.active_play = true
		game.field.manual_running = true
		game.refresh()
		check(game.runner_map.visible and not game.runner_map.defense_view and game.runner_map.interactive,"attack map restored and accepts only own runners")
		check(not game.group_advance.visible and not game.group_return.visible,"Web group actions hidden until runners are selected")
		var map_view := root.get_visible_rect().grow(2)
		for command in [game.advance_button,game.hold_button,game.return_button,game.group_advance,game.group_return]:
			check(map_view.encloses(command.get_global_rect()) and not command.get_global_rect().intersects(game.runner_map.get_global_rect()),"runner command reachable without overlapping map")
		check(not game.group_advance.get_global_rect().intersects(game.advance_button.get_global_rect()) and not game.group_return.get_global_rect().intersects(game.advance_button.get_global_rect()),"group and batter command surfaces separated")
		# Match the typed production API even when called through a dynamic scene instance.
		var progress: Array[float] = [1.1,2.2]
		var runner_slots: Array[int] = [0,1]
		game.runner_map.update_positions(progress,runner_slots)
		game.runner_map.selected_slots.assign(runner_slots)
		game.runner_map.gesture_slot = 1
		game.runner_map.pointer = 45
		progress.assign([1.2])
		runner_slots.assign([0])
		game.runner_map.update_positions(progress,runner_slots)
		check(game.runner_map.selected_slots==[0] and game.runner_map.pointer==-1,"retired runner cannot receive stale group or swipe command")
		game.field.source_retired_batter = true
		game.refresh_tactics()
		check(game.advance_button.disabled and game.hold_button.disabled and game.return_button.disabled,"retired batter runner cannot receive commands")
		var old_limit: int = game.field.run_limit
		game.change_run_limit(1)
		check(game.field.run_limit==old_limit,"retired batter runner ignores direct command callback")
		game.field.source_retired_batter = false
		game.field.outcome = "OUT"
		game.refresh_tactics()
		check(not game.runner_map.interactive and not game.normal_runner_commands_allowed(),"resolved play rejects stale runner commands")
		game.command_map_batter(3)
		game.command_selected_runners(true)
		check(game.field.run_limit==old_limit,"resolved-play callbacks preserve runner command")
		game.field.outcome = ""
		game.active_play = false
		game.state.half = 1
		game.reset_field()
		game.refresh()
		# One real manual delivery. Releasing once locks the chosen course;
		# the windup cue must follow the existing motion clock exactly.
		game.control_options["release_action"] = true
		game.refresh()
		var target := Vector2(-0.10,1.04)
		var point: Vector2 = game.camera.unproject_position(PlateView.point(target))
		check(game.field_press(24,point,true),"release-action ON begins valid aim")
		check(game.field_release(24,point,true) and game.pending and game.pitch_pending,"release-action ON begins one delivery")
		check(not game.field_release(24,point,true),"duplicate release rejected during delivery")
		check(game.batter_aim.distance_to(target)<0.0001,"delivery captures direct target")
		game.set_player_aim(Vector2(0.2,0.7))
		check(game.aim.distance_to(target)<0.0001,"locked target cannot move during delivery")
		game.elapsed = game.Athlete.Forms.windup_seconds(game.pitcher.from_set)*0.5
		game.update_overlay(false)
		check(game.overlay.manual_pitch_feedback and game.overlay.pitch_target_locked and not game.overlay.show_forecast and is_equal_approx(game.overlay.progress,0.5),"single locked target and actual windup progress")
		game.release_pitch()
		game.update_overlay(false)
		check(game.sim.phase=="pitch" and game.overlay.pitch_released and not game.overlay.show_forecast,"released ball has no duplicate target forecast")
		game.free()
		await settle()
		normal_hud_hands += 1

# Pacing and queued auto-defense stop use the real scene and input guards.
func check_normal_tempo() -> void:
	Save.active_slot = 0
	check(Save.save(State.new(3,3),false),"fresh tempo fixture checkpoint")
	var game = load("res://scenes/match.tscn").instantiate()
	game.control_options["auto_pitch"] = true
	game.control_options["vibration"] = false
	game.graphics_options["quality"] = 0
	root.add_child(game)
	game.set_physics_process(false)
	game.stop_cinematic()
	game.highlight.dismiss()
	game.state = State.new(3,3)
	game.user_side = 0
	game.state.half = 1
	game.reset_field()
	game.sim.phase = "idle"
	game.refresh()
	await settle()
	game.set_auto_defense(true)
	game.pending = true
	game.pitch_pending = true
	game.on_auto_defense_toggled(false)
	check(game.auto_defense and game.normal_auto_stop_requested,"auto defense stop is queued, not applied during flight")
	game.on_auto_defense_toggled(false)
	check(game.auto_defense and not game.normal_auto_stop_requested,"queued stop can be cancelled")
	game.on_auto_defense_toggled(false)
	game.pending = false
	game.pitch_pending = false
	game.result_wait_left = 0.0
	game.tick_auto_start(0.0)
	check(not game.auto_defense and not game.pending and not game.normal_auto_stop_requested,"auto defense stops at next idle boundary")
	game.loose_recovery_event = "STRIKE"
	game.loose_recovery_manual = true
	game.refresh()
	check(game.pitch_button.visible and not game.pitch_button.disabled and game.pitch_button.text=="一塁送球","uncaught third strike still offers first-base throw after HUD refresh")
	game.pitch_button.pressed.emit()
	check(game.loose_throw_pressed,"loose-ball action reaches original callback")
	game.loose_recovery_event = ""
	game.state.half = 0
	game.reset_field()
	game.refresh()
	game.idle_clock = 0.0
	# Simulate a failed checkpoint at an idle boundary. A retry may write
	# the state but must never start a pitch or alter its counters.
	game.state.match_id = "31313131313131313131313131313131"
	game.save_failed = true
	game.refresh()
	var snapshot: Dictionary = game.state.snapshot()
	game.tick_auto_start(2.0)
	check(not game.pending and game.idle_clock==0.0 and not game.field_aim_allowed() and game.pitch_button.visible and game.pitch_button.text=="保存を再試行","failed save stops automatic pitches and offers retry")
	game.pitch_button.pressed.emit()
	check(not game.save_failed and not game.pending and not game.pitch_pending and game.state.snapshot()==snapshot,"successful save retry consumes no pitch")
	# Real header action must stop before leaving; dismissing the TIMEOUT
	# panel resumes the same state without generating a pitch.
	game.home_button.pressed.emit()
	await settle()
	check(game.paused_play and game.clubhouse.visible and game.clubhouse.mode=="TIMEOUT","interrupt opens TIME OUT instead of immediately leaving")
	check(game.clubhouse.result_home_button.visible and not game.clubhouse.result_home_button.disabled,"explicit save and leave is reachable")
	check(root.get_visible_rect().grow(2).encloses(game.clubhouse.close_button.get_global_rect()),"timeout resume reachable")
	game._physics_process(2.0)
	check(game.state.snapshot()==snapshot and not game.pending,"timeout freezes auto delivery")
	var settings_button := game.clubhouse.find_child("Timeout_settings",true,false) as Button
	check(settings_button!=null,"in-match settings reachable")
	settings_button.pressed.emit()
	check(game.clubhouse.mode=="SETTINGS" and game.paused_play,"settings keeps TIME OUT active")
	var before_controls: Dictionary = game.control_options.duplicate(true)
	var before_rate: float = game.practice_speed
	var before_sound: bool = game.audio.enabled
	game.clubhouse.timeout_draft["left_handed"] = not bool(before_controls["left_handed"])
	game.clubhouse.timeout_rate = 0.65
	game.clubhouse.timeout_sound = false
	game.clubhouse.timeout_draft["release_action"] = false
	game.clubhouse.timeout_draft["hud_scale"] = 90
	game.clubhouse.timeout_draft["controls_scale"] = 85
	game.clubhouse.timeout_draft["sound_volume"] = 35
	game.clubhouse.timeout_draft["crowd_volume"] = 45
	game.clubhouse.timeout_draft["batting_assist"] = true
	var settings_apply := game.clubhouse.find_child("TimeoutSettingsApply",true,false) as Button
	settings_apply.pressed.emit()
	check(game.clubhouse.mode=="TIMEOUT" and game.paused_play and game.state.snapshot()==snapshot,"settings apply does not resume or consume a pitch")
	check(game.left_handed!=bool(before_controls["left_handed"]) and is_equal_approx(game.practice_speed,1.0) and not game.audio.enabled,"real handedness and sound updated; normal pitch rate stays fixed")
	check(game.swing_button.anchor_left==(0.0 if game.left_handed else 1.0) and game.bottom_panel.anchor_left==(1.0 if game.left_handed else 0.0),"live handedness layout mirrors primary action and pad")
	check(Controls.read()["left_handed"]==game.left_handed,"operation settings persisted")
	check(Controls.read()["hud_scale"]==90 and Controls.read()["controls_scale"]==85 and bool(Controls.read()["batting_assist"]),"new Web settings persisted")
	check(is_equal_approx(game.audio.master_volume,0.35) and is_equal_approx(game.audio.crowd_volume,0.45),"audio settings applied to production mixer")
	game.on_timeout_action("settings")
	game.apply_timeout_settings(before_controls,before_rate,before_sound)
	game.on_timeout_action("guide")
	check(game.clubhouse.mode=="GUIDE" and game.paused_play,"guide reachable")
	game.clubhouse.dismiss()
	game.on_timeout_action("roster")
	game.clubhouse.select_timeout_roster_side(1)
	check(game.clubhouse.mode=="ROSTER" and game.state.snapshot()==snapshot,"both roster pages are read-only")
	game.clubhouse.dismiss()
	game.on_timeout_action("records")
	game.clubhouse.select_history_filter(2)
	game.clubhouse.select_result_tab(1)
	game.clubhouse.switch_side(0)
	game.clubhouse.select_result_tab(2)
	check(game.clubhouse.mode=="RECORDS" and game.state.snapshot()==snapshot,"live records and all stats tabs read-only")
	game.clubhouse.dismiss()
	game.on_timeout_action("bench")
	check(game.clubhouse.mode=="BENCH" and game.paused_play,"bench reachable without resuming")
	game.clubhouse.dismiss()
	game.on_timeout_action("tactics")
	check(game.clubhouse.mode=="BENCH" and game.clubhouse.bench_tab==1 and game.paused_play,"tactics reached from TIME OUT")
	game.clubhouse.dismiss()
	game.on_timeout_action("restart")
	check(game.clubhouse.mode=="RESTART" and game.state.snapshot()==snapshot,"restart requires explicit confirmation")
	game.clubhouse.dismiss()
	check(game.clubhouse.mode=="TIMEOUT" and game.paused_play,"cancel restart returns to TIME OUT")
	game.clubhouse.close_button.pressed.emit()
	check(not game.paused_play and not game.clubhouse.visible and game.state.snapshot()==snapshot,"timeout resume preserves state")
	print("NORMAL_MATCH_TIMEOUT_MENU PASS")
	game.hud_detail_button.button_pressed = true
	game.tick_auto_start(2.0)
	check(not game.pending and game.idle_clock==0.0 and game.state.snapshot()==snapshot,"expanded tactics hold auto pitch")
	game.hud_detail_button.button_pressed = false
	game.tick_auto_start(0.89)
	check(not game.pending and game.state.snapshot()==snapshot and game.feedback.text.contains("投球開始まで"),"v323 900ms ready window retains state and shows countdown")
	game.tick_auto_start(0.02)
	check(game.pending and game.pitch_pending and game.state.snapshot()==snapshot,"automatic pitch begins once at new ready delay")
	game.toggle_pause()
	check(game.paused_play and not game.normal_timeout_can_edit(),"live delivery cannot edit substitutions")
	game.on_timeout_action("records")
	check(game.clubhouse.mode=="RECORDS" and game.pending and game.pitch_pending,"read-only records available during an interrupted pitch")
	game.clubhouse.dismiss()
	game.clubhouse.dismiss()
	check(not game.paused_play and game.pending and game.pitch_pending and game.state.snapshot()==snapshot,"resume returns to exact interrupted delivery")
	game.control_options["release_action"] = true
	game.release_pitch()
	var previous_kmh: float = game.sim.pitch_kmh
	game.sim.phase = "miss"
	game.update_speed_panel()
	check(game.speed_value.text=="%.0f km/h" % previous_kmh,"miss retains actual delivered pitch speed")
	check(game.delivered_pitch_detail()=="変化%dcm / %drpm" % [roundi(game.sim.pitch_bend.length()*20.4),game.sim.pitch_rpm],"actual delivered break and spin use v323 units")
	game.sim.phase = "pitch"
	game.sim.step(game.sim.pitch_duration*0.98)
	var point: Vector2 = game.camera.unproject_position(PlateView.point(Controls.AIM_CENTER))
	check(game.field_press(91,point,true) and game.pitch_touch_direct,"live batting uses the projected direct zone")
	check(game.field_release(91,point,true) and game.did_swing and not game.field_release(91,point,true),"live batting release swings once; stale release ignored")
	check(not game.field_aim_allowed() and not game.field_press(92,point,true),"committed swing cannot acquire another gesture")
	game.free()
	await settle()
	normal_tempo_complete = true

# Real runner-map pointer events; a moving runner crosses a bag while held.
func check_runner_gesture() -> void:
	var map = preload("res://ui/runner_map.gd").new()
	map.normal_compact = true
	root.add_child(map)
	map.size = Vector2(200,200)
	map.set_interactive(true)
	var progress: Array[float] = [1.8]
	var slots: Array[int] = [1]
	var commands: Array = []
	map.runner_command.connect(func(slot: int,bag: int): commands.append([slot,bag]))
	map.update_positions(progress,slots)
	var down := InputEventScreenTouch.new()
	down.index = 13
	down.pressed = true
	down.position = map.point(1.8)
	map._gui_input(down)
	var drag := InputEventScreenDrag.new()
	drag.index = 13
	drag.position = down.position+Vector2(-60,60)
	map._gui_input(drag)
	check(map.drag_moved and map.pointer==13,"drag guide follows owned pointer")
	progress[0] = 2.1
	map.update_positions(progress,slots)
	var up := InputEventScreenTouch.new()
	up.index = 13
	up.pressed = false
	up.position = drag.position
	map._gui_input(up)
	check(commands==[[1,3]] and map.pointer==-1,"swipe destination uses current runner position after crossing base")
	# A drag that returns to its origin is not a tap/selection.
	down.position = map.point(2.1)
	map._gui_input(down)
	drag.position = down.position+Vector2(45,45)
	map._gui_input(drag)
	up.position = down.position
	map._gui_input(up)
	check(map.selected_slots.is_empty() and commands.size()==1,"drag back to origin does not toggle runner")
	map._gui_input(down)
	up.canceled = true
	map._gui_input(up)
	check(map.pointer==-1 and map.selected_slots.is_empty() and commands.size()==1,"canceled swipe never issues a command")
	check(map.motion_tint(-0.1)==Color("#d4b0ff") and map.motion_tint(0.1)!=map.motion_tint(-0.1),"returning runner has distinct Web-style color")
	map.defense_view = true
	map._gui_input(down)
	check(map.pointer==-1,"defense map cannot acquire runner input even with stale interactive flag")
	map.defense_view = false
	map.set_runner_states({1:"read"})
	check(map.runner_states[1]=="read" and map.runner_state_tint("read")==Color("#b4f4ff") and map.runner_state_tint("tag")==Color("#ff7777"),"reading and tag-up markers use separate Web colors")
	map._gui_input(down)
	map.cancel_live_inputs()
	up.canceled = false
	up.position = down.position+Vector2(-60,60)
	map._gui_input(up)
	check(map.pointer==-1 and map.gesture_slot==-1 and commands.size()==1,"cancellation invalidates live runner release")
	map._gui_input(down)
	map.clear_play()
	check(map.runner_states.is_empty(),"next delivery clears old runner status")
	check(map.slots.is_empty() and map.selected_slots.is_empty() and map.pointer==-1 and not map.interactive,"new delivery invalidates previous runner selection and pointer")
	map.free()
	await settle()
	normal_runner_gesture_complete = true
