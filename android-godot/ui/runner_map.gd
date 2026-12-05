extends Control
## Read-only live diamond; scoring remains in MatchState.
const BASES: Array[Vector2] = [Vector2(100,180),Vector2(180,100),Vector2(100,20),Vector2(20,100),Vector2(100,180)]
var markers: Array[float] = []

static func point(progress: float) -> Vector2:
	var p := clampf(progress,0.0,4.0)
	var leg := mini(3,floori(p))
	return BASES[leg].lerp(BASES[leg+1],p-float(leg))

func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE

func update_positions(values: Array[float]) -> void:
	markers.assign(values)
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
	for progress in markers:
		var at := offset+point(progress)*factor
		draw_circle(at,8.0,Color("#fff6c6"))
		draw_circle(at,5.5,Color("#ffad29"))
