extends VBoxContainer
const Edit = preload("res://engine/custom_edit_store.gd")
const Catalog = preload("res://engine/imported_roster_catalog.gd")
const UI = preload("res://ui/menu_ui.gd")
var base: Dictionary
var derived: Dictionary
var draft: Dictionary = {}
var status: Label
var library: OptionButton
var sources: OptionButton
var form: VBoxContainer
var code: TextEdit
var source_rows: Array[Dictionary] = []
var member: OptionButton
var members: Array[Dictionary] = []
var player_fields: VBoxContainer
var current_member := -1

func build(a: Dictionary,b: Dictionary) -> void:
	base = a
	derived = b
	add_child(UI.line("編集データは既存球団・試合記録と分離されます。",22))
	add_child(UI.line("現段階は編集・保存・共有用。試合での使用は未接続。",20))
	status = UI.line("",20)
	status.name = "EditStatus"
	add_child(status)
	library = OptionButton.new()
	library.name = "EditLibrary"
	add_child(library)
	library.item_selected.connect(load_selected)
	sources = OptionButton.new()
	sources.name = "EditSource"
	add_child(sources)
	for catalog in [base,derived]:
		for club in catalog.get("clubs",[]):
			source_rows.append(club)
			sources.add_item(str(club["meta"]["name"]))
	add_child(UI.button("選択球団から新規作成",new_team,22))
	add_child(UI.button("新規球場",new_park,22))
	form = VBoxContainer.new()
	form.name = "EditForm"
	add_child(form)
	add_child(UI.button("編集内容を保存",save_draft,24,true))
	add_child(UI.line("共有コード（Android NBEDIT1）",24))
	code = TextEdit.new()
	code.name = "EditShareCode"
	code.custom_minimum_size.y = 160
	code.wrap_mode = TextEdit.LINE_WRAPPING_BOUNDARY
	add_child(code)
	add_child(UI.button("共有コード生成・コピー",export_code,22))
	add_child(UI.button("クリップボードから貼り付け",paste_code,22))
	add_child(UI.button("共有コードを新規取り込み",import_code,22))
	refresh_library()

func refresh_library() -> void:
	library.clear()
	library.add_item("保存済みデータを選択")
	var data := Edit.load_library(base,derived)
	if data.is_empty():
		status.text = "保存データを読み込めません。上書きしません。"
		return
	for row in data["definitions"]:
		library.add_item(str(row["name"]))
	library.select(0)

func load_selected(index: int) -> void:
	var rows: Array = Edit.load_library(base,derived).get("definitions",[])
	if index>0 and index<=rows.size():
		draft = rows[index-1].duplicate(true)
		render_form()
		status.text = "保存済みデータを読み込みました"

func new_team() -> void:
	if sources.selected<0 or sources.selected>=source_rows.size():
		status.text = "元球団を選択してください"
		return
	var club: Dictionary = source_rows[sources.selected]
	draft = {"kind":"team","id":Edit.new_id("team"),"base_id":club["id"],"source_identity":Catalog.identity_key({"web_commit":base.get("web_commit",""),"clubs":[club]}),"name":"新規球団","short":"新球団","model":"normal","edits":{}}
	render_form()

func new_park() -> void:
	var spec := {"left":100,"leftGap":105,"leftCenter":110,"leftDeep":115,"center":120,"rightDeep":115,"rightCenter":110,"rightGap":105,"right":100,"wallHeight":2.8,"foulWidth":18,"trackWidth":3.5,"infieldSize":38,"bounce":1,"roll":1,"wallRebound":0.25}
	for key in Edit.OPTIONS:
		spec[key] = Edit.OPTIONS[key][0]
	draft = {"kind":"park","id":Edit.new_id("park"),"name":"新規球場","spec":spec}
	render_form()

func clear_children(parent: Control) -> void:
	for child in parent.get_children():
		parent.remove_child(child)
		child.queue_free()

func text_field(parent: Control,title: String,value: String,limit: int,callback: Callable) -> void:
	parent.add_child(UI.line(title,20))
	var input := LineEdit.new()
	input.name = "Edit_"+title
	input.text = value
	input.max_length = limit
	input.custom_minimum_size.y = 58
	input.text_changed.connect(callback)
	parent.add_child(input)

func numeric_field(parent: Control,title: String,value: float,low: float,high: float,step: float,callback: Callable) -> void:
	parent.add_child(UI.line(title,20))
	var spin := SpinBox.new()
	spin.name = "Edit_"+title
	spin.min_value = low
	spin.max_value = high
	spin.step = step
	spin.value = value
	spin.custom_minimum_size.y = 58
	spin.value_changed.connect(callback)
	parent.add_child(spin)

func option_field(parent: Control,title: String,values: Array,value: String,callback: Callable) -> void:
	parent.add_child(UI.line(title,20))
	var option := OptionButton.new()
	for item in values:
		option.add_item(str(item))
	option.select(maxi(0,values.find(value)))
	option.item_selected.connect(func(i: int): callback.call(values[i]))
	parent.add_child(option)

func render_form() -> void:
	clear_children(form)
	text_field(form,"名前",str(draft["name"]),24,func(v: String): draft["name"]=v)
	if draft["kind"]=="park":
		for key in Edit.LIMITS:
			var bounds: Array = Edit.LIMITS[key]
			numeric_field(form,str(key),float(draft["spec"][key]),bounds[0],bounds[1],0.01,func(v: float,k=key): draft["spec"][k]=v)
		for key in Edit.OPTIONS:
			option_field(form,str(key),Edit.OPTIONS[key],str(draft["spec"][key]),func(v: String,k=key): draft["spec"][k]=v)
		return
	text_field(form,"略称",str(draft["short"]),12,func(v: String): draft["short"]=v)
	option_field(form,"モデル",Edit.MODELS,str(draft["model"]),func(v: String): draft["model"]=v)
	member = OptionButton.new()
	member.name = "EditMember"
	form.add_child(member)
	members.clear()
	var club := Edit.source_club(base,derived,draft["base_id"])
	for role in ["b","p","rb","rp"]:
		for row in club["roles"].get(role,[]):
			members.append(row)
			member.add_item(str(row["raw"].get("name",""))+" / "+role)
	player_fields = VBoxContainer.new()
	form.add_child(player_fields)
	member.item_selected.connect(render_member)
	if not members.is_empty():
		render_member(0)

func render_member(index: int) -> void:
	if index<0 or index>=members.size():
		return
	current_member = index
	clear_children(player_fields)
	var row := members[index]
	var key: String = row["membership_key"]
	var view := Edit.edited_profile(row,draft)
	var profile: Dictionary = view["profile"]
	var evidence: Dictionary = view["source_evidence"]
	player_fields.add_child(UI.line("実測・出典（変更不可）",22))
	var observed := UI.line(JSON.stringify(evidence["source_stats"]) if not evidence["source_stats"].is_empty() else "実測成績なし",18)
	observed.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	player_fields.add_child(observed)
	var source := UI.line(str(evidence["source"]),18)
	source.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	player_fields.add_child(source)
	player_fields.add_child(UI.line("ゲーム能力（ユーザー編集値）",22))
	text_field(player_fields,"選手名",str(profile.get("name","")),24,func(v: String): set_delta(key,"name",v))
	for field in (Edit.ARM if row["role"] in ["p","rp"] else Edit.BAT):
		numeric_field(player_fields,str(field),float(profile.get(field,100 if field=="velocity" else 50)),100 if field=="velocity" else 1,165 if field=="velocity" else 99,1,func(v: float,k=field): set_delta(key,k,int(v)))

func set_delta(key: String,field: String,value: Variant) -> void:
	if not draft["edits"].has(key):
		draft["edits"][key] = {}
	draft["edits"][key][field] = value

func save_draft() -> void:
	if Edit.upsert(draft,base,derived,true):
		refresh_library()
		status.text = "編集専用データを保存しました"
	else:
		status.text = "保存できません。入力内容を確認してください"

func export_code() -> void:
	var encoded := Edit.encode(draft,base,derived)
	if encoded.is_empty():
		status.text = "共有コードを生成できません"
		return
	code.text = encoded
	DisplayServer.clipboard_set(encoded)
	status.text = "共有コードを生成しました"

func paste_code() -> void:
	code.text = DisplayServer.clipboard_get()

func import_code() -> void:
	var decoded := Edit.decode(code.text.strip_edges(),base,derived)
	if decoded.is_empty() or not Edit.upsert(decoded,base,derived):
		status.text = "無効なコード、または登録済みIDです"
		return
	draft = decoded
	refresh_library()
	render_form()
	status.text = "新規データを取り込みました"
