const test = require("node:test"),
  assert = require("node:assert/strict"),
  { spawnSync } = require("node:child_process");
const { analyze, compare, csv, pairs } = require("../balance"),
  demo = require("../examples/lab.json");
const skill = {
  ...demo.skills[0],
  name: "A",
  damage: 100,
  delayMs: 0,
  lockMs: 100,
  cooldownMs: 1000,
  critPct: 0,
  mana: 0,
  growthPct: 10,
};
const sc = {
  name: "Test",
  durationMs: 3000,
  targets: 1,
  mana: 100,
  regen: 0,
  reductionPct: 0,
};
const input = (a = {}, s = {}) => ({
  ...demo,
  skills: [{ ...skill, ...a }],
  scenarios: [{ ...sc, ...s }],
  rotations: [],
});
const solo = (a, s) => analyze(input(a, s), "A").scenarios[0].rows[0];
const run = (args, input) =>
  spawnSync(process.execPath, ["cli.js", ...args], { input, encoding: "utf8" });
test("cooldown, end exclusive", () =>
  assert.deepEqual(
    solo().events.map((e) => e.ms),
    [0, 1000, 2000],
  ));
test("action lock overrides cooldown", () =>
  assert.equal(solo({ lockMs: 1200, cooldownMs: 0 }).casts, 3));
test("delayed multi-hit clipping", () =>
  assert.equal(solo({ hits: 5, intervalMs: 250, delayMs: 500 }).hits, 12));
test("instant hits, target cap and armor", () =>
  assert.equal(
    solo(
      { hits: 2, intervalMs: 0, targets: 4 },
      { targets: 3, reductionPct: 50 },
    ).damage,
    900,
  ));
test("critical expectation and standard deviation", () => {
  const r = solo({ critPct: 50 }, { durationMs: 1000 });
  assert.equal(r.dps, 150);
  assert.equal(r.dpsSD, 50);
});
test("passive mana wait", () => {
  const r = solo({ mana: 100 }, { regen: 50 });
  assert.equal(r.casts, 2);
  assert.equal(r.manaWaitMs, 1000);
  assert.equal(r.damagePerMana, 1);
});
test("insufficient capacity and no divide by zero", () => {
  const r = solo({ mana: 101 }, { regen: 1e5 });
  assert.equal(r.casts, 0);
  assert.equal(r.damagePerMana, null);
  assert.ok(r.flags.includes("NO_CAST"));
});
test("truncated burst", () =>
  assert.equal(solo({}, { durationMs: 4500 }).first3s, 300));
test("late damage", () =>
  assert.ok(solo({ delayMs: 3000 }).flags.includes("NO_HIT")));
test("rank scaling and comparison", () => {
  const lab = input();
  const row = compare(lab, { ...lab, rank: 3 })[0].rows[0];
  assert.equal(row.after, 120);
  assert.throws(() => compare(lab, input({}, { targets: 2 })));
});
test("priority, buff expiration and snapshot", () => {
  const lab = input({ ampPct: 50, ampMs: 200 }, { durationMs: 1000 });
  lab.skills.push({ ...skill, name: "B", cooldownMs: 100, delayMs: 150 });
  lab.rotations.push({ name: "AB", priority: ["A", "B"] });
  const r = analyze(lab, "AB").scenarios[0].rows.find((r) => r.name === "AB");
  assert.deepEqual(
    r.events.slice(0, 3).map((e) => e.bonusPct),
    [0, 50, 0],
  );
  assert.equal(r.events[1].damage, 150);
  assert.deepEqual(pairs(lab, "Test")[0].priority, ["A", "B"]);
});
test("invalid and duplicate input", () => {
  for (const patch of [
    { mana: -1 },
    { hits: 0 },
    { lockMs: 0 },
    { name: "" },
    { damge: 1 },
    { critPct: 101 },
  ])
    assert.throws(() => solo(patch));
  assert.throws(() => analyze({ ...demo, skills: [skill, skill] }));
  assert.throws(() => analyze({ ...demo, skills: [skill] }));
});
test("CSV escapes formulas and quotes", () =>
  assert.ok(csv(analyze(input({ name: '=A"B' }))).includes("'=A" + '""B')));
test("CLI, strict mode, invalid option", () => {
  assert.equal(run(["run", "examples/lab.json"]).status, 0);
  assert.equal(run(["run", "examples/lab.json", "--strict"]).status, 1);
  assert.equal(run(["run", "examples/lab.json", "--rank", "0"]).status, 2);
  assert.equal(
    JSON.parse(run(["pairs", "examples/lab.json", "Boss"]).stdout).length,
    10,
  );
});
test("MCP initialization and tools", () => {
  const req = [
    { method: "initialize", params: { protocolVersion: "2025-06-18" } },
    { method: "tools/list" },
    ...[input(), {}].map((lab) => ({
      method: "tools/call",
      params: { name: "simulate_balance", arguments: { lab } },
    })),
  ];
  const results = run(
    ["mcp"],
    req
      .map((q, id) => JSON.stringify({ jsonrpc: "2.0", id, ...q }))
      .join("\n") + "\n",
  )
    .stdout.trim()
    .split("\n")
    .map((s) => JSON.parse(s).result);
  assert.equal(results[0].protocolVersion, "2025-06-18");
  assert.equal(results[1].tools[0].name, "simulate_balance");
  assert.equal(
    JSON.parse(results[2].content[0].text).scenarios[0].rows[0].damage,
    300,
  );
  assert.equal(results[3].isError, true);
});
test("500 skills and deterministic report", () => {
  const lab = input();
  lab.skills = Array.from({ length: 500 }, (_, i) => ({
    ...skill,
    name: "s" + i,
  }));
  assert.equal(analyze(lab).scenarios[0].rows.length, 500);
  assert.deepEqual(analyze(demo), analyze(demo));
});
test("cross-check independent millisecond loop on 100 parameter sets", () => {
  for (let i = 0; i < 100; i++) {
    const a = { mana: i % 41, lockMs: 50 + i, cooldownMs: i * 7 },
      s = { regen: i % 23 };
    let balance = 100000,
      next = 0,
      times = [];
    for (let ms = 0; ms < 3000; ms++) {
      if (ms) balance = Math.min(100000, balance + s.regen);
      if (ms >= next && balance >= a.mana * 1000) {
        times.push(ms);
        balance -= a.mana * 1000;
        next = ms + Math.max(a.lockMs, a.cooldownMs);
      }
    }
    assert.deepEqual(
      solo(a, s).events.map((e) => e.ms),
      times,
    );
  }
});
