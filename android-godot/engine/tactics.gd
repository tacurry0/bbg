extends RefCounted
const ALIGNMENTS := ["通常","前進","長打警戒","俊足警戒","併殺シフト","外野前進"]
const BASE_NAMES := ["一塁","二塁","三塁","本塁"]
const BASES: Array[Vector3] = [Vector3(-19.4,0,19.4),Vector3(0,0,38.8),Vector3(19.4,0,19.4),Vector3.ZERO]

static func available_alignments(bases: Array, outs: int) -> Array[int]:
	var result: Array[int] = [0,1,2]
	if int(bases[0])>=0 and outs<2:
		result.append(4)
	elif int(bases[0])>=0 or int(bases[1])>=0 or int(bases[2])>=0:
		result.append(5)
	else:
		result.append(3)
	return result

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

# Deterministic for a supplied random draw; a failed risky throw can advance the runner.
static func pickoff_result(control: float, speed: float, draw: float, second_open: bool) -> String:
	var out_chance := clampf(0.12+(control-65.0)*0.0015-(speed-7.3)*0.045,0.04,0.23)
	var error_chance := clampf(0.065-(control-65.0)*0.0008,0.025,0.11)
	if draw<out_chance:
		return "PICKOFF_OUT"
	if second_open and draw<out_chance+error_chance:
		return "PICKOFF_ERROR"
	return "PICKOFF_SAFE"
