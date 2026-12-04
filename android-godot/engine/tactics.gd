extends RefCounted
const ALIGNMENTS := ["通常","前進","長打警戒","俊足警戒"]
const BASE_NAMES := ["一塁","二塁","三塁","本塁"]
const BASES: Array[Vector3] = [Vector3(-19.4,0,19.4),Vector3(0,0,38.8),Vector3(19.4,0,19.4),Vector3.ZERO]

static func forced(bases: Array, destination: int) -> bool:
	if destination<0 or destination>3:
		return false
	for i in range(destination):
		if int(bases[i])<0:
			return false
	return true

static func steal_available(bases: Array, origin: int) -> bool:
	return origin in [0,1] and int(bases[origin])>=0 and int(bases[origin+1])<0

static func steal_probability(speed: float, catcher_arm: float, pitch_time: float, origin: int) -> float:
	# Simplified lead / exchange / throw / tag timing model. No claim of measured odds.
	var runner_time := 22.9/clampf(speed,5.4,8.85)
	var defense_time := clampf(pitch_time,0.25,0.95)+2.37-(clampf(catcher_arm,0,100)-65.0)*0.008
	if origin==1:
		defense_time -= 0.20
	return clampf(0.57+(defense_time-runner_time)*0.50,0.12,0.90)
