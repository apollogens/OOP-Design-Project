import { expect, test, type Page } from "@playwright/test";

async function ready(page: Page) {
  await page.evaluate(async () => {
    await Promise.all([
      document.fonts.ready,
      ...Array.from(document.querySelectorAll("main img"), (image) =>
        (image as HTMLImageElement).decode(),
      ),
    ]);
  });
}

test("Home editorial composition", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  await expect(page).toHaveScreenshot("home.png", {
    animations: "disabled",
    scale: "device",
  });
});

test("Collections editorial composition", async ({ page }) => {
  await page.goto("/collections");
  await ready(page);
  await expect(page).toHaveScreenshot("collections.png", {
    animations: "disabled",
    scale: "device",
  });
});

test("Shop locked and revealed compositions", async ({ page }) => {
  await page.goto("/shop");
  await ready(page);
  await expect(page).toHaveScreenshot("shop-locked.png", {
    animations: "disabled",
    scale: "device",
  });
  for (const product of ["Dome Lamp", "Arc Candleholder", "Fluid Vase"]) {
    await page
      .getByRole("article", { name: product })
      .getByText("Break to reveal the price")
      .click();
  }
  await expect(page.getByText(/3\s056\s₽/)).toBeVisible();
  await expect(page.getByText(/2\s741\s₽/)).toBeVisible();
  await expect(page.getByText(/3\s476\s₽/)).toBeVisible();
  await page.mouse.move(0, 0);
  await expect(page).toHaveScreenshot("shop-revealed.png", {
    animations: "disabled",
    scale: "device",
  });
});
