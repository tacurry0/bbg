extends RefCounted
# Deterministic plate geometry and deliberately bounded human-call variation.
const BallSim = preload("res://engine/ball_sim.gd")
const LIMIT := 2
static func truth(p: Vector3,crossed: bool) -> String:
	return "STRIKE" if crossed and absf(p.x)<=0.216+BallSim.RADIUS and p.y>=0.50-BallSim.RADIUS and p.y<=1.38+BallSim.RADIUS else "BALL"

static func umpire(p: Vector3,crossed: bool,number: int) -> String:
	var correct := truth(p,crossed)
	if not crossed:
		return correct
	var edge := minf(absf(absf(p.x)-(0.216+BallSim.RADIUS)),minf(absf(p.y-(0.50-BallSim.RADIUS)),absf(p.y-(1.38+BallSim.RADIUS))))
	if edge<=0.055 and posmod(number*17+roundi(p.x*1000)+roundi(p.y*1000),5)==0:
		return "BALL" if correct=="STRIKE" else "STRIKE"
	return correct

static func eligible(side: int,attack: int,call: String) -> bool:
	return side in [0,1] and attack in [0,1] and ((side==attack and call=="STRIKE") or (side!=attack and call=="BALL"))
