extends Node3D
## Render-only precipitation. It never touches BallSim or MatchState.
var rain: CPUParticles3D

func make(quality: int) -> void:
	rain = CPUParticles3D.new()
	rain.amount = int([220,520,850][clampi(quality,0,2)])
	rain.lifetime = 1.5
	rain.preprocess = 1.5
	rain.randomness = .18
	rain.local_coords = false
	rain.emission_shape = CPUParticles3D.EMISSION_SHAPE_BOX
	rain.emission_box_extents = Vector3(17,1,18)
	rain.direction = Vector3(.12,-1,.08)
	rain.spread = 3.0
	rain.gravity = Vector3(0,-2.8,0)
	rain.initial_velocity_min = 14
	rain.initial_velocity_max = 20
	var mesh := BoxMesh.new()
	mesh.size = Vector3(.015,.52,.015)
	var mat := StandardMaterial3D.new()
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.albedo_color = Color(.76,.86,1,.35)
	mesh.material = mat
	rain.mesh = mesh
	rain.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(rain)
	rain.emitting = true

func _process(_delta: float) -> void:
	var camera := get_viewport().get_camera_3d()
	if is_instance_valid(camera):
		global_position = camera.global_position-camera.global_transform.basis.z*14.0+Vector3.UP*16.0
