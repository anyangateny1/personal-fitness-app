import { expect, test, type Page } from "@playwright/test";

const PROTECTED_ROUTES = ["/", "/settings", "/routines", "/exercises", "/analytics"] as const;

async function assertNoHorizontalOverflow(page: Page) {
  const hasHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(hasHorizontalOverflow).toBe(false);
}

test.describe("Unauthenticated route guards and sign-in screen", () => {
  for (const route of PROTECTED_ROUTES) {
    test(`redirects unauthenticated visitors from ${route} to /sign-in with Sign in with Google visible`, async ({
      page,
    }) => {
      await page.goto(route);

      await expect(page).toHaveURL(/\/sign-in/);
      await expect(page).toHaveTitle(/Gym Tracker/);
      await expect(
        page.getByRole("heading", { name: "Sign in to Gym Tracker", level: 1 }),
      ).toBeVisible();
      await expect(page.getByRole("button", { name: "Sign in with Google" })).toBeVisible();
      await expect(page.getByRole("navigation", { name: "Primary navigation" })).toHaveCount(0);
      await expect(page.getByRole("button", { name: /sign out/i })).toHaveCount(0);

      await assertNoHorizontalOverflow(page);
    });
  }

  test("allows toggling between light and dark theme on /sign-in", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/sign-in");

    const html = page.locator("html");
    const toDarkButton = page.getByRole("button", { name: "Switch to dark theme" });
    await expect(toDarkButton).toBeVisible();

    await toDarkButton.click();
    await expect(html).toHaveClass(/\bdark\b/);

    const toLightButton = page.getByRole("button", { name: "Switch to light theme" });
    await expect(toLightButton).toBeVisible();

    await toLightButton.click();
    await expect(html).toHaveClass(/\blight\b/);
  });
});
