import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "oop.cart",
      JSON.stringify({
        version: 1,
        state: {
          items: [
            { productId: "fluid-vase", quantity: 1 },
            { productId: "dome-lamp", quantity: 1 },
            { productId: "arc-candleholder", quantity: 1 },
          ],
        },
      }),
    );
  });
});

test("Cart editorial composition", async ({ page }) => {
  await page.goto("/cart");
  await expect(page.getByRole("link", { name: "Cart, 3 items" })).toBeVisible();
  await expect(page.getByText("Items (3)")).toBeVisible();
  await page.evaluate(async () => {
    await Promise.all([
      document.fonts.ready,
      ...Array.from(
        document.querySelectorAll<HTMLImageElement>("main img"),
        (image) => image.decode(),
      ),
    ]);
  });
  await expect(page).toHaveScreenshot("cart.png", {
    animations: "disabled",
    scale: "device",
  });
});

test("Checkout review and local confirmation", async ({ page }) => {
  await page.goto("/checkout");
  const confirm = page.getByRole("button", { name: "Confirm demo order" });
  await expect(confirm).toBeVisible();
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await expect(page).toHaveScreenshot("checkout.png", {
    animations: "disabled",
    scale: "device",
  });
  await confirm.press("Enter");
  await expect(
    page.getByRole("heading", { name: "Demo order confirmed" }),
  ).toBeFocused();
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await expect(page).toHaveScreenshot("confirmation.png", {
    animations: "disabled",
    scale: "device",
  });
});
