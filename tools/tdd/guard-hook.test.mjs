import assert from "node:assert/strict";
import test from "node:test";
import { evaluateGuard } from "./guard-hook.mjs";
import { sanitisePlaywrightReport, sanitiseVitestReport } from "./test-blind.mjs";

const HOME = "/Users/tester";
const REPO = "/Users/tester/projects/personal-fitness-app";

test("ignores events from unrelated workspaces", () => {
  const res = evaluateGuard(
    {
      hookEventName: "PreToolUse",
      cwd: "/Users/tester/projects/other-app",
      workspacePaths: ["/Users/tester/projects/other-app"],
      toolCall: {
        name: "read_file",
        args: { Path: "/Users/tester/projects/other-app/tests/a.ts" },
      },
    },
    REPO,
    HOME,
  );
  assert.deepEqual(res, {});
});

test("returns force_ask when reading, editing, or searching tests/", () => {
  const calls = [
    { name: "read_file", args: { Path: `${REPO}/tests/unit/env.test.ts` } },
    { name: "edit_file", args: { Path: `${REPO}/tests/unit/env.test.ts` } },
    { name: "write_file", args: { Path: `${REPO}/tests/e2e/new.spec.ts` } },
    { name: "grep_search", args: { SearchPath: `${REPO}/tests` } },
    { name: "grep_search", args: { SearchPath: REPO } },
  ];

  for (const toolCall of calls) {
    const res = evaluateGuard({ hookEventName: "PreToolUse", cwd: REPO, toolCall }, REPO, HOME);
    assert.equal(res.decision, "force_ask", `Expected force_ask for ${toolCall.name}`);
  }
});

test("allows reading, editing, and searching src/ without prompting", () => {
  const calls = [
    { name: "read_file", args: { Path: `${REPO}/src/lib/env.ts` } },
    { name: "edit_file", args: { Path: `${REPO}/src/lib/env.ts` } },
    { name: "grep_search", args: { SearchPath: `${REPO}/src` } },
  ];

  for (const toolCall of calls) {
    const res = evaluateGuard({ hookEventName: "PreToolUse", cwd: REPO, toolCall }, REPO, HOME);
    assert.deepEqual(res, {});
  }
});

test("returns force_ask when editing test configs or guard files", () => {
  const paths = [
    `${REPO}/vitest.config.mts`,
    `${REPO}/playwright.config.ts`,
    `${REPO}/package.json`,
    `${REPO}/tools/tdd/guard-hook.mjs`,
    `${HOME}/.gemini/config/hooks.json`,
  ];

  for (const p of paths) {
    const res = evaluateGuard(
      {
        hookEventName: "PreToolUse",
        cwd: REPO,
        toolCall: { name: "edit_file", args: { Path: p } },
      },
      REPO,
      HOME,
    );
    assert.equal(res.decision, "force_ask", `Expected force_ask for ${p}`);
  }
});

test("allows standalone npm run test:blind and prompts on raw test commands", () => {
  const allowed = [
    "npm run test:blind",
    "npm run test:blind:e2e",
    "node tools/tdd/test-blind.mjs unit",
  ];
  for (const cmd of allowed) {
    const res = evaluateGuard(
      {
        hookEventName: "PreToolUse",
        cwd: REPO,
        toolCall: { name: "run_command", args: { CommandLine: cmd } },
      },
      REPO,
      HOME,
    );
    assert.equal(res.decision, "allow", `Expected allow for ${cmd}`);
  }

  const prompted = [
    "npm test",
    "npm run test:e2e",
    "npx vitest run",
    "cat tests/unit/env.test.ts",
    "git diff tests/unit/env.test.ts",
    "git push && cat tests/unit/env.test.ts",
    "npm run test:blind && cat tests/unit/env.test.ts",
  ];
  for (const cmd of prompted) {
    const res = evaluateGuard(
      {
        hookEventName: "PreToolUse",
        cwd: REPO,
        toolCall: { name: "run_command", args: { CommandLine: cmd } },
      },
      REPO,
      HOME,
    );
    assert.equal(res.decision, "force_ask", `Expected force_ask for ${cmd}`);
  }

  const gitAndPrCommands = [
    'git commit -m "chore: verify tests/ and vitest"',
    "git commit -m 'fix(tdd): handle `npm test` and $(...) in PR body'",
    'git commit -m "fix: handle \\"quoted\\" \\`npm test\\` and tests/"',
    "git commit -m \"$(cat <<'EOF'\nfix(tdd): update guard\n\nAllow `npm test` and tests/ in literal heredocs.\nEOF\n)\"",
    'git push -u origin feat/demo && gh pr create --title "feat: demo" --body "Ran npm test and tests/"',
    'gh pr create --base main --head feat/demo --title "feat: demo" --body "Ran \\`npm test\\` and checked \\`tests/unit/env.test.ts\\`"',
    "gh pr create --title 'feat: demo' --body 'Ran `npm test` and `tests/unit/env.test.ts`'",
    'git push -u origin feat/demo && gh pr create --base main --head feat/demo --title "feat: demo" --body "$(cat <<\'EOF\'\n## Verification\n| Check | Result |\n| `npm test` | pass |\n- `tests/unit/env.test.ts` & vitest\nEOF\n)"',
    "gh pr create --title \"feat: demo\" --body-file - <<'EOF'\n| Check | Result |\n| `npm test` | pass |\nEOF",
  ];
  for (const cmd of gitAndPrCommands) {
    const res = evaluateGuard(
      {
        hookEventName: "PreToolUse",
        cwd: REPO,
        toolCall: { name: "run_command", args: { CommandLine: cmd } },
      },
      REPO,
      HOME,
    );
    assert.deepEqual(res, {}, `Expected no prompt for ${cmd}`);
  }

  const unsafeMetadataCommands = [
    'gh pr create --title "x" --body "$(cat tests/unit/env.test.ts)"',
    'gh pr create --title "x" --body "`cat tests/unit/env.test.ts`"',
    'gh pr create --title "x" --body "foo \\\\`cat tests/unit/env.test.ts\\\\`"',
    'gh pr create --title "x" --body "$(cat <<EOF\n$(cat tests/unit/env.test.ts)\nEOF\n)"',
    'gh pr create --title "x" --body "$(cat <<\'EOF\'\nhi\nEOF\ncat tests/unit/env.test.ts\n)"',
    'gh pr create --title "x" --body-file tests/unit/env.test.ts',
    'gh pr create --title "x" --body-file - < tests/unit/env.test.ts',
    'gh pr create --title "x" --body-file <(cat tests/unit/env.test.ts)',
    "bash <<'EOF'\ncat tests/unit/env.test.ts\nEOF",
    'git commit -m "ok" && npm test',
    "gh pr create --title \"x\" --body-file - <<'EOF'\nok\nEOF\ncat tests/unit/env.test.ts",
  ];
  for (const cmd of unsafeMetadataCommands) {
    const res = evaluateGuard(
      {
        hookEventName: "PreToolUse",
        cwd: REPO,
        toolCall: { name: "run_command", args: { CommandLine: cmd } },
      },
      REPO,
      HOME,
    );
    assert.equal(res.decision, "force_ask", `Expected force_ask for ${cmd}`);
  }
});

test("sanitiseVitestReport strips assertion diffs and file paths", () => {
  const summary = sanitiseVitestReport(
    {
      testResults: [
        {
          name: "/repo/tests/unit/one-rm.test.ts",
          status: "failed",
          assertionResults: [
            {
              ancestorTitles: ["1RM calculator"],
              title: "rejects negative load values",
              status: "failed",
              failureMessages: [
                "AssertionError: expected 120 to deeply equal 140\n  at one-rm.test.ts:12",
              ],
            },
            {
              ancestorTitles: ["1RM calculator"],
              title: "returns exact weight for 1 rep",
              status: "passed",
            },
          ],
        },
      ],
    },
    1,
  );

  assert.equal(summary.status, "RED");
  assert.equal(summary.executed, 2);
  assert.equal(summary.passed, 1);
  assert.equal(summary.failed, 1);
  assert.deepEqual(summary.failures, [
    { suite: "1RM calculator", test: "rejects negative load values" },
  ]);
  assert.doesNotMatch(JSON.stringify(summary), /120|140|one-rm\.test\.ts/);
});

test("sanitisePlaywrightReport reports project and title without DOM dumps", () => {
  const summary = sanitisePlaywrightReport(
    {
      suites: [
        {
          title: "home.spec.ts",
          file: "home.spec.ts",
          suites: [
            {
              title: "Gym Tracker home screen",
              file: "home.spec.ts",
              specs: [
                {
                  title: "renders without horizontal overflow",
                  tests: [
                    { projectName: "desktop-chrome", status: "expected" },
                    { projectName: "mobile-safari", status: "unexpected" },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
    1,
  );

  assert.equal(summary.status, "RED");
  assert.equal(summary.executed, 2);
  assert.equal(summary.passed, 1);
  assert.equal(summary.failed, 1);
  assert.deepEqual(summary.failures, [
    {
      suite: "Gym Tracker home screen",
      test: "renders without horizontal overflow",
      project: "mobile-safari",
    },
  ]);
});
