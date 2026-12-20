---
name: skillbalance
description: Simulate skill DPS, burst, crit variance, mana budgets, ranks and priority rotations for Unity, Godot or Unreal using SkillBalance Lab JSON. Use for combat tuning and comparisons, not visual hitbox QA.
---

Find cli.js beside this file after installation or two folders above in the source tree. Run with Node 20+ and quote absolute paths. Read examples/lab.json beside cli.js for required fields.

- Work on copies. Use measured or authored values and identify assumptions. Never pass a SkillJudge geometry report as combat data. Preserve role differences and verify the target count, mana pool, mitigation and timing window.
- Run `node "<cli.js>" run "<lab.json>"`. Add `--trace "name"` for casts or `--rank 5` for a temporary rank. Exit 2 indicates bad input. With --strict findings return 1.
- Run `node "<cli.js>" pairs "<lab.json>" "Boss"` with the actual scenario name for up to 64 skills. This checks both priority orders and lists the ten highest DPS pairs that cast both skills. Check whether the gain comes from more casts or amplification.
- For authorized tuning, change one variable in a separate candidate and use `node "<cli.js>" compare "<original.json>" "<candidate.json>"`. Check all scenarios, especially the weakest matchup. Report evidence before making edits to live game data.
- Mana starts full and regenerates continuously. Casts pay immediately and snapshot the strongest active amp. Critical hits are independent expectations. No deaths, movement or misses. Compare first3s, dpsSD, manaWaitMs and damagePerMana. HIGH and LOW compare solo DPS to the median with at least three skills. AMP measures gain over the same rotation with buffs disabled. Flags are review prompts. A simulation is not a playtest.
