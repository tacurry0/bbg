extends ColorRect
const Style = preload("res://ui/broadcast_style.gd")
const ThemeStyle = preload("res://ui/visual_theme.gd")
const Rosters = preload("res://engine/rosters.gd")
const Sim = preload("res://engine/ball_sim.gd")
const Chrome = preload("res://ui/menu_ui.gd")
var body: VBoxContainer
var close_button: Button
var header_title: Label
var footer_actions: HBoxContainer
var scroll: ScrollContainer
signal closed

func _ready() -> void:
	color = Color("#eef5fa")
	theme = Chrome.preflight_theme()
	mouse_filter = Control.MOUSE_FILTER_STOP
	z_index = 80
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var shell := VBoxContainer.new()
	add_child(shell)
	shell.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	shell.add_theme_constant_override("separation",8)
	var header := PanelContainer.new()
	header.add_theme_stylebox_override("panel",ThemeStyle.style(Color("#0b548e"),Color("#87c8ee"),0,16))
	shell.add_child(header)
	var top := HBoxContainer.new()
	header.add_child(top)
	header_title = Chrome.line("選手情報",30)
	header_title.add_theme_color_override("font_color",Color.WHITE)
	header_title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	top.add_child(header_title)
	var top_close := Chrome.button("閉じる",dismiss,23,true)
	top_close.custom_minimum_size.x = 112
	top.add_child(top_close)
	scroll = ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	shell.add_child(scroll)
	var margin := MarginContainer.new()
	margin.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	for edge in ["left","top","right","bottom"]:
		margin.add_theme_constant_override("margin_"+edge,16)
	scroll.add_child(margin)
	body = VBoxContainer.new()
	body.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	body.add_theme_constant_override("separation",12)
	margin.add_child(body)
	var dock := PanelContainer.new()
	dock.add_theme_stylebox_override("panel",ThemeStyle.style(Color.WHITE,Color("#d3e1ec"),0,12))
	shell.add_child(dock)
	footer_actions = HBoxContainer.new()
	dock.add_child(footer_actions)
	close_button = Chrome.button("試合に戻る",dismiss,26,true)
	close_button.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	close_button.custom_minimum_size.y = 88
	footer_actions.add_child(close_button)
	hide()

func close_open_selector() -> bool:
	for node in body.find_children("*","OptionButton",true,false):
		var selector := node as OptionButton
		if selector.get_popup().visible:
			selector.get_popup().hide()
			return true
	return false

func dismiss() -> void:
	if close_open_selector():
		return
	hide()
	closed.emit()

func reset_scroll() -> void:
	scroll.set_deferred("scroll_vertical",0)

func add_section(title: String) -> VBoxContainer:
	var panel := PanelContainer.new()
	body.add_child(panel)
	var column := VBoxContainer.new()
	column.add_theme_constant_override("separation",6)
	panel.add_child(column)
	if not title.is_empty():
		column.add_child(line(title,25,Style.LIGHT))
	return column

func line(value: String, px: int, tint: Color = Color.WHITE) -> Label:
	var label := Label.new()
	label.text = value
	label.add_theme_font_override("font",Style.font())
	label.add_theme_font_size_override("font_size",px)
	# The original detail API uses broadcast tints; translate them to
	# the light preflight palette, not white-on-white.
	var ink := Color("#163d5a") if tint==Color.WHITE else (Color("#1568a0") if tint==Style.YELLOW or tint==Style.LIGHT else tint)
	label.add_theme_color_override("font_color",ink)
	label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	return label

func add_rating(title: String, value: int, estimated: bool) -> void:
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation",12)
	body.add_child(row)
	var name_label := line(title+(" ※" if estimated else ""),23)
	name_label.custom_minimum_size.x = 160
	row.add_child(name_label)
	var bar := ProgressBar.new()
	bar.max_value = 100
	bar.value = clampi(value,0,100)
	bar.show_percentage = false
	bar.custom_minimum_size = Vector2(160,25)
	bar.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	bar.add_theme_stylebox_override("background",ThemeStyle.style(Color("#102c46"),Color("#35607c"),8,0))
	bar.add_theme_stylebox_override("fill",ThemeStyle.style(Color("#43afe6"),Color("#a3e8ff"),8,0))
	row.add_child(bar)
	var grade := line("%s %d" % [Rosters.grade(value),value],27,Style.YELLOW)
	grade.custom_minimum_size.x = 92
	row.add_child(grade)

func present(profile: Dictionary, pitching: bool, roster_mode: bool, fatigue: float, game_stats: String = "") -> void:
	header_title.text = "投手能力" if pitching else "打者能力"
	reset_scroll()
	for child in body.get_children():
		body.remove_child(child)
		child.queue_free()
	body.add_child(line("PLAYER PROFILE  /  "+("投手" if pitching else "打者"),24,Style.LIGHT))
	body.add_child(line("#%d  %s" % [int(profile.get("no",0)),str(profile.get("name",""))],36))
	var hand := "左" if profile.get("hand","R")=="L" else "右"
	body.add_child(line("%s%s   /   %s" % [hand,"投" if pitching else "打",str(profile.get("trait","標準"))],25,Style.LIGHT))
	if profile.has("season_modifier"):
		body.add_child(line("ペナント能力補正  %+d" % int(profile["season_modifier"]),22,Style.YELLOW))
	if not game_stats.is_empty():
		body.add_child(line(game_stats,23,Style.YELLOW))
	var estimates: Array = profile.get("estimates",[])
	var entries: Array = [["制球","control"],["スタミナ","stamina"],["変化量","movement"]] if pitching else [["ミート","contact"],["パワー","power"],["走力","run"],["守備","field"],["肩力","arm"]]
	for entry in entries:
		add_rating(str(entry[0]),int(profile.get(entry[1],65)),entry[1] in estimates)
	if pitching:
		body.add_child(line("残り体力  %d%%" % roundi((1.0-clampf(fatigue,0,1))*100),24,Style.YELLOW))
		body.add_child(line("球種・基準球速",24,Style.LIGHT))
		for kind in Rosters.pitches(profile):
			var spec := Rosters.pitch_spec(profile,kind)
			var names := {"FAST":"ストレート","SLIDER":"スライダー","FORK":"フォーク","CURVE":"カーブ","CHANGE":"チェンジ","CUTTER":"カット"}
			body.add_child(line("%s   %.0f km/h" % [names.get(kind,kind),float(spec.get("speed",Sim.PITCHES[kind]["kmh"]))],22))
	else:
		body.add_child(line("守備適性  "+", ".join(PackedStringArray(profile.get("positions",[str(profile.get("pos","DH"))]))),22,Style.LIGHT))
	body.add_child(line("ゲーム内能力値。※は推定項目。2026-11-05取得の固定データで、現在の実力・登録状況ではありません。" if roster_mode else "標準選手のゲーム内基準能力値です。",18,Style.LIGHT))
	show()
