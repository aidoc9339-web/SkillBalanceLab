@tool
extends Resource
class_name SkillBalanceLab

@export var data: Dictionary = {}

func load_lab(path: String) -> Error:
	var parsed = JSON.parse_string(FileAccess.get_file_as_string(path))
	if not parsed is Dictionary or parsed.get("version") != 1 or not parsed.get("skills") is Array or not parsed.get("scenarios") is Array or not parsed.get("rotations") is Array:
		return ERR_INVALID_DATA
	data = parsed
	return OK

func export_lab(path: String) -> Error:
	if FileAccess.file_exists(path):
		return ERR_ALREADY_EXISTS
	var file := FileAccess.open(path, FileAccess.WRITE)
	if file == null:
		return FileAccess.get_open_error()
	file.store_string(JSON.stringify(data, "  ", true, true))
	file.close()
	return OK
