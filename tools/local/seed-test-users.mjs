#!/usr/bin/env node

import { spawnSync } from "node:child_process";

const ownerEmail = process.env["LOCAL_TEST_OWNER_EMAIL"] ?? "e2e-owner@gym-tracker.local";
const intruderEmail = process.env["LOCAL_TEST_INTRUDER_EMAIL"] ?? "e2e-intruder@gym-tracker.local";
const password = process.env["LOCAL_TEST_USER_PASSWORD"] ?? "GymTrackerTest!123";

const users = [
  { email: ownerEmail, name: "E2E Owner" },
  { email: intruderEmail, name: "E2E Non-Owner" },
];

for (const user of users) {
  const result = spawnSync(
    "aws",
    [
      "amplifygen3",
      "local",
      "backend",
      "user",
      "create",
      "--email",
      user.email,
      "--name",
      user.name,
      "--email-verified",
    ],
    {
      input: `${password}\n`,
      encoding: "utf8",
    },
  );

  if (result.status === 0) {
    console.log(`Seeded local test user: ${user.email}`);
    continue;
  }

  const combinedOutput = `${result.stdout ?? ""}\n${result.stderr ?? ""}`;
  if (/already exists|taken|duplicate/i.test(combinedOutput)) {
    console.log(`Local test user already exists: ${user.email}`);
    continue;
  }

  console.error(`Failed to seed local test user (${user.email}):\n${combinedOutput}`);
  process.exit(result.status ?? 1);
}
