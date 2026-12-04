extends SceneTree
const State = preload("res://engine/match_state.gd")
const ClubhouseUI = preload("res://ui/clubhouse_panel.gd")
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
	print("NIGHTBALL match UI: ","FAIL" if failed else "PASS")
	quit(1 if failed else 0)
