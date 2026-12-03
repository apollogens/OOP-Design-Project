import { expect, test } from "@playwright/test";

test(
  "keyboard users can open the compact menu and restore focus",
  { tag: "@smoke" },
  async ({ page, browserName }) => {
    await page.goto("/");
    const menu = page.getByRole("button", { name: "Menu" });
    const panel = page.getByRole("navigation", { name: "Site menu" });
    await expect(menu).toHaveAttribute("aria-expanded", "false");
    await expect(panel).toBeHidden();

    await menu.press("Enter");
    await expect(menu).toHaveAttribute("aria-expanded", "true");
    await expect(panel).toBeVisible();
    await expect(panel.getByRole("link")).toHaveText([
      "Shop",
      "Collections",
      "About",
    ]);

    const trigger = await menu.boundingBox();
    const dropdown = await panel.boundingBox();
    if (!trigger || !dropdown) throw new Error("Menu geometry is unavailable");
    expect(dropdown.width).toBeLessThanOrEqual(320);
    expect(dropdown.height).toBeLessThanOrEqual(240);
    expect(dropdown.y).toBeGreaterThanOrEqual(trigger.y + trigger.height);
    expect(
      Math.abs(dropdown.x + dropdown.width - trigger.x - trigger.width),
    ).toBeLessThanOrEqual(24);

    const firstItem = panel.getByRole("link", { name: "Shop" });
    // macOS WebKit includes links in the focus order with Option–Tab.
    await page.keyboard.press(
      browserName === "webkit" && process.platform === "darwin"
        ? "Alt+Tab"
        : "Tab",
    );
    await expect(firstItem).toBeFocused();
    expect(
      await firstItem.evaluate((link) => link.matches(":focus-visible")),
    ).toBe(true);
    await page.keyboard.press("Escape");
    await expect(menu).toHaveAttribute("aria-expanded", "false");
    await expect(menu).toBeFocused();
    await expect(panel).toBeHidden();

    await menu.press("Space");
    await expect(panel).toBeVisible();
    await firstItem.press("Enter");
    await expect(page).toHaveURL(/\/shop$/);
    await expect(
      page.getByRole("heading", { name: "Shop", level: 1 }),
    ).toBeVisible();
    await expect(panel).toBeHidden();
  },
);

test("clicking outside closes the menu", async ({ page }) => {
  await page.goto("/");
  const menu = page.getByRole("button", { name: "Menu" });
  const panel = page.getByRole("navigation", { name: "Site menu" });
  await menu.click();
  await expect(panel).toBeVisible();
  await page.getByRole("heading", { name: "Objects of Protest" }).click();
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  await expect(panel).toBeHidden();
});

test.describe("navigation without JavaScript", () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 320, height: 720 } });

  test("the narrow header links reach Collections and Shop without overflow", async ({
    page,
  }) => {
    await page.goto("/about");
    const navigation = page.getByRole("navigation", {
      name: "Main navigation",
    });
    const menu = page.getByRole("button", {
      name: "Menu",
      includeHidden: true,
    });
    for (const [heading, next] of [
      ["About", "Collections"],
      ["Collections", "Shop"],
      ["Shop", null],
    ] as const) {
      await expect(
        page.getByRole("heading", { name: heading, level: 1 }),
      ).toBeVisible();
      await expect(navigation).toBeVisible();
      await expect(menu).toBeHidden();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(320);
      if (next) await navigation.getByRole("link", { name: next }).click();
    }
  });
});

test("unknown routes show an English 404 with a keyboard-accessible Shop link", async ({
  page,
}) => {
  for (const path of ["/missing-page", "/shop/unknown-product"]) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    const main = page.getByRole("main");
    await expect(
      main.getByRole("heading", { name: "Page not found" }),
    ).toBeVisible();
    await expect(
      main.getByRole("link", { name: "Browse the Shop" }),
    ).toHaveAttribute("href", "/shop");
    const robots = await page
      .locator('meta[name="robots"]')
      .evaluateAll((tags) => tags.map((tag) => tag.getAttribute("content")));
    expect(robots).toEqual(
      expect.arrayContaining([expect.stringMatching(/\bnoindex\b/)]),
    );
  }
  await page.getByRole("link", { name: "Browse the Shop" }).press("Enter");
  await expect(page).toHaveURL("/shop");
});
