extends RefCounted
## Reference pitch model from pinned Web v323 game.js. Logical zone units:
## x positive screen-right, y positive downward. Native SI conversion is separate.
## Not connected to live delivery until trajectory/timing integration is verified.
const TYPES := {
	"fast": [148, 0, 0, -0.1, 2250],
	"slider": [129, 13, 0.85, 0.13, 2450],
	"curve": [108, 26, -0.5, 0.95, 2350],
	"fork": [129, 14, 0.04, 1.15, 1050],
	"sinker": [126, 12, -0.72, 0.64, 1850],
	"change": [108, 24, -0.2, 0.46, 1550],
	"cutter": [141, 7, 0.42, 0.08, 2150],
	"shoot": [139, 8, -0.56, 0.16, 2000],
	"split": [135, 10, 0.02, 0.85, 1200],
	"vslider": [125, 15, 0.22, 1.08, 2400],
	"slowcurve": [93, 34, -0.72, 1.32, 2050],
	"knuckle": [100, 30, 0.32, 0.38, 300],
	"twoseam": [144, 4, -0.52, 0.25, 1950],
	"sweeper": [128, 15, 1.12, 0.16, 2400],
	"knucklecurve": [116, 23, -0.34, 1.05, 2500],
	"slurve": [118, 20, 0.62, 0.81, 2350],
	"powercurve": [124, 18, -0.31, 0.87, 2450],
	"screw": [121, 16, -0.78, 0.63, 1900],
	"oneseam": [144, 4, -0.46, 0.39, 1900],
	"palm": [113, 25, -0.16, 0.9, 1300],
	"slowball": [90, 35, 0, 0.15, 1250]
}
static func spec(id: String, velocity: float, movement: float, lefty: bool = false) -> Dictionary:
	var row: Array = TYPES[id]
	var speed := velocity*float(row[0])/148.0
	if int(row[1])>0:
		speed = minf(speed,velocity-float(row[1]))
	speed = maxf(50.0,speed)
	var rpm := roundi(float(row[4])*(0.78+0.22*movement/82.0))
	var mag := 1.0 if id=="knuckle" else clampf(0.9+0.1*float(rpm)/float(row[4]),0.9,1.1)
	var scale := movement/82.0*mag*1.3
	return {"kmh":speed,"bx":float(row[2])*scale*(-1.0 if lefty else 1.0),"by":float(row[3])*scale,"rpm":rpm}

static func duration_ms(speed: float, base_ms: float = 900.0) -> float:
	var stretched := maxf(70.0,124.0+(speed-124.0)*1.22)
	return base_ms*148.0/(stretched*(1.0+maxf(0.0,stretched-135.0)*0.016))

static func point(id: String, u: float, target: Vector2, release: Vector2, bend: Vector2) -> Vector2:
	var k := pow(clampf(u,0.0,1.3),1.65)
	var late := pow(clampf(u,0.0,1.3),4.4)
	var flutter := sin(u*31.0)*sin(minf(1.0,u)*PI)*0.23 if id=="knuckle" else 0.0
	return release*(1.0-clampf(u,0.0,1.0))+target*k+bend*(late-k)+Vector2(flutter,flutter*0.6)
