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
const CAT_HEREDOC_START =
  /^\$\(\s*cat\s+<<(-?)(?:(['"])([A-Za-z_][A-Za-z0-9_]*)\2|\\([A-Za-z_][A-Za-z0-9_]*))[ \t]*\r?\n/;
const REDIRECT_HEREDOC_START =
  /^<<(-?)(?:(['"])([A-Za-z_][A-Za-z0-9_]*)\2|\\([A-Za-z_][A-Za-z0-9_]*)|([A-Za-z_][A-Za-z0-9_]*))/;

function findHeredocEnd(str, bodyStart, tag, stripTabs) {
  let pos = bodyStart;
  while (pos <= str.length) {
    const nl = str.indexOf("\n", pos);
    const lineEnd = nl === -1 ? str.length : nl;
    const rawLine = str.slice(pos, lineEnd).replace(/\r$/, "");
    const candidate = stripTabs ? rawLine.replace(/^\t+/, "") : rawLine;
    if (candidate === tag) {
      return nl === -1 ? str.length : nl + 1;
    }
    if (nl === -1) break;
    pos = nl + 1;
  }
  return -1;
}

function matchLiteralCatHeredoc(str, start) {
  const m = CAT_HEREDOC_START.exec(str.slice(start));
  if (!m) return -1;
  const stripTabs = m[1] === "-";
  const tag = m[3] ?? m[4];
  const afterTag = findHeredocEnd(str, start + m[0].length, tag, stripTabs);
  if (afterTag === -1) return -1;
  const close = /^\s*\)/.exec(str.slice(afterTag));
  return close ? afterTag + close[0].length : -1;
}

function splitCommands(cmd) {
  const parts = [];
  let start = 0;
  let quote = null;
  const pendingHeredocs = [];

  for (let i = 0; i < cmd.length; i++) {
    const ch = cmd[i];

    if (quote === "'") {
      if (ch === "'") quote = null;
      continue;
    }

    if (quote === '"') {
      if (ch === "\\") {
        i++;
        continue;
      }
      if (ch === "$" && cmd[i + 1] === "(") {
        const end = matchLiteralCatHeredoc(cmd, i);
        if (end !== -1) {
          i = end - 1;
          continue;
        }
      }
      if (ch === '"') quote = null;
      continue;
    }

    if (ch === "\\") {
      i++;
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
      continue;
    }
    if (ch === "$" && cmd[i + 1] === "(") {
      const end = matchLiteralCatHeredoc(cmd, i);
      if (end !== -1) {
        i = end - 1;
        continue;
      }
    }
    if (ch === "<" && cmd[i + 1] === "<") {
      const m = REDIRECT_HEREDOC_START.exec(cmd.slice(i));
      if (m) {
        pendingHeredocs.push({
          stripTabs: m[1] === "-",
          tag: m[3] ?? m[4] ?? m[5],
        });
        i += m[0].length - 1;
        continue;
      }
    }

    if (ch === "\n") {
      if (pendingHeredocs.length > 0) {
        let pos = i + 1;
        for (const h of pendingHeredocs) {
          const end = findHeredocEnd(cmd, pos, h.tag, h.stripTabs);
          pos = end === -1 ? cmd.length : end;
        }
        pendingHeredocs.length = 0;
        const segment = cmd.slice(start, pos).trim();
        if (segment) parts.push(segment);
        start = pos;
        i = pos - 1;
        continue;
      }
      const segment = cmd.slice(start, i).trim();
      if (segment) parts.push(segment);
      start = i + 1;
      continue;
    }

    if (ch === "&" && (cmd[i - 1] === ">" || cmd[i - 1] === "<")) continue;

    if (ch === ";" || ch === "&" || ch === "|") {
      const segment = cmd.slice(start, i).trim();
      if (segment) parts.push(segment);
      if ((ch === "&" || ch === "|") && cmd[i + 1] === ch) i++;
      start = i + 1;
    }
  }

  const tail = cmd.slice(start).trim();
  if (tail) parts.push(tail);
  return parts.length > 0 ? parts : [cmd];
}

function isSafeMetadataCommand(part) {
  if (!METADATA_CMD.test(part)) return false;

  let quote = null;
  const pendingHeredocs = [];

  for (let i = 0; i < part.length; i++) {
    const ch = part[i];

    if (quote === "'") {
      if (ch === "'") quote = null;
      continue;
    }

    if (quote === '"') {
      if (ch === "\\") {
        i++;
        continue;
      }
      if (ch === "`") return false;
      if (ch === "$" && part[i + 1] === "(") {
        const end = matchLiteralCatHeredoc(part, i);
        if (end === -1) return false;
        i = end - 1;
        continue;
      }
      if (ch === '"') quote = null;
      continue;
    }

    if (ch === "\\") {
      i++;
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
      continue;
    }
    if (ch === "`") return false;
    if ((ch === "<" || ch === ">") && part[i + 1] === "(") return false;
    if (ch === "$" && part[i + 1] === "(") {
      const end = matchLiteralCatHeredoc(part, i);
      if (end === -1) return false;
      i = end - 1;
      continue;
    }
    if (ch === "<" && part[i + 1] === "<") {
      const m = REDIRECT_HEREDOC_START.exec(part.slice(i));
      if (m) {
        pendingHeredocs.push({
          stripTabs: m[1] === "-",
          tag: m[3] ?? m[4] ?? m[5],
          quoted: Boolean(m[3] || m[4]),
        });
        i += m[0].length - 1;
        continue;
      }
    }
    if (ch === "<" && part[i + 1] !== "<" && part[i + 1] !== "(") {
      const m = /^<\s*("([^"]*)"|'([^']*)'|(\S+))/.exec(part.slice(i));
      if (m) {
        const arg = m[2] ?? m[3] ?? m[4] ?? "";
        if (SENSITIVE_CMD.test(arg)) return false;
      }
    }
    if (ch === "\n" && pendingHeredocs.length > 0) {
      let pos = i + 1;
      for (const h of pendingHeredocs) {
        if (!h.quoted) return false;
        const end = findHeredocEnd(part, pos, h.tag, h.stripTabs);
        if (end === -1) return false;
        pos = end;
      }
      pendingHeredocs.length = 0;
      i = pos - 1;
      continue;
    }
    if (ch === "-" && (i === 0 || /\s/.test(part[i - 1]))) {
      const m = /^(?:-F|--file|--body-file)(?:=|\s+)("([^"]*)"|'([^']*)'|(\S+))/.exec(
        part.slice(i),
      );
      if (m) {
        const arg = m[2] ?? m[3] ?? m[4] ?? "";
        if (arg !== "-" && SENSITIVE_CMD.test(arg)) return false;
      }
    }
  }

  return quote === null && pendingHeredocs.length === 0;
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
      (part) => !isSafeMetadataCommand(part) && SENSITIVE_CMD.test(part),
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
