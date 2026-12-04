extends SceneTree
## Focused regression for the normal and mascot visual rig only.
const Mascots = preload("res://visual/mascot_model.gd")
const Athlete = preload("res://visual/athlete.gd")
const Shapes = preload("res://visual/classic_shapes.gd")
const Jersey = preload("res://visual/jersey_art.gd")
var failed := false

func _initialize() -> void:
	call_deferred("run")

func check(ok: bool,message: String) -> void:
	if not ok:
		failed = true
		push_error(message)

func run() -> void:
	var block := Jersey.word_art("FOXES",Color.WHITE,Color.BLACK,"block")
	var script := Jersey.word_art("FOXES",Color.WHITE,Color.BLACK,"script")
	check(not block.is_empty() and not script.is_empty() and block.get_data()!=script.get_data(),"distinct uniform lettering styles")
	var sample := {"shirt":Color("#e4dfcf"),"trim":Color.BLUE,"letters":Color.RED,"number":Color.RED,"outline":Color.BLACK,"short":"FOXES","pattern":"pinstripe","stripe":Color.BLUE,"frontNumber":true,"font":"script"}
	var front := Jersey.texture(sample,18).get_image()
	check(front.get_pixel(16,190).b>front.get_pixel(20,190).b or front.get_pixel(16,190).r<front.get_pixel(20,190).r,"fabric shading preserves pinstripe")
	sample["frontNumber"]=false
	var no_front := Jersey.texture(sample,18).get_image()
	check(front.get_region(Rect2i(270,136,42,44)).get_data()!=no_front.get_region(Rect2i(270,136,42,44)).get_data(),"front number setting honored")
	var smile := Shapes.smile_mesh()
	check(smile.get_surface_count()==1 and smile.get_aabb().size.x>.10,"continuous source smile mesh")
	check(Shapes.smile_mesh()==smile,"shared smile geometry")
	for role in ["pitcher","batter"]:
		var actor := Athlete.new()
		root.add_child(actor)
		actor.build(Color("#2765a6"),role,18)
		actor.scale = Vector3.ONE*Athlete.canonical_scale(role)
		var release := actor.release_point()
		check(actor.smile is MeshInstance3D and actor.smile.mesh==smile,"single normal mouth mesh "+role)
		actor.face("happy")
		check(actor.mouth.visible and not actor.smile.visible,"expression switch "+role)
		actor.face("normal")
		check(actor.smile.visible and not actor.mouth.visible,"normal smile restored "+role)
		check(actor.hands[0].has_node("Wristband") and actor.hands[1].has_node("Wristband"),"source wristbands "+role)
		if role=="pitcher":
			var shell := actor.glove.get_node("GloveShell") as MeshInstance3D
			check(shell.scale.is_equal_approx(Vector3(.190*1.18,.2835,.16116)*actor.visual_factor),"source glove proportions")
			check(actor.glove.position==Vector3.ZERO,"mitt centered at hand anchor")
			actor.set_player_identity(18,"L")
			check(actor.glove.get_parent()==actor.hands[1],"left-hand mitt placement")
			actor.set_player_identity(18,"R")
			check(actor.release_point().distance_to(release)<.001,"release unchanged after glove changes")
		else:
			check(is_equal_approx(actor.bat.position.y,.71),"source bat barrel")
		for kind in Mascots.KINDS:
			if not actor.set_mascot(kind):
				check(false,"missing source asset "+kind+" "+role)
				continue
			check(not actor.head.visible and actor.mascot_arms.size()==2,"mascot visible "+kind)
			check(actor.mascot_paws[0].scale.is_equal_approx(Mascots.paw_size(kind)*actor.visual_factor),"paw dimensions "+kind)
			check(actor.mascot_feet[0].scale.is_equal_approx(Mascots.foot_size(kind)*actor.visual_factor),"foot dimensions "+kind)
			check(actor.release_point().distance_to(release)<.001,"gameplay hand anchor unchanged "+kind)
			var kit := {"shirt":Color.RED,"trim":Color.WHITE,"letters":Color.WHITE,"short":"FOXES","mark":"F","cap":Color.BLUE,"helmet":Color.RED,"visor":Color.GREEN,"pants":Color.WHITE,"stripe":Color.RED,"socks":Color.BLUE,"number":Color.WHITE,"outline":Color.BLACK,"pattern":"plain","frontNumber":true}
			actor.set_kit(kit)
			actor.set_number(19)
			actor.face("happy")
			var face_count := 0
			var logo_count := 0
			var visor_count := 0
			for part in Mascots.meshes(actor.mascot):
				var label := str(part.name).to_lower()
				var mat := part.material_override as StandardMaterial3D
				if label.begins_with("nativeface"):
					face_count += 1
					check(mat!=null and mat.albedo_texture!=null,"face texture "+kind)
				elif label.begins_with("nativejersey"):
					check(mat!=null and mat.albedo_texture==Mascots.glb_texture(actor.jersey_material.albedo_texture),"updated number texture "+kind)
				elif label.begins_with("nativecaplogo"):
					logo_count += 1
					check(mat!=null and mat.albedo_texture==Mascots.cap_logo("F",actor.helmet_material.albedo_color),"dynamic logo "+kind)
				elif label.begins_with("nativevisor"):
					visor_count += 1
					check(mat==actor.visor_material and mat.albedo_color==Color.GREEN,"separate visor "+kind)
			check(face_count>0,"face mesh "+kind)
			if kind in ["mochi","mochi-lion","mie"]:
				check(logo_count>0 and visor_count>0,"source cap artwork and visor named "+kind)
			check(actor.set_mascot("normal") and actor.head.visible,"human restored "+kind)
			if is_instance_valid(actor.glove):
				check(actor.glove.scale.is_equal_approx(Vector3.ONE),"normal glove scale restored "+kind)
		actor.free()
	print("NIGHTBALL mascot quick: ","FAIL" if failed else "PASS")
	quit(1 if failed else 0)
