#!/usr/bin/env node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const WRITE_TOOLS = new Set([
  "write_file",
  "edit_file",
  "write_to_file",
  "replace_file_content",
  "multi_replace_file_content",
]);

const FILE_TOOLS = new Set([
  ...WRITE_TOOLS,
  "read_file",
  "view_file",
  "list_dir",
  "grep_search",
  "find_by_name",
]);

const PROTECTED_CONFIGS = new Set([
  "vitest.config.mts",
  "playwright.config.ts",
  "package.json",
  "package-lock.json",
  "tsconfig.json",
]);

const PATH_KEYS = [
  "Path",
  "path",
  "TargetFile",
  "AbsolutePath",
  "DirectoryPath",
  "SearchPath",
  "SearchDirectory",
];

const BLIND_CMD =
  /^(?:npm\s+run\s+test:blind(?::e2e)?|node\s+tools\/tdd\/test-blind\.mjs(?:\s+(?:unit|e2e))?)$/;
const METADATA_CMD = /^(?:git\s+(?:commit|push)\b|gh\s+pr\s+(?:create|edit|comment|view)\b)/i;
const SENSITIVE_CMD =
  /(?:\btests\/|\bnpm\s+(?:t|test)\b|\bnpm\s+run\s+test(?::watch|:e2e)\b|\bvitest\b|\bplaywright\b|tools\/tdd|\.gemini\/config)/i;

function splitCommands(cmd) {
  return cmd.match(/(?:[^&|;'"]|'[^']*'|"[^"]*")+/g)?.map((s) => s.trim()) ?? [cmd];
}

function isWithin(target, base) {
  const rel = path.relative(path.resolve(base), path.resolve(target));
  return rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));
}

function forceAsk(reason) {
  return { decision: "force_ask", reason };
}

/**
 * Evaluates a PreToolUse payload and returns `force_ask` whenever an agent accesses `tests/`,
 * modifies test configs/guard files, or runs raw test commands instead of `npm run test:blind`.
 */
export function evaluateGuard(payload, repoRoot, homeDir = os.homedir()) {
  if (!repoRoot || payload?.hookEventName !== "PreToolUse") return {};

  const roots = [payload.cwd, ...(payload.workspacePaths ?? [])].filter(Boolean);
  if (!roots.some((p) => isWithin(p, repoRoot))) return {};

  const tool = String(payload.toolCall?.name ?? "");
  const args = payload.toolCall?.args ?? {};
  const cwd = payload.cwd || repoRoot;
  const targets = PATH_KEYS.map((k) => args[k])
    .filter((v) => typeof v === "string" && v.trim())
    .map((v) => path.resolve(cwd, v.startsWith("~/") ? path.join(homeDir, v.slice(2)) : v.trim()));

  if (FILE_TOOLS.has(tool)) {
    const testsDir = path.join(repoRoot, "tests");
    for (const target of targets) {
      if (isWithin(target, testsDir)) {
        return forceAsk(
          "Test Guard: agent wants to access tests/. Allow for Test-Author, Deny for Implementer.",
        );
      }
      if (
        (tool === "grep_search" || tool === "find_by_name") &&
        path.resolve(target) === path.resolve(repoRoot)
      ) {
        return forceAsk(
          "Test Guard: repo-wide search includes tests/. Allow for Test-Author, or Deny and scope to src/.",
        );
      }
    }
  }

  if (WRITE_TOOLS.has(tool)) {
    const guardDir = path.join(repoRoot, "tools", "tdd");
    const geminiDir = path.join(homeDir, ".gemini", "config");
    for (const target of targets) {
      const rel = path.relative(repoRoot, target).split(path.sep).join("/");
      if (
        isWithin(target, guardDir) ||
        isWithin(target, geminiDir) ||
        (isWithin(target, repoRoot) && PROTECTED_CONFIGS.has(rel))
      ) {
        return forceAsk("Test Guard: modifying test config or guard files requires your approval.");
      }
    }
  }

  if (tool === "run_command") {
    const cmd = String(args.CommandLine ?? "").trim();
    if (BLIND_CMD.test(cmd)) return { decision: "allow" };
    const parts = splitCommands(cmd);
    const hitsSensitive = parts.some(
      (part) => !(METADATA_CMD.test(part) && !/\$\(|`/.test(part)) && SENSITIVE_CMD.test(part),
    );
    if (hitsSensitive) {
      return forceAsk(
        "Test Guard: Allow for Test-Author, Deny for Implementer (use `npm run test:blind`).",
      );
    }
  }

  return {};
}

function installHook() {
  const repoRoot = process.cwd();
  const homeDir = os.homedir();
  const configDir = path.join(homeDir, ".gemini", "config");
  const installedHook = path.join(configDir, "gym-tracker-test-guard.mjs");
  const hooksJsonPath = path.join(configDir, "hooks.json");

  fs.mkdirSync(configDir, { recursive: true });
  fs.copyFileSync(fileURLToPath(import.meta.url), installedHook);
  fs.chmodSync(installedHook, 0o755);

  const hooks = fs.existsSync(hooksJsonPath)
    ? JSON.parse(fs.readFileSync(hooksJsonPath, "utf8"))
    : {};
  delete hooks["gym-tdd-guard"];
  hooks["gym-tracker-test-guard"] = {
    PreToolUse: [
      {
        matcher: "*",
        hooks: [
          { type: "command", command: `node ${installedHook} --repo=${repoRoot}`, timeout: 10 },
        ],
      },
    ],
  };

  fs.writeFileSync(hooksJsonPath, `${JSON.stringify(hooks, null, 2)}\n`);
  fs.rmSync(path.join(homeDir, ".gym-tdd"), { recursive: true, force: true });
  process.stdout.write(`Installed Gym Tracker Test Guard -> ${hooksJsonPath}\n`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes("--install")) {
    installHook();
  } else {
    const repoArg = process.argv.find((a) => a.startsWith("--repo="));
    const repoRoot = repoArg ? repoArg.slice("--repo=".length) : "";
    try {
      const payload = JSON.parse(fs.readFileSync(0, "utf8"));
      process.stdout.write(`${JSON.stringify(evaluateGuard(payload, repoRoot))}\n`);
    } catch {
      process.stdout.write("{}\n");
    }
  }
}
