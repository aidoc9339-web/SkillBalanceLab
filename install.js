"use strict";
const fs = require("node:fs"),
  path = require("node:path");
const root = process.argv[2];
if (!root) throw Error("node install.js <skills-parent-directory>");
const dest = path.resolve(root, "skillbalance");
fs.mkdirSync(path.dirname(dest), { recursive: true });
fs.mkdirSync(dest);
for (const file of [
  "SKILL.md",
  "agents",
  "cli.js",
  "balance.js",
  "examples",
  "LICENSE",
]) {
  const src = ["SKILL.md", "agents"].includes(file)
    ? path.join(__dirname, "skills/skillbalance", file)
    : path.join(__dirname, file);
  fs.cpSync(src, path.join(dest, file), {
    recursive: true,
    errorOnExist: true,
    force: false,
  });
}
console.log(dest);
