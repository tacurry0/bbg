extends RefCounted
## SI units; plate is z=0 and center field is +z. No dependence on visual nodes.
const WebPitch = preload("res://engine/web_pitch_model.gd")
const WebBat = preload("res://engine/web_batting_model.gd")
const Park = preload("res://engine/park_physics.gd")
# Shared logical strike-zone mapping (same physical dimensions as PlateView/ABS).
const ZONE_HALF_WIDTH := 0.216
const ZONE_HALF_HEIGHT := 0.44
const ZONE_CENTER_Y := 0.94
const DT: float = 1.0 / 120.0
const RADIUS: float = 0.0366
const GRAVITY: float = 9.81
const WALL_DISTANCE: float = 110.0
const WALL_HEIGHT: float = 3.8
const RELEASE := Vector3(0.0, 1.85, 16.7)
## The original six visual spin axes are retained for compatibility.
## Extra axes are game-derived from Web bend direction, not measured spin axes.
const PITCHES := {
	"FAST": {"kmh": 148.0, "spin": Vector3(2250.0, 80.0, 0.0)},
	"SLIDER": {"kmh": 130.0, "spin": Vector3(650.0, 2100.0, 400.0)},
	"FORK": {"kmh": 133.0, "spin": Vector3(-350.0, 180.0, 200.0)},
	"CURVE": {"kmh": 112.0, "spin": Vector3(-2100.0, 650.0, 0.0)},
	"CHANGE": {"kmh": 121.0, "spin": Vector3(750.0, -650.0, 120.0)},
	"CUTTER": {"kmh": 141.0, "spin": Vector3(1850.0, 1250.0, 120.0)},
	"SINKER": {"kmh": 126.0, "spin": Vector3(-1229.0731, -1382.7072, 0.0)},
	"SHOOT": {"kmh": 139.0, "spin": Vector3(-549.4423, -1923.0479, 0.0)},
	"SPLIT": {"kmh": 135.0, "spin": Vector3(-1199.6680, 28.2275, 0.0)},
	"VSLIDER": {"kmh": 125.0, "spin": Vector3(-2351.7037, 479.0508, 0.0)},
	"SLOWCURVE": {"kmh": 93.0, "spin": Vector3(-1799.6859, -981.6469, 0.0)},
	"KNUCKLE": {"kmh": 100.0, "spin": Vector3(-229.4734, 193.2407, 0.0)},
	"TWOSEAM": {"kmh": 144.0, "spin": Vector3(-844.9241, -1757.4422, 0.0)},
	"SWEEPER": {"kmh": 128.0, "spin": Vector3(-339.4113, 2375.8788, 0.0)},
	"KNUCKLECURVE": {"kmh": 116.0, "spin": Vector3(-2378.4161, -770.1538, 0.0)},
	"SLURVE": {"kmh": 118.0, "spin": Vector3(-1866.0868, 1428.3627, 0.0)},
	"POWERCURVE": {"kmh": 124.0, "spin": Vector3(-2307.8672, -822.3435, 0.0)},
	"SCREW": {"kmh": 121.0, "spin": Vector3(-1193.8405, -1478.0882, 0.0)},
	"ONESEAM": {"kmh": 144.0, "spin": Vector3(-1228.7020, -1449.2382, 0.0)},
	"PALM": {"kmh": 113.0, "spin": Vector3(-1279.9313, -227.5433, 0.0)},
	"SLOWBALL": {"kmh": 90.0, "spin": Vector3(-1250.0000, 0.0000, 0.0)}
}
var position := RELEASE
var velocity := Vector3.ZERO
var spin := Vector3.ZERO # radians/second
var wind := Vector3.ZERO
var phase: String = "idle"
var result: String = ""
var flight_time: float = 0.0
var distance: float = 0.0 # horizontal range to first ground contact
var landed: bool = false
var source_bounces := 0
var bounced_wall: bool = false
var exit_kmh: float = 0.0
var launch_angle: float = 0.0
var last_plate := Vector3.ZERO
var crossed_plate: bool = false
var contact_quality: float = 0.0
var timing_ms: float = 0.0
var contact_error: float = 0.0
var pitch_kmh: float = 0.0
var pitch_name: String = "FAST"
var pitch_origin := RELEASE
var pitch_target := Vector2(0,ZONE_CENTER_Y)
var pitch_bend := Vector2.ZERO
var pitch_duration: float = 0.9
var pitch_rpm: int = 0
var pitch_id: String = "fast"
var miss_reason: String = ""
var hit_lift: float = 1.0
var hit_rate: float = 1.0
var hit_back_rpm: float = 0.0
var hit_side_rpm: float = 0.0
var hit_axis := Vector3.RIGHT
var source_point_ground := false
var fair_status: String = "pending"
var park_data: Dictionary = {}
var wet_field := false
var pole_home_run := false

func configure_park(data: Dictionary,wet: bool) -> void:
	park_data = data
	wet_field = wet and not bool(data.get("indoor",false))
	wind = Park.wind(data,wet_field)

static func acceleration(v: Vector3, angular: Vector3, breeze: Vector3) -> Vector3:
	var relative := v - breeze
	# Empirical prototype coefficients; not a calibrated aerodynamics model.
	return Vector3.DOWN * GRAVITY - relative * relative.length() * 0.006 + angular.cross(relative) * 0.00045

static func flight_lift(angle: float) -> float:
	return 1.0-0.28*clampf((angle-12.0)/30.0,0.0,1.0)

static func flight_rate(angle: float) -> float:
	return 1.0+0.53*clampf((angle-12.0)/30.0,0.0,1.0)

static func hit_acceleration(v: Vector3,breeze: Vector3,lift: float,back_rpm: float,side_rpm: float,axis: Vector3) -> Vector3:
	var relative := v-breeze
	var speed := relative.length()
	var angular := axis*(-back_rpm*0.68)+Vector3.UP*(side_rpm*1.4)
	return Vector3.DOWN*13.0*lift-relative*(0.0042*speed)+angular.cross(relative)*(0.000001*speed)

func configure_hit_flight(angle: float,direction: float,quality: float,side: float = 0.0,timing: float = 0.0) -> void:
	hit_lift = flight_lift(angle)
	hit_rate = flight_rate(angle)
	var rotations := WebBat.spin_for(angle,direction,quality,side,timing)
	hit_back_rpm = rotations.x
	hit_side_rpm = rotations.y
	# Web spray is positive toward first; native first base is negative X.
	# Transform the entire spin vector consistently with the launch velocity.
	hit_axis = Vector3(cos(direction),0,sin(direction))
	velocity.y *= hit_lift
	fair_status = "pending"
	pole_home_run = false

static func fair_position(p: Vector3) -> bool:
	return p.z+0.0000001>=absf(p.x)

func settle_ground_fair() -> void:
	if fair_status!="pending" or not landed:
		return
	# A batted ground ball remains undecided until passing first/third or stopping.
	if position.z>=19.4 or (Vector2(velocity.x,velocity.z).length()<=(0.16 if source_point_ground else 0.6) and position.y<=(0.025 if source_point_ground else RADIUS+0.025) and velocity.y<=0.0):
		fair_status = "fair" if fair_position(position) else "foul"
		result = "FAIR BALL" if fair_status=="fair" else "FOUL"
		if fair_status=="foul":
			phase = "done"

# Web v323 neutral dry surface: infield and outfield have distinct drag.
static func ground_speed(speed: float,range_m: float,dt: float, roll: float = 1.0, wet: bool = false) -> float:
	var outer := range_m>54.0
	return maxf(0.0,speed-((1.65 if outer else 2.2)*(1.22 if wet else 1.0)+(0.52 if outer else 0.65)*(1.12 if wet else 1.0)*speed)*dt/clampf(roll,0.35,2.5))

static func bounce_velocity(v: Vector3,first: bool,back: float,side: float,surface: Vector2 = Vector2.ONE,wet: bool = false,bounce: float = 1.0) -> Vector3:
	var vertical := absf(v.y)
	var speed := Vector2(v.x,v.z).length()
	var steep := vertical/maxf(0.001,sqrt(speed*speed+vertical*vertical))
	var spin_ratio := clampf(Vector2(back,side).length()/3600.0,0.0,1.0)
	var loss := clampf((0.91 if first else 0.94)-(0.30 if first else 0.17)*steep-0.045*spin_ratio+(surface.x-1.0)*0.18-(0.025 if wet else 0.0),0.53,0.96)
	var turn := clampf(side/2200.0,-1.0,1.0)*minf(0.045,vertical*0.003)
	var flat := Vector2(v.x,v.z).rotated(-turn)*loss
	var up := vertical*0.37*clampf(surface.y*bounce,0.35,1.8)*(0.94 if wet else 1.0)
	return Vector3(flat.x,up if up>=1.5 else 0.0,flat.y)

static func predict_plate(start: Vector3, initial: Vector3, angular: Vector3, breeze: Vector3) -> Vector3:
	var p := start
	var v := initial
	for i in range(180):
		var before := p
		v += acceleration(v, angular, breeze) * DT
		p += v * DT
		if p.z <= 0.0:
			var u := before.z / maxf(before.z - p.z, 0.00001)
			return before.lerp(p, u)
	return p

static func logical_pitch_point(p: Vector2) -> Vector2:
	return Vector2(p.x/ZONE_HALF_WIDTH,(ZONE_CENTER_Y-p.y)/ZONE_HALF_HEIGHT)

func pitch_position_at(u: float) -> Vector3:
	var release := logical_pitch_point(Vector2(pitch_origin.x,pitch_origin.y))
	var target := logical_pitch_point(pitch_target)
	var point := WebPitch.point(pitch_id,u,target,release,pitch_bend)
	return Vector3(point.x*ZONE_HALF_WIDTH,ZONE_CENTER_Y-point.y*ZONE_HALF_HEIGHT,pitch_origin.z*(1.0-u))

func projected_plate() -> Vector3:
	return pitch_position_at(1.0)

func start_pitch(kind: String, target: Vector2, origin: Vector3 = RELEASE, speed_scale: float = 1.0, base_kmh: float = 0.0, break_scale: float = 1.0, lefty: bool = false, base_ms: float = 900.0, source_delivery: Dictionary = {}) -> void:
	source_point_ground = false
	pitch_id = kind.to_lower() if WebPitch.TYPES.has(kind.to_lower()) else "fast"
	var spec := WebPitch.spec(pitch_id,148.0,82.0,lefty)
	pitch_kmh = (clampf(base_kmh,50.0,170.0) if base_kmh>0.0 else float(spec["kmh"]))*clampf(speed_scale,0.75,1.10)
	pitch_duration = WebPitch.duration_ms(pitch_kmh,base_ms)/1000.0
	pitch_origin = origin if origin.z>10.0 and origin.z<21.0 else RELEASE
	pitch_target = target
	var movement := clampf(break_scale,0.60,1.50)
	pitch_bend = Vector2(spec["bx"],spec["by"])*movement
	pitch_rpm = int(spec["rpm"])
	if not source_delivery.is_empty():
		pitch_kmh = float(source_delivery["kmh"])
		pitch_duration = float(source_delivery["duration_ms"])/1000.0
		pitch_bend = Vector2(source_delivery["bx"],source_delivery["by"])
		pitch_rpm = int(source_delivery["rpm"])
	var legacy: Dictionary = PITCHES.get(kind,PITCHES["FAST"])
	spin = Vector3(legacy["spin"]).normalized()*float(pitch_rpm)*TAU/60.0
	if lefty:
		spin.y = -spin.y
		spin.z = -spin.z
	position = pitch_origin
	velocity = (pitch_position_at(DT/pitch_duration)-position)/DT
	pitch_name = pitch_id.to_upper()
	contact_quality = 0.0
	timing_ms = 0.0
	contact_error = 0.0
	miss_reason = ""
	phase = "pitch"
	result = ""
	flight_time = 0.0
	crossed_plate = false
	last_plate = Vector3.ZERO
	distance = 0.0
	landed = false
	source_bounces = 0
	bounced_wall = false
	exit_kmh = 0.0
	launch_angle = 0.0

## Web v323 ordinary match: timing is signed progress minus one.
static func web_timing_window(difficulty: int,cpu: bool=false,cpu_skill: float=NAN,career_form: String="") -> float:
	var windows := [0.24,0.21,0.18] if cpu else [0.22,0.185,0.16]
	var base := 0.21*(1.0+cpu_skill*0.32) if cpu and is_finite(cpu_skill) else float(windows[clampi(difficulty,0,2)])
	# Web uses careerForm, not the ordinary animation battingForm.
	base += 0.009 if career_form=="compact" else (-0.024 if career_form=="legkick" else 0.0)
	return base*(1.0 if cpu else 0.93)

func pitch_progress() -> float:
	return flight_time/maxf(pitch_duration,0.000001)

func web_timing_offset() -> float:
	return pitch_progress()-1.0

## Web v323 batSize, in logical strike-zone units. Contact padding (.07)
## belongs to the collision test, not to the visible cursor radius.
static func web_bat_radii(contact_rating: float, power: bool = false, clutch_cursor: bool = false) -> Vector2:
	var scale := 0.62+contact_rating/150.0+(0.08 if clutch_cursor else 0.0)
	return Vector2(0.19,0.19)*scale if power else Vector2(0.44,0.31)*scale

func swing(aim: Vector2, power: bool = false, contact_scale: float = 1.0, power_scale: float = 1.0,timing_limit: float = 1.05, lefty: bool = false, rating: float = 65.0, cpu: bool = false, spray_noise: float = 0.0, launch_noise: float = 0.0, long_ball: bool = false, clutch: bool = false, difficulty: int = -1, contact_rating: float = 65.0, clutch_cursor: bool = false,cpu_skill: float=NAN,career_form: String="") -> bool:
	if phase != "pitch":
		return false
	var error := Vector2(position.x, position.y) - aim
	var tolerance := (0.20 if power else 0.30)*clampf(contact_scale,0.75,1.25)
	timing_ms = position.z / pitch_origin.z * pitch_duration * 1000.0
	contact_error = error.length()
	timing_limit = clampf(timing_limit,1.05,2.0)
	var timing_miss := position.z>timing_limit or position.z< -1.05
	var aim_miss := contact_error>tolerance
	var normalized := Vector2(-error.x,error.y)/tolerance
	var logical := Vector2(-error.x/ZONE_HALF_WIDTH,error.y/ZONE_HALF_HEIGHT)
	var timing_offset := clampf(-position.z/(timing_limit if position.z>=0.0 else 1.05),-1.0,1.0)
	var output_window := 0.185*0.93
	if difficulty>=0:
		# Ordinary live match uses the source clock and plate target, not
		# the moving sphere. Existing practice/legacy diagnostic calls retain
		# their explicit assistance contract until their separate migration.
		output_window = web_timing_window(difficulty,cpu,cpu_skill,career_form)
		var delta := web_timing_offset()
		timing_ms = -delta*pitch_duration*1000.0
		timing_miss = absf(delta)>output_window
		timing_offset = clampf(delta/output_window,-1.0,1.0)
		error = pitch_target-aim
		contact_error = error.length()
		logical = Vector2(-error.x/ZONE_HALF_WIDTH,error.y/ZONE_HALF_HEIGHT)
		# Matchup contact and the RISP cursor bonus reproduce Web batSize.
		# Keep contact_error in metres for feedback; quality and acceptance
		# use the two logical radii, including the source's ball padding.
		var radii := web_bat_radii(contact_rating,power,clutch_cursor)
		normalized = logical/(radii+Vector2(0.07,0.07))
		aim_miss = normalized.length()>1.07
	if timing_miss or aim_miss:
		var timing_reason := "EARLY" if timing_ms>0.0 else "LATE"
		miss_reason = ("AIM" if aim_miss else timing_reason) if difficulty>=0 else (timing_reason if timing_miss else "AIM")
		result = "MISS"
		phase = "done"
		return false
	var output := WebBat.contact_with_aim(normalized,logical,timing_offset,output_window,power,rating,lefty,pitch_target.x/ZONE_HALF_WIDTH,cpu,spray_noise,launch_noise,long_ball,clutch)
	contact_quality = float(output["quality"])
	var speed := float(output["speed"])*clampf(power_scale,0.80,1.18) if rating==65.0 else float(output["speed"])
	var elevation := deg_to_rad(float(output["launch"]))
	var direction := float(output["spray"])
	velocity = Vector3(-sin(direction)*cos(elevation),sin(elevation),cos(direction)*cos(elevation))*speed
	spin = Vector3.ZERO
	exit_kmh = speed*3.6
	launch_angle = rad_to_deg(elevation)
	# Web starts batted-ball flight at home plate, height one metre.
	position = Vector3(0,1,0)
	source_point_ground = difficulty>=0
	configure_hit_flight(launch_angle,direction,contact_quality,clampf(normalized.x,-1.0,1.0),timing_offset)
	phase = "hit"
	result = "IN PLAY"
	flight_time = 0.0
	return true

# Source ordinary buntBall always creates contact while a pitch is active.
# The native field/runner/scoring system still resolves the actual play.
func web_bunt(spray: float) -> bool:
	if phase!="pitch":
		return false
	var direction := clampf(spray,-0.3,0.3)
	var elevation := deg_to_rad(1.0)
	contact_quality = 1.0
	contact_error = 0.0
	timing_ms = -web_timing_offset()*pitch_duration*1000.0
	velocity = Vector3(-sin(direction)*cos(elevation),sin(elevation),cos(direction)*cos(elevation))*9.0
	spin = Vector3.ZERO
	exit_kmh = 32.4
	launch_angle = 1.0
	position = Vector3(0,1,0)
	source_point_ground = true
	configure_hit_flight(launch_angle,direction,contact_quality)
	phase = "hit"
	result = "IN PLAY"
	flight_time = 0.0
	return true

func bunt(aim: Vector2, contact_scale: float = 1.0,timing_limit: float = 1.05) -> bool:
	if phase != "pitch":
		return false
	var error := Vector2(position.x,position.y)-aim
	var tolerance := 0.36*clampf(contact_scale,0.75,1.25)
	timing_ms = position.z/pitch_origin.z*pitch_duration*1000.0
	contact_error = error.length()
	timing_limit = clampf(timing_limit,1.05,2.0)
	var timing_miss := position.z>timing_limit or position.z< -1.05
	if timing_miss or contact_error>tolerance:
		miss_reason = ("EARLY" if timing_ms>0 else "LATE") if timing_miss else "AIM"
		result = "MISS"
		phase = "done"
		return false
	contact_quality = clampf(1.0-contact_error/tolerance*0.58-absf(position.z)/timing_limit*0.26,0.15,1.0)
	var speed := lerpf(7.5,15.0,contact_quality)
	var elevation := deg_to_rad(clampf(-5.0+error.y*55.0,-15.0,15.0))
	var direction := clampf(position.z*0.52+error.x*2.0,-1.05,1.05)
	velocity = Vector3(-sin(direction)*cos(elevation),sin(elevation),cos(direction)*cos(elevation))*speed
	spin = Vector3(360.0,direction*180.0,0)*TAU/60.0
	exit_kmh = speed*3.6
	launch_angle = rad_to_deg(elevation)
	source_point_ground = false
	configure_hit_flight(launch_angle,direction,contact_quality)
	phase = "hit"
	result = "IN PLAY"
	flight_time = 0.0
	return true

func step_pitch(dt: float) -> void:
	var before := position
	var previous := flight_time
	flight_time = minf(flight_time+dt,pitch_duration*1.24)
	var u := flight_time/pitch_duration
	position = pitch_position_at(u)
	velocity = (position-before)/maxf(flight_time-previous,0.000001)
	if not crossed_plate and flight_time+0.00000001>=pitch_duration:
		last_plate = projected_plate()
		crossed_plate = true
	if u>=1.24-0.000001 or position.y<=RADIUS:
		phase = "done"
		result = "TAKE"

func step(dt: float = DT) -> void:
	if phase == "pitch":
		step_pitch(dt)
		return
	if phase != "hit":
		return
	var before := position
	var floor_y := 0.0 if source_point_ground else RADIUS
	var stop_speed := 0.16 if source_point_ground else 0.6
	var rolling := landed and position.y <= floor_y+(0.0 if source_point_ground else 0.005) and velocity.y <= (0.0 if source_point_ground else 0.1)
	flight_time += dt
	var integration_dt := dt
	# Web moveBattedBall changes to the unscaled ballistic clock for the
	# last descending centimetres, even before the first bounce.
	var airborne := not landed and (not source_point_ground or position.y>0.1 or velocity.y>0.0)
	if phase=="hit" and airborne:
		integration_dt *= hit_rate
		velocity += hit_acceleration(velocity,wind,hit_lift,hit_back_rpm,hit_side_rpm,hit_axis)*integration_dt
	elif phase=="hit" and not rolling:
		var drag := exp(-0.35*dt)
		velocity.x *= drag
		velocity.z *= drag
		velocity.y -= GRAVITY*dt
	elif not rolling:
		velocity += acceleration(velocity, spin, wind) * dt
	else:
		# Ground rolling resistance; no continuous wind acceleration on ground.
		velocity.y = 0.0
		var horizontal := Vector2(velocity.x, velocity.z)
		var old_speed := horizontal.length()
		var surface := Park.surface(park_data,position)
		var next_speed := ground_speed(old_speed,Vector2(position.x,position.z).length(),dt,surface.x*float(park_data.get("roll",1.0)),wet_field)
		if next_speed<=stop_speed:
			velocity = Vector3.ZERO
		else:
			position += Vector3(horizontal.x,0,horizontal.y).normalized()*(old_speed-next_speed)*0.5*dt
			horizontal = horizontal.normalized()*next_speed
			velocity.x = horizontal.x
			velocity.z = horizontal.y
	position += velocity * integration_dt
	if velocity.y>0.0 and position.y>=Park.roof(park_data,position):
		position.y = Park.roof(park_data,position)-0.05
		velocity.y *= -0.48
	var horizontal_range := Vector2(position.x, position.z).length()
	var in_fair := fair_position(position)
	if not landed and not bounced_wall and Park.pole(park_data,before,position):
		pole_home_run = true
		fair_status = "fair"
		result = "OVER FENCE"
		phase = "done"
		distance = estimate_web_carry(position,velocity,wind,hit_lift,hit_rate,hit_back_rpm,hit_side_rpm,hit_axis)
		return
	if in_fair and Park.gap(park_data,position)>=0.0 and Park.gap(park_data,before)<0.0:
		# Resolve at the actual crossing point rather than the overshot frame.
		var lo := 0.0
		var hi := 1.0
		for i in range(12):
			var mid := (lo+hi)*0.5
			var probe := before.lerp(position,mid)
			if Park.gap(park_data,probe)>=0.0:
				hi = mid
			else:
				lo = mid
		var crossing := before.lerp(position,hi)
		var angle := atan2(crossing.x,crossing.z)
		var wall := Park.wall(park_data,angle)
		if landed and not bounced_wall and fair_position(crossing) and crossing.y-RADIUS>Park.height(park_data,angle):
			fair_status = "fair"
			position = crossing
			result = "GROUND RULE DOUBLE"
			phase = "done"
			return
		if not landed and not bounced_wall and fair_position(crossing) and crossing.y-RADIUS>Park.height(park_data,angle):
			fair_status = "fair"
			position = crossing
			result = "OVER FENCE"
			phase = "done"
			distance = estimate_web_carry(position,velocity,wind,hit_lift,hit_rate,hit_back_rpm,hit_side_rpm,hit_axis)
			return
		var normal := Vector3(position.x, 0.0, position.z).normalized()
		position = Vector3(normal.x*(wall-0.25),crossing.y,normal.z*(wall-0.25))
		velocity = Park.reflect(park_data,velocity,angle)
		fair_status = "fair"
		result = "FAIR BALL"
		bounced_wall = true
	# The playable outline also bounds foul-side loose balls at custom venues.
	# Fair fence adjudication above has priority over this containment.
	if bool(park_data.get("custom",false)) and not in_fair and Park.boundary_gap(park_data,before)<0.0 and Park.boundary_gap(park_data,position)>=0.0:
		if fair_status=="pending" and not landed:
			fair_status = "foul"
			result = "FOUL"
			phase = "done"
			return
		var angle := atan2(position.x,position.z)
		var radial := Vector3(sin(angle),0,cos(angle))
		position = radial*maxf(0.2,Park.boundary_radius(park_data,angle)-0.25)+Vector3.UP*position.y
		var outward := velocity.dot(radial)
		if outward>0.0:
			velocity = (velocity-1.35*outward*radial)*0.78
	if position.y < floor_y+ (0.0 if source_point_ground else 0.0000001) and not rolling:
		position.y = floor_y
		var first_bounce := not landed
		if first_bounce or velocity.y < -1.8:
			source_bounces += 1
		if not landed:
			distance = horizontal_range
			landed = true
			# Beyond the bases the first landing fixes fair/foul immediately.
			if position.z>=19.4 or (not source_point_ground and horizontal_range>=27.44):
				fair_status = "fair" if in_fair else "foul"
				result = "FAIR BALL" if in_fair else "FOUL"
				if not in_fair:
					phase = "done"
					return
		velocity = bounce_velocity(velocity,first_bounce,hit_back_rpm,hit_side_rpm,Park.surface(park_data,before),wet_field,float(park_data.get("bounce",1.0)))
		if source_point_ground and velocity.y==0.0 and Vector2(velocity.x,velocity.z).length()<=0.16:
			velocity = Vector3.ZERO
		hit_side_rpm *= 0.55
		hit_back_rpm *= 0.60
	if rolling:
		position.y = floor_y
	settle_ground_fair()
	if phase=="done":
		return
	if flight_time > 15.0 or (landed and velocity.length() <= stop_speed):
		phase = "done"
		if not landed:
			distance = horizontal_range

# A home run is adjudicated at the fence; its displayed distance is the
# unobstructed projected first landing, not just the distance to the wall.
static func estimate_landing_range(p: Vector3, v: Vector3, angular: Vector3, breeze: Vector3) -> float:
	for i in range(1200):
		var before := p
		v += acceleration(v, angular, breeze) * DT
		p += v * DT
		if p.y <= RADIUS:
			var u := (before.y - RADIUS) / maxf(before.y - p.y, 0.00001)
			var landed_pos := before.lerp(p, clampf(u,0,1))
			return Vector2(landed_pos.x, landed_pos.z).length()
	return Vector2(p.x,p.z).length()

static func estimate_web_carry(p: Vector3,v: Vector3,breeze: Vector3,lift: float,rate: float,back_rpm: float,side_rpm: float,axis: Vector3) -> float:
	for i in range(1600):
		var step := DT*rate
		v += hit_acceleration(v,breeze,lift,back_rpm,side_rpm,axis)*step
		p += v*step
		if p.y<0.0:
			return Vector2(p.x,p.z).length()
	return Vector2(p.x,p.z).length()

# Prediction copy uses the real integrator and never mutates the live ball.
func flight_copy():
	var copy = get_script().new()
	for key in ["position","velocity","spin","wind","phase","result","flight_time","distance","landed","source_bounces","bounced_wall","hit_lift","hit_rate","hit_back_rpm","hit_side_rpm","hit_axis","fair_status","park_data","wet_field","pole_home_run","source_point_ground"]:
		copy.set(key,get(key))
	return copy
