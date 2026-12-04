extends Control
const Style = preload("res://ui/broadcast_style.gd")
var headline: String = ""
var subline: String = ""
var accent: Color = Style.YELLOW
var animation: Tween
var card_kind: String = ""

func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	hide()

func dismiss() -> void:
	if animation!=null and animation.is_valid():
		animation.kill()
	hide()
	card_kind = ""

func present(kind: String,title: String,subtitle: String,color: Color,duration: float = 1.2) -> void:
	dismiss()
	card_kind = kind
	headline = title
	subline = subtitle
	accent = color
	modulate = Color.WHITE
	queue_redraw()
	show()
	animation = create_tween()
	animation.tween_interval(maxf(0.15,duration-0.25))
	animation.tween_property(self,"modulate:a",0.0,0.25)
	animation.tween_callback(dismiss)

func word(value: String,center: Vector2,px: int,tint: Color) -> void:
	var font := Style.font()
	var width := font.get_string_size(value,HORIZONTAL_ALIGNMENT_LEFT,-1,px).x
	while width>size.x-34.0 and px>16:
		px -= 1
		width = font.get_string_size(value,HORIZONTAL_ALIGNMENT_LEFT,-1,px).x
	var p := center+Vector2(-width*0.5,(font.get_ascent(px)-font.get_descent(px))*0.5)
	draw_string_outline(font,p,value,HORIZONTAL_ALIGNMENT_LEFT,-1,px,5,Color("#071b33"))
	draw_string(font,p,value,HORIZONTAL_ALIGNMENT_LEFT,-1,px,tint)

func _draw() -> void:
	if size.x<1.0 or size.y<1.0:
		return
	draw_style_box(Style.gloss("card",size),Rect2(Vector2.ZERO,size))
	draw_rect(Rect2(12,12,5,size.y-24),accent)
	word(headline,Vector2(size.x*0.5,size.y*0.34),36,accent)
	word(subline,Vector2(size.x*0.5,size.y*0.73),23,Color.WHITE)
