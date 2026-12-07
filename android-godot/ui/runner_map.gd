extends Control
## Live diamond with stable origin slots for independent commands.
signal runner_command(slot: int,destination: int)
signal selection_changed
signal defense_command(bag: int)
var defense_bases: Array[int] = []
var defense_pointer := -1
var defense_pressed := -1
var slots: Array[int] = []
var selected_slots: Array[int] = []
var gesture_slot := -1
var interactive := false
var normal_compact := false
var defense_view := false
var defense_destination := -1
var batter_visible := false
var pointer := -1
var origin := Vector2.ZERO
var start_progress := 0.0
var drag_moved := false
var drag_point := Vector2.ZERO
var motion_by_slot: Dictionary = {}
var runner_states: Dictionary = {}
var selected := false
const BASES: Array[Vector2] = [Vector2(100,180),Vector2(180,100),Vector2(100,20),Vector2(20,100),Vector2(100,180)]
var markers: Array[float] = []

static func point(progress: float) -> Vector2:
	var p := clampf(progress,0.0,4.0)
	var leg := mini(3,floori(p))
	return BASES[leg].lerp(BASES[leg+1],p-float(leg))

func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE

func update_input_filter() -> void:
	mouse_filter = Control.MOUSE_FILTER_STOP if interactive or (normal_compact and defense_view and not defense_bases.is_empty()) else Control.MOUSE_FILTER_IGNORE

func set_interactive(value: bool) -> void:
	if normal_compact and interactive==value:
		update_input_filter()
		return
	interactive = value
	update_input_filter()
	if not value:
		pointer = -1
		selected_slots.clear()
		gesture_slot = -1
		drag_moved = false
	queue_redraw()

# Defense tap gestures are independent of runner swipes. A legal target
# must remain legal through release; a second finger cannot steal ownership.
func set_defense_bases(bags: Array[int]) -> void:
	var changed := defense_bases!=bags
	defense_bases.assign(bags)
	if not defense_view or not defense_pressed in defense_bases:
		defense_pointer = -1
		defense_pressed = -1
	update_input_filter()
	if changed:
		queue_redraw()

func defense_bag_at(local: Vector2) -> int:
	var at := map_position(local)
	var best := 29.0
	var bag := -1
	for candidate in defense_bases:
		if candidate<1 or candidate>4:
			continue
		var distance := at.distance_to(BASES[candidate])
		if distance<=best:
			bag = candidate
			best = distance
	return bag

func cancel_defense_input() -> void:
	var changed := defense_pointer!=-1 or defense_pressed!=-1
	defense_pointer = -1
	defense_pressed = -1
	if changed:
		queue_redraw()

# Pause, focus loss, review, or a delivery boundary invalidates every
# active map gesture. Selected runners are preserved until their play ends.
func cancel_live_inputs() -> void:
	cancel_defense_input()
	var changed := pointer!=-1 or gesture_slot!=-1 or drag_moved
	pointer = -1
	gesture_slot = -1
	drag_moved = false
	if changed:
		queue_redraw()

func set_runner_states(states: Dictionary) -> void:
	if runner_states==states:
		return
	runner_states = states.duplicate()
	queue_redraw()

static func runner_state_tint(value: String) -> Color:
	return Color("#ff7777") if value=="tag" else Color("#b4f4ff")

func defense_input(event: InputEvent) -> void:
	if defense_bases.is_empty():
		return
	var id := -1
	var pressed := false
	var canceled := false
	var local := Vector2.ZERO
	if event is InputEventScreenTouch:
		id = event.index
		pressed = event.pressed
		canceled = event.canceled
		local = event.position
	elif event is InputEventMouseButton and event.button_index==MOUSE_BUTTON_LEFT and event.device!=InputEvent.DEVICE_ID_EMULATION:
		id = -2
		pressed = event.pressed
		local = event.position
	elif event is InputEventScreenDrag:
		if event.index==defense_pointer and defense_bag_at(event.position)!=defense_pressed:
			cancel_defense_input()
		accept_event()
		return
	elif event is InputEventMouseMotion and event.device!=InputEvent.DEVICE_ID_EMULATION:
		if defense_pointer==-2 and defense_bag_at(event.position)!=defense_pressed:
			cancel_defense_input()
		accept_event()
		return
	else:
		return
	var bag := defense_bag_at(local)
	if pressed and not canceled:
		if defense_pointer==-1 and bag>=1:
			defense_pointer = id
			defense_pressed = bag
			queue_redraw()
	elif defense_pointer==id:
		var selected_bag := defense_pressed
		cancel_defense_input()
		if not canceled and selected_bag==bag and selected_bag in defense_bases:
			defense_command.emit(selected_bag)
	accept_event()

# A new delivery has new runner identities even if origin slots repeat.
func clear_play() -> void:
	if not normal_compact:
		return
	set_interactive(false)
	slots.clear()
	markers.clear()
	selected_slots.clear()
	gesture_slot = -1
	pointer = -1
	drag_moved = false
	defense_destination = -1
	var empty: Array[int] = []
	set_defense_bases(empty)
	cancel_defense_input()
	motion_by_slot.clear()
	runner_states.clear()
	batter_visible = false
	queue_redraw()

func update_positions(values: Array[float], ids: Array[int]) -> void:
	if normal_compact:
		motion_by_slot.clear()
		for i in range(ids.size()):
			var old := slots.find(ids[i])
			if old>=0 and old<markers.size() and i<values.size():
				motion_by_slot[ids[i]] = values[i]-markers[old]
	slots.assign(ids)
	batter_visible = 0 in slots
	markers.assign(values)
	if normal_compact:
		# Stable origin slot IDs can disappear after a retirement or score.
		# Never let a gesture or group command retain a removed runner.
		var changed := false
		for slot in selected_slots.duplicate():
			if not slot in slots:
				selected_slots.erase(slot)
				changed = true
		if gesture_slot>=0 and not gesture_slot in slots:
			gesture_slot = -1
			pointer = -1
			drag_moved = false
		if changed:
			selection_changed.emit()
	queue_redraw()

func set_defense_destination(bag: int) -> void:
	if defense_destination==bag:
		return
	defense_destination = bag if bag>=1 and bag<=4 else -1
	queue_redraw()

func _draw() -> void:
	var factor := minf(size.x,size.y)/200.0
	var offset := (size-Vector2.ONE*200.0*factor)*0.5
	var diamond := PackedVector2Array()
	for i in range(4):
		diamond.append(offset+BASES[i]*factor)
	draw_colored_polygon(diamond,Color("#294738"))
	diamond.append(diamond[0])
	draw_polyline(diamond,Color("#b4c9b6"),3.0,true)
	for i in range(4):
		var at := offset+BASES[i]*factor
		var bag := 4 if i==0 else i
		var clickable := normal_compact and defense_view and bag in defense_bases
		if clickable:
			draw_circle(at,19.0,Color("#143d66e8"),true,-1,true)
			draw_arc(at,19.0,0.0,TAU,32,Color("#91d1ff"),2.0,true)
			if defense_pressed==bag:
				draw_circle(at,16.0,Color("#2f86d0"),true,-1,true)
		else:
			draw_rect(Rect2(at-Vector2.ONE*5,Vector2.ONE*10),Color.WHITE)
		if normal_compact and defense_view and defense_destination==bag:
			draw_arc(at,22.0 if clickable else 15.0,0.0,TAU,32,Color("#ffdf55"),3.0,true)
		if normal_compact:
			var font := get_theme_default_font()
			var word: String = ["本","一","二","三"][i]
			var label_at := at+Vector2(-8,6 if clickable else (18 if i!=0 else -10))
			draw_string(font,label_at,word,HORIZONTAL_ALIGNMENT_LEFT,-1,17 if clickable else 15,Color.WHITE if clickable else Color("#d6e8db"))
	for i in range(markers.size()):
		var at := offset+point(markers[i])*factor
		if i<slots.size() and slots[i] in selected_slots:
			draw_arc(at,12.0,0.0,TAU,24,Color.WHITE,2.0,true)
		draw_circle(at,8.0,Color("#fff6c6"))
		draw_circle(at,5.5,Color("#32c9ff") if normal_compact and not defense_view else Color("#ffad29"))
		if normal_compact and i<slots.size():
			var marker_state := str(runner_states.get(slots[i],""))
			if marker_state in ["tag","read"]:
				for segment in range(8):
					var angle := float(segment)*TAU/8.0
					draw_arc(at,15.0,angle,angle+TAU/13.0,5,runner_state_tint(marker_state),2.0,true)
			var movement := float(motion_by_slot.get(slots[i],0.0))
			if absf(movement)>0.00001:
				var direction := (point(clampf(markers[i]+signf(movement)*0.03,0.0,4.0))-point(markers[i])).normalized()
				if direction.length_squared()>0.5:
					var tip := at+direction*16.0
					# Web v323 distinguishes returning runners with purple.
					var arrow_tint := runner_state_tint(marker_state) if marker_state=="tag" else motion_tint(movement)
					draw_colored_polygon(PackedVector2Array([tip,at+direction*9.0+direction.orthogonal()*4.0,at+direction*9.0-direction.orthogonal()*4.0]),arrow_tint)
	if normal_compact and pointer!=-1 and drag_moved:
		draw_line(offset+origin*factor,offset+drag_point*factor,Color("#fff6acd9"),3.0,true)

static func motion_tint(movement: float) -> Color:
	return Color("#d4b0ff") if movement<0.0 else Color("#fff6ac")

static func swipe_destination(progress: float, delta: Vector2) -> int:
	if delta.length()<24.0:
		return -1
	var at := point(progress)
	var exact := absf(progress-roundf(progress))<0.001
	var forward := roundi(progress)+1 if exact else ceili(progress)
	var backward := roundi(progress)-1 if exact else floori(progress)
	var best := 0.55
	var destination := -1
	for candidate in [forward,backward]:
		if candidate<1 or candidate>4:
			continue
		var direction := BASES[candidate]-at
		if direction.length_squared()<0.001:
			continue
		var alignment := direction.normalized().dot(delta.normalized())
		if alignment>best:
			best = alignment
			destination = candidate
	return destination

func local_from_map(point_on_map: Vector2) -> Vector2:
	var factor := maxf(0.001,minf(size.x,size.y)/200.0)
	return (size-Vector2.ONE*200.0*factor)*0.5+point_on_map*factor

func map_position(local: Vector2) -> Vector2:
	var factor := maxf(0.001,minf(size.x,size.y)/200.0)
	return (local-(size-Vector2.ONE*200.0*factor)*0.5)/factor

func _gui_input(event: InputEvent) -> void:
	if normal_compact and defense_view:
		defense_input(event)
		return
	if not interactive or markers.is_empty():
		return
	if normal_compact and pointer!=-1:
		# The base InputEvent has neither index nor position; refine each subtype
		# explicitly so Godot can compile this shared UI script.
		var matching_drag: bool = false
		if event is InputEventScreenDrag:
			matching_drag = event.index==pointer
		elif event is InputEventMouseMotion:
			matching_drag = pointer==-2 and event.device!=InputEvent.DEVICE_ID_EMULATION
		if matching_drag:
			drag_point = map_position(event.position)
			drag_moved = drag_moved or drag_point.distance_to(origin)>=24.0
			queue_redraw()
			accept_event()
			return
	var id := -1
	var pressed := false
	var canceled := false
	var local := Vector2.ZERO
	if event is InputEventScreenTouch:
		id = event.index
		pressed = event.pressed
		canceled = event.canceled
		local = event.position
	elif event is InputEventMouseButton and event.button_index==MOUSE_BUTTON_LEFT and event.device!=InputEvent.DEVICE_ID_EMULATION:
		id = -2
		pressed = event.pressed
		local = event.position
	else:
		return
	var at := map_position(local)
	if pressed:
		if pointer==-1:
			var nearest := 27.0
			for i in range(markers.size()):
				var distance := at.distance_to(point(markers[i]))
				if distance<=nearest and slots[i]>=0:
					nearest = distance
					gesture_slot = slots[i]
					start_progress = markers[i]
			if gesture_slot>=0:
				pointer = id
				origin = at
				drag_point = at
				drag_moved = false
		accept_event()
	elif pointer==id:
		pointer = -1
		if not canceled:
			var delta := at-origin
			if delta.length()<24.0 and (not normal_compact or not drag_moved):
				if gesture_slot in selected_slots:
					selected_slots.erase(gesture_slot)
				else:
					selected_slots.append(gesture_slot)
				selection_changed.emit()
			else:
				# Web reads the *current* position of the same runner on release.
				var index := slots.find(gesture_slot)
				if not normal_compact or (index>=0 and index<markers.size()):
					var progress := markers[index] if normal_compact else start_progress
					var destination := swipe_destination(progress,delta)
					if destination>=1:
						runner_command.emit(gesture_slot,destination)
			queue_redraw()
		gesture_slot = -1
		drag_moved = false
		queue_redraw()
		accept_event()
