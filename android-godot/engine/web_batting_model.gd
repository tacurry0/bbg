extends RefCounted
## Web v323 ordinary-match contact output. Input normalized contact error and
## timing offset are supplied by BallSim's selected interaction model;
## ordinary matches use Web batSize and progress windows. No career/derby.
static func contact(error: Vector2, timing_offset: float, window: float, power: bool, rating: float, lefty: bool, course: float, cpu: bool = false, spray_noise: float = 0.0, launch_noise: float = 0.0, long_ball: bool = false, clutch: bool = false) -> Dictionary:
	var core := clampf(1.0-error.length(),0.0,1.0)
	var timing := 1.0-absf(timing_offset)
	var quality := core*0.82+timing*0.18
	var delta := timing_offset*window
	var timing_spray := delta*3.0 if cpu else delta*(5.4+2.6*timing)+0.18*pow(timing_offset,3.0)
	var spray := clampf(timing_spray*(-1.0 if lefty else 1.0)+(0.0 if cpu else clampf(course,-1.0,1.0)*0.14)-error.x*0.43+spray_noise,-1.35,1.35)
	# error is normalized by the interaction radius. Launch uses logical zone
	# displacement, supplied separately by caller through contact_with_aim.
	var launch := 13.0+(12.0 if power else 0.0)+(3.0 if long_ball and power else 0.0)+launch_noise
	var off_center := clampf((0.82-core)/0.82,0.0,1.0)
	var speed := 22.0+quality*19.0+(rating-60.0)*0.12+(6.0 if power else 0.0)+(1.5 if clutch else 0.0)-maxf(0.0,0.65-quality)*4.0-7.0*pow(off_center,1.25)
	return {"core":core,"quality":quality,"spray":spray,"launch":launch,"speed":speed,"off_center":off_center,"timing":timing_offset}

static func contact_with_aim(error: Vector2, logical_error: Vector2, timing_offset: float, window: float, power: bool, rating: float, lefty: bool, course: float, cpu: bool = false, spray_noise: float = 0.0, launch_noise: float = 0.0, long_ball: bool = false, clutch: bool = false) -> Dictionary:
	var out := contact(error,timing_offset,window,power,rating,lefty,course,cpu,spray_noise,launch_noise,long_ball,clutch)
	var vertical := clampf(error.y,-1.0,1.0)
	out["launch"] = clampf(float(out["launch"])+logical_error.y*77.0,-8.0,65.0)
	out["launch"] = clampf(float(out["launch"])+float(out["off_center"])*maxf(0.35,absf(vertical))*(vertical*7.0+timing_offset*2.0),-8.0,65.0)
	# The source spray term uses raw logical aim displacement.
	var timing := 1.0-absf(timing_offset)
	var delta := timing_offset*window
	var ts := delta*3.0 if cpu else delta*(5.4+2.6*timing)+0.18*pow(timing_offset,3.0)
	out["spray"] = clampf(ts*(-1.0 if lefty else 1.0)+(0.0 if cpu else clampf(course,-1.0,1.0)*0.14)-logical_error.x*0.43+spray_noise,-1.35,1.35)
	return out

static func spin_for(launch: float,spray: float,quality: float,side: float,timing: float) -> Vector2:
	var fly := clampf((launch-4.0)/34.0,0.0,1.0)
	var under := clampf((launch-40.0)/25.0,0.0,1.0)*(1.0-quality)
	var back := floorf(clampf(fly*(750.0+2050.0*quality)+under*1300.0-clampf((8.0-launch)/20.0,0.0,1.0)*(500.0+650.0*quality),-1300.0,3600.0)+0.5)
	var outward := -signf(spray)*clampf(absf(spray)/(PI/4.0),0.0,1.0)*(700.0+1050.0*absf(timing))
	var sidespin := floorf(clampf(side*1200.0+outward,-2200.0,2200.0)*clampf((launch+15.0)/38.0,0.35,1.0)+0.5)
	return Vector2(back,sidespin)
