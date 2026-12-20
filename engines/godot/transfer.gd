@tool
extends EditorScript

# Select the direction explicitly. Use a fresh destination for each export.
const IMPORT := true
const JSON_PATH := "res://lab.json"
const RESOURCE_PATH := "res://balance.tres"
const OUTPUT_PATH := "res://lab-edited.json"

func _run() -> void:
	var status: Error
	if IMPORT:
		if FileAccess.file_exists(RESOURCE_PATH):
			push_error("Choose a new resource path first")
			return
		var lab := SkillBalanceLab.new()
		status = lab.load_lab(JSON_PATH)
		if status == OK:
			status = ResourceSaver.save(lab, RESOURCE_PATH)
	else:
		var lab := load(RESOURCE_PATH) as SkillBalanceLab
		if not lab:
			push_error("Select a SkillBalanceLab resource")
			return
		status = lab.export_lab(OUTPUT_PATH)
	print("SkillBalance transfer: ", error_string(status))
