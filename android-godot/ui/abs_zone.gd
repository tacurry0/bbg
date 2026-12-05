extends Control
# Front-on review view: same physical dimensions as ABS truth.
const BallSim = preload("res://engine/ball_sim.gd")
var plate := Vector2.ZERO
var revealed := false
var is_strike := false
func present(value: Vector3,show_ball: bool,strike: bool) -> void:
	plate = Vector2(value.x,value.y)
	revealed = show_ball
	is_strike = strike
	queue_redraw()

func _draw() -> void:
	draw_rect(Rect2(Vector2.ZERO,size),Color("#253e39"))
	var scale_m := minf(size.x/1.25,size.y/1.35)
	var center := Vector2(size.x*0.5,size.y*0.5)
	var zone := Rect2(center+Vector2(-0.216,-0.44)*scale_m,Vector2(0.432,0.88)*scale_m)
	draw_rect(zone,Color(0.9,0.95,1,0.15))
	draw_rect(zone,Color.WHITE,false,2.0)
	for i in [1,2]:
		draw_line(zone.position+Vector2(zone.size.x*i/3.0,0),zone.position+Vector2(zone.size.x*i/3.0,zone.size.y),Color(1,1,1,0.22))
		draw_line(zone.position+Vector2(0,zone.size.y*i/3.0),zone.position+Vector2(zone.size.x,zone.size.y*i/3.0),Color(1,1,1,0.22))
	if revealed:
		var point := center+Vector2(plate.x,0.94-plate.y)*scale_m
		point = point.clamp(Vector2(8,8),size-Vector2(8,8))
		draw_circle(point,maxf(3.0,BallSim.RADIUS*scale_m),Color.WHITE)
		draw_arc(point,maxf(4.0,BallSim.RADIUS*scale_m+2),0,TAU,48,Color("#6bea9b") if is_strike else Color("#ffb775"),2.0)
