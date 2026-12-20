# SkillBalance Lab

**보스전에서 가장 강한 조합이 마나가 부족한 장기전에서도 강할까요?**
Compare burst, sustained DPS, mana pressure and rotation order across encounters.

[Download ZIP](https://github.com/aidoc9339-web/SkillBalanceLab/releases/latest) · [Engine setup](engines/README.md) · [English](#english) · [AI agents](#agents) · [Model](docs/model.md) · [MIT](LICENSE)

![Offline combat lab showing skill DPS and a tuning panel](docs/preview.png)

## 바로 사용하기

ZIP을 풀고 **index.html**을 엽니다. 인터넷 연결, 가입, 별도 서버가 필요 없습니다. 예제 데이터는 가상의 6개 스킬과 2개 조합입니다.

1. **Boss → Wave → Endurance**를 차례로 누르세요. 예제에서 보스전은 Shatter가 366.54 DPS로 앞서고, 장기전은 Sustain이 280.48 DPS로 앞섭니다.
2. **현재값 고정**을 누르고 Ember Lance의 타격당 피해를 280에서 308로 바꿔 **변경 적용**을 누르세요. 단독 DPS는 10% 증가하고 이 스킬을 섞어 쓰는 조합은 다른 비율로 변합니다. 오른쪽 끝은 고정값과의 차이입니다.
3. **실험 조건**에서 강화 단계, 적 수, 피해 감소율, 전투 길이와 마나를 조절합니다. 전투 조건을 바꾸면 비교 기준이 해제됩니다. 강화 단계만 바꾸면 기준이 유지됩니다.
4. **2스킬 조합 탐색**으로 두 가지 시전 순서를 모두 조사합니다. 상위 결과를 고르면 해당 우선순위가 추가됩니다. 세 개 이상은 **전체 설정 · 조합 편집**에서 rotations의 priority에 이름을 순서대로 넣으세요.
5. **시전 기록**에서 타격 수와 남은 마나를 확인합니다. **설정 저장**은 다시 열 수 있는 파일입니다. 보고서 JSON은 분석 결과와 선택한 항목의 기록을 담습니다. CSV는 표 계산용입니다. 새로고침 전 설정을 저장하세요.

## 결과 해석

- HIGH와 LOW는 단일 스킬 중앙값 기준입니다. 역할이 다른 스킬은 같은 기준으로 하향하지 마세요. 제시한 타격당 피해는 해당 조건에서 중앙값에 맞춰 본 가정값입니다.
- MANA는 마나 부족으로 대기한 시간이 전투의 25% 이상일 때 표시합니다. AMP는 버프가 같은 순서의 무버프 피해보다 기준 비율을 초과해 증가한 경우입니다.
- NO_CAST는 시전하지 못한 경우, NO_HIT은 시전했지만 전투가 끝날 때까지 타격이 도착하지 않은 경우입니다. 마나 소비가 0이면 마나당 피해는 비워 둡니다.
- 한 번의 시전에서 소모하는 마나, 타격당 피해, 타격 횟수를 구분하세요. 시간은 밀리초입니다. 치명타 확률 15%는 15로, 두 배 피해는 2로 입력합니다.

[SkillJudge](https://github.com/aidoc9339-web/SkillJudge)는 피격 범위와 시각 효과를 검사합니다. 이 도구는 전투 수치를 별도로 입력받습니다. 두 JSON 형식은 서로 다릅니다.

## English

Unzip and open **index.html**. The offline dashboard includes English and Korean. Start with [lab.json](examples/lab.json), select an encounter and pin the baseline. Change a skill, apply, and compare the relative change across encounters. Select a rotation to edit its priority order. **Find pairs** tries both orders of each pair and can save a candidate. Use Edit JSON for extra scenarios, larger rotations and deletions.

Save lab to keep inputs. Report JSON includes the selected item’s cast log for each scenario. CSV contains summary rows. Results are deterministic expected values against continuously available targets. There is no movement, death, healing or live engine telemetry. Read the [model and limitations](docs/model.md) before changing design targets.

## CLI

Node.js 20+ with no runtime dependencies. Run from the extracted folder.

```sh
node cli.js run examples/lab.json
node cli.js run examples/lab.json --rank 5 --trace "Shatter"
node cli.js pairs examples/lab.json Boss
node cli.js run examples/lab.json --format csv
node cli.js compare examples/lab.json examples/lab.json
node --test
```

Use a second edited file as the final argument to compare. Scenario names and conditions must match. A dash as input reads JSON from stdin. Run returns exit 0 on valid results. Pass --strict to exit 1 on any flag. Input errors exit 2. The demo intentionally triggers flags.

## Agents

프로젝트의 스킬 폴더를 지정하면 사용 지침, 실행 파일과 예제가 함께 복사됩니다. 기존 폴더는 덮어쓰지 않습니다.

Install a self-contained copy in your project. The first path is for Codex and Antigravity, the second for Claude Code. Open a new session after installation.

```sh
node install.js "/path/to/project/.agents/skills"
node install.js "/path/to/project/.claude/skills"
```

> Use skillbalance to compare Boss and Endurance in lab.json. Find a pair for each and explain where mana limits damage. Leave the original unchanged.

Optional MCP over stdio exposes **simulate_balance** with arguments **lab** (input object) and optional **trace** (name). It takes data directly without opening user-specified files. Merge the entry into the client’s MCP settings, using an absolute path.

```json
{"mcpServers":{"skillbalance":{"command":"node","args":["/absolute/path/SkillBalanceLab/cli.js","mcp"]}}}
```

Codex config.toml equivalent

```toml
[mcp_servers.skillbalance]
command = "node"
args = ["/absolute/path/SkillBalanceLab/cli.js", "mcp"]
```
