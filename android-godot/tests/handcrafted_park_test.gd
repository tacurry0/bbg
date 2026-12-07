extends SceneTree
## Asset integration probe: run after editor import, with exact kit files present.
const Catalog = preload("res://visual/park_catalog.gd")
const Stadium = preload("res://visual/stadium.gd")
const Physics = preload("res://engine/park_physics.gd")
const Sim = preload("res://engine/ball_sim.gd")
var failed := false

func check(ok: bool, message: String) -> void:
	if not ok:
		failed = true
		push_error(message)

func _initialize() -> void:
	call_deferred("run")

func run() -> void:
	var index := Catalog.index_for_id("standard_park")
	check(index==44 and Catalog.index_for_id("custom-yosistamp-logos")==43,"stable old indices; new index appended")
	if not Catalog.is_handcrafted(index):
		check(not Catalog.filtered(0).has(index),"incomplete park is not selectable")
		check(Catalog.names().size()==44,"old settings remain valid without assets")
		push_error("STANDARD PARK assets are not installed/imported; full integration test cannot pass")
		quit(1)
		return
	var data := Catalog.metadata(index)
	check(Catalog.available(index) and Catalog.filtered(7).has(index),"original park selectable")
	check(data.get("seats",[]).size()==4876,"exact kit seat count")
	check(is_equal_approx(Physics.wall(data,0.0),110.0) and is_equal_approx(Physics.height(data,0.0),3.8),"center wall physics")
	var malformed := data.duplicate(true)
	malformed["heights"] = []
	check(not Catalog.valid_handcrafted(malformed,"standard_park"),"reject missing heights")
	for quality in range(3):
		var expected: String = ["_low","_medium",""][quality]
		check(Catalog.path(index,quality).ends_with("standard_park"+expected+".glb"),"LOD "+str(quality))
		var stadium := Stadium.new()
		root.add_child(stadium)
		stadium.make({"park":index,"quality":quality,"lighting":quality%2,"weather":0,"fps":60})
		check(stadium.using_web_geometry and is_instance_valid(stadium.venue_model),"native venue loaded")
		check(stadium.park_data.get("id")=="standard_park","matching physics JSON")
		check(stadium.crowd_count>0 and is_instance_valid(stadium.board),"crowd and live scoreboard")
		if is_instance_valid(stadium.board):
			stadium.update_board("2 - 3","INNING 7")
			check(stadium.board.text.contains("2 - 3"),"dynamic board")
		stadium.free()
	for high in [false,true]:
		var sim := Sim.new()
		sim.configure_park(data,false)
		sim.phase = "hit"
		var radius := Physics.wall(data,0.0)
		var height := Physics.height(data,0.0)
		sim.position = Vector3(0,height+1.0 if high else height*0.5,radius-0.05)
		sim.velocity = Vector3(0,0,30)
		sim.step(Sim.DT)
		check(sim.result=="OVER FENCE" if high else sim.bounced_wall and sim.velocity.z<0.0,"home run / wall rebound")
	print("NIGHTBALL handcrafted stadium: ","FAIL" if failed else "PASS")
	quit(1 if failed else 0)
