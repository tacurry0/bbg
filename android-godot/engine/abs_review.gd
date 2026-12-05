extends RefCounted
# Deterministic plate geometry and deliberately bounded human-call variation.
const BallSim = preload("res://engine/ball_sim.gd")
const LIMIT := 2
static func truth(p: Vector3,crossed: bool) -> String:
	return "STRIKE" if crossed and absf(p.x)<=0.216+BallSim.RADIUS and p.y>=0.50-BallSim.RADIUS and p.y<=1.38+BallSim.RADIUS else "BALL"

const UMPIRES := ["標準","精密","広め","狭め","ばらつき"]

static func umpire(p: Vector3,crossed: bool,number: int,profile: int = 0) -> String:
	var correct := truth(p,crossed)
	if not crossed:
		return correct
	var edge := minf(absf(absf(p.x)-(0.216+BallSim.RADIUS)),minf(absf(p.y-(0.50-BallSim.RADIUS)),absf(p.y-(1.38+BallSim.RADIUS))))
	var tolerance: float = [0.055,0.025,0.045,0.045,0.075][clampi(profile,0,4)]
	var roll := posmod(number*17+roundi(p.x*1000)+roundi(p.y*1000),10)
	if edge<=tolerance:
		if profile==2 and correct=="BALL" and roll<4:
			return "STRIKE"
		if profile==3 and correct=="STRIKE" and roll<4:
			return "BALL"
		if profile in [0,1,4] and roll<(1 if profile==1 else (4 if profile==4 else 2)):
			return "BALL" if correct=="STRIKE" else "STRIKE"
	return correct

static func eligible(side: int,attack: int,call: String) -> bool:
	return side in [0,1] and attack in [0,1] and ((side==attack and call=="STRIKE") or (side!=attack and call=="BALL"))

static func cpu_challenges(p: Vector3,call: String,actual: String,number: int,difficulty: int,remaining: int,balls: int,strikes: int) -> bool:
	if remaining<=0:
		return false
	var edge := minf(absf(absf(p.x)-(0.216+BallSim.RADIUS)),minf(absf(p.y-(0.50-BallSim.RADIUS)),absf(p.y-(1.38+BallSim.RADIUS))))
	if edge>0.085:
		return false
	var threshold := (42+clampi(difficulty,0,2)*18) if call!=actual else (6+clampi(difficulty,0,2)*3)
	if balls==3 or strikes==2:
		threshold += 12
	return posmod(number*37+roundi(p.x*1000)+roundi(p.y*1000),100)<threshold

static func valid_pending(raw: Variant) -> bool:
	if not raw is Dictionary:
		return false
	if raw.is_empty():
		return true
	if not raw.get("call") in ["BALL","STRIKE"] or not raw.get("truth") in ["BALL","STRIKE"] or not raw.get("reviewed") is bool or not raw.get("kind") is String:
		return false
	for key in ["x","y","kmh","flight","roll"]:
		var v: Variant = raw.get(key)
		if not (v is int or v is float) or not is_finite(float(v)):
			return false
	return raw.get("pitch") is float or raw.get("pitch") is int

static func base_call(truth: bool,margin: float,roll: float) -> bool:
	return not truth if absf(margin)<0.06 and roll<0.25 else truth
