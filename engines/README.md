# Engine data exchange

설정 JSON을 사용하세요. 결과 보고서는 입력 파일이 아닙니다. 기존 프로젝트에 적용하기 전에 복사본으로 확인하고, 다시 내보낸 파일은 CLI에서 검사하세요. 엔진 스크립트는 데이터를 옮깁니다. 기존 전투 코드를 자동으로 바꾸지 않습니다.

Use the saved lab input, starting with [lab.json](../examples/lab.json). Validate before and after transfer with `node cli.js run lab.json`. Keep the source file. These adapters exchange parameters. Your combat code decides how to consume them.

### Unity 6

[SkillBalanceLab.cs](unity/SkillBalanceLab.cs)를 Assets 아래 일반 스크립트 폴더로 복사합니다. Tools → SkillBalance에서 가져오면 새 ScriptableObject가 생성됩니다. Inspector 수정 후 해당 에셋을 선택하고 내보내세요.

Place the file under Assets outside Editor. Choose **Tools → SkillBalance → Import JSON as new asset**. Edit the new asset and use **Export selected lab**. Access data.skills in scripts. The class also exposes Parse and ToJson.

### Godot 4.4+

[두 스크립트](godot/)와 lab.json을 프로젝트에 복사하고 transfer.gd의 경로를 확인합니다. 스크립트 편집기에서 실행하면 balance.tres가 생깁니다. 수정한 리소스를 저장하고 IMPORT를 false로 바꿔 다시 실행합니다.

Copy both scripts and lab.json to the project. Let the editor register SkillBalanceLab. Run transfer.gd via Script Editor → File → Run with IMPORT true to create res://balance.tres. Edit the resource’s data dictionary, save and set IMPORT false to export. Use a new destination each time.

### Unreal Engine 5.8

C++ 프로젝트 모듈에 [SkillBalanceRow.h](unreal/SkillBalanceRow.h)를 추가하고 에디터를 빌드합니다. 아래 명령으로 스킬 목록을 변환한 뒤 임포트할 때 SkillBalanceRow를 선택하세요. 이름은 SkillName에 저장합니다. 기존 실험 조건과 조합은 원본 lab.json에서 가져옵니다.

Add the header to your C++ module and rebuild the editor target. Convert the lab to a DataTable file using Python 3 from the repository root.

```sh
python engines/unreal/skillbalance.py table examples/lab.json rows.json
```

Import rows.json as a Data Table with the SkillBalanceRow struct. Keep the generated row IDs. Edit values, export the DataTable as JSON to edited-rows.json and merge it with the original conditions and rotations.

```sh
python engines/unreal/skillbalance.py merge examples/lab.json edited-rows.json edited-lab.json
node cli.js run edited-lab.json
```

Alternatively enable Python Editor Script Plugin and run the following in the editor after adding the adapter folder to the Python path. Replace asset and file paths. Use a new output path.

```python
import skillbalance
skillbalance.export_asset("/Game/Rows.Rows", "D:/lab.json", "D:/edited-lab.json")
```

SkillName stores the displayed name independently from Unreal's row key. Update rotation references if you rename a skill. The merge replaces only the skills array.
