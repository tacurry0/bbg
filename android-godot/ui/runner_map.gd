extends Control
## Live diamond with stable origin slots for independent commands.
signal runner_command(slot: int,destination: int)
signal selection_changed
var slots: Array[int] = []
var selected_slots: Array[int] = []
var gesture_slot := -1
var interactive := false
var normal_compact := false
var batter_visible := false
var pointer := -1
var origin := Vector2.ZERO
var start_progress := 0.0
var selected := false
const BASES: Array[Vector2] = [Vector2(100,180),Vector2(180,100),Vector2(100,20),Vector2(20,100),Vector2(100,180)]
var markers: Array[float] = []

static func point(progress: float) -> Vector2:
	var p := clampf(progress,0.0,4.0)
	var leg := mini(3,floori(p))
	return BASES[leg].lerp(BASES[leg+1],p-float(leg))

func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE

func set_interactive(value: bool) -> void:
	interactive = value
	mouse_filter = Control.MOUSE_FILTER_STOP if value else Control.MOUSE_FILTER_IGNORE
	if not value:
		pointer = -1
		selected_slots.clear()
		gesture_slot = -1
	queue_redraw()

func update_positions(values: Array[float], ids: Array[int]) -> void:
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
		if changed:
			selection_changed.emit()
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
		draw_rect(Rect2(at-Vector2.ONE*5,Vector2.ONE*10),Color.WHITE)
		if normal_compact:
			var font := get_theme_default_font()
			var word: String = ["本","一","二","三"][i]
			var label_at := at+Vector2(-7,18 if i!=0 else -10)
			draw_string(font,label_at,word,HORIZONTAL_ALIGNMENT_LEFT,-1,15,Color("#d6e8db"))
	for i in range(markers.size()):
		var at := offset+point(markers[i])*factor
		if i<slots.size() and slots[i] in selected_slots:
			draw_arc(at,12.0,0.0,TAU,24,Color.WHITE,2.0,true)
		draw_circle(at,8.0,Color("#fff6c6"))
		draw_circle(at,5.5,Color("#ffad29"))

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

func map_position(local: Vector2) -> Vector2:
	var factor := maxf(0.001,minf(size.x,size.y)/200.0)
	return (local-(size-Vector2.ONE*200.0*factor)*0.5)/factor

func _gui_input(event: InputEvent) -> void:
	if not interactive or markers.is_empty():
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
		accept_event()
	elif pointer==id:
		pointer = -1
		if not canceled:
			var delta := at-origin
			if delta.length()<24.0:
				if gesture_slot in selected_slots:
					selected_slots.erase(gesture_slot)
				else:
					selected_slots.append(gesture_slot)
				selection_changed.emit()
			else:
				var destination := swipe_destination(start_progress,delta)
				if destination>=1:
					runner_command.emit(gesture_slot,destination)
			queue_redraw()
		gesture_slot = -1
		accept_event()
