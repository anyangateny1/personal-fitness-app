import { expect, test, type Page } from "@playwright/test";

const OWNER_EMAIL = process.env["LOCAL_TEST_OWNER_EMAIL"] ?? "e2e-owner@gym-tracker.local";
const INTRUDER_EMAIL = process.env["LOCAL_TEST_INTRUDER_EMAIL"] ?? "e2e-intruder@gym-tracker.local";
const TEST_PASSWORD = process.env["LOCAL_TEST_USER_PASSWORD"] ?? "GymTrackerTest!123";

async function assertNoHorizontalOverflow(page: Page) {
  const hasHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(hasHorizontalOverflow).toBe(false);
}

async function signInWithLocalTestUser(page: Page, email: string, password: string) {
  await page.goto("/sign-in");
  await expect(
    page.getByRole("heading", { name: "Sign in to Gym Tracker", level: 1 }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign in with Google" })).toBeVisible();

  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in with test account" }).click();
}

async function selectPreferenceOption(page: Page, label: string) {
  const radio = page.getByRole("radio", { name: label });
  if ((await radio.count()) > 0) {
    const labelLocator = page.locator("label", { hasText: label });
    if ((await labelLocator.count()) > 0) {
      await labelLocator.first().click();
    } else {
      await radio.click();
    }
    return;
  }

  const button = page.getByRole("button", { name: label });
  await expect(button).toBeVisible();
  await button.click();
}

async function expectPreferenceOptionSelected(page: Page, label: string) {
  const radio = page.getByRole("radio", { name: label });
  if ((await radio.count()) > 0) {
    await expect(radio).toBeChecked();
    return;
  }

  const button = page.getByRole("button", { name: label });
  await expect(button).toHaveAttribute("aria-pressed", "true");
}

test.describe("Single-user authorisation, shell navigation, and settings persistence", () => {
  test("redirects non-owner test user to /access-denied with HTTP 403, Access denied heading, and Sign out button", async ({
    page,
  }) => {
    await signInWithLocalTestUser(page, INTRUDER_EMAIL, TEST_PASSWORD);

    await expect(page).toHaveURL(/\/access-denied/);
    await expect(page.getByRole("heading", { name: "Access denied", level: 1 })).toBeVisible();
    await expect(page.getByRole("button", { name: /sign out/i })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Primary navigation" })).toHaveCount(0);

    const deniedResponse = await page.reload();
    expect(deniedResponse?.status()).toBe(403);
    await expect(page.getByRole("heading", { name: "Access denied", level: 1 })).toBeVisible();
    await expect(page.getByRole("button", { name: /sign out/i })).toBeVisible();
    await assertNoHorizontalOverflow(page);

    await page.getByRole("button", { name: /sign out/i }).click();
    await expect(page).toHaveURL(/\/sign-in/);
  });

  test("allows owner to navigate Today, Routines, Exercises, Analytics, and Settings without overflow, persist preferences across reload, and sign out to /sign-in", async ({
    page,
  }) => {
    await signInWithLocalTestUser(page, OWNER_EMAIL, TEST_PASSWORD);

    await expect(page).toHaveURL(/\/$/);
    await assertNoHorizontalOverflow(page);

    const primaryNav = page.getByRole("navigation", { name: "Primary navigation" });
    await expect(primaryNav).toBeVisible();
    await expect(primaryNav.getByRole("link", { name: "Today" })).toHaveAttribute(
      "aria-current",
      "page",
    );

    const primaryTabs = [
      { label: "Routines", urlPattern: /\/routines$/ },
      { label: "Exercises", urlPattern: /\/exercises$/ },
      { label: "Analytics", urlPattern: /\/analytics$/ },
      { label: "Today", urlPattern: /\/$/ },
    ] as const;

    for (const tab of primaryTabs) {
      await primaryNav.getByRole("link", { name: tab.label }).click();
      await expect(page).toHaveURL(tab.urlPattern);
      await expect(primaryNav.getByRole("link", { name: tab.label })).toHaveAttribute(
        "aria-current",
        "page",
      );
      await assertNoHorizontalOverflow(page);
    }

    const settingsLink = page.getByRole("link", { name: /settings/i });
    await settingsLink.click();
    await expect(page).toHaveURL(/\/settings$/);
    await expect(page.getByRole("heading", { name: "Settings", level: 1 })).toBeVisible();
    await expect(settingsLink).toHaveAttribute("aria-current", "page");
    await assertNoHorizontalOverflow(page);

    await selectPreferenceOption(page, "Pounds (lb)");
    await selectPreferenceOption(page, "Miles (mi)");
    await selectPreferenceOption(page, "RIR");

    const restTimerInput = page.getByLabel("Default rest timer (seconds)");
    await restTimerInput.fill("90");

    await page.getByRole("button", { name: "45 lb" }).click();
    const barbellWeightInput = page.getByLabel("Default barbell weight (kg)");
    expect(Number(await barbellWeightInput.inputValue())).toBeCloseTo(20.41, 2);

    await page.getByRole("button", { name: "Save settings" }).click();
    await expect(page.getByRole("status")).toContainText(/Settings saved/i);

    await page.reload();
    await expect(page.getByRole("heading", { name: "Settings", level: 1 })).toBeVisible();
    await expectPreferenceOptionSelected(page, "Pounds (lb)");
    await expectPreferenceOptionSelected(page, "Miles (mi)");
    await expectPreferenceOptionSelected(page, "RIR");
    await expect(page.getByLabel("Default rest timer (seconds)")).toHaveValue("90");
    expect(Number(await page.getByLabel("Default barbell weight (kg)").inputValue())).toBeCloseTo(
      20.41,
      2,
    );
    await assertNoHorizontalOverflow(page);

    await page.getByRole("button", { name: /sign out/i }).click();
    await expect(page).toHaveURL(/\/sign-in/);
    await expect(page.getByRole("button", { name: "Sign in with Google" })).toBeVisible();

    await page.goto("/settings");
    await expect(page).toHaveURL(/\/sign-in/);
  });
});
