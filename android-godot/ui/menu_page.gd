extends Control
const Shared = preload("res://ui/menu_ui.gd")
const Base = preload("res://ui/visual_theme.gd")
var body: VBoxContainer
var footer: HBoxContainer
var back_button: Button
var scroll: ScrollContainer

func build(title: String,back: Callable) -> void:
	theme = Shared.preflight_theme()
	z_index = 20
	mouse_filter = Control.MOUSE_FILTER_STOP
	var background := ColorRect.new()
	background.color = Color("#eef5fa")
	add_child(background)
	background.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var safe := MarginContainer.new()
	add_child(safe)
	safe.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	Shared.safe_margins(safe)
	resized.connect(func(): Shared.safe_margins(safe))
	var shell := VBoxContainer.new()
	shell.add_theme_constant_override("separation",8)
	safe.add_child(shell)
	var header := PanelContainer.new()
	header.add_theme_stylebox_override("panel",Base.style(Color("#0b548e"),Color("#87c8ee"),0,14))
	shell.add_child(header)
	var top := HBoxContainer.new()
	header.add_child(top)
	var heading := Shared.line(title,30)
	heading.add_theme_color_override("font_color",Color.WHITE)
	top.add_child(heading)
	var close := Shared.button("閉じる",back,22,true)
	close.custom_minimum_size = Vector2(120,76)
	top.add_child(close)
	scroll = ScrollContainer.new()
	scroll.name = "PageScroll"
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	shell.add_child(scroll)
	var margin := MarginContainer.new()
	margin.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	for side in ["left","right","top","bottom"]:
		margin.add_theme_constant_override("margin_"+side,16)
	scroll.add_child(margin)
	body = VBoxContainer.new()
	body.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	body.add_theme_constant_override("separation",12)
	margin.add_child(body)
	var foot_panel := PanelContainer.new()
	foot_panel.add_theme_stylebox_override("panel",Base.style(Color.WHITE,Color("#d3e1ec"),0,14))
	shell.add_child(foot_panel)
	footer = HBoxContainer.new()
	foot_panel.add_child(footer)
	back_button = Shared.button("戻る",back,26,true)
	back_button.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	back_button.custom_minimum_size.y = 88
	footer.add_child(back_button)

func add_footer(title: String,action: Callable,emphasis: bool = false) -> Button:
	var b := Shared.button(title,action,26,true)
	b.custom_minimum_size.y = 88
	b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	if emphasis:
		b.size_flags_stretch_ratio = 1.7
		Shared.primary(b)
	footer.add_child(b)
	return b
