extends SceneTree
const Catalog = preload("res://visual/park_catalog.gd")
const Mascots = preload("res://visual/mascot_model.gd")
const Graphics = preload("res://visual/graphics_settings.gd")
const Athlete = preload("res://visual/athlete.gd")
const Stadium = preload("res://visual/stadium.gd")
const Sim = preload("res://engine/ball_sim.gd")
const Park = preload("res://engine/park_physics.gd")
const ClassicShapes = preload("res://visual/classic_shapes.gd")
const Crowd = preload("res://visual/crowd.gd")
const HandcraftedChecks = preload("res://tests/handcrafted_park_checks.gd")
var failed := false

func _initialize() -> void:
	call_deferred("run")

func check(ok: bool,msg: String) -> void:
	if not ok:
		failed = true
		push_error(msg)

func run() -> void:
	check(Catalog.id(1)=="night" and Catalog.id(2)=="tokyo-dome","legacy park indexes preserved")
	check(Sim.WALL_DISTANCE==110.0 and Sim.WALL_HEIGHT==3.8,"physics remains v0.17.0")
	var required := OS.get_environment("NIGHTBALL_REQUIRE_WEB_VISUALS")=="1"
	for i in range(1,Catalog.PARKS.size()):
		var data := Catalog.metadata(i)
		if data.is_empty():
			check(not required,"missing source park "+Catalog.id(i))
			continue
		check(Catalog.available(i),"source GLB exists "+Catalog.id(i))
		check(data["heights"].size()==97,"park heights "+Catalog.id(i))
		if not Catalog.is_handcrafted(i):
			check(int(data.get("meshCount",0))>7,"source metadata "+Catalog.id(i))
		if required:
			check(int(data.get("crowdFormat",0))==2,"crowd schema "+Catalog.id(i))
		for sample in range(97):
			var angle := PI/4.0-float(sample)*PI/192.0
			var radius := Park.wall(data,angle)
			var h := Park.height(data,angle)
			check(absf(radius-float(data["radii"][sample]))<.01 and absf(h-float(data["heights"][sample]))<.01,"physical fence sample "+Catalog.id(i))
			check(absf(Park.gap(data,Vector3(sin(angle)*radius,h,cos(angle)*radius)))<.01,"physical boundary "+Catalog.id(i))
		check(Catalog.map_point(Sim.RELEASE,data).is_equal_approx(Sim.RELEASE),"release coordinate unaffected "+Catalog.id(i))
	# An asymmetric test texture catches the original upside-down GLB override.
	var sample_img := Image.create(8,8,false,Image.FORMAT_RGBA8)
	sample_img.fill(Color.RED)
	sample_img.fill_rect(Rect2i(0,4,8,4),Color.BLUE)
	var sample_tex := ImageTexture.create_from_image(sample_img)
	var flipped := Mascots.glb_texture(sample_tex)
	var flipped_img := flipped.get_image()
	check(flipped_img.get_pixel(3,1).is_equal_approx(Color.BLUE) and flipped_img.get_pixel(3,6).is_equal_approx(Color.RED),"GLB texture orientation")
	check(sample_tex.get_image().get_pixel(3,1).is_equal_approx(Color.RED),"source jersey texture stays unchanged")
	check(Mascots.glb_texture(sample_tex)==flipped,"GLB texture cache")
	var sample_crowd := Crowd.new()
	root.add_child(sample_crowd)
	sample_crowd.make_from_seats([[1.0,4.0,120.0,"#d4b090",.43,.60,.31],[2.0,4.0,120.0,"#a04020",.43,.60,.31]],1)
	check(sample_crowd.count==2 and sample_crowd.source_palette,"source crowd records")
	check(sample_crowd.body_batch.multimesh.mesh is BoxMesh and sample_crowd.head_batch.multimesh.mesh is BoxMesh,"Web crowd uses low-poly source boxes")
	var crowd_stats := sample_crowd.geometry_stats()
	check(crowd_stats["bodies"]==2 and crowd_stats["heads"]==2 and crowd_stats["triangles"]==48,"24 triangles per visible seated spectator, excluding flags")
	# Dummy headless RenderingServer may not read back GPU instance buffers.
	if DisplayServer.get_name()!="headless":
		check(sample_crowd.body_batch.multimesh.get_instance_transform(1).origin.is_equal_approx(Vector3(2,4,120)),"crowd mesh simplification preserves source position")
	check(sample_crowd.body_positions[1].is_equal_approx(Vector3(2,4,120)) and sample_crowd.body_colors[1]==Color("#a04020"),"source crowd position and tint")
	sample_crowd.set_team_colors(Color.BLUE,Color.RED)
	check(sample_crowd.body_colors[1]==Color("#a04020"),"source crowd retains original palette")
	sample_crowd.free()
	var large_crowd := Crowd.new()
	root.add_child(large_crowd)
	var many_seats: Array = []
	for i in range(9600):
		many_seats.append([float(i%120),4.0+float(i/120)*.6,120.0,"#d4b090",.43,.60,.31])
	for quality in range(3):
		var group := Crowd.new()
		large_crowd.add_child(group)
		group.make_from_seats(many_seats,quality)
		var stats := group.geometry_stats()
		check(group.count>0 and group.count<=int([1400,4200,8500][quality]),"crowd quality budget "+str(quality))
		check(stats["bodies"]==group.count and stats["heads"]==(group.count if quality>0 else 0),"crowd quality density "+str(quality))
		check(stats["triangles"]==group.count*(24 if quality>0 else 12),"crowd polygon budget "+str(quality))
		group.free()
	large_crowd.free()
	var cap := ClassicShapes.crown(false).get_aabb()
	var helmet := ClassicShapes.crown(true).get_aabb()
	check(absf(cap.size.x-.854)<.02 and absf(cap.end.y-.43)<.01,"source cap lathe bounds")
	check(absf(helmet.size.x-.896)<.02 and absf(helmet.end.y-.493)<.01,"source helmet bounds")
	check(ClassicShapes.crown_edge(0.0,true)>.14 and ClassicShapes.crown_edge(PI,true)<0.0,"source-size helmet retains visible face")
	for role in ["pitcher","batter"]:
		var actor := Athlete.new()
		root.add_child(actor)
		actor.build(Color("#2765a6"),role,18)
		actor.scale = Vector3.ONE*Athlete.canonical_scale(role)
		check(actor.head.global_position.y>2.5,"web head center height "+role)
		if role=="pitcher":
			actor.pose("throw",0.0)
		var old := actor.release_point()
		actor.set_kit({"shirt":Color.RED,"trim":Color.WHITE,"letters":Color.WHITE,"short":"DRAGONS","mark":"W","cap":Color.BLUE,"helmet":Color.RED,"visor":Color.GREEN,"pants":Color.WHITE,"stripe":Color.RED,"socks":Color.BLUE,"number":Color.WHITE,"outline":Color.BLACK,"pattern":"pinstripe","frontNumber":true})
		check(actor.visor_material.albedo_color==Color.GREEN and actor.socks_material.albedo_color==Color.BLUE,"separate kit materials "+role)
		check(actor.leg_material.albedo_texture!=null,"pants texture "+role)
		check(actor.release_point().distance_to(old)<.001,"kit does not change release "+role)
		for kind in Mascots.KINDS:
			if not ResourceLoader.exists(Mascots.model_path(kind,role),"PackedScene"):
				check(not required,"missing mascot "+kind+" "+role)
				continue
			check(actor.set_mascot(kind),"source model "+kind)
			check(is_instance_valid(actor.mascot) and not actor.head.visible and actor.mascot_arms.size()==2,"native mascot rig "+kind)
			check(actor.release_point().distance_to(old)<.001,"mascot does not change hand anchor "+kind)
			check(actor.mascot_paws[0].scale.is_equal_approx(Mascots.paw_size(kind)*actor.visual_factor),"source mascot paw size "+kind)
			check(actor.mascot_feet[0].scale.is_equal_approx(Mascots.foot_size(kind)*actor.visual_factor),"source mascot foot size "+kind)
			actor.face("happy")
			actor.blink(3.99)
			for part in Mascots.meshes(actor.mascot):
				if str(part.name).to_lower().begins_with("nativejersey"):
					var mat := part.material_override as StandardMaterial3D
					check(mat!=null and mat!=actor.jersey_material and mat.albedo_texture==Mascots.glb_texture(actor.jersey_material.albedo_texture),"mascot jersey orientation "+kind)
					actor.set_number(19)
					check(mat.albedo_texture==Mascots.glb_texture(actor.jersey_material.albedo_texture),"mascot number refreshed "+kind)
					actor.set_number(18)
				if str(part.name).to_lower().begins_with("nativecaplogo"):
					var logo_mat := part.material_override as StandardMaterial3D
					check(logo_mat!=null and logo_mat.albedo_texture==Mascots.cap_logo(str(actor.active_kit["mark"]),actor.helmet_material.albedo_color),"dynamic mascot cap logo "+kind)
				if str(part.name).to_lower().begins_with("nativeface"):
					var face_mat := part.material_override as StandardMaterial3D
					check(face_mat!=null and face_mat.albedo_texture!=null,"mascot expression texture "+kind)
			check(actor.set_mascot("normal") and actor.head.visible,"human rig restored "+kind)
		actor.free()
	for spec in [[1,0,2],[2,1,2],[Catalog.index_for_id("custom-momonga-face"),1,0]]:
		if not Catalog.available(spec[0]):
			continue
		var stadium := Stadium.new()
		root.add_child(stadium)
		stadium.make({"park":spec[0],"lighting":spec[1],"quality":0,"weather":spec[2],"fps":60})
		check(stadium.using_web_geometry and stadium.crowd_count>0,"source geometry and crowd "+Catalog.id(spec[0]))
		check(stadium.effective_lighting==int(spec[1]),"lighting request honored")
		check(stadium.effective_weather==(0 if Catalog.indoor(spec[0]) else int(spec[2])),"indoor weather suppression")
		check(is_instance_valid(stadium.weather_layer)==(stadium.effective_weather==2),"rain presentation")
		stadium.free()
	if required or Catalog.is_handcrafted(Catalog.index_for_id("standard_park")):
		HandcraftedChecks.verify(root,check)
	print("NIGHTBALL graphics parity: ","FAIL" if failed else "PASS")
	quit(1 if failed else 0)
