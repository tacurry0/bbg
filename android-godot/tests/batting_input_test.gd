extends SceneTree
## Exercise the production Match input/GUI pipeline, not only helper methods.
const State = preload("res://engine/match_state.gd")
const Sim = preload("res://engine/ball_sim.gd")
const Plate = preload("res://visual/plate_view.gd")
const Graphics = preload("res://visual/graphics_settings.gd")
const Controls = preload("res://engine/control_settings.gd")
const Intelligence = preload("res://engine/match_intelligence.gd")
const CENTER := Vector2(0.0,0.94)

class InputMatch:
	extends "res://scenes/match.gd"
	var action_calls := 0
	var swing_calls := 0
	var swing_target := Vector2.ZERO
	var swing_force_bunt := false
	var timing_haptics := 0

	func primary_action() -> void:
		action_calls += 1
		super.primary_action()

	func attempt_swing(target: Vector2,strong: bool,force_bunt: bool = false) -> void:
		swing_calls += 1
		swing_target = target
		swing_force_bunt = force_bunt
		super.attempt_swing(target,strong,force_bunt)

	func vibrate_feedback(milliseconds: int) -> void:
		if milliseconds==12:
			timing_haptics += 1
		super.vibrate_feedback(milliseconds)

var failed := false
var checks := 0
var game: InputMatch

func _initialize() -> void:
	call_deferred("run")

func check(ok: bool,message: String) -> void:
	checks += 1
	if not ok:
		failed = true
		push_error(message)

func near(actual: Vector2,expected: Vector2,message: String) -> void:
	check(actual.distance_to(expected)<0.0001,message+" actual="+str(actual)+" expected="+str(expected))

func prepare_pitch(progress: float = 0.95) -> void:
	game.cancel_inputs()
	game.action_touch = -1
	game.state = State.new(3,3)
	game.state.match_id = "0123456789abcdef0123456789abcdef"
	game.state.difficulty = 1
	game.user_side = 0
	game.pending = false
	game.pitch_pending = false
	game.active_play = false
	game.half_wait = false
	game.paused_play = false
	game.auto_defense = false
	game.result_wait_left = 0.0
	game.sim.phase = "idle"
	game.control_options["auto_pitch"] = false
	game.control_options["release_action"] = true
	game.control_options["vibration"] = false
	game.control_options["timing_haptic"] = true
	game.control_options["timing_guide"] = true
	game.control_options["shift"] = 0.0
	game.control_options["lift"] = 0.0
	game.control_options["left_handed"] = false
	game.practice_speed = 1.0
	game.power.set_pressed_no_signal(false)
	game.bunt_button.set_pressed_no_signal(false)
	game.reset_field()
	game.refresh()
	game.rng.seed = 421
	game.start()
	check(game.pending and game.pitch_pending,"independent input fixture starts delivery")
	game.pending = false
	game.begin_delivery("FAST",CENTER)
	game.sim.step(game.sim.pitch_duration*progress)
	game.planned_plate = CENTER
	game.set_player_aim(CENTER)
	game.refresh()
	game.action_calls = 0
	game.swing_calls = 0
	game.swing_force_bunt = false
	game.timing_haptics = 0
	root.gui_release_focus()
	check(game.sim.phase=="pitch" and game.pitch_pending and not game.swing_button.disabled,"live input fixture")

func screen_point(target: Vector2) -> Vector2:
	return game.camera.unproject_position(Plate.point(target))

func finger_point(target: Vector2) -> Vector2:
	var ratio := root.get_visible_rect().size.x/390.0
	var direction := 1.0 if bool(game.control_options["left_handed"]) else -1.0
	return screen_point(target)-Vector2(float(game.control_options["shift"])*direction,-float(game.control_options["lift"]))*ratio

func touch(id: int,point: Vector2,pressed: bool,canceled: bool = false) -> void:
	var event := InputEventScreenTouch.new()
	event.index = id
	event.position = point
	event.pressed = pressed
	event.canceled = canceled
	root.push_input(event,true)

func drag(id: int,point: Vector2) -> void:
	var event := InputEventScreenDrag.new()
	event.index = id
	event.position = point
	root.push_input(event,true)

func mouse(point: Vector2,pressed: bool,emulated: bool = false) -> void:
	var event := InputEventMouseButton.new()
	event.device = InputEvent.DEVICE_ID_EMULATION if emulated else 0
	event.button_index = MOUSE_BUTTON_LEFT
	event.button_mask = MOUSE_BUTTON_MASK_LEFT if pressed else 0
	event.position = point
	event.global_position = point
	event.pressed = pressed
	root.push_input(event,true)

func key(code: Key,pressed: bool = true,echo: bool = false) -> void:
	var event := InputEventKey.new()
	event.keycode = code
	event.physical_keycode = code
	event.pressed = pressed
	event.echo = echo
	root.push_input(event,true)

func check_hit(message: String) -> void:
	check(game.action_calls==1 and game.swing_calls==1 and game.did_swing and game.sim.phase=="hit" and game.active_play,message)
	near(game.swing_target,CENTER,message+" retained final aim")

func advance_player_to(progress: float) -> void:
	# Use the real playback accumulator at each selected rate. The fixed-step
	# clock may trail the requested progress by at most one physics step.
	var budget := (game.sim.pitch_duration*progress-game.sim.flight_time-game.practice_accum)/game.batting_rate()
	game.step_pitch_for_player(maxf(budget,0.0))
	game.ball.position = game.render_ball_position()
	game.update_overlay(false)
	check(absf(game.sim.pitch_progress()-progress)<=Sim.DT/game.sim.pitch_duration+0.00001,"playback rate advances the source pitch clock")

func test_timing_guides() -> void:
	for difficulty in range(3):
		var window: float = [0.2046,0.17205,0.1488][difficulty]
		for rate in [0.45,0.65,1.0]:
			prepare_pitch(0.0)
			game.state.difficulty = difficulty
			game.practice_speed = rate
			game.sim.start_pitch("FAST",CENTER,Vector3(0,1.85,[14.0,16.7,19.0][difficulty]))
			advance_player_to(1.0-window-0.02)
			check(not game.overlay.contact_ready and not game.timing_cue_sent and game.timing_haptics==0,"early outside window: guide and haptic wait")
			check(game.overlay.timing_ring and game.overlay.ring_radius>16.0,"early approach ring remains open")
			# Close the final sub-step exactly at the source early boundary.
			game.sim.step(game.sim.pitch_duration*(1.0-window)-game.sim.flight_time)
			game.practice_accum = 0.0
			game.update_timing_cue()
			game.update_overlay(false)
			check(is_equal_approx(game.overlay.ring_radius,16.0),"ring closes at source early boundary")
			advance_player_to(1.0-window+0.02)
			check(game.overlay.contact_ready and game.overlay.timing_ring and game.timing_cue_sent and game.timing_haptics==1,"early inside window: guide and one haptic agree")
			advance_player_to(1.0+window-0.02)
			check(game.overlay.contact_ready and game.overlay.timing_ring and game.timing_haptics==1,"late inside window remains ready without second haptic")
			advance_player_to(1.0+window+0.02)
			check(not game.overlay.contact_ready and not game.overlay.timing_ring and game.timing_haptics==1,"late outside window hides timing ring")
	prepare_pitch(0.40)
	game.bunt_button.set_pressed_no_signal(true)
	game.update_timing_cue()
	game.update_overlay(false)
	check(game.visual_bunt() and not game.overlay.timing_ring and not game.timing_cue_sent,"source bunt does not display a misleading timing window")
	game.attempt_swing(Vector2(-0.3348,0.258),false)
	check(game.bunt_attempt and game.active_play and game.sim.phase=="hit","source bunt makes contact even outside normal swing timing/aim")
	check(is_equal_approx(game.sim.exit_kmh,32.4) and is_equal_approx(game.sim.launch_angle,1.0),"Web bunt speed and launch")

func test_cursor_size() -> void:
	prepare_pitch()
	# Synthetic registered-player fixture exercises the real matchup adapter:
	# 82 contact - 4 same-hand + 3 condition + 4 late clutch = 85 effective.
	game.active_batter = game.active_batter.merged({"membership_key":"input-fixture","contact":82.0,"hand":"R","gameCondition":1.0,"trait":"勝負強い","stats":{"pa":200,"rbi":34}},true)
	game.active_pitcher["hand"] = "R"
	game.state.inning = 7
	game.state.bases[1] = 1
	check(is_equal_approx(float(game.effective_batter()["contact"]),85.0),"cursor fixture uses effective registered-player contact")
	game.update_overlay(false)
	near(game.overlay.cursor_radii,Vector2(0.44,0.31)*(0.62+85.0/150.0+0.08),"normal cursor uses effective contact and clutch scale")
	game.power.set_pressed_no_signal(true)
	game.update_overlay(false)
	near(game.overlay.cursor_radii,Vector2(0.19,0.19)*(0.62+85.0/150.0+0.08),"power cursor uses same effective contact scale")
	game.state.bases[1] = -1
	game.update_overlay(false)
	near(game.overlay.cursor_radii,Vector2(0.19,0.19)*(0.62+81.0/150.0),"cursor removes late clutch modifiers without scoring-position runner")

func test_focused_hotkeys() -> void:
	for button in [game.contact_button,game.strong_button,game.swing_button]:
		prepare_pitch()
		# Broadcast buttons currently default to FOCUS_NONE. Also exercise the
		# accessible/focusable configuration so GUI focus cannot swallow play.
		var prior_focus: Control.FocusMode = button.focus_mode
		button.focus_mode = Control.FOCUS_ALL
		button.grab_focus()
		check(root.gui_get_focus_owner()==button,"HUD button owns keyboard focus")
		key(KEY_SPACE)
		check_hit("focused HUD cannot swallow first action keydown")
		key(KEY_SPACE,true,true)
		key(KEY_SPACE,false)
		check(game.action_calls==1 and game.swing_calls==1 and not game.power.button_pressed,"focused HUD does not toggle power or repeat keyboard action")
		button.focus_mode = prior_focus
	prepare_pitch()
	var prior_focus := game.strong_button.focus_mode
	game.strong_button.focus_mode = Control.FOCUS_ALL
	game.strong_button.grab_focus()
	key(KEY_UP)
	key(KEY_UP,true,true)
	near(game.aim,Vector2(0,1.028),"focused HUD allows repeated aim keys")
	check(not game.power.button_pressed and game.action_calls==0,"focused aim keys do not activate HUD button")
	game.strong_button.focus_mode = prior_focus

func web_projection(logical: Vector2,viewport: Vector2,fov: float) -> Vector2:
	# Independent Web world projection, before the Native 180-degree adapter.
	var eye := Vector3(0.18,3.6,8.8)
	var front := (Vector3(0,1.05,-18.4)-eye).normalized()
	var right := front.cross(Vector3.UP).normalized()
	var up := right.cross(front).normalized()
	var d := Vector3(logical.x*0.68,1.25-logical.y*0.62,-0.6)-eye
	var focal := viewport.y/(2.0*tan(deg_to_rad(fov)*0.5))
	return viewport*0.5+Vector2(d.dot(right),-d.dot(up))*focal/d.dot(front)

func test_camera_and_ball() -> void:
	prepare_pitch()
	var viewport := root.get_visible_rect().size
	check(game.camera.position.is_equal_approx(Plate.CAMERA_POSITION),"source camera position")
	check(is_equal_approx(game.camera.near,0.8) and is_equal_approx(game.camera.fov,49.0),"source camera clipping and regular fov")
	check(Plate.camera_fov("dome")==54.0 and Plate.camera_fov("tokyo-dome")==49.0,"source park-specific fov")
	for logical in [Vector2.ZERO,Vector2(-1,-1),Vector2(1,1),Vector2(1.55,-1.55)]:
		var physical := Vector2(logical.x*0.216,0.94-logical.y*0.44)
		var expected := web_projection(logical,viewport,game.camera.fov)
		var actual := screen_point(physical)
		check(actual.distance_to(expected)<0.1,"source screen projection")
		near(Controls.screen_aim(game.camera,actual,CENTER),physical,"camera/input round trip")
	# Web visual release, flight progress, plate continuity, and mesh scale.
	for form in ["overhand","threequarter","sidearm","submarine"]:
		for lefty in [false,true]:
			var release := Plate.pitch_visual("fast",0.0,Vector2.ZERO,Vector2.ZERO,form,lefty)
			var expected_release: Vector2 = {"overhand":Vector2(0.76,2.10),"threequarter":Vector2(0.96,1.86),"sidearm":Vector2(1.34,1.45),"submarine":Vector2(1.16,0.62)}[form]
			check(release.is_equal_approx(Vector3(expected_release.x*(-1.0 if lefty else 1.0),expected_release.y,17.8)),"Web visual release form/hand")
	for u in [0.25,0.6,1.0,1.2]:
		var p := Plate.pitch_visual("fast",u,Vector2.ZERO,Vector2.ZERO,"overhand",false)
		check(p.is_equal_approx(Vector3(0.76*(1.0-minf(u,1.0)),2.10-0.85*u,17.2*(1.0-u)+0.6)),"source pitch mesh position")
		check(is_equal_approx(Plate.pitch_scale(u),1.0+0.34*pow(minf(u,1.0),2)),"source pitch mesh scale")
	near(Plate.guide_logical(Vector2(0.3,-0.4),Vector2(0.2,0.1),0.52),Vector2(0.1,-0.5),"guide initial no-break target")
	near(Plate.guide_logical(Vector2(0.3,-0.4),Vector2(0.2,0.1),1.0),Vector2(0.3,-0.4),"guide arrives at true target")
	check(Plate.guide_alpha(0.0)==0.0 and is_equal_approx(Plate.guide_alpha(0.5),0.66) and Plate.guide_alpha(1.0)==0.0,"Web guide fades at both boundaries")
	check(is_equal_approx(Controls.touch_scale(720,1080,480),2.0),"Android density-aware touch scale")
	check(is_equal_approx(Controls.touch_scale(720,1440,320),1.0),"other density and viewport")
	check(is_equal_approx(Controls.touch_scale(720,1080,0),720.0/390.0),"unknown DPI fallback")
	near(Controls.adjusted(Vector2.ZERO,720,{"shift":64.0,"lift":80.0,"left_handed":false},true,1080,480),Vector2(-128,-160),"right thumb density conversion")
	near(Controls.adjusted(Vector2.ZERO,720,{"shift":64.0,"lift":80.0,"left_handed":true},true,1080,480),Vector2(128,-160),"left thumb density conversion")
	near(Controls.adjusted(Vector2.ZERO,720,{},false,1080,480),Vector2.ZERO,"mouse not offset")

func test_cpu_clock() -> void:
	for rate in [0.18,0.30]:
		var spread := Intelligence.web_cpu_timing_spread(rate,0.5,151.0,2,0.55)
		var expected: float = (0.11+maxf(0.0,rate-0.14)*0.3+0.5*0.04+6.0*0.002-0.016)*(1.0-0.55*0.42)
		check(is_equal_approx(spread,expected),"source CPU timing spread")
	check(is_equal_approx(Sim.web_timing_window(1,true,0.55),0.21*(1.0+0.55*0.32)),"dynamic CPU timing window")
	check(is_equal_approx(Sim.web_timing_window(1,false,NAN,"legkick"),(0.185-0.024)*0.93),"career legkick modifier only when explicit")
	for hz in [30.0,60.0,120.0]:
		prepare_pitch(0.0)
		game.user_side = 1
		game.cpu_decided = true
		game.cpu_will_swing = true
		game.cpu_swing_progress = 0.96
		game.cpu_aim = CENTER
		game.cpu_power = false
		for i in range(200):
			if game.sim.phase!="pitch":
				break
			game.step_cpu_pitch(1.0/float(hz))
		check(game.swing_calls==1 and game.sim.phase=="hit","CPU swing occurs once across frame rates")
		check(absf(game.sim.timing_ms-game.sim.pitch_duration*40.0)<0.0001,"CPU uses planned progress rather than frame/physical z")
		check(not game.swing_force_bunt,"ordinary CPU swing does not enter forced bunt")
	# Use the production CPU clock and verify the new third argument reaches
	# Match.attempt_swing without relying on the human bunt button.
	prepare_pitch(0.0)
	game.user_side = 1
	game.cpu_decided = true
	game.cpu_will_swing = false
	game.cpu_will_bunt = true
	game.cpu_swing_progress = 0.96
	game.cpu_aim = CENTER
	for bunt_frame in range(200):
		if game.sim.phase!="pitch":
			break
		game.step_cpu_pitch(Sim.DT)
	check(game.swing_calls==1 and game.swing_force_bunt and game.bunt_attempt and game.active_play and game.sim.phase=="hit","CPU forced bunt is forwarded once through the real swing callback")

func run() -> void:
	Graphics.override_options = {"park":0,"quality":0,"fps":60,"batting_speed":2}
	game = InputMatch.new()
	root.add_child(game)
	game.set_physics_process(false)
	for frame in range(3):
		await process_frame
	game.toggle_pad(false)

	prepare_pitch(1.0)
	game.attempt_swing(Vector2(0.33,0.94),false)
	check(game.sim.phase=="miss" and game.state.pitches==0,"Web whiff waits before committing pitch")
	for i in range(39):
		game._physics_process(Sim.DT)
	check(game.pitch_pending and game.state.pitches==0,"miss remains live for first 325 ms")
	game._physics_process(Sim.DT)
	check(not game.pitch_pending and game.state.pitches==1 and game.state.strikes==1,"miss commits once after 330 ms")

	prepare_pitch()
	var button := game.swing_button.get_global_rect().get_center()
	touch(0,button,true)
	check_hit("action touch fires on down before any simulation tick")
	check(is_equal_approx(game.sim.timing_ms,game.sim.pitch_duration*50.0),"action uses the clock at touch down")
	touch(0,button,false)
	mouse(button,true,true)
	mouse(button,false,true)
	check(game.action_calls==1 and game.swing_calls==1 and game.action_touch==-1,"up and compatibility mouse do not repeat touch swing")

	prepare_pitch()
	var start := finger_point(Vector2(0.10,1.10))
	var finish := finger_point(CENTER)
	check(game.field_contains(start) and game.field_contains(finish),"field fixture avoids interactive HUD")
	touch(1,start,true)
	check(game.sim.phase=="pitch" and game.action_calls==0 and game.gesture.owns(1),"field down aims without swinging")
	near(game.aim,Vector2(0.10,1.10),"field down absolute position")
	touch(2,finger_point(Vector2(-0.10,0.80)),true)
	drag(2,finish)
	touch(2,finish,false)
	near(game.aim,Vector2(0.10,1.10),"second field finger cannot move or release owner")
	check(game.action_calls==0 and game.gesture.owns(1),"second field finger cannot fire")
	touch(1,finish,false)
	check_hit("field up uses its final coordinate and fires once")
	touch(1,finish,false)
	check(game.action_calls==1 and game.swing_calls==1,"duplicate field up ignored")

	prepare_pitch()
	touch(3,finger_point(CENTER),true)
	touch(3,finger_point(CENTER),false,true)
	touch(3,finger_point(CENTER),false)
	check(game.action_calls==0 and game.swing_calls==0 and game.sim.phase=="pitch" and not game.gesture.owns(3) and game.aim_pad.input_enabled,"cancel and stale up never swing and release aim ownership")

	prepare_pitch()
	touch(4,finger_point(CENTER),true)
	touch(5,button,true)
	check_hit("second finger action uses current field aim on down")
	drag(5,start)
	touch(4,start,false)
	touch(5,button,false)
	check(game.action_calls==1 and game.swing_calls==1,"action drag and both fingers up do not repeat swing")
	near(game.aim,CENTER,"action finger never moves aim")

	prepare_pitch()
	game.control_options["release_action"] = false
	touch(6,finger_point(CENTER),true)
	touch(6,finger_point(CENTER),false)
	check(game.action_calls==0 and game.sim.phase=="pitch","button-only mode leaves field release inert")
	touch(7,button,true)
	check_hit("button-only action still fires on down")
	touch(7,button,false)

	prepare_pitch()
	mouse(screen_point(Vector2(0.10,1.10)),true)
	check(game.action_calls==0 and game.sim.phase=="pitch","mouse field down aims without swinging")
	mouse(screen_point(CENTER),false)
	check_hit("mouse field up uses final aim")
	prepare_pitch()
	mouse(button,true)
	check_hit("mouse action button fires on down through GUI")
	mouse(button,false)
	check(game.action_calls==1 and game.swing_calls==1,"mouse action up does not repeat")

	for handed in [false,true]:
		prepare_pitch()
		game.control_options["left_handed"] = handed
		game.control_options["shift"] = 64.0
		game.control_options["lift"] = 80.0
		var target := Vector2(0.08,1.04)
		var point := finger_point(target)
		check(game.field_contains(point),"offset touch fixture avoids HUD")
		touch(8,point,true)
		near(game.aim,target,"touch offset projects correctly in either hand layout")
		touch(8,point,false,true)

	prepare_pitch()
	touch(9,finger_point(CENTER),true)
	drag(9,screen_point(Vector2(0.70,0.10)))
	near(game.aim,Vector2(0.3348,0.258),"field drag clamps to Web +1.55 horizontal and +1.55 downward")
	drag(9,screen_point(Vector2(-0.70,1.90)))
	near(game.aim,Vector2(-0.3348,1.622),"field drag clamps to Web -1.55 horizontal and -1.55 upward")
	touch(9,screen_point(CENTER),false,true)

	for action_key in [KEY_SPACE,KEY_ENTER]:
		prepare_pitch()
		key(action_key)
		check_hit("keyboard action fires on first down")
		key(action_key,true,true)
		key(action_key,false)
		check(game.action_calls==1 and game.swing_calls==1,"keyboard action echo and keyup ignored")
	prepare_pitch()
	key(KEY_LEFT)
	near(game.aim,Vector2(-0.0216,0.94),"arrow left advances logical 0.1")
	key(KEY_LEFT,true,true)
	near(game.aim,Vector2(-0.0432,0.94),"arrow repeat continues aim")
	key(KEY_UP)
	near(game.aim,Vector2(-0.0432,0.984),"arrow up advances logical 0.1")
	key(KEY_UP,true,true)
	near(game.aim,Vector2(-0.0432,1.028),"vertical arrow repeat continues aim")
	key(KEY_RIGHT)
	key(KEY_DOWN)
	near(game.aim,Vector2(-0.0216,0.984),"opposite arrows reverse one logical step")
	check(game.action_calls==0 and game.sim.phase=="pitch","aim keys never swing")
	test_focused_hotkeys()
	test_timing_guides()
	test_cursor_size()
	test_camera_and_ball()
	test_cpu_clock()

	game.free()
	Graphics.override_options = {}
	print("NIGHTBALL batting input: ","FAIL" if failed else "PASS"," checks=",checks)
	quit(1 if failed else 0)
