extends ScrollContainer
## Handle Android's touch-emulated mouse drag even over interactive cards.
## Ordinary taps and horizontal sliders retain their native behavior.
var tracking := false
var dragging := false
var origin := Vector2.ZERO
var initial_scroll := 0
const DEADZONE := 12.0

func _ready() -> void:
	scroll_deadzone = 12
	vertical_scroll_mode = ScrollContainer.SCROLL_MODE_SHOW_NEVER
	visibility_changed.connect(cancel_gesture)

func cancel_gesture() -> void:
	if dragging:
		propagate_notification(NOTIFICATION_SCROLL_END)
	tracking = false
	dragging = false

func _input(event: InputEvent) -> void:
	if not is_visible_in_tree():
		cancel_gesture()
		return
	if event is InputEventMouseButton and event.button_index==MOUSE_BUTTON_LEFT:
		if not event.pressed:
			cancel_gesture()
			return
		if event.device!=InputEvent.DEVICE_ID_EMULATION:
			return
		var local: Vector2 = get_global_transform_with_canvas().affine_inverse()*event.position
		if not Rect2(Vector2.ZERO,size).has_point(local):
			return
		var hovered := get_viewport().gui_get_hovered_control()
		if hovered!=null and hovered!=self and not is_ancestor_of(hovered):
			return
		if hovered is Slider or hovered is ScrollBar or hovered is LineEdit or hovered is TextEdit:
			return
		# Inner roster scroll owns its gesture; dedicated grips own drag/drop.
		var ancestor := hovered
		while ancestor!=null and ancestor!=self:
			if bool(ancestor.get_meta("roster_drag_handle",false)) or ancestor is ScrollContainer:
				return
			ancestor = ancestor.get_parent() as Control
		for item in find_children("*","Button",true,false):
			var grip := item as Control
			if bool(grip.get_meta("roster_drag_handle",false)) and grip.is_visible_in_tree() and grip.get_global_rect().has_point(event.position):
				return
		for item in find_children("*","Slider",true,false):
			var slider := item as Control
			if slider.is_visible_in_tree() and slider.get_global_rect().has_point(event.position):
				return
		tracking = true
		dragging = false
		origin = local
		initial_scroll = scroll_vertical
	elif event is InputEventMouseMotion and tracking and event.device==InputEvent.DEVICE_ID_EMULATION:
		var local: Vector2 = get_global_transform_with_canvas().affine_inverse()*event.position
		var delta: Vector2 = local-origin
		if not dragging and absf(delta.y)>DEADZONE and absf(delta.y)>=absf(delta.x):
			dragging = true
			propagate_notification(NOTIFICATION_SCROLL_BEGIN)
		if dragging:
			scroll_vertical = initial_scroll-roundi(delta.y)
			get_viewport().set_input_as_handled()
