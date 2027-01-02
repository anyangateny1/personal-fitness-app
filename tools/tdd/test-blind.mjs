#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Strips assertion diffs, stack traces, and file paths from a Vitest JSON report.
 */
export function sanitiseVitestReport(report, exitCode = 0) {
  const failures = [];
  let passed = 0;
  let failed = 0;
  let skipped = 0;

  for (const file of report?.testResults ?? []) {
    const assertions = file.assertionResults ?? [];
    if (file.status === "failed" && assertions.length === 0) {
      failed += 1;
      failures.push({ suite: "unit", test: "Test module failed to load" });
    }
    for (const a of assertions) {
      if (a.status === "passed") passed += 1;
      else if (a.status === "failed") {
        failed += 1;
        failures.push({
          suite: a.ancestorTitles?.length ? a.ancestorTitles.join(" > ") : "unit",
          test: String(a.title ?? "Unnamed test"),
        });
      } else skipped += 1;
    }
  }

  const executed = passed + failed;
  const status = executed > 0 && failed === 0 && skipped === 0 && exitCode === 0 ? "GREEN" : "RED";
  return { suite: "unit", status, executed, passed, failed, skipped, failures };
}

function walkPlaywrightSuites(suites, ancestors = [], parentFile = "") {
  const out = [];
  for (const s of suites ?? []) {
    const file = s.file || parentFile;
    const next = s.title && s.title !== file ? [...ancestors, s.title] : ancestors;
    for (const spec of s.specs ?? []) {
      for (const t of spec.tests ?? []) {
        out.push({
          suite: next.join(" > ") || "e2e",
          test: String(spec.title ?? "Unnamed E2E test"),
          project: String(t.projectName ?? "default"),
          status: String(t.status ?? "unexpected"),
        });
      }
    }
    out.push(...walkPlaywrightSuites(s.suites, next, file));
  }
  return out;
}

/**
 * Strips DOM dumps and stack traces from a Playwright JSON report.
 */
export function sanitisePlaywrightReport(report, exitCode = 0) {
  const failures = [];
  let passed = 0;
  let failed = 0;
  let skipped = 0;

  for (const item of walkPlaywrightSuites(report?.suites)) {
    if (item.status === "expected" || item.status === "flaky") passed += 1;
    else if (item.status === "skipped") skipped += 1;
    else {
      failed += 1;
      failures.push({ suite: item.suite, test: item.test, project: item.project });
    }
  }

  if (report?.errors?.length) {
    failed += report.errors.length;
    failures.push({ suite: "e2e", test: "Playwright suite error", project: "runner" });
  }

  const executed = passed + failed;
  const status = executed > 0 && failed === 0 && skipped === 0 && exitCode === 0 ? "GREEN" : "RED";
  return { suite: "e2e", status, executed, passed, failed, skipped, failures };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const suite = process.argv[2] === "e2e" ? "e2e" : "unit";
  const reportPath = path.join(os.tmpdir(), `gym-blind-${suite}-${process.pid}.json`);
  fs.rmSync(reportPath, { force: true });

  const run =
    suite === "e2e"
      ? spawnSync("npx", ["playwright", "test", "--reporter=json"], {
          env: { ...process.env, PLAYWRIGHT_JSON_OUTPUT_NAME: reportPath },
          encoding: "utf8",
          maxBuffer: 20 * 1024 * 1024,
        })
      : spawnSync("npx", ["vitest", "run", "--reporter=json", `--outputFile=${reportPath}`], {
          encoding: "utf8",
          maxBuffer: 20 * 1024 * 1024,
        });

  if (!fs.existsSync(reportPath)) {
    process.stdout.write(
      `${JSON.stringify({ suite, status: "ERROR", error: "Test runner produced no report" })}\n`,
    );
    process.exit(1);
  }

  const report = JSON.parse(fs.readFileSync(reportPath, "utf8"));
  fs.rmSync(reportPath, { force: true });
  const summary =
    suite === "e2e"
      ? sanitisePlaywrightReport(report, run.status ?? 1)
      : sanitiseVitestReport(report, run.status ?? 1);

  process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`);
  process.exit(summary.status === "GREEN" ? 0 : 1);
}
