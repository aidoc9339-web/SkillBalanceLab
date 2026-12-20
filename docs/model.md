# Simulation model v1

Start with [the input example](../examples/lab.json). Every field is required. Unknown fields and duplicate names are rejected. Use version 1. A scenario is an independent fight, and each solo skill and rotation starts fresh. Compare files by stable names.

| Input | Units and interpretation |
|---|---|
| rank, growthPct | Rank 1–100. Each rank above 1 adds growthPct percent of base damage |
| thresholdPct | 0–100. Review band around the solo median and threshold for buff gain |
| durationMs, targets | 1–600000 ms and 1–1000 persistent targets |
| Scenario mana, regen | Initial and maximum mana, continuous regeneration per second |
| reductionPct | Uniform reduction after scaling, 0–100 |
| damage, mana | Base damage per hit per target and mana spent once at cast start |
| cooldownMs, lockMs | Both start on cast. Cooldown blocks the same skill. Lock blocks all casts for at least 50 ms |
| hits, targets | 1–1000 ticks per target and skill target cap |
| delayMs, intervalMs | First hit offset and gap between hits. Zero interval gives simultaneous hits |
| critPct, critMult | Independent chance per hit per target, total critical multiplier |
| ampPct, ampMs | Global outgoing damage buff applied after cast start for subsequent casts |
| priority | Unique skill names ordered highest first, up to 32 |

All times are whole milliseconds. Mana and damage are nonnegative. No cost refund occurs when a hit misses the end of the window. Casting is allowed at time zero. The next action uses the first ready, affordable entry at the earliest whole millisecond after the lock expires. Idle time with at least one ready but unaffordable ability and no castable ability counts toward manaWaitMs. The simulation does not save mana for future priority skills.

A cast snapshots the strongest buff active at its start. Recasting refreshes that source after the snapshot. Buffs expire at their end time. Hits from different casts coexist and never refresh other damage ticks. The engine counts arrivals in [0, durationMs), with first3s clipped to [0, 3000). A cast log row attributes all in-window hits to the originating cast.

For a noncritical hit D after scaling, mitigation and buffs, expected damage is D × (1 + p × (critMult − 1)), with p = critPct / 100. Independent variance per hit is p × (1 − p) × (D × (critMult − 1))². Sum variance across counted hits, take the square root and divide by battle seconds for dpsSD. Critical hits never alter cooldowns or mana. No random seed is needed.

Solo review uses the middle DPS or mean of the two middle values for at least three skills and a positive median. HIGH and LOW are relative flags only. AMP compares against identical casts without amplification. Pair search checks up to 64 skills, keeps pairs casting both skills and returns the ten highest DPS orders. vsBestSoloPct compares the pair with its stronger solo member. A positive value can come from filling idle time. It does not prove a buff interaction.

Limits per file are 500 skills, 50 rotations and 20 scenarios. Compare rank or skill changes at fixed encounter settings. No enemy HP, movement, evasions, resource procs, stacking multipliers, crowd control value or survival score are modeled. Treat sustain and burst separately. Verify game-specific mechanics before transferring any conclusion.
