import { expect, test } from "@playwright/test";

test.describe("Gym Tracker home screen", () => {
  test("renders the placeholder home screen cleanly without horizontal overflow", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(page).toHaveTitle(/Gym Tracker/);
    await expect(page.getByRole("heading", { name: "Gym Tracker", level: 1 })).toBeVisible();
    await expect(page.getByText(/personal strength training companion/i)).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(hasHorizontalOverflow).toBe(false);
  });

  test("allows toggling between light and dark theme", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/");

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
