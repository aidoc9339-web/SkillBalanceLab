"use strict";
function validate(lab) {
  const ok = (v, p) => {
    if (!v) throw Error("Invalid " + p);
  };
  function fields(obj, p, spec) {
    ok(obj && typeof obj === "object" && !Array.isArray(obj), p);
    for (const k of Object.keys(obj))
      ok(Object.hasOwn(spec, k), p + "." + k + " (unknown)");
    for (const [k, rule] of Object.entries(spec)) {
      const v = obj[k],
        key = p + "." + k;
      if (rule === "name")
        ok(
          typeof v === "string" &&
            v.trim() === v &&
            v.length > 0 &&
            v.length <= 80 &&
            !/[\x00-\x1f]/.test(v),
          key,
        );
      else if (typeof rule === "number")
        ok(
          Array.isArray(v) &&
            v.length <= rule &&
            (k === "rotations" || v.length > 0),
          key,
        );
      else {
        const [min, max, int] = rule;
        ok(
          Number.isFinite(v) &&
            v >= min &&
            v <= max &&
            (!int || Number.isInteger(v)),
          key + " [" + min + "," + max + "]",
        );
      }
    }
  }
  fields(lab, "lab", {
    version: [1, 1],
    rank: [1, 100, true],
    thresholdPct: [0, 100],
    skills: 500,
    scenarios: 20,
    rotations: 50,
  });
  const amount = [0, 1e9],
    time = [0, 600000, true],
    targets = [1, 1000, true],
    pct = [0, 100];
  const names = new Set();
  for (const key of ["skills", "rotations", "scenarios"]) {
    const seen = key === "scenarios" ? new Set() : names;
    lab[key].forEach((o, i) => {
      const p = key + "[" + i + "]";
      fields(
        o,
        p,
        key === "skills"
          ? {
              name: "name",
              damage: amount,
              cooldownMs: time,
              lockMs: [50, 600000, true],
              mana: amount,
              targets,
              hits: [1, 1000, true],
              intervalMs: time,
              delayMs: time,
              critPct: pct,
              critMult: [1, 100],
              growthPct: [0, 1000],
              ampPct: [0, 1000],
              ampMs: time,
            }
          : key === "scenarios"
            ? {
                name: "name",
                durationMs: [1, 600000, true],
                targets,
                mana: amount,
                regen: amount,
                reductionPct: pct,
              }
            : { name: "name", priority: 32 },
      );
      ok(!seen.has(o.name), p + ".name (duplicate)");
      seen.add(o.name);
      if (key === "rotations")
        ok(
          new Set(o.priority).size === o.priority.length &&
            o.priority.every((n) => lab.skills.some((s) => s.name === n)),
          p + ".priority",
        );
    });
  }
  return lab;
}
function fight(skills, scene, rank, trace = false) {
  const ready = skills.map(() => 0),
    casts = skills.map(() => 0),
    events = [];
  let now = 0,
    last = 0,
    mana = scene.mana,
    spent = 0,
    wait = 0,
    damage = 0,
    base = 0,
    burst = 0,
    variance = 0,
    hits = 0;
  let amps = [];
  while (now < scene.durationMs) {
    mana = Math.min(scene.mana, mana + ((now - last) * scene.regen) / 1000);
    last = now;
    const index = skills.findIndex(
      (s, i) =>
        ready[i] <= now && s.mana <= mana + 1e-9 && s.mana <= scene.mana,
    );
    if (index < 0) {
      const next = Math.min(
        scene.durationMs,
        ...skills.map((s, i) =>
          s.mana > scene.mana
            ? Infinity
            : Math.max(
                ready[i],
                s.mana <= mana
                  ? now
                  : scene.regen
                    ? now +
                      Math.max(
                        1,
                        Math.ceil(
                          ((s.mana - mana) * 1000) / scene.regen - 1e-9,
                        ),
                      )
                    : Infinity,
              ),
        ),
      );
      wait += Math.max(0, next - Math.max(now, Math.min(...ready)));
      now = next;
      continue;
    }
    const s = skills[index];
    mana = Math.max(0, mana - s.mana);
    spent += s.mana;
    casts[index]++;
    ready[index] = now + s.cooldownMs;
    amps = amps.filter((a) => a.until > now);
    const bonus = Math.max(0, ...amps.map((a) => a.pct));
    const first = now + s.delayMs;
    function ticks(end) {
      return first >= end
        ? 0
        : s.intervalMs === 0
          ? s.hits
          : Math.min(s.hits, Math.ceil((end - first) / s.intervalMs));
    }
    const count = Math.min(scene.targets, s.targets),
      n = ticks(scene.durationMs) * count;
    const raw =
      s.damage *
      (1 + ((rank - 1) * s.growthPct) / 100) *
      (1 - scene.reductionPct / 100);
    const p = s.critPct / 100,
      expected = raw * (1 + p * (s.critMult - 1)),
      factor = 1 + bonus / 100;
    base += expected * n;
    damage += expected * n * factor;
    hits += n;
    variance += n * p * (1 - p) * (raw * factor * (s.critMult - 1)) ** 2;
    burst +=
      expected * factor * count * ticks(Math.min(3000, scene.durationMs));
    if (trace)
      events.push({
        ms: now,
        skill: s.name,
        manaAfter: mana,
        bonusPct: bonus,
        hits: n,
        damage: expected * n * factor,
      });
    if (s.ampPct && s.ampMs) {
      amps = amps.filter((a) => a.index !== index);
      amps.push({ index, pct: s.ampPct, until: now + s.ampMs });
    }
    now += s.lockMs;
  }
  const seconds = scene.durationMs / 1000;
  return {
    dps: damage / seconds,
    damage,
    first3s: burst,
    dpsSD: Math.sqrt(variance) / seconds,
    casts: casts.reduce((a, b) => a + b, 0),
    hits,
    manaSpent: spent,
    damagePerMana: spent ? damage / spent : null,
    manaWaitMs: wait,
    ampGainPct: base ? (damage / base - 1) * 100 : 0,
    breakdown: skills.map((s, i) => ({ name: s.name, casts: casts[i] })),
    ...(trace ? { events } : {}),
  };
}
function analyze(lab, traceName) {
  validate(lab);
  if (
    traceName !== undefined &&
    ![...lab.skills, ...lab.rotations].some((s) => s.name === traceName)
  )
    throw Error("Unknown trace name");
  const groups = [
    ...lab.skills.map((s) => ({ name: s.name, skills: [s], type: "solo" })),
    ...lab.rotations.map((r) => ({
      name: r.name,
      skills: r.priority.map((n) => lab.skills.find((s) => s.name === n)),
      type: "rotation",
    })),
  ];
  const scenarios = lab.scenarios.map((scene) => {
    const rows = groups.map((g) => ({
      name: g.name,
      type: g.type,
      ...fight(g.skills, scene, lab.rank, traceName === g.name),
    }));
    const solo = rows
      .filter((r) => r.type === "solo")
      .sort((a, b) => a.dps - b.dps);
    const median =
      (solo[Math.floor((solo.length - 1) / 2)].dps +
        solo[Math.floor(solo.length / 2)].dps) /
      2;
    for (const row of rows) {
      row.deltaPct = median ? (row.dps / median - 1) * 100 : null;
      row.flags = [];
      if (!row.casts) row.flags.push("NO_CAST");
      else if (!row.hits) row.flags.push("NO_HIT");
      if (
        row.type === "solo" &&
        solo.length >= 3 &&
        median > 0 &&
        Math.abs(row.deltaPct) > lab.thresholdPct + 1e-9
      )
        row.flags.push(row.deltaPct > 0 ? "HIGH" : "LOW");
      if (row.ampGainPct > lab.thresholdPct + 1e-9) row.flags.push("AMP");
      if (row.manaWaitMs >= scene.durationMs * 0.25) row.flags.push("MANA");
    }
    return {
      name: scene.name,
      median,
      rows: rows.sort((a, b) => b.dps - a.dps),
    };
  });
  return {
    version: 1,
    rank: lab.rank,
    thresholdPct: lab.thresholdPct,
    scenarios,
  };
}
function compare(before, after) {
  const first = analyze(before),
    last = analyze(after);
  if (
    before.scenarios.length !== after.scenarios.length ||
    before.scenarios.some(
      (s) =>
        !after.scenarios.some((t) =>
          Object.keys(s).every((k) => s[k] === t[k]),
        ),
    )
  )
    throw Error("Scenario conditions differ");
  return last.scenarios.map((s) => {
    const old = first.scenarios.find((t) => t.name === s.name);
    return {
      name: s.name,
      rows: [...new Set([...s.rows, ...old.rows].map((r) => r.name))].map(
        (name) => {
          const a = old.rows.find((r) => r.name === name),
            b = s.rows.find((r) => r.name === name);
          return {
            name,
            before: a?.dps ?? null,
            after: b?.dps ?? null,
            changePct: a?.dps && b ? (b.dps / a.dps - 1) * 100 : null,
          };
        },
      ),
    };
  });
}
function csv(report) {
  const keys = [
    "name",
    "type",
    "dps",
    "damage",
    "first3s",
    "dpsSD",
    "casts",
    "hits",
    "manaSpent",
    "damagePerMana",
    "manaWaitMs",
    "ampGainPct",
    "deltaPct",
    "flags",
  ];
  const quote = (v) =>
    '"' +
    String(v ?? "")
      .replace(/^([=+@-])/, (m) => (typeof v === "string" ? "'" + m : m))
      .replaceAll('"', '""') +
    '"';
  return [
    ["scenario", "rank", ...keys],
    ...report.scenarios.flatMap((s) =>
      s.rows.map((r) => [s.name, report.rank, ...keys.map((k) => r[k])]),
    ),
  ]
    .map((r) => r.map(quote).join(","))
    .join("\r\n");
}
if (typeof module !== "undefined")
  module.exports = { validate, analyze, compare, csv, pairs };
function pairs(lab, scenarioName, limit = 10) {
  validate(lab);
  const scene = lab.scenarios.find((s) => s.name === scenarioName);
  if (!scene) throw Error("Unknown scenario");
  if (lab.skills.length > 64)
    throw Error("Pair search: choose up to 64 skills");
  const solo = new Map(
    lab.skills.map((s) => [s.name, fight([s], scene, lab.rank).dps]),
  );
  const results = [];
  for (const a of lab.skills)
    for (const b of lab.skills) {
      if (a === b) continue;
      const f = fight([a, b], scene, lab.rank);
      const best = Math.max(solo.get(a.name), solo.get(b.name));
      if (f.breakdown.every((r) => r.casts))
        results.push({
          priority: [a.name, b.name],
          dps: f.dps,
          vsBestSoloPct: best ? (f.dps / best - 1) * 100 : null,
          ampGainPct: f.ampGainPct,
        });
    }
  return results.sort((a, b) => b.dps - a.dps).slice(0, limit);
}
