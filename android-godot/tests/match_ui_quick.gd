extends SceneTree
const State = preload("res://engine/match_state.gd")
const ClubhouseUI = preload("res://ui/clubhouse_panel.gd")
const Save = preload("res://engine/match_save.gd")
const PlateView = preload("res://visual/plate_view.gd")
const Controls = preload("res://engine/control_settings.gd")
var failed := false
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
	print("NIGHTBALL match UI: ","FAIL" if failed else "PASS")
	quit(1 if failed else 0)

# Exercise the actual match scene without starting or committing a pitch.
func check_normal_hud() -> void:
	Save.active_slot = 0
	for left in [false,true]:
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
		game.state = State.new(3,3)
		game.user_side = 0
		game.reset_field()
		game.sim.phase = "idle"
		game.refresh()
		await settle()
		check(game.normal_match_hud and game.count_strip.compact and game.pitcher_card.compact,"normal match compact layout")
		for dimensions in [Vector2i(640,1136),Vector2i(780,1690),Vector2i(824,1800)]:
			root.size = dimensions
			game.state.half = 0
			game.reset_field()
			game.refresh()
			await settle()
			check(not game.pitch_grid.visible and not game.atbat_chart.visible and game.batter_card.visible,"batting keeps central view clear")
			check(game.hud_role.text=="攻撃","attack header")
			game.state.half = 1
			game.reset_field()
			game.sim.phase = "idle"
			game.refresh()
			await settle()
			check(game.hud_role.text=="守備" and game.pitch_grid.visible,"pitch bank only on defense")
			check(not game.shift_button.visible and not game.intentional_walk_button.visible,"secondary tactics collapsed")
			var view := root.get_visible_rect().grow(2)
			var aim_point: Vector2 = game.camera.unproject_position(PlateView.point(Vector2(0.0,0.94)))
			check(game.field_contains(aim_point),"center plate not blocked by HUD "+str(dimensions)+" left="+str(left))
			check(game.pitch_hint.visible and game.pitch_hint.text.contains("狙って投げる"),"manual pitch hint respects saved release setting")
			check(game.field_press(21,aim_point,true),"direct zone touch starts aim")
			check(game.pitch_touch_direct and game.aim.distance_to(Controls.AIM_CENTER)<0.0001,"direct zone touch ignores thumb offset")
			var desired := Vector2(0.15,1.10)
			var release_point: Vector2 = game.camera.unproject_position(PlateView.point(desired))
			game.field_move(release_point,true)
			check(game.aim.distance_to(desired)<0.0001 and game.overlay.aim.distance_to(desired)<0.0001,"direct drag updates projected target immediately")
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
			check(view.encloses(game.count_strip.get_global_rect()) and view.encloses(game.swing_button.get_global_rect()),"score and primary action on screen")
			var visible_count := 0
			for key in game.pitch_keys:
				if key.is_visible_in_tree():
					visible_count += 1
					check(view.encloses(key.get_global_rect()) and not key.get_global_rect().intersects(game.swing_button.get_global_rect()),"available pitch fits clear of primary action")
			check(visible_count==game.current_repertoire.size(),"all available pitches preserved")
			var snapshot: Dictionary = game.state.snapshot()
			game.hud_detail_button.button_pressed = true
			await settle()
			check(game.atbat_chart.visible and game.pitcher_meta.visible and game.shift_button.visible,"secondary controls can be opened")
			game.hud_detail_button.button_pressed = false
			await settle()
			check(not game.atbat_chart.visible and game.state.snapshot()==snapshot,"HUD toggling preserves game state")
			game.active_play = true
			game.refresh()
			await settle()
			check(not game.pitch_grid.visible and not game.pitcher_card.visible and not game.batter_card.visible and not game.swing_button.visible,"live ball leaves field visible")
			game.active_play = false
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
