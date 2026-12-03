import { expect, test } from "@playwright/test";

const collectionPath = (slug: string) => `/shop?collection=${slug}`;
const productNames = ["Dome Lamp", "Arc Candleholder", "Fluid Vase"];

test("collection links and browser history keep the catalog in sync", async ({
  browserName,
  page,
}) => {
  await page.goto("/collections");
  await expect(
    page.getByRole("heading", { name: "Collections", level: 1 }),
  ).toBeVisible();
  const first = page
    .getByRole("main")
    .getByRole("link", { name: "Fluid Forms" });
  const forward =
    browserName === "webkit" && process.platform === "darwin"
      ? "Alt+Tab"
      : "Tab";
  await page.locator("main").focus();
  await page.keyboard.press(forward);
  await expect(first).toBeFocused();
  expect(await first.evaluate((link) => link.matches(":focus-visible"))).toBe(
    true,
  );
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(collectionPath("fluid-forms"));
  await expect(
    page.getByRole("heading", { name: "Fluid Forms" }),
  ).toBeVisible();
  await expect(page.getByRole("article")).toHaveCount(1);
  await expect(page.getByRole("article", { name: "Fluid Vase" })).toBeVisible();

  await page.goBack();
  await expect(page).toHaveURL("/collections");
  await page.goForward();
  await expect(page).toHaveURL(collectionPath("fluid-forms"));
  await page.getByRole("link", { name: "Fluid Vase" }).click();
  await expect(page).toHaveURL("/shop/fluid-vase");
  await expect(page.getByText(/3\s476\s₽/)).toBeVisible();
  await page.goBack();
  await expect(
    page.getByRole("heading", { name: "Fluid Forms" }),
  ).toBeVisible();
});

test("direct links accept one known collection and fall back for invalid values", async ({
  page,
}) => {
  await page.goto(collectionPath("light-objects"));
  await expect(
    page.getByRole("heading", { name: "Light Objects" }),
  ).toBeVisible();
  await expect(page.getByRole("article")).toHaveCount(2);
  for (const name of productNames.slice(0, 2)) {
    await expect(page.getByRole("article", { name })).toBeVisible();
  }
  for (const query of [
    "collection=unknown",
    "collection=",
    "collection=fluid-forms&collection=light-objects",
  ]) {
    await page.goto(`/shop?${query}`);
    await expect(page.getByRole("article")).toHaveCount(3);
    await expect(
      page.getByRole("navigation", { name: "Catalog navigation" }),
    ).toHaveCount(0);
  }
});

test("the conceptual collection shows no inventory and offers the full catalog", async ({
  page,
}) => {
  await page.goto("/collections");
  await page
    .getByRole("main")
    .getByRole("link", { name: "Decor Essentials" })
    .click();
  await expect(page).toHaveURL(collectionPath("decor-essentials"));
  await expect(
    page.getByRole("heading", { name: "Decor Essentials" }),
  ).toBeVisible();
  await expect(
    page.getByText(
      "This collection is a design concept. No products are listed.",
    ),
  ).toBeVisible();
  await expect(page.getByRole("article")).toHaveCount(0);
  await page.getByRole("link", { name: "All products" }).click();
  await expect(page).toHaveURL("/shop");
  await expect(page.getByRole("article")).toHaveCount(3);
});

test("leaving a filtered reveal removes its animation and resets the full catalog", async ({
  page,
}) => {
  await page.goto(collectionPath("light-objects"));
  const dome = page.getByRole("article", { name: "Dome Lamp" });
  await dome
    .locator("img")
    .evaluateAll((images) =>
      Promise.all(images.map((image) => (image as HTMLImageElement).decode())),
    );
  await dome.locator("summary").click();
  await expect(dome.locator("canvas")).toBeVisible();
  await page.getByRole("link", { name: "All products" }).click();
  await expect(page).toHaveURL("/shop");
  await expect(page.locator("canvas")).toHaveCount(0);
  await expect(dome.getByText(/3\s056\s₽/)).toBeHidden();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await dome.locator("summary").click();
  await expect(dome.getByText(/3\s056\s₽/)).toBeVisible();
  await expect(
    page
      .getByRole("article", { name: "Arc Candleholder" })
      .getByText(/2\s741\s₽/),
  ).toBeHidden();
});

test("editorial pages stay readable and load their own assets at representative widths", async ({
  page,
}) => {
  const errors: string[] = [];
  const requests: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (
      message.type() === "error" ||
      /hydration|did not match/i.test(message.text())
    ) {
      errors.push(message.text());
    }
  });
  page.on("response", (response) => {
    if (response.status() >= 400)
      errors.push(`${response.status()} ${response.url()}`);
  });
  page.on("request", (request) =>
    requests.push(new URL(request.url()).pathname),
  );

  for (const width of [1920, 1440, 1332, 1024, 768, 390, 375, 320]) {
    await page.setViewportSize({ width, height: 900 });
    for (const [path, title] of [
      ["/collections", "Collections"],
      ["/about", "About"],
    ]) {
      await page.goto(path);
      await expect(
        page.getByRole("heading", { name: title, level: 1 }),
      ).toBeVisible();
      const main = page.getByRole("main");
      for (const image of await main.locator("img").all()) {
        await image.scrollIntoViewIfNeeded();
        await expect
          .poll(() =>
            image.evaluate(
              (element) => (element as HTMLImageElement).naturalWidth,
            ),
          )
          .toBeGreaterThan(0);
      }
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width);
    }
  }
  expect(requests.some((path) => path.includes("collection-frame"))).toBe(true);
  expect(requests.some((path) => path.includes("about-plate"))).toBe(true);
  expect(
    requests.filter((path) =>
      /\/assets\/materials\/glass-|\/assets\/products\/arc-candleholder/.test(
        path,
      ),
    ),
  ).toEqual([]);
  expect(errors).toEqual([]);
});

test("reduced motion keeps the collection links steady and About readable", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/collections");
  const first = page
    .getByRole("main")
    .getByRole("link", { name: "Fluid Forms" });
  await first.hover();
  await first.focus();
  await expect(first.getByText("→", { exact: true })).toHaveCSS(
    "translate",
    "none",
  );

  await page.goto("/about");
  const brand = page.getByRole("region", {
    name: "OOP. — Design objects with character",
  });
  await expect(brand).toBeVisible();
  await expect(brand.locator("p")).toHaveText([
    "We design objects that bring emotion, form, and a story to the spaces we live in.",
    "We pair classical aesthetics with contemporary design and an eye for detail.",
  ]);
  await expect(page.getByRole("main").getByRole("img")).toHaveCount(0);
});

test.describe("server-rendered collection links", () => {
  test.use({ javaScriptEnabled: false });

  test("a collection link, price disclosure and product detail work without scripts", async ({
    page,
  }) => {
    await page.goto("/collections");
    await page
      .getByRole("main")
      .getByRole("link", { name: "Fluid Forms" })
      .click();
    await expect(page).toHaveURL(collectionPath("fluid-forms"));
    const vase = page.getByRole("article", { name: "Fluid Vase" });
    await vase.locator("summary").click();
    await expect(vase.getByText(/3\s476\s₽/)).toBeVisible();
    await vase.getByRole("link", { name: "Fluid Vase" }).click();
    await expect(
      page.getByRole("heading", { name: "Fluid Vase", level: 1 }),
    ).toBeVisible();
  });
});
