extends SceneTree
## Focused regression for the v0.18.6 mascot assets and visual rig only.
const Mascots = preload("res://visual/mascot_model.gd")
const Athlete = preload("res://visual/athlete.gd")
var failed := false

func _initialize() -> void:
	call_deferred("run")

func check(ok: bool,message: String) -> void:
	if not ok:
		failed = true
		push_error(message)

func run() -> void:
	for role in ["pitcher","batter"]:
		var actor := Athlete.new()
		root.add_child(actor)
		actor.build(Color("#2765a6"),role,18)
		actor.scale = Vector3.ONE*Athlete.canonical_scale(role)
		var release := actor.release_point()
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
		actor.free()
	print("NIGHTBALL mascot quick: ","FAIL" if failed else "PASS")
	quit(1 if failed else 0)
