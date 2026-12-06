extends SceneTree
const Menu = preload("res://scenes/menu.gd")
const Edit = preload("res://engine/custom_edit_store.gd")
const Catalog = preload("res://engine/imported_roster_catalog.gd")
var failed := false
func _initialize() -> void:
	call_deferred("run")
func check(ok: bool,message: String) -> void:
	if not ok:
		failed = true
		push_error(message)
func run() -> void:
	var menu: Menu = load("res://scenes/menu.tscn").instantiate()
	root.add_child(menu)
	await process_frame
	var entry := menu.find_child("CustomEditorEntry",true,false) as Button
	check(entry!=null,"editor entry")
	if entry==null:
		quit(1)
		return
	entry.pressed.emit()
	await process_frame
	var page = menu.pages.back()
	var editor = page.body.get_child(0)
	editor.new_team()
	check(editor.member.item_count>0,"player picker")
	editor.set_delta(editor.members[0]["membership_key"],"contact",88)
	editor.save_draft()
	editor.export_code()
	check(editor.code.text.begins_with(Edit.PREFIX),"share output")
	var code: String = editor.code.text
	editor.import_code()
	check(editor.status.text.contains("登録済み"),"duplicate safe")
	editor.new_park()
	editor.save_draft()
	check(editor.library.item_count==3,"team and park saved")
	editor.load_selected(1)
	check(editor.draft["kind"]=="team","reopen team")
	var base := Catalog.load_catalog()
	var derived := Catalog.load_derived(base)
	check(Edit.decode(code,base,derived).get("kind")=="team","valid shared definition")
	for dimensions in [Vector2i(640,1136),Vector2i(780,1690),Vector2i(824,1800)]:
		root.size = dimensions
		await process_frame
		await process_frame
		check(root.get_visible_rect().grow(2).encloses(page.back_button.get_global_rect()),"editor back reachable")
	print("NIGHTBALL custom editor UI: ","FAIL" if failed else "PASS")
	quit(1 if failed else 0)
