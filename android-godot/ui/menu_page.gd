extends Control
const Shared = preload("res://ui/menu_ui.gd")
const Base = preload("res://ui/visual_theme.gd")
const TouchScroll = preload("res://ui/menu_touch_scroll.gd")
var body: VBoxContainer
var footer: HBoxContainer
var back_button: Button
var scroll: ScrollContainer
var header_row: HBoxContainer
var shell: VBoxContainer
var header_title: Label
var header_close: Button

func build(title: String,back: Callable) -> void:
	theme = Shared.preflight_theme()
	z_index = 20
	mouse_filter = Control.MOUSE_FILTER_STOP
	var background := ColorRect.new()
	background.color = Color("#eef5fa")
	background.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(background)
	background.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var safe := MarginContainer.new()
	add_child(safe)
	safe.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	Shared.safe_margins(safe)
	resized.connect(func(): Shared.safe_margins(safe))
	shell = VBoxContainer.new()
	shell.add_theme_constant_override("separation",8)
	safe.add_child(shell)
	var header := PanelContainer.new()
	header.add_theme_stylebox_override("panel",Base.style(Color("#0b548e"),Color("#87c8ee"),0,14))
	shell.add_child(header)
	var top := HBoxContainer.new()
	header_row = top
	header.add_child(top)
	var heading := Shared.line(title,30)
	header_title = heading
	heading.add_theme_color_override("font_color",Color.WHITE)
	top.add_child(heading)
	var close := Shared.button("閉じる",back,22,true)
	header_close = close
	close.custom_minimum_size = Vector2(120,76)
	top.add_child(close)
	scroll = TouchScroll.new()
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

# v323 preflight chrome only; application settings and other pages keep
# their existing header/footer and navigation.
func use_match_preflight(title: String,done: bool=false) -> void:
	header_title.text = title
	header_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	header_close.text = "×" if title=="対戦" else "‹"
	header_close.custom_minimum_size = Vector2(76,76)
	for style in ["normal","hover","pressed"]:
		header_close.add_theme_stylebox_override(style,Base.style(Color("#ffffff16"),Color("#ffffff33"),14,8))
	for color in ["font_color","font_hover_color","font_pressed_color"]:
		header_close.add_theme_color_override(color,Color.WHITE)
	header_close.add_theme_font_size_override("font_size",32)
	header_title.add_theme_font_size_override("font_size",32)
	header_title.add_theme_font_override("font",Shared.preflight_font(true))
	var header := header_row.get_parent() as PanelContainer
	header.custom_minimum_size.y = 98
	var header_style := Base.style(Color("#103e65"),Color("#4cbae5"),0,8)
	header_style.set_border_width_all(0)
	header_style.border_width_bottom = 3
	header.add_theme_stylebox_override("panel",header_style)
	shell.add_theme_constant_override("separation",0)
	header_row.move_child(header_close,0)
	var mark := TextureRect.new()
	mark.texture = Shared.preflight_icon("ball",Color("#d6e9f8"))
	mark.custom_minimum_size = Vector2(76,32)
	mark.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	mark.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	mark.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	mark.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	header_row.add_child(mark)
	back_button.visible = done
	back_button.custom_minimum_size.y = 76
	if done:
		back_button.text = "決定"
		Shared.primary(back_button)

func add_footer(title: String,action: Callable,emphasis: bool = false) -> Button:
	var b := Shared.button(title,action,26,true)
	b.custom_minimum_size.y = 76
	b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	if emphasis:
		b.size_flags_stretch_ratio = 1.7
		Shared.primary(b)
	footer.add_child(b)
	return b
