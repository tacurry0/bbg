extends RefCounted
const DARK := Color("#101f32")
const ACCENT := Color("#b9ef83")
const PALE := Color("#e7eef7")

static func style(bg: Color, border: Color, radius: int = 18, padding: int = 12) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color = bg
	s.border_color = border
	s.set_border_width_all(2)
	s.set_corner_radius_all(radius)
	s.content_margin_left = padding
	s.content_margin_right = padding
	s.content_margin_top = padding
	s.content_margin_bottom = padding
	return s

static func make() -> Theme:
	var t := Theme.new()
	var font := SystemFont.new()
	font.font_names = PackedStringArray(["Noto Sans CJK JP", "Noto Sans JP", "sans-serif"])
	font.allow_system_fallback = true
	t.default_font = font
	t.default_font_size = 24
	t.set_color("font_color", "Label", PALE)
	for type in ["Button", "OptionButton", "CheckButton"]:
		t.set_color("font_color", type, PALE)
		t.set_color("font_hover_color", type, Color.WHITE)
		t.set_color("font_pressed_color", type, DARK)
		t.set_color("font_disabled_color", type, Color("#6c8597"))
		t.set_stylebox("normal", type, style(Color("#223e53"), Color("#506d83"), 15, 8))
		t.set_stylebox("hover", type, style(Color("#2d5268"), ACCENT, 15, 8))
		t.set_stylebox("pressed", type, style(ACCENT, ACCENT, 15, 8))
		t.set_stylebox("disabled", type, style(Color("#172d3b"), Color("#283e4a"), 15, 8))
	# Godot Color hex is RGBA, not ARGB.
	t.set_stylebox("panel", "PanelContainer", style(Color(0.055, 0.10, 0.17, 0.93), Color("#456379"), 18, 9))
	t.set_stylebox("panel", "PopupMenu", style(DARK, Color("#536f84"), 12))
	t.set_color("font_color", "PopupMenu", PALE)
	t.set_constant("separation", "VBoxContainer", 8)
	t.set_constant("separation", "HBoxContainer", 10)
	return t

static func primary(button: Button) -> void:
	button.add_theme_stylebox_override("normal", style(ACCENT, Color("#dcffbc"), 18))
	button.add_theme_stylebox_override("hover", style(Color("#d4ffac"), Color.WHITE, 18))
	button.add_theme_stylebox_override("pressed", style(Color("#83bb58"), ACCENT, 18))
	button.add_theme_color_override("font_color", DARK)
	button.add_theme_color_override("font_hover_color", DARK)

static func event_text(value: String) -> String:
	return str({
		"BALL":"ボール", "STRIKE":"ストライク", "FOUL":"ファウル", "OUT":"アウト",
		"SINGLE":"ヒット", "DOUBLE":"ツーベース", "TRIPLE":"スリーベース", "HR":"ホームラン",
		"ERROR":"エラー", "WALK":"フォアボール", "STRIKEOUT":"三振", "OVER FENCE":"ホームラン",
		"FAIR BALL":"フェア", "TAKE":"見送り", "MISS":"空振り", "PLAY BALL":"プレイボール",
		"SAC":"送りバント成功","FORCE_OUT":"封殺","FC_SAFE":"野選・セーフ","STEAL":"盗塁成功","CAUGHT_STEALING":"盗塁失敗",
		"DOUBLE_PLAY":"併殺","SF":"犠牲フライ","TAG_DOUBLE":"本塁タッチアウト・併殺",
		"PICKOFF_SAFE":"牽制・セーフ","PICKOFF_OUT":"牽制アウト","PICKOFF_ERROR":"牽制悪送球"
	}.get(value, value))
