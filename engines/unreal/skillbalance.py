"""Convert lab skills to Unreal DataTable JSON and merge table rows into a lab."""
import json
import sys

KEYS = "name damage cooldownMs lockMs mana targets hits intervalMs delayMs critPct critMult growthPct ampPct ampMs".split()


def read(path):
    with open(path, encoding="utf-8-sig") as source:
        return json.load(source)


def write(path, data):
    with open(path, "x", encoding="utf-8") as dest:
        json.dump(data, dest, ensure_ascii=False, indent=2)


def rows_to_skills(rows):
    result = []
    for row in rows:
        values = {k.lower(): v for k, v in row.items()}
        values["name"] = values["skillname"]
        result.append({k: values[k.lower()] for k in KEYS})
    return result


def to_table(lab_path, output):
    skills = read(lab_path)["skills"]
    rows = []
    for skill in skills:
        row = {k[0].upper() + k[1:]: skill[k] for k in KEYS if k != "name"}
        row["Name"] = "S_" + skill["name"].encode("utf-8").hex()
        row["SkillName"] = skill["name"]
        rows.append(row)
    write(output, rows)


def merge(lab_path, rows, output):
    lab = read(lab_path)
    lab["skills"] = rows_to_skills(rows)
    write(output, lab)


def export_asset(asset_path, lab_path, output):
    import unreal
    table = unreal.load_asset(asset_path)
    if not isinstance(table, unreal.DataTable):
        raise ValueError("Expected a DataTable")
    merge(lab_path, json.loads(table.export_to_json_string()), output)


if __name__ == "__main__":
    if len(sys.argv) == 4 and sys.argv[1] == "table":
        to_table(*sys.argv[2:])
    elif len(sys.argv) == 5 and sys.argv[1] == "merge":
        merge(sys.argv[2], read(sys.argv[3]), sys.argv[4])
    else:
        raise SystemExit("table lab.json rows.json | merge lab.json rows.json new.json")
