extends ColorRect
const Style = preload("res://ui/broadcast_style.gd")
const ThemeStyle = preload("res://ui/visual_theme.gd")
const Rosters = preload("res://engine/rosters.gd")
const Sim = preload("res://engine/ball_sim.gd")
var body: VBoxContainer
var close_button: Button
signal closed

func _ready() -> void:
	color = Color(0.015,0.04,0.09,0.77)
	mouse_filter = Control.MOUSE_FILTER_STOP
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var panel := PanelContainer.new()
	panel.add_theme_stylebox_override("panel",Style.box(Color("#071f3dfb"),Style.LIGHT,20,16))
	Style.place(panel,self,Vector2(0.5,0.5),Rect2(-326,-372,652,744))
	var shell := VBoxContainer.new()
	panel.add_child(shell)
	var scroll := ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	shell.add_child(scroll)
	body = VBoxContainer.new()
	body.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	body.add_theme_constant_override("separation",12)
	scroll.add_child(body)
	close_button = Button.new()
	close_button.text = "試合に戻る"
	close_button.custom_minimum_size.y = 64
	Style.button(close_button,true)
	shell.add_child(close_button)
	close_button.pressed.connect(func(): hide(); closed.emit())
	hide()

func line(value: String, px: int, tint: Color = Color.WHITE) -> Label:
	var label := Label.new()
	label.text = value
	label.add_theme_font_override("font",Style.font())
	label.add_theme_font_size_override("font_size",px)
	label.add_theme_color_override("font_color",tint)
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
