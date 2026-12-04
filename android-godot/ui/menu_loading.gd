extends Control
const Chrome = preload("res://ui/menu_ui.gd")
var caption: Label
var progress_bar: ProgressBar
var back_button: Button

func build(title: String,back: Callable) -> void:
	theme = Chrome.preflight_theme()
	mouse_filter = Control.MOUSE_FILTER_STOP
	var background := ColorRect.new()
	background.color = Color("#0a2242")
	add_child(background)
	background.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var margin := MarginContainer.new()
	add_child(margin)
	margin.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	Chrome.safe_margins(margin)
	resized.connect(func(): Chrome.safe_margins(margin))
	var center := CenterContainer.new()
	margin.add_child(center)
	var column := VBoxContainer.new()
	column.custom_minimum_size.x = 430
	column.add_theme_constant_override("separation",20)
	center.add_child(column)
	var logo := TextureRect.new()
	logo.texture = preload("res://assets/nightball-logo.png")
	logo.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	logo.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	logo.custom_minimum_size.y = 140
	column.add_child(logo)
	var heading := Chrome.line(title+"を準備中",32)
	heading.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	heading.add_theme_color_override("font_color",Color.WHITE)
	column.add_child(heading)
	caption = Chrome.line("画面データを読み込んでいます",23)
	caption.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	caption.add_theme_color_override("font_color",Color.WHITE)
	column.add_child(caption)
	progress_bar = ProgressBar.new()
	progress_bar.max_value = 100
	progress_bar.custom_minimum_size.y = 34
	progress_bar.show_percentage = true
	column.add_child(progress_bar)
	back_button = Chrome.button("戻る",back,25,true)
	column.add_child(back_button)
	back_button.hide()

func set_progress(value: float) -> void:
	progress_bar.value = clampf(value,0,1)*100.0

func finish_resources() -> void:
	progress_bar.value = 100
	caption.text = "読み込み完了 / 画面を組み立てています"

func fail(message: String) -> void:
	caption.text = message
	progress_bar.hide()
	back_button.show()
