#!/usr/bin/env node
"use strict";
const { analyze, compare, csv, pairs } = require("./balance"),
  fs = require("node:fs"),
  example = require("./examples/lab.json");
function read(p) {
  return JSON.parse(
    fs.readFileSync(p === "-" ? 0 : p, "utf8").replace(/^\uFEFF/, ""),
  );
}
function server() {
  const send = (obj) => console.log(JSON.stringify({ jsonrpc: "2.0", ...obj }));
  require("node:readline")
    .createInterface({ input: process.stdin })
    .on("line", (line) => {
      let msg;
      try {
        msg = JSON.parse(line);
      } catch {
        return send({
          id: null,
          error: { code: -32700, message: "Parse error" },
        });
      }
      const { id, method, params } = msg || {};
      if (id === undefined) return;
      const reply = (result) => send({ id, result });
      switch (method) {
        case "initialize":
          return reply({
            protocolVersion: [
              "2024-11-05",
              "2025-03-26",
              "2025-06-18",
              "2025-11-25",
            ].includes(params?.protocolVersion)
              ? params.protocolVersion
              : "2025-11-25",
            capabilities: { tools: {} },
            serverInfo: { name: "skillbalance", version: "1.0.0" },
          });
        case "ping":
          return reply({});
        case "tools/list":
          return reply({
            tools: [
              {
                name: "simulate_balance",
                description:
                  "Analyze expected DPS, burst, mana and rotation buffs. All fields required. Optional trace is a skill or rotation name. Input example " +
                  JSON.stringify({
                    lab: {
                      ...example,
                      scenarios: example.scenarios.slice(0, 1),
                      skills: example.skills.slice(0, 1),
                      rotations: [],
                    },
                  }),
                inputSchema: {
                  type: "object",
                  properties: {
                    lab: { type: "object" },
                    trace: { type: "string" },
                  },
                  required: ["lab"],
                },
                annotations: { readOnlyHint: true },
              },
            ],
          });
        case "tools/call":
          if (params?.name === "simulate_balance") {
            try {
              return reply({
                content: [
                  {
                    type: "text",
                    text: JSON.stringify(
                      analyze(params.arguments?.lab, params.arguments?.trace),
                    ),
                  },
                ],
              });
            } catch (e) {
              return reply({
                isError: true,
                content: [{ type: "text", text: e.message }],
              });
            }
          }
        default:
          return send({
            id,
            error: { code: -32601, message: "Unknown method or tool" },
          });
      }
    });
}
const [cmd, file, ...args] = process.argv.slice(2);
const print = (data) => console.log(JSON.stringify(data, null, 2));
try {
  if (cmd === "mcp") server();
  else if (cmd === "example") print(example);
  else if (cmd === "pairs" && file && args.length === 1)
    print(pairs(read(file), args[0]));
  else if (cmd === "compare" && file && args.length === 1)
    print(compare(read(file), read(args[0])));
  else if (cmd === "run" && file) {
    const lab = read(file);
    let trace,
      format = "json",
      strict = false;
    while (args.length) {
      const key = args.shift();
      if (key === "--rank") lab.rank = Number(args.shift());
      else if (key === "--trace" && args.length) trace = args.shift();
      else if (key === "--format" && ["csv", "json"].includes(args[0]))
        format = args.shift();
      else if (key === "--strict") strict = true;
      else throw Error("Invalid option " + key);
    }
    if (trace && format === "csv") throw Error("Traces require JSON");
    const report = analyze(lab, trace);
    if (format === "csv") console.log(csv(report));
    else print(report);
    if (
      strict &&
      report.scenarios.some((s) => s.rows.some((r) => r.flags.length))
    )
      process.exitCode = 1;
  } else {
    console.log(
      "skillbalance run lab.json [--trace name] [--rank N] [--format csv|json] [--strict] | pairs lab.json scenario | compare old.json new.json | example | mcp",
    );
    if (cmd && cmd !== "--help") process.exitCode = 2;
  }
} catch (e) {
  print({ error: e.message });
  process.exitCode = 2;
}
