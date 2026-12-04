extends VBoxContainer
## On-demand screenshot of the actual native venue, not a running second game.
const Catalog = preload("res://visual/park_catalog.gd")
const Stadium = preload("res://visual/stadium.gd")
const Graphics = preload("res://visual/graphics_settings.gd")
const Chrome = preload("res://ui/menu_ui.gd")
static var previews: Dictionary = {}
var index: int
var picture: TextureRect
var message: Label
var preview_button: Button
var busy := false
var preview_ready := false
var using_source := false

func configure(park: int,data: Dictionary) -> void:
	index = park
	using_source = Catalog.available(index)
	picture = Chrome.park_preview(data)
	picture.custom_minimum_size.y = 280
	add_child(picture)
	message = Chrome.line("球場形状の参考図（3D画像ではありません）" if not data.is_empty() else "球場イメージ（共通図）",19)
	add_child(message)
	preview_button = Chrome.button("3Dプレビューを表示",request_preview,23,true)
	add_child(preview_button)
	if not using_source and index>2:
		preview_button.disabled = true
		message.text += "\n球場の3D素材が未生成です。"
	elif DisplayServer.get_name()=="headless":
		preview_button.disabled = true
	elif previews.has(cache_key()):
		show_image(previews[cache_key()])

func cache_key() -> String:
	return "%d:%s" % [index,str(using_source)]

func show_image(texture: Texture2D) -> void:
	picture.texture = texture
	preview_ready = true
	message.text = "ゲーム内の球場モデル / デーゲーム・省電力画質" if using_source or index==0 else "開発用旧モデル / 実際の配布版とは異なります"
	preview_button.text = "3Dプレビュー表示済み"
	preview_button.disabled = true

func request_preview() -> void:
	if busy or preview_ready or DisplayServer.get_name()=="headless" or (index>2 and not using_source):
		return
	if previews.has(cache_key()):
		show_image(previews[cache_key()])
		return
	busy = true
	preview_button.disabled = true
	message.text = "球場モデルを読み込み中…"
	await get_tree().process_frame
	var view := SubViewport.new()
	view.size = Vector2i(640,360)
	view.own_world_3d = true
	view.render_target_update_mode = SubViewport.UPDATE_DISABLED
	add_child(view)
	var stadium := Stadium.new()
	view.add_child(stadium)
	var options := Graphics.read()
	options["park"] = index
	options["quality"] = 0
	options["lighting"] = 1
	options["weather"] = 0
	stadium.make(options)
	stadium.set_process(false)
	var camera := Camera3D.new()
	view.add_child(camera)
	camera.far = 500.0
	if Catalog.indoor(index):
		camera.position = Vector3(0,11,-19)
		camera.fov = 77.0
		camera.look_at(Vector3(0,5,65))
	else:
		camera.position = Vector3(0,115,-110)
		camera.fov = 53.0
		camera.look_at(Vector3(0,6,64))
	camera.current = true
	view.render_target_update_mode = SubViewport.UPDATE_ONCE
	await get_tree().process_frame
	await RenderingServer.frame_post_draw
	var image := view.get_texture().get_image()
	view.queue_free()
	busy = false
	if image==null or image.is_empty():
		message.text = "3D画像を取得できませんでした。参考図を表示します。"
		preview_button.disabled = false
		return
	var texture := ImageTexture.create_from_image(image)
	if previews.size()>=4:
		previews.erase(previews.keys()[0])
	previews[cache_key()] = texture
	show_image(texture)
