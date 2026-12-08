extends RefCounted
## Pure baseball rules; no Node, renderer, or input dependency.
const PitchLog = preload("res://engine/pitch_log.gd")
const Box = preload("res://engine/box_score.gd")
const VALID := ["BALL", "STRIKE", "FOUL", "OUT", "SINGLE", "DOUBLE", "TRIPLE", "HR", "ERROR", "SAC", "FORCE_OUT", "FC_SAFE", "DOUBLE_PLAY", "SF", "TAG_DOUBLE"]
const Tactics = preload("res://engine/tactics.gd")
var scheduled_innings: int = 9
var user_side: int = 0
var tiebreak: bool = false
var intentional_walks: int = 0
const ABSReview = preload("res://engine/abs_review.gd")
var challenges_left: Array[int] = [2,2]
var challenge_wins: Array[int] = [0,0]
var challenge_losses: Array[int] = [0,0]
var last_review: Dictionary = {}
var review_history: Array = []
var pending_review: Dictionary = {}
var base_review_history: Array = []
var pending_base_review: Dictionary = {}
var base_challenges_left: Array[int] = [2,2]
var umpire_profile: int = 0
var max_innings: int = 12
var inning: int = 1
var half: int = 0 # 0 away attacks, 1 home attacks
var balls: int = 0
var strikes: int = 0
var outs: int = 0
var bases: Array[int] = [-1, -1, -1] # batting order IDs, -1 empty
var scores: Array[int] = [0, 0]
var runner_responsibility: Dictionary = {}
var runner_serial: int = 0
var virtual_positions: Dictionary = {}
var earned_runs: Array = [{},{}]
var unknown_earned_runs: Array = [{},{}]
var error_outs: int = 0
var relief_virtual_offsets: Dictionary = {}
var virtual_events: Array = []
var virtual_pending_runs: Array = []
var lineup: Array[int] = [0, 0]
var hits: Array[int] = [0, 0]
var errors: Array[int] = [0, 0]
var line_score: Array = [[], []]
var finished: bool = false
var pitches: int = 0
var last_event: String = "PLAY BALL"
var last_scored: int = 0
# Optional Web short-game decision; legacy records remain unknown.
var lead_decision: Dictionary = {}
var last_batter: int = 0
var last_side: int = 0
const Clubs = preload("res://engine/clubs.gd")
const Rosters = preload("res://engine/rosters.gd")
var roster_mode: bool = false
var batting_order: Array = [[0,1,2,3,4,5,6,7,8],[0,1,2,3,4,5,6,7,8]]
var pitching_order: Array = [[0,1,2],[0,1,2]]
var clubs: Array[int] = [1,0]
# CPU level retains the six stable native IDs. -1 means a legacy linked
# operation setting; new exhibition games persist an explicit Web tier.
var difficulty: int = 1
var gameplay_difficulty: int = -1
var cpu_adjustments := {"bat":0,"pitch":0,"field":0,"run":0}
# Indexed by defending team. The used prefix of each pitching staff is immutable.
var pitcher_slots: Array[int] = [0, 0]
var pitcher_pitches: Array[int] = [0, 0]
var pitch_log: Array[Dictionary] = []
var defense_book: Array = [PitchLog.empty_defense_totals(),PitchLog.empty_defense_totals()]
var steals: Array[int] = [0,0]
var caught_stealing: Array[int] = [0,0]
var pickoff_at_pitch: int = -1
const BoxScore = preload("res://engine/box_score.gd")
var batting_book: Array = [{},{}]
var pitching_book: Array = [{},{}]
var stats_from_pitch: int = 0
var retired: Array = [[],[]]
var last_batter_id: int = 0
var last_pitcher_id: int = 0
var match_id: String = ""
var imported_identity: String = ""
# Optional pinned fixture/career identity; exhibition and old saves stay neutral.
var condition_seed: String = ""
# Optional per-game season modifiers, frozen when the fixture starts.
var season_bat: Array = [{},{}]
var season_arm: Array = [{},{}]
var season_fatigue: Array = [{},{}]

func _init(length: int = 9, extra: int = 3) -> void:
	scheduled_innings = clampi(length, 1, 9)
	max_innings = scheduled_innings + clampi(extra, 0, 9)
	ensure_line()

func ensure_line() -> void:
	for row in line_score:
		while row.size() < inning:
			row.append(0)

func current_responsible_pitcher() -> int:
	return pitcher_id(1-half,pitcher_slots[1-half])

func assign_runner_responsibility(slot: int, earned: bool = true, automatic: bool = false, initial_base: int = 1) -> void:
	runner_serial += 1
	runner_responsibility[str(slot)] = {"pitcher":current_responsible_pitcher(),"earned":earned,"automatic":automatic,"known":true,"runner_id":runner_serial}
	virtual_positions[str(runner_serial)] = initial_base if earned else 0

func inherit_force_responsibility(retired_slot: int,replacement: int) -> void:
	var key := str(retired_slot)
	if runner_responsibility.has(key):
		var replacement_entry: Dictionary = runner_responsibility.get(str(replacement),{})
		var replacement_id := int(replacement_entry.get("runner_id",-1))
		if replacement_id<0:
			runner_serial += 1
			replacement_id = runner_serial
		runner_responsibility[str(replacement)] = runner_responsibility[key].duplicate(true)
		runner_responsibility[str(replacement)]["runner_id"] = replacement_id
		# The replacement retains its own position; only liability transfers.

func prepare_runner_responsibility() -> void:
	# Discard retired runners; imported saves may not identify the original pitcher.
	for key in runner_responsibility.keys():
		if not int(key) in bases:
			runner_responsibility.erase(key)
	for slot in bases:
		if slot>=0 and not runner_responsibility.has(str(slot)):
			runner_serial += 1
			runner_responsibility[str(slot)] = {"pitcher":current_responsible_pitcher(),"earned":false,"automatic":false,"known":false,"runner_id":runner_serial}
		elif slot>=0 and not runner_responsibility[str(slot)].has("runner_id"):
			runner_serial += 1
			runner_responsibility[str(slot)]["runner_id"] = runner_serial
	for i in range(3):
		var slot := bases[i]
		if slot<0:
			continue
		var entry: Dictionary = runner_responsibility[str(slot)]
		var identity := str(int(entry["runner_id"]))
		if not virtual_positions.has(identity):
			virtual_positions[identity] = i+1 if entry["earned"] else 0

func add_run(runner_slot: int,actual_outs_at_run: int = -1) -> void:
	# A walk-off hit (other than HR) stops when the winning run scores.
	var before_lead := scores[half]-scores[1-half]
	scores[half] += 1
	line_score[half][inning - 1] += 1
	last_scored += 1
	BoxScore.add(batting_book,half,batter_id(half,runner_slot),"r",1,false)
	var responsibility: Dictionary = runner_responsibility.get(str(runner_slot),{"pitcher":current_responsible_pitcher(),"earned":true,"automatic":false,"known":true})
	var responsible := int(responsibility["pitcher"])
	# Web v323 addRun(): record the go-ahead run after a tie.
	if before_lead==0:
		lead_decision = {"side":half,"winner":pitcher_id(half,pitcher_slots[half]),"loser":responsible if bool(responsibility["known"]) else -1}
	elif before_lead+1==0:
		lead_decision.clear()
	BoxScore.add(pitching_book,1-half,responsible,"r",1,true)
	var key := str(responsible)
	var virtual_outs := (outs if actual_outs_at_run<0 else actual_outs_at_run)+error_outs-int(relief_virtual_offsets.get(str(responsible),0))
	var identity := int(responsibility.get("runner_id",-1))
	var position := int(virtual_positions.get(str(identity),4))
	var awaiting := bool(responsibility["earned"]) and virtual_outs<3 and position>0 and position<4
	if bool(responsibility["known"]) and awaiting:
		virtual_pending_runs.append({"slot":runner_slot,"runner_id":identity,"pitcher":responsible,"remaining":4-position,"origin":position,"event_index":virtual_events.size()})
	if not bool(responsibility["known"]) or awaiting:
		unknown_earned_runs[1-half][key] = int(unknown_earned_runs[1-half].get(key,0))+1
	elif bool(responsibility["earned"]) and virtual_outs<3 and position==4:
		earned_runs[1-half][key] = int(earned_runs[1-half].get(key,0))+1
	runner_responsibility.erase(str(runner_slot))

func reconcile_clean_advance(slot: int,origin: int,destination: int,_amount: int) -> void:
	var entry: Dictionary = runner_responsibility.get(str(slot),{})
	var identity := str(int(entry.get("runner_id",-1)))
	if not virtual_positions.has(identity):
		return
	# Only grant explicit extra advancement when the event started on the real base.
	if virtual_events.is_empty():
		return
	var event: Dictionary = virtual_events.back()
	var transition: Dictionary = event.get("transitions",{}).get(identity,{})
	if not transition.is_empty() and int(transition["from"])==origin and int(transition["to"])>0 and virtual_outs_for(int(entry["pitcher"]))<3:
		virtual_positions[identity] = destination
		transition["to"] = destination

func append_virtual_event(kind: String,amount: int = 0,force_masks: Dictionary = {},runner_id: int = -1,retired_ids: Array = []) -> void:
	var views := {}
	for index in range(pitcher_slots[1-half]+1):
		var id := pitcher_id(1-half,index)
		views[str(id)] = virtual_outs_for(id)
	var transitions := {}
	for i in range(3):
		var slot := bases[i]
		if slot<0:
			continue
		var entry: Dictionary = runner_responsibility.get(str(slot),{})
		var identity := int(entry.get("runner_id",-1))
		if identity<0 or not entry.get("known",false) or not entry.get("earned",false):
			continue
		var pitcher := int(entry["pitcher"])
		var origin := int(virtual_positions.get(str(identity),i+1))
		if origin<1 or origin>=4:
			continue
		transitions[str(identity)] = virtual_transition(kind,amount,force_masks,pitcher,origin,identity,runner_id,views)
	for pending in virtual_pending_runs:
		var identity := int(pending.get("runner_id",-1))
		if identity<0:
			continue
		var pitcher := int(pending["pitcher"])
		var origin := int(virtual_positions.get(str(identity),4-int(pending["remaining"])))
		if origin<1 or origin>=4:
			continue
		transitions[str(identity)] = virtual_transition(kind,amount,force_masks,pitcher,origin,identity,runner_id,views)
	if kind=="runner_out" and runner_id>=0:
		retired_ids = [runner_id]
	for identity in retired_ids:
		var key := str(identity)
		if not transitions.has(key) and virtual_positions.has(key):
			transitions[key] = {"from":int(virtual_positions[key]),"to":0,"pitcher":-1}
		elif transitions.has(key):
			transitions[key]["to"] = 0
	for key in transitions:
		virtual_positions[key] = int(transitions[key]["to"])
	virtual_events.append({"kind":kind,"amount":amount,"outs":views,"force_masks":force_masks.duplicate(true),"runner_id":runner_id,"transitions":transitions})

func virtual_transition(kind: String,amount: int,masks: Dictionary,pitcher: int,origin: int,identity: int,target: int,views: Dictionary) -> Dictionary:
	var destination := origin
	if int(views.get(str(pitcher),3))<3:
		if kind=="hit":
			destination = mini(4,origin+amount)
		elif kind=="steal" and identity==target:
			destination = mini(4,origin+1)
		elif kind=="sacrifice" and origin<4 and (amount & (1<<(origin-1)))!=0:
			destination += 1
		elif kind in ["force_award","wild_pitch"] and origin<4 and (int(masks.get(str(pitcher),0)) & (1<<(origin-1)))!=0:
			destination += 1
	return {"from":origin,"to":destination,"pitcher":pitcher}

func replay_virtual_runner(pitcher: int,start_base: int,start_event: int = 0,runner_slot: int = -1,runner_id: int = -1) -> int:
	var position := clampi(start_base,1,4)
	for i in range(maxi(0,start_event),virtual_events.size()):
		var row: Dictionary = virtual_events[i]
		if not row["outs"].has(str(pitcher)):
			continue
		if int(row["outs"][str(pitcher)])>=3:
			break
		var transitions: Dictionary = row.get("transitions",{})
		if runner_id>=0 and row.has("transitions") and row["kind"]!="steal":
			var transition: Dictionary = transitions.get(str(runner_id),{})
			if not transition.is_empty() and int(transition["pitcher"]) in [pitcher,-1]:
				position = int(transition["to"])
			if position==0 or position==4:
				break
			continue
		if row["kind"]=="hit":
			position = mini(4,position+int(row["amount"]))
		elif row["kind"]=="steal" and ((runner_id>=0 and int(row.get("runner_id",-1))==runner_id) or (runner_id<0 and runner_slot>=0 and int(row["amount"])==runner_slot)):
			position = mini(4,position+1)
		elif row["kind"]=="sacrifice" and position<4 and (int(row["amount"]) & (1<<(position-1)))!=0:
			position += 1
		elif row["kind"] in ["force_award","wild_pitch"] and position<4 and (int(row.get("force_masks",{}).get(str(pitcher),0)) & (1<<(position-1)))!=0:
			position += 1
		if position==4:
			break
	return position

func virtual_outs_for(pitcher: int) -> int:
	return outs+error_outs-int(relief_virtual_offsets.get(str(pitcher),0))

func settle_virtual_pending() -> void:
	for i in range(virtual_pending_runs.size()-1,-1,-1):
		var row: Dictionary = virtual_pending_runs[i]
		var pitcher := int(row["pitcher"])
		# Legacy snapshots lacked replay anchors. Anchor them immediately before the latest event.
		if not row.has("origin") or not row.has("event_index"):
			row["origin"] = 4-int(row["remaining"])
			row["event_index"] = maxi(0,virtual_events.size()-1)
		var identity := str(int(row.get("runner_id",-1)))
		var position := int(virtual_positions[identity]) if virtual_positions.has(identity) else replay_virtual_runner(pitcher,int(row["origin"]),int(row["event_index"]),-1,int(row.get("runner_id",-1)))
		row["remaining"] = 4-position
		if position==0:
			var retired_key := str(pitcher)
			unknown_earned_runs[1-half][retired_key] = maxi(0,int(unknown_earned_runs[1-half].get(retired_key,0))-1)
			virtual_pending_runs.remove_at(i)
			continue
		if position==4:
			var key := str(pitcher)
			var side := 1-half
			if int(unknown_earned_runs[side].get(key,0))>0:
				unknown_earned_runs[side][key] = int(unknown_earned_runs[side][key])-1
				earned_runs[side][key] = int(earned_runs[side].get(key,0))+1
			virtual_pending_runs.remove_at(i)

func advance_virtual_sacrifice(mask: int) -> void:
	append_virtual_event("sacrifice",mask)
	settle_virtual_pending()
	for i in range(3):
		if bases[i]>=0 and (mask & (1<<i))!=0:
			reconcile_clean_advance(bases[i],i+1,i+2,1)

func record_virtual_loose_ball(kind: String,actual_mask: int) -> void:
	var masks := {}
	if kind=="wild_pitch":
		for index in range(pitcher_slots[1-half]+1):
			var pitcher := pitcher_id(1-half,index)
			var view := virtual_diamond_for(pitcher)
			if view["conflict"] or int(view["outs"])>=3:
				continue
			var mask := 0
			for b in range(2,-1,-1):
				if view["bases"][b]!=null and (b==2 or view["bases"][b+1]==null or (mask & (1<<(b+1)))!=0):
					mask |= 1<<b
			masks[str(pitcher)] = mask & actual_mask
	append_virtual_event(kind,actual_mask,masks)
	settle_virtual_pending()
	if kind=="wild_pitch":
		for i in range(3):
			if bases[i]>=0 and (actual_mask & (1<<i))!=0 and (i==2 or bases[i+1]<0 or (actual_mask & (1<<(i+1)))!=0):
				reconcile_clean_advance(bases[i],i+1,i+2,1)

func advance_virtual_runs(amount: int) -> void:
	append_virtual_event("hit",amount)
	settle_virtual_pending()

func is_walkoff() -> bool:
	return half == 1 and inning >= scheduled_innings and scores[1] > scores[0]

func virtual_runner_states() -> Dictionary:
	var result := {}
	for index in range(pitcher_slots[1-half]+1):
		var id := pitcher_id(1-half,index)
		result[str(id)] = virtual_diamond_for(id)
	return result

func virtual_diamond_for(pitcher: int) -> Dictionary:
	var diamond: Array = [null,null,null]
	var conflict := false
	for i in range(3):
		var slot := bases[i]
		if slot<0:
			continue
		var entry: Dictionary = runner_responsibility.get(str(slot),{})
		if not entry.get("known",false) or not entry.get("earned",false):
			continue
		var v := int(virtual_positions.get(str(int(entry.get("runner_id",-1))),i+1))-1
		if v<0 or v>2 or diamond[v]!=null:
			conflict = true
			continue
		diamond[v] = {"slot":slot,"pitcher":int(entry["pitcher"]),"pending":-1}
	for i in range(virtual_pending_runs.size()):
		var row: Dictionary = virtual_pending_runs[i]
		if int(row["pitcher"])!=pitcher:
			continue
		var v := int(virtual_positions.get(str(int(row.get("runner_id",-1))),4-int(row["remaining"])))-1
		if v<0 or v>2 or diamond[v]!=null:
			conflict = true
			continue
		diamond[v] = {"slot":-1,"pitcher":pitcher,"pending":i}
	return {"bases":diamond,"outs":virtual_outs_for(pitcher),"conflict":conflict}

func reconcile_virtual_walk() -> void:
	# Construct the known portion of the virtual diamond. Do not assume an error runner existed.
	var occupied_virtual: Array[int] = [-1,-1,-1]
	for i in range(3):
		var slot := bases[i]
		if slot<0:
			continue
		var entry: Dictionary = runner_responsibility.get(str(slot),{})
		if not entry.get("known",false) or not entry.get("earned",false):
			continue
		var v := int(virtual_positions.get(str(int(entry.get("runner_id",-1))),i+1))-1
		if v<0 or v>2 or occupied_virtual[v]>=0:
			return
		occupied_virtual[v] = slot
	# A pending scored runner can still occupy the reconstructed diamond. If it conflicts,
	# leave the outcome unresolved instead of inventing an official scoring decision.
	for row in virtual_pending_runs:
		var v := int(virtual_positions.get(str(int(row.get("runner_id",-1))),4-int(row["remaining"])))-1
		if v<0 or v>2 or occupied_virtual[v]!=-1:
			return
		occupied_virtual[v] = -2
	var mask := 0
	for i in range(3):
		if occupied_virtual[i]==-1:
			break
		mask |= 1<<i
	var force_masks := {}
	for index in range(pitcher_slots[1-half]+1):
		var pitcher := pitcher_id(1-half,index)
		var view := virtual_diamond_for(pitcher)
		if view["conflict"] or int(view["outs"])>=3:
			continue
		var pitcher_mask := 0
		for base in range(3):
			if view["bases"][base]==null:
				break
			pitcher_mask |= 1<<base
		force_masks[str(pitcher)] = pitcher_mask
	append_virtual_event("force_award",0,force_masks)
	settle_virtual_pending()

func walk(clean_award: bool = true) -> void:
	if clean_award:
		reconcile_virtual_walk()
	assign_runner_responsibility(lineup[half])
	if bases[0] != -1:
		if bases[1] != -1:
			if bases[2] != -1:
				add_run(bases[2])
			bases[2] = bases[1]
		bases[1] = bases[0]
	bases[0] = lineup[half]

func advance(amount: int, extra_on_single: bool = false, clean: bool = false) -> void:
	# From farthest base first: no overlapping runners and no phantom runs.
	for i in range(2, -1, -1):
		var runner := bases[i]
		if runner == -1:
			continue
		bases[i] = -1
		var target := i + amount
		if extra_on_single and i == 1 and amount == 1 and bases[2] == -1:
			target += 1
		if clean:
			reconcile_clean_advance(runner,i+1,mini(4,target+1),amount)
		if target >= 3:
			add_run(runner)
			if amount < 4 and is_walkoff():
				break
		else:
			bases[target] = runner
	if amount < 4 and not is_walkoff():
		bases[amount - 1] = lineup[half]
	# A home run scores every runner plus the batter even in a walk-off.
	if amount == 4:
		add_run(lineup[half])

func valid_runner_destinations(destinations: Array, batter_base: int) -> bool:
	if destinations.size()!=3 or batter_base<1 or batter_base>3:
		return false
	var previous := batter_base
	for i in range(3):
		var d := int(destinations[i])
		if bases[i]<0:
			if d!=-1:
				return false
			continue
		if d<i+1 or d>4 or (previous<4 and d<=previous) or (previous==4 and d!=4):
			return false
		previous = d
	return true

func advance_explicit(amount: int,destinations: Array,clean: bool = false) -> void:
	for i in range(2,-1,-1):
		var runner := bases[i]
		if runner<0:
			continue
		bases[i] = -1
		var destination := int(destinations[i])
		if clean:
			reconcile_clean_advance(runner,i+1,destination,amount)
		if destination==4:
			add_run(runner)
			if is_walkoff():
				return
		else:
			bases[destination-1] = runner
	bases[amount-1] = lineup[half]

func end_pa() -> void:
	lineup[half] = (lineup[half] + 1) % 9
	balls = 0
	strikes = 0

func close_virtual_inning() -> void:
	if outs+error_outs<3:
		return
	for row in virtual_pending_runs:
		var key := str(int(row["pitcher"]))
		var side := 1-half
		if virtual_outs_for(int(row["pitcher"]))<3:
			continue
		var remaining := int(unknown_earned_runs[side].get(key,0))-1
		if remaining<=0:
			unknown_earned_runs[side].erase(key)
		else:
			unknown_earned_runs[side][key] = remaining
	virtual_pending_runs.clear()

func next_half() -> void:
	close_virtual_inning()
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
	runner_responsibility.clear()
	virtual_pending_runs.clear()
	relief_virtual_offsets.clear()
	virtual_events.clear()
	virtual_positions.clear()
	error_outs = 0
	if tiebreak and inning>scheduled_innings:
		bases[1] = posmod(lineup[half]-1,9)
		assign_runner_responsibility(bases[1],false,true)
	ensure_line()

func gameplay_tier() -> int:
	return gameplay_difficulty if gameplay_difficulty>=0 else (1 if difficulty==5 else clampi(difficulty,0,2))

func pitcher_staff_size(side: int) -> int:
	return pitching_order[side].size() if roster_mode else 3

func can_relieve(side: int) -> bool:
	return side in [0, 1] and not finished and half != side and balls == 0 and strikes == 0 and pitcher_slots[side] < pitcher_staff_size(side)-1 and pitcher_pitches[side] > 0

func relief_candidates(side: int) -> Array[int]:
	var available: Array[int] = []
	if not can_relieve(side):
		return available
	var first := pitcher_slots[side]+1
	for slot in range(first,pitcher_staff_size(side) if roster_mode else first+1):
		available.append(slot)
	return available

func relieve(side: int,selected_slot: int = -1) -> bool:
	if not can_relieve(side):
		return false
	var next := pitcher_slots[side]+1
	if selected_slot==-1:
		selected_slot = next
	if not selected_slot in relief_candidates(side):
		return false
	prepare_runner_responsibility()
	# Move only an unused pitcher; historic slots, identities and earned-run
	# responsibility are unchanged. The used prefix cannot re-enter.
	if roster_mode and selected_slot!=next:
		var previous: int = pitching_order[side][next]
		pitching_order[side][next] = pitching_order[side][selected_slot]
		pitching_order[side][selected_slot] = previous
	pitcher_slots[side] = next
	relief_virtual_offsets[str(current_responsible_pitcher())] = error_outs
	pitcher_pitches[side] = 0
	return true

func record_pitch(details: Dictionary) -> bool:
	# Must follow exactly one successful apply(). Replay never calls this.
	if pitches <= 0 or (not pitch_log.is_empty() and int(pitch_log.back()["number"]) >= pitches):
		return false
	var row := details.duplicate()
	row["number"] = pitches
	row["side"] = last_side
	row["batter"] = last_batter
	row["pitcher"] = pitcher_slots[1 - last_side]
	row["event"] = last_event
	row["batter_id"] = last_batter_id
	row["pitcher_id"] = last_pitcher_id
	var clean := PitchLog.normalize(row)
	if clean.is_empty():
		return false
	PitchLog.accumulate_defense(defense_book[1-last_side],clean)
	pitch_log.append(clean)
	if pitch_log.size() > PitchLog.LIMIT:
		pitch_log.pop_front()
	return true

func can_steal(origin: int) -> bool:
	return not finished and Tactics.steal_available(bases,origin)

func commit_steal(origin: int, success: bool) -> bool:
	if not can_steal(origin):
		return false
	prepare_runner_responsibility()
	var runner := bases[origin]
	last_scored = 0
	if success:
		# A steal belongs to the runner, not to every virtual occupant of the origin.
		var entry: Dictionary = runner_responsibility.get(str(runner),{})
		append_virtual_event("steal",runner,{},int(entry.get("runner_id",-1)))
		bases[origin] = -1
		bases[origin+1] = runner
		steals[half] += 1
		BoxScore.add(batting_book,half,batter_id(half,runner),"sb",1,false)
		last_event = "STEAL"
	else:
		append_virtual_event("runner_out",runner,{},int(runner_responsibility.get(str(runner),{}).get("runner_id",-1)))
		bases[origin] = -1
		caught_stealing[half] += 1
		BoxScore.add(batting_book,half,batter_id(half,runner),"cs",1,false)
		BoxScore.add(pitching_book,1-half,pitcher_id(1-half,pitcher_slots[1-half]),"outs",1,true)
		last_event = "CAUGHT_STEALING"
		outs += 1
		if outs>=3:
			next_half()
	return true

func can_pickoff() -> bool:
	return not finished and bases[0]>=0 and pickoff_at_pitch!=pitches

func commit_pickoff(result: String) -> bool:
	if not can_pickoff() or not result in ["PICKOFF_SAFE","PICKOFF_OUT","PICKOFF_ERROR"]:
		return false
	if result=="PICKOFF_ERROR" and bases[1]>=0:
		result = "PICKOFF_SAFE"
	pickoff_at_pitch = pitches
	last_event = result
	last_scored = 0
	if result=="PICKOFF_OUT":
		append_virtual_event("runner_out",bases[0],{},int(runner_responsibility.get(str(bases[0]),{}).get("runner_id",-1)))
		BoxScore.add(pitching_book,1-half,pitcher_id(1-half,pitcher_slots[1-half]),"outs",1,true)
		bases[0] = -1
		outs += 1
		if outs>=3:
			next_half()
	elif result=="PICKOFF_ERROR":
		prepare_runner_responsibility()
		var debt_key := str(bases[0])
		append_virtual_event("pickoff_error",bases[0],{},int(runner_responsibility.get(debt_key,{}).get("runner_id",-1)))
		bases[1] = bases[0]
		bases[0] = -1
		errors[1-half] += 1
	return true

func valid_sacrifice(mask: int) -> bool:
	if mask<=0 or mask>7:
		return false
	for i in range(3):
		if (mask & (1<<i))==0:
			continue
		if bases[i]<0 or (i<2 and bases[i+1]>=0 and (mask & (1<<(i+1)))==0):
			return false
	return true

func advance_after_out(mask: int) -> void:
	# Leading runners first; never overwrite an occupied destination.
	for i in range(2,-1,-1):
		if (mask & (1<<i))==0 or bases[i]<0:
			continue
		if i==2:
			add_run(bases[i])
			bases[i] = -1
			if is_walkoff():
				return
		elif bases[i+1]<0:
			bases[i+1] = bases[i]
			bases[i] = -1

func prepare_base_review(side: int,bag: int,call: bool,truth: bool,safe_state: Dictionary,out_state: Dictionary) -> bool:
	if finished or not pending_base_review.is_empty() or side<0 or side>1 or bag<1 or bag>3 or base_challenges_left[side]<=0:
		return false
	var safe_candidate = get_script().new()
	var out_candidate = get_script().new()
	if not safe_state.get("pending_base_review",{}).is_empty() or not out_state.get("pending_base_review",{}).is_empty() or not safe_candidate.restore(safe_state) or not out_candidate.restore(out_state):
		return false
	if safe_candidate.match_id!=match_id or out_candidate.match_id!=match_id or safe_candidate.pitches!=out_candidate.pitches or safe_candidate.pitches<pitches or safe_candidate.pitches>pitches+1:
		return false
	pending_base_review = {"side":side,"bag":bag,"call":call,"truth":truth,"safe_state":safe_state.duplicate(true),"out_state":out_state.duplicate(true)}
	return true

func commit_base_review(requested: bool) -> bool:
	if pending_base_review.is_empty():
		return false
	var row := pending_base_review.duplicate(true)
	var side := int(row["side"])
	var call := bool(row["call"])
	var truth := bool(row["truth"])
	var selected := truth if requested else call
	if not restore(row["safe_state"] if selected else row["out_state"]):
		return false
	pending_base_review.clear()
	if requested:
		if call==truth:
			base_challenges_left[side] -= 1
		base_review_history.append({"side":side,"pitch":pitches,"bag":int(row["bag"]),"safe":call,"truth":truth})
		if base_review_history.size()>256:
			base_review_history.pop_front()
	return true

func resolve_base_review(side: int,call: bool,truth: bool,bag: int) -> bool:
	if finished or side<0 or side>1 or bag<1 or bag>3 or base_challenges_left[side]<=0:
		return call
	if call==truth:
		base_challenges_left[side] -= 1
	base_review_history.append({"side":side,"pitch":pitches,"bag":bag,"safe":call,"truth":truth})
	if base_review_history.size()>256:
		base_review_history.pop_front()
	return truth

func resolve_abs_review(side: int,call: String,truth: String) -> String:
	if finished or not ABSReview.eligible(side,half,call) or not truth in ["BALL","STRIKE"] or challenges_left[side]<=0 or int(last_review.get("pitch",0))==pitches+1:
		return ""
	var overturned := call!=truth
	if overturned:
		challenge_wins[side] += 1
	else:
		challenges_left[side] -= 1
		challenge_losses[side] += 1
	last_review = {"side":side,"pitch":pitches+1,"call":call,"truth":truth,"overturned":overturned}
	review_history.append(last_review.duplicate(true))
	if review_history.size()>256:
		review_history.pop_front()
	return truth

func apply_intentional_walk() -> bool:
	if finished or intentional_walks>=1000000:
		return false
	last_scored = 0
	last_batter = lineup[half]
	last_side = half
	last_batter_id = batter_id(half,last_batter)
	last_pitcher_id = pitcher_id(1-half,pitcher_slots[1-half])
	prepare_runner_responsibility()
	last_event = "WALK"
	intentional_walks += 1
	walk()
	end_pa()
	BoxScore.add(batting_book,last_side,last_batter_id,"pa",1,false)
	BoxScore.add(batting_book,last_side,last_batter_id,"bb",1,false)
	BoxScore.add(batting_book,last_side,last_batter_id,"rbi",last_scored,false)
	BoxScore.add(pitching_book,1-last_side,last_pitcher_id,"bf",1,true)
	BoxScore.add(pitching_book,1-last_side,last_pitcher_id,"bb",1,true)
	if is_walkoff():
		finished = true
	return true

func can_uncaught_third_strike() -> bool:
	return not finished and strikes==2 and (bases[0]<0 or outs==2)

func apply_uncaught_third_strike(safe: bool,kind: String = "passed_ball") -> bool:
	if not can_uncaught_third_strike():
		return false
	if not safe:
		return apply("STRIKE")
	last_scored = 0
	last_batter = lineup[half]
	last_side = half
	last_batter_id = batter_id(half,last_batter)
	last_pitcher_id = pitcher_id(1-half,pitcher_slots[1-half])
	prepare_runner_responsibility()
	record_virtual_loose_ball(kind,7)
	assign_runner_responsibility(lineup[half],kind=="wild_pitch")
	if kind=="passed_ball":
		error_outs += 1
	last_event = "STRIKEOUT"
	pitches += 1
	pitcher_pitches[1-half] += 1
	advance_after_out(7)
	if not is_walkoff():
		bases[0] = lineup[half]
	end_pa()
	BoxScore.commit(batting_book,pitching_book,last_side,last_batter_id,last_pitcher_id,last_event,0,0)
	if is_walkoff():
		finished = true
	return true

func apply_loose_ball(kind: String) -> bool:
	if finished or not kind in ["wild_pitch","passed_ball"]:
		return false
	prepare_runner_responsibility()
	# Mark only runners who actually advance because of the passed ball.
	# On ball four the forced advancement itself is ordinary advancement.
	if balls==3:
		# Advance existing runners before awarding first to the batter; never advance the batter twice.
		# Keep the normal walk transaction for forced runs, then advance only unforced original runners.
		var original := bases.duplicate()
		if not apply("BALL"):
			return false
		if not finished:
			for i in range(2,0,-1):
				if original[i]>=0 and bases[i]==original[i] and (i==2 or bases[i+1]<0):
					advance_after_out(1<<i)
			# Record a single loose-ball event after the ordinary forced award.
			record_virtual_loose_ball(kind,6)
	else:
		if not apply("BALL"):
			return false
		record_virtual_loose_ball(kind,7)
		advance_after_out(7)
	if is_walkoff():
		finished = true
	return true

func apply_live_outs(retirements: Array, destinations: Array, home_times: Array,source_result: String = "") -> bool:
	if not source_result in ["","OUT","FORCE_OUT","DOUBLE_PLAY","SINGLE","DOUBLE","TRIPLE"]:
		return false
	if finished or retirements.is_empty() or retirements.size()>3-outs or destinations.size()!=4 or home_times.size()!=4:
		return false
	var players: Array[int] = [lineup[half],bases[0],bases[1],bases[2]]
	var retired_slots: Array[int] = []
	var last_time := -1.0
	var last_force := false
	for row in retirements:
		if not row is Dictionary:
			return false
		var slot := int(row.get("slot",-1))
		var time := float(row.get("time",-1))
		var kind := str(row.get("kind",""))
		if slot<0 or slot>3 or players[slot]<0 or slot in retired_slots or not is_finite(time) or time<0.0 or time<last_time or not kind in ["force","tag"]:
			return false
		if kind=="force" and slot>0:
			for j in range(slot):
				if players[j]<0 or j in retired_slots:
					return false
		retired_slots.append(slot)
		last_time = time
		last_force = kind=="force"
	var third := outs+retirements.size()==3
	var bags: Array[int] = [-1,-1,-1]
	var scoring: Array[int] = []
	var previous := 0
	for slot in range(4):
		var d := int(destinations[slot])
		if players[slot]<0 or slot in retired_slots:
			if d!=-1:
				return false
			continue
		# On the third out, unfinished runners retain their actually touched
		# base (including home before first); only completed runs can count.
		if third and not source_result.is_empty() and d>=slot and d<4:
			continue
		if d<maxi(1,slot) or d>4 or (previous<4 and d<=previous) or (previous==4 and d!=4):
			return false
		previous = d
		if d==4:
			var crossed := float(home_times[slot])
			if not is_finite(crossed) or crossed<0.0:
				return false
			if not third or (not last_force and crossed<last_time):
				scoring.append(slot)
		else:
			bags[d-1] = players[slot]
	last_scored = 0
	last_batter = lineup[half]
	last_side = half
	last_batter_id = batter_id(half,last_batter)
	last_pitcher_id = pitcher_id(1-half,pitcher_slots[1-half])
	last_event = "OUT" if source_result.is_empty() else source_result
	pitches += 1
	pitcher_pitches[1-half] += 1
	prepare_runner_responsibility()
	var hit_bases := int({"SINGLE":1,"DOUBLE":2,"TRIPLE":3}.get(last_event,0))
	assign_runner_responsibility(lineup[half],true,false,maxi(1,hit_bases))
	if hit_bases>0:
		hits[half] += 1
		append_virtual_event("hit",hit_bases)
		for slot in range(1,4):
			if players[slot]>=0 and not slot in retired_slots and int(destinations[slot])>=slot:
				reconcile_clean_advance(players[slot],slot,int(destinations[slot]),hit_bases)
	var force_slots: Array[int] = []
	for row in retirements:
		if row["kind"]=="force" and int(row["slot"])>0:
			force_slots.append(int(row["slot"]))
	force_slots.sort()
	var assigned: Array[int] = []
	for forced_slot in force_slots:
		for replacement in range(forced_slot-1,-1,-1):
			if players[replacement]>=0 and not replacement in retired_slots and not replacement in assigned:
				inherit_force_responsibility(players[forced_slot],players[replacement])
				assigned.append(replacement)
				break
	outs += retirements.size()
	var retired_ids: Array = []
	for slot in retired_slots:
		var entry: Dictionary = runner_responsibility.get(str(players[slot]),{})
		var identity := int(entry.get("runner_id",-1))
		if identity>=0:
			retired_ids.append(identity)
	append_virtual_event("compound_out",retirements.size(),{},-1,retired_ids)
	bases.assign(bags)
	for slot in range(4):
		if players[slot]>=0 and not slot in retired_slots:
			var entry: Dictionary = runner_responsibility.get(str(players[slot]),{})
			var identity := str(int(entry.get("runner_id",-1)))
			if virtual_positions.has(identity) and int(virtual_positions[identity])>0 and (slot==0 or int(virtual_positions[identity])==slot):
				virtual_positions[identity] = int(destinations[slot])
	scoring.sort_custom(func(a: int,b: int) -> bool: return float(home_times[a])<float(home_times[b]) if float(home_times[a])!=float(home_times[b]) else a>b)
	for scoring_slot in scoring:
		var before_run := outs-retirements.size()
		for row in retirements:
			if float(row["time"])<float(home_times[scoring_slot]):
				before_run += 1
		add_run(players[scoring_slot],before_run)
		if is_walkoff():
			break
	end_pa()
	BoxScore.commit(batting_book,pitching_book,last_side,last_batter_id,last_pitcher_id,last_event,retirements.size(),last_scored if hit_bases>0 else 0)
	if is_walkoff():
		finished = true
	elif outs>=3:
		next_half()
	return true

func apply(event: String, extra_on_single: bool = false, force_base: int = -1, advance_mask: int = 0, runner_destinations: Array = [], tag_slot: int = -1, prior_runs: int = 0, relay_mask: int = 0, relay_batter_out: bool = false, tag_mask: int = 0, error_bases: int = 1) -> bool:
	if finished or not VALID.has(event) or error_bases<1 or error_bases>3:
		return false
	if event!="ERROR" and error_bases!=1:
		return false
	if event in ["FORCE_OUT","FC_SAFE"] and (force_base<1 or not Tactics.forced(bases,force_base)):
		return false
	if event=="SAC" and (outs>=2 or not valid_sacrifice(advance_mask)):
		return false
	if event=="DOUBLE_PLAY" and (outs>=2 or force_base!=1 or bases[0]<0):
		return false
	if event in ["SF","TAG_DOUBLE"] and (outs>=2 or bases[2]<0):
		return false
	if not runner_destinations.is_empty():
		if not event in ["SINGLE","DOUBLE","TRIPLE","ERROR"] or not valid_runner_destinations(runner_destinations,int({"SINGLE":1,"DOUBLE":2,"TRIPLE":3,"ERROR":error_bases}.get(event,0))):
			return false
	if relay_mask!=0 or relay_batter_out:
		if event!="OUT" or relay_mask<1 or relay_mask>7 or tag_slot!=-1 or prior_runs!=0 or not runner_destinations.is_empty():
			return false
		var relay_count := int(relay_batter_out)
		for i in range(3):
			if (relay_mask & (1<<i))!=0:
				if bases[i]<0 or not Tactics.forced(bases,i+1):
					return false
				relay_count += 1
		if relay_count>2 or outs+relay_count>3:
			return false
	if tag_mask!=0:
		if event!="OUT" or tag_mask<1 or tag_mask>7 or relay_mask!=0 or relay_batter_out or tag_slot<0 or tag_slot>2 or (tag_mask & (1<<tag_slot))==0 or (prior_runs & tag_mask)!=0:
			return false
		var count := 0
		for i in range(3):
			if (tag_mask & (1<<i))!=0:
				if bases[i]<0:
					return false
				count += 1
		if outs+count>3:
			return false
	if tag_slot!=-1:
		if event!="OUT" or tag_slot<0 or tag_slot>2 or bases[tag_slot]<0 or prior_runs<0 or prior_runs>7 or (prior_runs & (1<<tag_slot))!=0:
			return false
		for i in range(3):
			if (prior_runs & (1<<i))!=0 and bases[i]<0:
				return false
	elif prior_runs!=0:
		return false
	last_scored = 0
	last_batter = lineup[half]
	last_side = half
	last_batter_id = batter_id(half,last_batter)
	last_pitcher_id = pitcher_id(1-half,pitcher_slots[1-half])
	prepare_runner_responsibility()
	var previous_outs := outs
	if event in ["SINGLE","DOUBLE","TRIPLE","HR"]:
		advance_virtual_runs(int({"SINGLE":1,"DOUBLE":2,"TRIPLE":3,"HR":4}[event]))
	last_event = event
	pitches += 1
	pitcher_pitches[1 - half] += 1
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
		"OUT", "SAC":
			outs += 1
			if relay_mask!=0:
				var retired_force_slot := -1
				for i in range(3):
					if (relay_mask & (1<<i))!=0:
						retired_force_slot = bases[i]
						break
				outs -= 1
				for i in range(3):
					if (relay_mask & (1<<i))!=0:
						bases[i] = -1
						outs += 1
				if relay_batter_out:
					outs += 1
				if outs<3 and not relay_batter_out:
					walk(false)
					if retired_force_slot>=0:
						inherit_force_responsibility(retired_force_slot,lineup[half])
			elif tag_slot>=0:
				var retired_mask := tag_mask if tag_mask!=0 else 1<<tag_slot
				for i in range(3):
					if (retired_mask & (1<<i))!=0:
						bases[i] = -1
						if i!=tag_slot:
							outs += 1
				for i in range(2,-1,-1):
					if (prior_runs & (1<<i))!=0:
						add_run(bases[i])
						bases[i] = -1
						if is_walkoff():
							break
				if outs<3 and not is_walkoff():
					walk(false)
			elif event=="SAC":
				advance_virtual_sacrifice(advance_mask)
				advance_after_out(advance_mask)
			end_pa()
		"DOUBLE_PLAY":
			outs += 2
			bases[0] = -1
			end_pa()
		"SF":
			outs += 1
			advance_virtual_sacrifice(4)
			add_run(bases[2])
			bases[2] = -1
			end_pa()
		"TAG_DOUBLE":
			outs += 2
			bases[2] = -1
			end_pa()
		"FORCE_OUT":
			outs += 1
			if outs<3:
				var retired_runner := bases[force_base-1]
				var inherited: Dictionary = runner_responsibility.get(str(retired_runner),{}).duplicate(true)
				for i in range(force_base-1,0,-1):
					bases[i] = bases[i-1]
				bases[0] = lineup[half]
				assign_runner_responsibility(lineup[half])
				if not inherited.is_empty():
					inherited["runner_id"] = runner_responsibility[str(lineup[half])]["runner_id"]
					runner_responsibility[str(lineup[half])] = inherited
			end_pa()
		"FC_SAFE":
			assign_runner_responsibility(lineup[half])
			advance(1)
			end_pa()
		"SINGLE", "DOUBLE", "TRIPLE", "HR", "ERROR":
			assign_runner_responsibility(lineup[half],event!="ERROR",false,int({"SINGLE":1,"DOUBLE":2,"TRIPLE":3,"HR":4,"ERROR":error_bases}[event]))
			if event == "ERROR":
				errors[1 - half] += 1
				error_outs += 1
				append_virtual_event("error",error_bases)
			else:
				hits[half] += 1
			var amount: int = {"SINGLE":1, "DOUBLE":2, "TRIPLE":3, "HR":4, "ERROR":error_bases}[event]
			if runner_destinations.is_empty():
				advance(amount, extra_on_single,event!="ERROR")
			else:
				advance_explicit(amount,runner_destinations,event!="ERROR")
			end_pa()
	var credited_runs := last_scored if last_event in ["SINGLE","DOUBLE","TRIPLE","HR","WALK","SAC","SF","FC_SAFE"] else 0
	BoxScore.commit(batting_book,pitching_book,last_side,last_batter_id,last_pitcher_id,last_event,outs-previous_outs,credited_runs)
	if is_walkoff():
		finished = true
	elif outs >= 3:
		next_half()
	return true

func batter_id(side: int,slot: int) -> int:
	return int(batting_order[side][slot]) if roster_mode else slot

func pitcher_id(side: int,slot: int) -> int:
	return int(pitching_order[side][slot]) if roster_mode else slot

func defense_stats(side: int,id: int,pitching: bool = false) -> Dictionary:
	var row: Dictionary = defense_book[side]
	return {"errors":int(row["pitcher_errors" if pitching else "errors"].get(str(id),0)),"wild_pitches":int(row["wild_pitches"].get(str(id),0)),"passed_balls":int(row["passed_balls"].get(str(id),0))}

func player_stats(side: int,id: int,pitching: bool) -> Dictionary:
	var row := BoxScore.read(pitching_book if pitching else batting_book,side,id,pitching)
	if pitching:
		row["er"] = int(earned_runs[side].get(str(id),0))
		row["er_unknown"] = int(unknown_earned_runs[side].get(str(id),0))
	return row

func bench_candidates(side: int) -> Array[int]:
	var candidates: Array[int] = []
	if not roster_mode or side<0 or side>1:
		return candidates
	for id in range(Rosters.players(clubs[side]).size()):
		if not id in batting_order[side] and not id in retired[side]:
			candidates.append(id)
	return candidates

func can_substitute(side: int,slot: int,kind: String) -> bool:
	if finished or not roster_mode or side<0 or side>1 or slot<0 or slot>8 or bench_candidates(side).is_empty():
		return false
	match kind:
		"PH":
			return side==half and slot==lineup[side] and balls==0 and strikes==0 and not slot in bases
		"PR":
			return side==half and slot in bases and slot!=lineup[side]
		"DEF":
			return side!=half and balls==0 and strikes==0
	return false

func substitute(side: int,slot: int,incoming: int,kind: String) -> bool:
	if not can_substitute(side,slot,kind) or not incoming in bench_candidates(side):
		return false
	retired[side].append(int(batting_order[side][slot]))
	batting_order[side][slot] = incoming
	return true

## Opt-in, unsaved engine fixture. Persistent restore still rejects imported IDs.
func configure_imported_preview(away: int,home: int,fixture_seed: String = "") -> bool:
	if not valid_condition_seed(fixture_seed):
		return false
	if away==home or not Clubs.preview_valid(away) or not Clubs.preview_valid(home) or (Clubs.valid(away) and Clubs.valid(home)):
		return false
	var next_batting: Array = []
	var next_pitching: Array = []
	for id in [away,home]:
		var club := Clubs.imported_club(id)
		var bats: Array = Rosters.DEFAULT_BATTING.duplicate() if club.is_empty() else Clubs.Imported.starting_indices(club)
		var arms: Array = Rosters.DEFAULT_PITCHING.duplicate() if club.is_empty() else Clubs.Imported.starting_indices(club,true)
		if not Rosters.valid_order(bats,id) or not Rosters.valid_order(arms,id,true):
			return false
		next_batting.append(bats)
		next_pitching.append(arms)
	clubs.assign([away,home])
	imported_identity = Clubs.session_identity(away>=40 or home>=40)
	condition_seed = fixture_seed
	batting_order = next_batting
	pitching_order = next_pitching
	roster_mode = true
	return true

static func valid_condition_seed(value: Variant) -> bool:
	return value is String and value.length()<=256 and value==value.strip_edges() and not "\n" in value and not "\r" in value

# Legacy season modifiers already represent a frozen form adjustment. Do not
# stack a second random adjustment on any side with those modifiers.
func condition_seed_for(side: int) -> String:
	if side<0 or side>1 or imported_identity.is_empty() or clubs[side]<6:
		return ""
	if not season_bat[side].is_empty() or not season_arm[side].is_empty():
		return ""
	return condition_seed

func batter_profile(side: int,slot: int) -> Dictionary:
	if not roster_mode:
		return Rosters.NEUTRAL_BATTER.merged({"name":"%d番打者" % (slot+1),"no":slot+1})
	var id := int(batting_order[side][slot])
	var p := Rosters.player(clubs[side],id).duplicate(true)
	var change := int(season_bat[side].get(str(id),0))
	for key in ["contact","power","run","field","arm"]:
		p[key] = clampi(int(p[key])+change,1,100)
	if season_bat[side].has(str(id)):
		p["season_modifier"] = change
	return p

func pitcher_profile(side: int,slot: int) -> Dictionary:
	if not roster_mode:
		return Rosters.NEUTRAL_PITCHER.merged({"name":"投手","no":[18,21,47][slot]})
	var id := int(pitching_order[side][slot])
	var p := Rosters.web_pitcher_profile(Rosters.player(clubs[side],id,true)).duplicate(true)
	var change := int(season_arm[side].get(str(id),0))
	for key in ["control","stamina","movement"]:
		p[key] = clampi(int(p[key])+change,1,100)
	if season_arm[side].has(str(id)):
		p["season_modifier"] = change
	return p

func carried_fatigue(side: int) -> float:
	return float(season_fatigue[side].get(str(pitcher_id(side,pitcher_slots[side])),0))/100.0

static func valid_modifiers(raw: Variant,limits: Array,low: int,high: int) -> bool:
	if not raw is Array or raw.size()!=2:
		return false
	for side in range(2):
		if not raw[side] is Dictionary or raw[side].size()>int(limits[side]):
			return false
		for id in raw[side]:
			if not id is String or not id.is_valid_int() or str(int(id))!=id or int(id)<0 or int(id)>=int(limits[side]) or not PitchLog.whole(raw[side][id],low,high):
				return false
	return true

static func normalize_modifiers(raw: Array) -> Array:
	var result: Array = [{},{}]
	for side in range(2):
		for id in raw[side]:
			result[side][id] = int(raw[side][id])
	return result

func snapshot() -> Dictionary:
	# Only active runners belong to the saved responsibility map. Terminal identities
	# remain in virtual_positions and virtual_events for replay.
	var active_responsibility := {}
	for slot in bases:
		if slot>=0 and runner_responsibility.has(str(slot)):
			active_responsibility[str(slot)] = runner_responsibility[str(slot)].duplicate(true)
	var saved := {
		"runner_serial":runner_serial,"virtual_positions":virtual_positions.duplicate(true),"virtual_events":virtual_events.duplicate(true),"relief_virtual_offsets":relief_virtual_offsets.duplicate(true),"virtual_pending_runs":virtual_pending_runs.duplicate(true),"runner_responsibility":active_responsibility,"earned_runs":earned_runs.duplicate(true),"unknown_earned_runs":unknown_earned_runs.duplicate(true),"error_outs":error_outs,
		"version": 1, "match_id":match_id, "imported_identity":imported_identity, "condition_seed":condition_seed, "challenges_left":challenges_left.duplicate(),"challenge_wins":challenge_wins.duplicate(),"challenge_losses":challenge_losses.duplicate(),"last_review":last_review.duplicate(true),"review_history":review_history.duplicate(true),"pending_review":pending_review.duplicate(true),"base_review_history":base_review_history.duplicate(true),"pending_base_review":pending_base_review.duplicate(true),"base_challenges_left":base_challenges_left.duplicate(),"umpire_profile":umpire_profile, "user_side":user_side, "tiebreak":tiebreak, "intentional_walks":intentional_walks, "scheduled": scheduled_innings, "max": max_innings,
		"inning": inning, "half": half, "balls": balls, "strikes": strikes,
		"outs": outs, "bases": bases.duplicate(), "scores": scores.duplicate(),
		"lineup": lineup.duplicate(), "hits": hits.duplicate(), "errors": errors.duplicate(),
		"line_score": line_score.duplicate(true), "finished": finished,
		"pitches": pitches, "last_event": last_event,
		"clubs": clubs.duplicate(), "roster_mode":roster_mode, "batting_order":batting_order.duplicate(true), "pitching_order":pitching_order.duplicate(true), "difficulty": difficulty, "gameplay_difficulty": gameplay_difficulty, "cpu_adjustments":cpu_adjustments.duplicate(), "pitcher_slots": pitcher_slots.duplicate(),
		"pitcher_pitches": pitcher_pitches.duplicate(), "pitch_log": pitch_log.duplicate(true), "defense_book":defense_book.duplicate(true),
		"steals":steals.duplicate(), "caught_stealing":caught_stealing.duplicate(), "pickoff_at_pitch":pickoff_at_pitch,
		"retired":retired.duplicate(true), "batting_book":batting_book.duplicate(true), "pitching_book":pitching_book.duplicate(true), "stats_from_pitch":stats_from_pitch,
		"season_bat":season_bat.duplicate(true),"season_arm":season_arm.duplicate(true),"season_fatigue":season_fatigue.duplicate(true)
	}
	if not lead_decision.is_empty():
		saved["lead_decision"] = lead_decision.duplicate(true)
	return saved

# Web v323 matchSummary: rank participants by the original score.
func result_heroes() -> Array[Dictionary]:
	var rows: Array[Dictionary] = []
	var order := 0
	for side in range(2):
		for pitching in [false,true]:
			var count: int = Rosters.players(clubs[side],pitching).size() if roster_mode else (3 if pitching else 9)
			for id in range(count):
				var row := player_stats(side,id,pitching)
				var score := float(row["outs"])*0.35+float(row["k"])*0.8-float(row["r"])*1.7 if pitching else float(row["rbi"])*2.0+float(row["h"])+float(row["hr"])*2.0+float(row["r"])*0.5
				if score>0.0:
					rows.append({"side":side,"id":id,"pitching":pitching,"score":score,"order":order,"stats":row,"name":result_player_name(side,id,pitching)})
				order += 1
	rows.sort_custom(func(a: Dictionary,b: Dictionary): return int(a["order"])<int(b["order"]) if float(a["score"])==float(b["score"]) else float(a["score"])>float(b["score"]))
	return rows.slice(0,3)

func result_player_name(side: int,id: int,pitching: bool) -> String:
	if side<0 or side>1 or id<0:
		return "不明"
	if roster_mode:
		return str(Rosters.player(clubs[side],id,pitching).get("name","不明"))
	return str(pitcher_profile(side,id)["name"])+" #"+str(pitcher_profile(side,id)["no"]) if pitching else str(batter_profile(side,id)["name"])

func result_decision() -> Dictionary:
	if not finished or scores[0]==scores[1] or lead_decision.is_empty():
		return {}
	var side := 0 if scores[0]>scores[1] else 1
	if int(lead_decision["side"])!=side:
		return {}
	return {"winner":result_player_name(side,int(lead_decision["winner"]),true),"loser":result_player_name(1-side,int(lead_decision["loser"]),true),"side":side}

# Web v323 buildHeroInterview: the winning user's highest-scoring participant.
func result_interview(user_side: int) -> Dictionary:
	if not finished or user_side<0 or user_side>1 or scores[user_side]<=scores[1-user_side]:
		return {}
	var best: Dictionary = {}
	var best_score := 0.0
	var seen := {}
	for pitching in [false,true]:
		var count: int = Rosters.players(clubs[user_side],pitching).size() if roster_mode else (3 if pitching else 9)
		for id in range(count):
			var identity := str(id) if roster_mode else ("P" if pitching else "B")+str(id)
			if seen.has(identity):
				continue
			var row := player_stats(user_side,id,pitching)
			var score := float(row["outs"])*0.35+float(row["k"])*0.8-float(row["r"])*1.7 if pitching else float(row["rbi"])*2.0+float(row["h"])+float(row["hr"])*2.0+float(row["r"])*0.5
			if score>0.0:
				seen[identity] = true
				if score>best_score:
					best_score = score
					best = {"id":id,"pitching":pitching,"stats":row,"name":result_player_name(user_side,id,pitching)}
	if best.is_empty():
		return {}
	var row: Dictionary = best["stats"]
	if bool(best["pitching"]):
		var winner := not lead_decision.is_empty() and int(lead_decision.get("side",-1))==user_side and int(lead_decision.get("winner",-1))==int(best["id"])
		var stat := "%s回 %d奪三振 %d失点%s" % [Box.innings(int(row["outs"])),row["k"],row["r"]," ・ 勝利投手" if winner else ""]
		var comment := "自分の役割は果たせたと思います。チームの勝利が何よりうれしいです"
		if int(row["r"])==0 and int(row["outs"])>=6:
			comment = "最後まで集中して投げられました。無失点で抑えられたのは、野手のみんなのおかげです"
		elif int(row["k"])>=5:
			comment = "今日は球が走っていました。%d個の三振を奪えて、自分の投球ができたと思います" % int(row["k"])
		elif winner:
			comment = "勝ち投手になれてほっとしています。チームの勝利に貢献できてうれしいです"
		return {"name":best["name"],"role":"投手","stat":stat,"comment":comment}
	var hits := int(row["h"])
	var homers := int(row["hr"])
	var rbi := int(row["rbi"])
	var stat := "%d打数 %d安打%s %d打点" % [row["ab"],hits,(" %d本塁打" % homers) if homers>0 else "",rbi]
	var comment := "チームの勝利に貢献できてうれしいです。この勢いのまま、次も勝ちにいきます"
	if is_walkoff() and rbi>0:
		comment = "最後は自分が決めるつもりで打席に入りました。サヨナラ打を打てて、チームのみんなと喜べて最高です"
	elif homers>=2:
		comment = "今日はバットがよく振れていました。%d本塁打は自分でも驚きです。この調子を続けていきたいです" % homers
	elif homers==1:
		comment = "完璧に捉えられました。あの一発が勝ちにつながってよかったです"
	elif hits>=3:
		comment = "%d安打と、状態は上がってきています。つなぐ意識が結果に出ました。次もこの調子でいきます" % hits
	elif hits==2:
		comment = "2安打できて、少しずつ自分の形になってきました。チームの勝利が何よりうれしいです"
	elif rbi>=2:
		comment = "チャンスで回ってきたら、とにかく走者を還すことだけを考えていました。仕事ができてよかったです"
	return {"name":best["name"],"role":"打者","stat":stat,"comment":comment}

static func normalize_runner_save(value: Variant) -> Variant:
	# JSON parses integral values as floats. These runner records contain only
	# integer counters, IDs, positions, strings and booleans.
	if value is Dictionary:
		var result := {}
		for key in value:
			result[key] = normalize_runner_save(value[key])
		return result
	if value is Array:
		var result: Array = []
		for item in value:
			result.append(normalize_runner_save(item))
		return result
	if value is float and is_finite(value) and value==floorf(value):
		return int(value)
	return value

func restore(data: Dictionary) -> bool:
	# Validate before mutating. Only pitch-boundary snapshots are supported.
	if data.get("version") != 1:
		return false
	var saved_pending: Variant = data.get("pending_review",{})
	if not ABSReview.valid_pending(saved_pending):
		return false
	if not saved_pending.is_empty() and (data.get("finished",false) or int(saved_pending["pitch"])!=int(data.get("pitches",0))+1):
		return false
	var review_bound := int(data.get("pitches",0))+(0 if saved_pending.is_empty() else 1)
	var saved_base_pending: Variant = data.get("pending_base_review",{})
	if not saved_base_pending is Dictionary:
		return false
	if not saved_base_pending.is_empty():
		if data.get("finished",false) or not PitchLog.whole(saved_base_pending.get("side"),0,1) or not PitchLog.whole(saved_base_pending.get("bag"),1,3) or not saved_base_pending.get("call") is bool or not saved_base_pending.get("truth") is bool:
			return false
		for key in ["safe_state","out_state"]:
			var candidate: Variant = saved_base_pending.get(key)
			if not candidate is Dictionary or not candidate.get("pending_base_review",{}).is_empty() or candidate.get("match_id","")!=data.get("match_id",""):
				return false
			var probe = get_script().new()
			if not probe.restore(candidate):
				return false
	var saved_base_history: Variant = data.get("base_review_history",[])
	var saved_base_left: Variant = data.get("base_challenges_left",[2,2])
	if not saved_base_left is Array or saved_base_left.size()!=2 or not saved_base_history is Array or saved_base_history.size()>256:
		return false
	for n in saved_base_left:
		if not PitchLog.whole(n,0,2):
			return false
	for item in saved_base_history:
		if not item is Dictionary or not PitchLog.whole(item.get("side"),0,1) or not PitchLog.whole(item.get("pitch"),0,review_bound) or not PitchLog.whole(item.get("bag"),1,3) or not item.get("safe") is bool or not item.get("truth") is bool:
			return false
	var saved_challenges: Variant = data.get("challenges_left",[2,2])
	var saved_wins: Variant = data.get("challenge_wins",[0,0])
	var saved_losses: Variant = data.get("challenge_losses",[0,0])
	var saved_review: Variant = data.get("last_review",{})
	for values in [saved_challenges,saved_wins,saved_losses]:
		if not values is Array or values.size()!=2:
			return false
		for value in values:
			if not PitchLog.whole(value,0,1000000):
				return false
	for side in range(2):
		if int(saved_challenges[side])+int(saved_losses[side])!=2:
			return false
	if not saved_review is Dictionary:
		return false
	if not saved_review.is_empty() and (not PitchLog.whole(saved_review.get("side"),0,1) or not PitchLog.whole(saved_review.get("pitch"),1,review_bound) or not saved_review.get("call") in ["BALL","STRIKE"] or not saved_review.get("truth") in ["BALL","STRIKE"] or not saved_review.get("overturned") is bool or saved_review["overturned"]!=(saved_review["call"]!=saved_review["truth"])):
		return false
	var saved_umpire: Variant = data.get("umpire_profile",0)
	var saved_history: Variant = data.get("review_history",[] if saved_review.is_empty() else [saved_review])
	if not PitchLog.whole(saved_umpire,0,4) or not saved_history is Array or saved_history.size()>256:
		return false
	var prev_review := 0
	for item in saved_history:
		if not item is Dictionary or not PitchLog.whole(item.get("side"),0,1) or not PitchLog.whole(item.get("pitch"),prev_review+1,review_bound) or not item.get("call") in ["BALL","STRIKE"] or not item.get("truth") in ["BALL","STRIKE"] or not item.get("overturned") is bool or item["overturned"]!=(item["call"]!=item["truth"]):
			return false
		prev_review = int(item["pitch"])
	var saved_user: Variant = data.get("user_side",0)
	var saved_tiebreak: Variant = data.get("tiebreak",false)
	var saved_ibb: Variant = data.get("intentional_walks",0)
	if not PitchLog.whole(saved_user,0,1) or not saved_tiebreak is bool or not PitchLog.whole(saved_ibb,0,1000000):
		return false
	var saved_id: Variant = data.get("match_id","")
	if not saved_id is String or (not saved_id.is_empty() and not valid_match_id(saved_id)):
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
	# Optional v0.5 fields: older saves load without inventing historic data.
	var level: Variant = data.get("difficulty", 1)
	if not PitchLog.whole(level, 0, 5):
		return false
	var gameplay: Variant = data.get("gameplay_difficulty",-1)
	if not PitchLog.whole(gameplay,-1,2):
		return false
	var saved_cpu: Variant = data.get("cpu_adjustments",{"bat":0,"pitch":0,"field":0,"run":0})
	if not saved_cpu is Dictionary or saved_cpu.size()!=4:
		return false
	for key in ["bat","pitch","field","run"]:
		var value: Variant = saved_cpu.get(key)
		if not PitchLog.whole(value,-10,10):
			return false
	var slots: Variant = data.get("pitcher_slots", [0, 0])
	var counts: Variant = data.get("pitcher_pitches", [0, 0])
	if not slots is Array or not counts is Array or slots.size() != 2 or counts.size() != 2:
		return false
	for side in range(2):
		if not PitchLog.whole(slots[side], 0, 255) or not PitchLog.whole(counts[side], 0, int(data["pitches"])):
			return false
	if int(counts[0]) + int(counts[1]) > int(data["pitches"]):
		return false
	var raw_log: Variant = data.get("pitch_log", [])
	if not raw_log is Array or raw_log.size() > PitchLog.LIMIT:
		return false
	var normalized: Array[Dictionary] = []
	var previous_number := 0
	for entry in raw_log:
		var clean := PitchLog.normalize(entry)
		if clean.is_empty() or int(clean["number"]) <= previous_number or int(clean["number"]) > int(data["pitches"]):
			return false
		previous_number = int(clean["number"])
		normalized.append(clean)
	var saved_defense: Variant = data.get("defense_book",[PitchLog.defense_totals(normalized,0),PitchLog.defense_totals(normalized,1)])
	if not PitchLog.valid_defense_book(saved_defense,int(data["pitches"])):
		return false
	var saved_clubs: Variant = data.get("clubs",[1,0])
	if not saved_clubs is Array or saved_clubs.size() != 2:
		return false
	for id in saved_clubs:
		if not PitchLog.whole(id,0,47):
			return false
		if int(id)>=6 and (Clubs.preview_catalog.is_empty() or data.get("imported_identity","")!=Clubs.session_identity(saved_clubs.any(func(value): return int(value)>=40)) or not Clubs.preview_valid(int(id))):
			return false
	if int(saved_clubs[0]) == int(saved_clubs[1]):
		return false
	var saved_condition_seed: Variant = data.get("condition_seed","")
	if not valid_condition_seed(saved_condition_seed) or (not saved_condition_seed.is_empty() and int(saved_clubs[0])<6 and int(saved_clubs[1])<6):
		return false
	var use_roster: Variant = data.get("roster_mode",false)
	if not use_roster is bool:
		return false
	var saved_batting: Variant = data.get("batting_order",[Rosters.DEFAULT_BATTING.duplicate(),Rosters.DEFAULT_BATTING.duplicate()])
	var saved_pitching: Variant = data.get("pitching_order",[Rosters.DEFAULT_PITCHING.duplicate(),Rosters.DEFAULT_PITCHING.duplicate()])
	if not saved_batting is Array or not saved_pitching is Array or saved_batting.size()!=2 or saved_pitching.size()!=2:
		return false
	for side in range(2):
		if not Rosters.valid_order(saved_batting[side],int(saved_clubs[side])) or not Rosters.valid_pitching_staff(saved_pitching[side],int(saved_clubs[side])):
			return false
		if (not use_roster and saved_pitching[side].size()!=3) or int(slots[side])>=saved_pitching[side].size():
			return false
	for entry in normalized:
		if int(entry["pitcher"])>=saved_pitching[1-int(entry["side"])].size():
			return false
	var saved_steals: Variant = data.get("steals",[0,0])
	var saved_caught: Variant = data.get("caught_stealing",[0,0])
	for values in [saved_steals,saved_caught]:
		if not values is Array or values.size()!=2:
			return false
		for value in values:
			if not PitchLog.whole(value,0,int(data["pitches"])):
				return false
	var saved_pickoff: Variant = data.get("pickoff_at_pitch",-1)
	if not PitchLog.whole(saved_pickoff,-1,int(data["pitches"])):
		return false
	var saved_retired: Variant = data.get("retired",[[],[]])
	if not saved_retired is Array or saved_retired.size()!=2:
		return false
	var batter_limits: Array = []
	var pitcher_limits: Array = []
	for side in range(2):
		batter_limits.append(Rosters.players(int(saved_clubs[side])).size() if use_roster else 9)
		pitcher_limits.append(Rosters.players(int(saved_clubs[side]),true).size() if use_roster else 3)
		if not saved_retired[side] is Array or (not use_roster and not saved_retired[side].is_empty()):
			return false
		var seen := {}
		for id in saved_retired[side]:
			if not PitchLog.whole(id,0,int(batter_limits[side])-1) or int(id) in saved_batting[side] or seen.has(int(id)):
				return false
			seen[int(id)] = true
	for entry in normalized:
		if entry.has("batter_id") and (int(entry["batter_id"])>=int(batter_limits[int(entry["side"])]) or int(entry["pitcher_id"])>=int(pitcher_limits[1-int(entry["side"])])):
			return false
	var saved_decision: Variant = data.get("lead_decision",{})
	if not saved_decision is Dictionary:
		return false
	if not saved_decision.is_empty():
		if not PitchLog.whole(saved_decision.get("side"),0,1):
			return false
		var leader := int(saved_decision["side"])
		if not PitchLog.whole(saved_decision.get("winner"),0,int(pitcher_limits[leader])-1) or not PitchLog.whole(saved_decision.get("loser"),-1,int(pitcher_limits[1-leader])-1):
			return false
	var saved_bat: Variant = data.get("batting_book",[{},{}])
	var saved_arm: Variant = data.get("pitching_book",[{},{}])
	var saved_start: Variant = data.get("stats_from_pitch",int(data["pitches"]))
	if not PitchLog.whole(saved_start,0,int(data["pitches"])) or not BoxScore.validate(saved_bat,batter_limits,false,int(data["pitches"]),int(saved_ibb)) or not BoxScore.validate(saved_arm,pitcher_limits,true,int(data["pitches"]),int(saved_ibb)):
		return false
	var saved_season_bat: Variant = data.get("season_bat",[{},{}])
	var saved_season_arm: Variant = data.get("season_arm",[{},{}])
	var saved_season_fatigue: Variant = data.get("season_fatigue",[{},{}])
	if not valid_modifiers(saved_season_bat,batter_limits,-16,16) or not valid_modifiers(saved_season_arm,pitcher_limits,-16,16) or not valid_modifiers(saved_season_fatigue,pitcher_limits,0,65):
		return false
	var saved_er: Variant = data.get("earned_runs",[{},{}])
	var saved_unknown: Variant = data.get("unknown_earned_runs",[{},{}])
	var saved_error_outs: Variant = data.get("error_outs",0)
	var saved_serial: Variant = data.get("runner_serial",0)
	if not PitchLog.whole(saved_serial,0,1000000000):
		return false
	var saved_positions: Variant = data.get("virtual_positions",{})
	if not saved_positions is Dictionary:
		return false
	for key in saved_positions:
		if not key is String or not key.is_valid_int() or not PitchLog.whole(int(key),1,int(saved_serial)) or not PitchLog.whole(saved_positions[key],0,4):
			return false
	var saved_events: Variant = data.get("virtual_events",[])
	if not saved_events is Array or saved_events.size()>3*int(data.get("pitches",0))+int(data.get("intentional_walks",0))+9:
		return false
	for row in saved_events:
		if not row is Dictionary or not row.get("kind") in ["hit","sacrifice","force_award","error","wild_pitch","passed_ball","compound_out","steal","runner_out","pickoff_error"] or not PitchLog.whole(row.get("amount"),0,8) or not row.get("outs") is Dictionary or row["outs"].size()>int(pitcher_limits[1-int(data["half"])]):
			return false
		for key in row["outs"]:
			if not key is String or not key.is_valid_int() or not PitchLog.whole(row["outs"][key],0,1000000):
				return false
	var saved_offsets: Variant = data.get("relief_virtual_offsets",{})
	if not saved_offsets is Dictionary or saved_offsets.size()>int(pitcher_limits[1-int(data["half"])]):
		return false
	for key in saved_offsets:
		if not key is String or not key.is_valid_int() or not PitchLog.whole(int(key),0,int(pitcher_limits[1-int(data["half"])])-1) or not PitchLog.whole(saved_offsets[key],0,int(data.get("pitches",0))):
			return false
	var saved_virtual: Variant = data.get("virtual_pending_runs",[])
	if not saved_virtual is Array or saved_virtual.size()>int(data.get("pitches",0))+9:
		return false
	for row in saved_virtual:
		if not row is Dictionary or not PitchLog.whole(row.get("pitcher"),0,int(pitcher_limits[1-int(data["half"])])-1) or not PitchLog.whole(row.get("remaining"),1,3):
			return false
	var saved_debt: Variant = data.get("passed_ball_debt",{})
	if not saved_debt is Dictionary or saved_debt.size()>9:
		return false
	for key in saved_debt:
		if not key is String or not key.is_valid_int() or str(int(key))!=key or int(key)<0 or int(key)>8 or not PitchLog.whole(saved_debt[key],1,3):
			return false
	var saved_responsibility: Variant = data.get("runner_responsibility",{})
	var run_limit := int(data["scores"][0])+int(data["scores"][1])
	if not valid_modifiers(saved_er,pitcher_limits,0,run_limit) or not valid_modifiers(saved_unknown,pitcher_limits,0,run_limit) or not PitchLog.whole(saved_error_outs,0,int(data["pitches"])) or not saved_responsibility is Dictionary or saved_responsibility.size()>9:
		return false
	for key in saved_responsibility:
		var entry: Variant = saved_responsibility[key]
		if not key is String or not key.is_valid_int() or str(int(key))!=key or int(key)<0 or int(key)>8 or not entry is Dictionary or not PitchLog.whole(entry.get("pitcher"),0,int(pitcher_limits[1-int(data["half"])])-1) or not entry.get("earned") is bool or not entry.get("automatic") is bool or not entry.get("known") is bool:
			return false
	season_bat = normalize_modifiers(saved_season_bat)
	season_arm = normalize_modifiers(saved_season_arm)
	season_fatigue = normalize_modifiers(saved_season_fatigue)
	batting_book = BoxScore.normalize(saved_bat)
	pitching_book = BoxScore.normalize(saved_arm)
	stats_from_pitch = int(saved_start)
	lead_decision = {} if saved_decision.is_empty() else {"side":int(saved_decision["side"]),"winner":int(saved_decision["winner"]),"loser":int(saved_decision["loser"])}
	retired = [saved_retired[0].map(func(id): return int(id)),saved_retired[1].map(func(id): return int(id))]
	pickoff_at_pitch = int(saved_pickoff)
	steals.assign(saved_steals.map(func(n): return int(n)))
	caught_stealing.assign(saved_caught.map(func(n): return int(n)))
	clubs.assign(saved_clubs.map(func(id): return int(id)))
	roster_mode = use_roster
	batting_order = [saved_batting[0].map(func(id): return int(id)),saved_batting[1].map(func(id): return int(id))]
	pitching_order = [saved_pitching[0].map(func(id): return int(id)),saved_pitching[1].map(func(id): return int(id))]
	difficulty = int(level)
	gameplay_difficulty = int(gameplay)
	for key in cpu_adjustments:
		cpu_adjustments[key] = int(saved_cpu[key])
	for side in range(2):
		pitcher_slots[side] = int(slots[side])
		pitcher_pitches[side] = int(counts[side])
	pitch_log = normalized
	defense_book = PitchLog.normalize_defense_book(saved_defense)
	for side in range(2):
		for key in defense_book[side]:
			for id in defense_book[side][key]:
				defense_book[side][key][id] = int(defense_book[side][key][id])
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
	user_side = int(saved_user)
	tiebreak = saved_tiebreak
	intentional_walks = int(saved_ibb)
	challenges_left.assign(saved_challenges.map(func(n): return int(n)))
	challenge_wins.assign(saved_wins.map(func(n): return int(n)))
	challenge_losses.assign(saved_losses.map(func(n): return int(n)))
	last_review = saved_review.duplicate(true)
	review_history = saved_history.duplicate(true)
	pending_review = saved_pending.duplicate(true)
	base_review_history = saved_base_history.duplicate(true)
	pending_base_review = saved_base_pending.duplicate(true)
	base_challenges_left.assign(saved_base_left.map(func(n): return int(n)))
	umpire_profile = int(saved_umpire)
	match_id = saved_id
	imported_identity = str(data.get("imported_identity",""))
	condition_seed = saved_condition_seed
	runner_serial = int(saved_serial)
	virtual_positions = normalize_runner_save(saved_positions)
	virtual_events = normalize_runner_save(saved_events)
	relief_virtual_offsets = normalize_runner_save(saved_offsets)
	virtual_pending_runs = normalize_runner_save(saved_virtual)
	runner_responsibility = normalize_runner_save(saved_responsibility)
	earned_runs = normalize_modifiers(saved_er)
	unknown_earned_runs = normalize_modifiers(saved_unknown)
	error_outs = int(saved_error_outs)
	if not data.has("earned_runs"):
		for side in range(2):
			for id in pitching_book[side]:
				unknown_earned_runs[side][id] = int(pitching_book[side][id]["r"])
	# Migrate legacy debt only at load time; never overwrite a stored direct position.
	for i in range(3):
		var slot := bases[i]
		if slot<0 or not runner_responsibility.has(str(slot)):
			continue
		var entry: Dictionary = runner_responsibility[str(slot)]
		if not entry.has("runner_id"):
			runner_serial += 1
			entry["runner_id"] = runner_serial
		var identity := str(int(entry["runner_id"]))
		if not virtual_positions.has(identity):
			virtual_positions[identity] = maxi(1,i+1-int(saved_debt.get(str(slot),0))) if entry["earned"] else 0
	prepare_runner_responsibility()
	return true

static func valid_match_id(value: String) -> bool:
	if value.length()!=32:
		return false
	for i in range(value.length()):
		if not value.substr(i,1) in "0123456789abcdef":
			return false
	return true
