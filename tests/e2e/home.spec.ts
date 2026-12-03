import { expect, test } from "@playwright/test";

test(
  "the homepage loads without script or hydration errors",
  { tag: "@smoke" },
  async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (
        message.type() === "error" ||
        /hydration|did not match|server rendered HTML/i.test(message.text())
      ) {
        errors.push(message.text());
      }
    });

    const response = await page.goto("/");
    expect(response?.ok()).toBe(true);
    await expect(
      page.getByRole("heading", { name: "Objects of Protest", level: 1 }),
    ).toBeVisible();
    await expect(
      page.getByRole("navigation", { name: "Main navigation" }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Menu" })).toBeVisible();
    await page.getByRole("button", { name: "Menu" }).click();
    await expect(
      page.getByRole("navigation", { name: "Site menu" }),
    ).toBeVisible();
    expect(errors).toEqual([]);
  },
);

test(
  "the primary action and cart open their destinations",
  { tag: "@smoke" },
  async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Shop collection" }).click();
    await expect(page).toHaveURL(/\/collections$/);
    await expect(
      page.getByRole("heading", { name: "Collections", level: 1 }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Cart, 0 items" }).click();
    await expect(page).toHaveURL(/\/cart$/);
    await expect(
      page.getByRole("heading", { name: "Cart", level: 1 }),
    ).toBeVisible();
  },
);

test("the hero fits just above its stacked-layout breakpoint", async ({
  page,
}) => {
  await page.setViewportSize({ width: 801, height: 600 });
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(801);
});
