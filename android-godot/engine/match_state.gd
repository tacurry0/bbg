extends RefCounted
## Pure baseball rules; no Node, renderer, or input dependency.
const VALID := ["BALL", "STRIKE", "FOUL", "OUT", "SINGLE", "DOUBLE", "TRIPLE", "HR", "ERROR"]
var scheduled_innings: int = 9
var max_innings: int = 12
var inning: int = 1
var half: int = 0 # 0 away attacks, 1 home attacks
var balls: int = 0
var strikes: int = 0
var outs: int = 0
var bases: Array[int] = [-1, -1, -1] # batting order IDs, -1 empty
var scores: Array[int] = [0, 0]
var lineup: Array[int] = [0, 0]
var hits: Array[int] = [0, 0]
var errors: Array[int] = [0, 0]
var line_score: Array = [[], []]
var finished: bool = false
var pitches: int = 0
var last_event: String = "PLAY BALL"
var last_scored: int = 0
var last_batter: int = 0
var last_side: int = 0

func _init(length: int = 9, extra: int = 3) -> void:
	scheduled_innings = clampi(length, 1, 9)
	max_innings = scheduled_innings + clampi(extra, 0, 9)
	ensure_line()

func ensure_line() -> void:
	for row in line_score:
		while row.size() < inning:
			row.append(0)

func add_run() -> void:
	# A walk-off hit (other than HR) stops when the winning run scores.
	scores[half] += 1
	line_score[half][inning - 1] += 1
	last_scored += 1

func is_walkoff() -> bool:
	return half == 1 and inning >= scheduled_innings and scores[1] > scores[0]

func walk() -> void:
	if bases[0] != -1:
		if bases[1] != -1:
			if bases[2] != -1:
				add_run()
			bases[2] = bases[1]
		bases[1] = bases[0]
	bases[0] = lineup[half]

func advance(amount: int, extra_on_single: bool = false) -> void:
	# From farthest base first: no overlapping runners and no phantom runs.
	for i in range(2, -1, -1):
		var runner := bases[i]
		if runner == -1:
			continue
		bases[i] = -1
		var target := i + amount
		if extra_on_single and i == 1 and amount == 1 and bases[2] == -1:
			target += 1
		if target >= 3:
			add_run()
			if amount < 4 and is_walkoff():
				break
		else:
			bases[target] = runner
	if amount < 4 and not is_walkoff():
		bases[amount - 1] = lineup[half]
	# A home run scores every runner plus the batter even in a walk-off.
	if amount == 4:
		add_run()

func end_pa() -> void:
	lineup[half] = (lineup[half] + 1) % 9
	balls = 0
	strikes = 0

func next_half() -> void:
	if half == 0 and inning >= scheduled_innings and scores[1] > scores[0]:
		finished = true
		return
	if half == 1 and inning >= scheduled_innings and (scores[0] != scores[1] or inning >= max_innings):
		finished = true
		return
	if half == 1:
		inning += 1
		half = 0
	else:
		half = 1
	outs = 0
	balls = 0
	strikes = 0
	bases = [-1, -1, -1]
	ensure_line()

func apply(event: String, extra_on_single: bool = false) -> bool:
	if finished or not VALID.has(event):
		return false
	last_scored = 0
	last_batter = lineup[half]
	last_side = half
	last_event = event
	pitches += 1
	match event:
		"BALL":
			balls += 1
			if balls == 4:
				last_event = "WALK"
				walk()
				end_pa()
		"STRIKE":
			strikes += 1
			if strikes == 3:
				last_event = "STRIKEOUT"
				outs += 1
				end_pa()
		"FOUL":
			strikes = mini(2, strikes + 1)
		"OUT":
			outs += 1
			end_pa()
		"SINGLE", "DOUBLE", "TRIPLE", "HR", "ERROR":
			if event == "ERROR":
				errors[1 - half] += 1
			else:
				hits[half] += 1
			var amount: int = {"SINGLE":1, "DOUBLE":2, "TRIPLE":3, "HR":4, "ERROR":1}[event]
			advance(amount, extra_on_single)
			end_pa()
	if is_walkoff():
		finished = true
	elif outs >= 3:
		next_half()
	return true

func snapshot() -> Dictionary:
	return {
		"version": 1, "scheduled": scheduled_innings, "max": max_innings,
		"inning": inning, "half": half, "balls": balls, "strikes": strikes,
		"outs": outs, "bases": bases.duplicate(), "scores": scores.duplicate(),
		"lineup": lineup.duplicate(), "hits": hits.duplicate(), "errors": errors.duplicate(),
		"line_score": line_score.duplicate(true), "finished": finished,
		"pitches": pitches, "last_event": last_event
	}

func restore(data: Dictionary) -> bool:
	# Validate before mutating. Only pitch-boundary snapshots are supported.
	if data.get("version") != 1:
		return false
	for key in ["scheduled", "max", "inning", "half", "balls", "strikes", "outs", "pitches"]:
		if not (data.get(key) is int or data.get(key) is float) or float(data[key]) != floorf(float(data[key])):
			return false
	for key in ["scores", "lineup", "hits", "errors", "bases"]:
		var row: Variant = data.get(key)
		if not row is Array or row.size() != (3 if key == "bases" else 2):
			return false
		for n in row:
			if not (n is int or n is float) or float(n) != floorf(float(n)):
				return false
			if key == "bases" and (n < -1 or n > 8):
				return false
			if key == "lineup" and (n < 0 or n > 8):
				return false
			if key != "bases" and n < 0:
				return false
	var lines: Variant = data.get("line_score")
	var n_inning := int(data["inning"])
	if not lines is Array or lines.size() != 2 or n_inning < 1 or n_inning > 18:
		return false
	for i in range(2):
		if not lines[i] is Array or lines[i].size() != n_inning:
			return false
		var total := 0
		for value in lines[i]:
			if not (value is int or value is float) or value < 0 or float(value) != floorf(float(value)):
				return false
			total += int(value)
		if total != int(data["scores"][i]):
			return false
	if int(data["scheduled"]) < 1 or int(data["scheduled"]) > 9 or int(data["max"]) < int(data["scheduled"]) or int(data["max"]) > 18 or n_inning > int(data["max"]):
		return false
	if int(data["half"]) < 0 or int(data["half"]) > 1 or int(data["balls"]) < 0 or int(data["balls"]) > 3 or int(data["strikes"]) < 0 or int(data["strikes"]) > 2 or int(data["outs"]) < 0 or int(data["outs"]) > 3:
		return false
	if not data.get("finished") is bool or int(data["pitches"]) < 0 or (not data["finished"] and int(data["outs"]) == 3):
		return false
	scheduled_innings = int(data["scheduled"])
	max_innings = int(data["max"])
	inning = n_inning
	half = int(data["half"])
	balls = int(data["balls"])
	strikes = int(data["strikes"])
	outs = int(data["outs"])
	for i in range(2):
		scores[i] = int(data["scores"][i])
		lineup[i] = int(data["lineup"][i])
		hits[i] = int(data["hits"][i])
		errors[i] = int(data["errors"][i])
	for i in range(3):
		bases[i] = int(data["bases"][i])
	line_score = [[], []]
	for side in range(2):
		for value in lines[side]:
			line_score[side].append(int(value))
	finished = bool(data["finished"])
	pitches = int(data["pitches"])
	last_event = str(data.get("last_event", "PLAY BALL"))
	return true
