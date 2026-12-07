extends SceneTree
const Checks = preload("res://tests/handcrafted_park_checks.gd")
var failed := false
func _initialize() -> void:
	call_deferred("run")
func check(ok: bool, message: String) -> void:
	if not ok:
		failed = true
		push_error(message)
func run() -> void:
	Checks.verify(root,check)
	print("NIGHTBALL handcrafted stadium: ","FAIL" if failed else "PASS")
	quit(1 if failed else 0)
