extends RefCounted
## Shared assertions for the standalone handcrafted test and full milestone graphics regression.
const Catalog = preload("res://visual/park_catalog.gd")
const Stadium = preload("res://visual/stadium.gd")
const Physics = preload("res://engine/park_physics.gd")
const Sim = preload("res://engine/ball_sim.gd")

static func verify(root: Window, check: Callable) -> void:
	var index := Catalog.index_for_id("standard_park")
	check.call(index==44 and Catalog.index_for_id("custom-yosistamp-logos")==43,"old park indices preserved; new park appended")
	if not Catalog.is_handcrafted(index):
		check.call(not Catalog.filtered(0).has(index),"incomplete park hidden")
		check.call(Catalog.names().size()==44,"old settings remain valid without assets")
		check.call(false,"required handcrafted park assets not imported")
		return
	var data := Catalog.metadata(index)
	check.call(Catalog.available(index) and Catalog.filtered(7,"standard_park")==[index] and Catalog.names().size()==45,"original park selectable")
	check.call(data.get("seats",[]).size()==4876,"exact seat count")
	check.call(is_equal_approx(Physics.wall(data,0.0),110.0) and is_equal_approx(Physics.height(data,0.0),3.8),"center wall physics")
	var malformed := data.duplicate(true)
	malformed["heights"] = []
	check.call(not Catalog.valid_handcrafted(malformed,"standard_park"),"reject missing heights")
	malformed = data.duplicate(true)
	malformed["id"] = "wrong"
	check.call(not Catalog.valid_handcrafted(malformed,"standard_park"),"reject wrong paired metadata")
	for quality in range(3):
		var expected: String = ["_low","_medium",""][quality]
		check.call(Catalog.path(index,quality).ends_with("standard_park"+expected+".glb"),"exact handcrafted LOD "+str(quality))
		var stadium := Stadium.new()
		root.add_child(stadium)
		stadium.make({"park":index,"quality":quality,"lighting":quality%2,"weather":0,"fps":60})
		check.call(stadium.using_web_geometry and is_instance_valid(stadium.venue_model) and stadium.venue_model.name=="HandcraftedVenue","actual handcrafted venue loaded")
		check.call(stadium.park_data.get("id")=="standard_park","matching physical metadata")
		check.call(stadium.crowd_count==[1219,2438,4876][quality],"actual LOD crowd count")
		check.call(is_instance_valid(stadium.board) and is_instance_valid(stadium.detail_board),"dynamic scoreboard created")
		if is_instance_valid(stadium.board):
			stadium.update_board("2 - 3","INNING 7")
			check.call(stadium.board.text=="2 - 3" and stadium.detail_board.text=="INNING 7","scoreboard update")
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
		if high:
			check.call(sim.phase=="done" and sim.result=="OVER FENCE","actual ball home run")
		else:
			check.call(sim.bounced_wall and sim.velocity.z<0.0,"actual ball fence rebound")
	print("NIGHTBALL handcrafted stadium verification executed: 3 LODs, scoreboard, crowd and physics")
