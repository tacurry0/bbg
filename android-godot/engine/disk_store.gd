extends RefCounted
## Recoverable JSON writes. Names are internal constants or validated hex IDs.
static func write(name: String,data: Dictionary) -> bool:
	var dir := DirAccess.open("user://")
	if dir==null:
		return false
	var tmp := name+".tmp"
	var backup := name+".bak"
	var file := FileAccess.open("user://"+tmp,FileAccess.WRITE)
	if file==null:
		return false
	file.store_string(JSON.stringify(data))
	file.flush()
	var error := file.get_error()
	file.close()
	if error!=OK:
		return false
	if dir.file_exists(name):
		if dir.file_exists(backup):
			dir.remove(backup)
		if dir.rename(name,backup)!=OK:
			return false
	if dir.rename(tmp,name)!=OK:
		if dir.file_exists(backup):
			dir.rename(backup,name)
		return false
	return true

static func candidates(name: String) -> Array[Dictionary]:
	var result: Array[Dictionary] = []
	for suffix in ["",".bak"]:
		var path: String = "user://"+name+suffix
		if FileAccess.file_exists(path):
			var raw: Variant = JSON.parse_string(FileAccess.get_file_as_string(path))
			if raw is Dictionary:
				result.append(raw)
	return result

static func exists(name: String) -> bool:
	return FileAccess.file_exists("user://"+name) or FileAccess.file_exists("user://"+name+".bak")
