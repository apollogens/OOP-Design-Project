import { expect, test, type Page } from "@playwright/test";

const labels = {
  "dome-lamp": "Dome Lamp",
  "arc-candleholder": "Arc Candleholder",
  "fluid-vase": "Fluid Vase",
};
type ProductSlug = keyof typeof labels;

const storageKey = "oop.cart";
const checkoutLink = "Go to checkout";
const confirmButton = "Confirm demo order";
const cartCount = (page: Page, count: number) =>
  page.getByRole("link", {
    name: `Cart, ${count} ${count === 1 ? "item" : "items"}`,
    exact: true,
  });
const card = (page: Page, product: ProductSlug) =>
  page.getByRole("article", { name: labels[product], exact: true });
const add = (page: Page, product: ProductSlug) =>
  page.getByRole("button", { name: `Add to cart — ${labels[product]}` });
const main = (page: Page) => page.getByRole("main");

function errorsOn(page: Page) {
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
  return errors;
}

async function prepareStorage(page: Page, raw: string) {
  await page.addInitScript(
    ({ key, value }) => {
      if (!sessionStorage.getItem("commerce-fixture")) {
        localStorage.setItem(key, value);
        localStorage.setItem("commerce-unrelated", "keep");
        sessionStorage.setItem("commerce-fixture", "set");
      }
    },
    { key: storageKey, value: raw },
  );
}

test("a fresh cart is empty and offers a route back to Shop", async ({
  page,
}) => {
  await page.goto("/cart");
  await expect(
    page.getByRole("heading", { name: "Cart", level: 1 }),
  ).toBeVisible();
  await expect(cartCount(page, 0)).toBeVisible();
  await expect(page.getByText("Your cart is empty.")).toBeVisible();
  await expect(page.getByRole("link", { name: checkoutLink })).toHaveCount(0);
  await page.getByRole("link", { name: "Continue shopping" }).click();
  await expect(
    page.getByRole("heading", { name: "Shop", level: 1 }),
  ).toBeVisible();
});

test("glass reveal, detail addition and repeated additions use the shared cart", async ({
  page,
}) => {
  const errors = errorsOn(page);
  await page.goto("/shop");
  const dome = card(page, "dome-lamp");
  await expect(add(page, "dome-lamp")).toHaveCount(0);
  await dome.getByText("Break to reveal the price").click();
  await expect(dome.getByText(/3\s056\s₽/)).toBeVisible();
  await expect(
    card(page, "arc-candleholder").getByText(/2\s741\s₽/),
  ).toBeHidden();
  await expect(cartCount(page, 0)).toBeVisible();
  await dome.getByRole("link", { name: "Dome Lamp" }).click();
  await expect(page).toHaveURL(/\/shop\/dome-lamp$/);
  await add(page, "dome-lamp").focus();
  await add(page, "dome-lamp").press("Enter");
  await expect(add(page, "dome-lamp")).toBeFocused();
  await expect(main(page).getByRole("status")).toHaveText("1 in cart.");
  await expect(cartCount(page, 1)).toBeVisible();
  await cartCount(page, 1).click();
  await expect(card(page, "dome-lamp")).toBeVisible();
  await expect(
    card(page, "dome-lamp")
      .getByText(/3\s056\s₽/)
      .first(),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Decrease Dome Lamp quantity" }),
  ).toBeDisabled();

  await card(page, "dome-lamp")
    .getByRole("link", { name: "Dome Lamp" })
    .click();
  await add(page, "dome-lamp").click();
  await cartCount(page, 2).click();
  await expect(card(page, "dome-lamp")).toHaveCount(1);
  await expect(card(page, "dome-lamp").getByText(/6\s112\s₽/)).toBeVisible();
  expect(errors).toEqual([]);
});

test("Shop adds all three items independently and Cart updates prices and focus", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/shop");
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const headings = main(page).getByRole("heading", { level: 2 });
  const headingPositions = () =>
    headings.evaluateAll((elements) =>
      elements.map((element) => element.getBoundingClientRect().top + scrollY),
    );
  const lockedPositions = await headingPositions();
  for (const product of Object.keys(labels) as ProductSlug[]) {
    await card(page, product).getByText("Break to reveal the price").click();
    await add(page, product).click();
    await expect(card(page, product).getByRole("status")).toHaveText(
      "1 in cart.",
    );
    expect(await headingPositions()).toEqual(lockedPositions);
  }
  // An addition to a different product never resets the first reveal.
  await expect(add(page, "dome-lamp")).toBeVisible();
  await expect(page.locator("canvas")).toHaveCount(0);
  await cartCount(page, 3).click();
  await expect(main(page).getByText("Items (3)")).toBeVisible();
  await expect(main(page).getByText(/9\s273\s₽/)).toHaveCount(2);
  const increase = page.getByRole("button", {
    name: "Increase Dome Lamp quantity",
  });
  const decrease = page.getByRole("button", {
    name: "Decrease Dome Lamp quantity",
  });
  await increase.focus();
  await page.keyboard.press("Enter");
  await expect(increase).toBeFocused();
  await expect(cartCount(page, 4)).toBeVisible();
  await expect(card(page, "dome-lamp").getByText(/6\s112\s₽/)).toBeVisible();
  await expect(main(page).getByText(/12\s329\s₽/)).toHaveCount(2);
  await decrease.press("Space");
  await expect(cartCount(page, 3)).toBeVisible();
  await expect(decrease).toBeDisabled();
  await increase.click();
  const remove = page.getByRole("button", { name: "Remove Fluid Vase" });
  await remove.focus();
  await page.keyboard.press("Enter");
  await expect(card(page, "fluid-vase")).toHaveCount(0);
  await expect(cartCount(page, 3)).toBeVisible();
  await expect(main(page).getByText(/8\s853\s₽/)).toHaveCount(2);
  await expect(
    page.getByRole("button", { name: "Remove Arc Candleholder" }),
  ).toBeFocused();
});

test("the cart survives all storefront routes and a new page in the same context", async ({
  page,
  context,
}) => {
  const errors = errorsOn(page);
  await page.goto("/shop/fluid-vase");
  await add(page, "fluid-vase").click();
  await expect(cartCount(page, 1)).toBeVisible();
  await page.getByRole("link", { name: "OOP. — Home" }).click();
  const nav = page.getByRole("navigation", { name: "Main navigation" });
  for (const route of ["Collections", "About", "Shop"]) {
    await nav.getByRole("link", { name: route }).click();
    await expect(page).toHaveURL(new RegExp(`/${route.toLowerCase()}$`));
    await expect(cartCount(page, 1)).toBeVisible();
  }
  await expect(card(page, "fluid-vase").getByText(/3\s476\s₽/)).toBeHidden();
  await cartCount(page, 1).click();
  await expect(page).toHaveURL(/\/cart$/);
  await expect(card(page, "fluid-vase")).toBeVisible();
  await page.reload();
  await expect(card(page, "fluid-vase")).toBeVisible();
  await expect(cartCount(page, 1)).toBeVisible();

  const reopened = await context.newPage();
  const reopenedErrors = errorsOn(reopened);
  await reopened.goto("/cart");
  await expect(cartCount(reopened, 1)).toBeVisible();
  await expect(card(reopened, "fluid-vase")).toBeVisible();
  expect(errors).toEqual([]);
  expect(reopenedErrors).toEqual([]);
});

test("server output remains neutral while saved cart hydration is delayed", async ({
  page,
}) => {
  const errors = errorsOn(page);
  await prepareStorage(
    page,
    JSON.stringify({
      state: { items: [{ productId: "dome-lamp", quantity: 2 }] },
      version: 1,
    }),
  );
  let releaseScripts: () => void = () => {};
  const gate = new Promise<void>((resolve) => {
    releaseScripts = resolve;
  });
  await page.route(/\/_next\/static\/.*\.js(?:\?|$)/, async (route) => {
    await gate;
    await route.continue();
  });
  try {
    await page.goto("/cart", { waitUntil: "commit" });
    await expect(page.getByText("Loading cart…")).toBeVisible();
    await expect(page.getByText("Your cart is empty.")).toHaveCount(0);
    await expect(cartCount(page, 0)).toHaveCount(0);
  } finally {
    releaseScripts();
  }
  await expect(card(page, "dome-lamp")).toBeVisible();
  await expect(cartCount(page, 2)).toBeVisible();
  await expect(page.getByText("Loading cart…")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("malformed storage falls back to empty and can save the next addition", async ({
  page,
}) => {
  await prepareStorage(page, "{broken");
  await page.goto("/cart");
  await expect(page.getByText("Your cart is empty.")).toBeVisible();
  await expect(cartCount(page, 0)).toBeVisible();

  await page.goto("/shop/dome-lamp");
  await add(page, "dome-lamp").click();
  await expect(cartCount(page, 1)).toBeVisible();
  await page.goto("/cart");
  await expect(card(page, "dome-lamp")).toBeVisible();
  expect(
    await page.evaluate(() => localStorage.getItem("commerce-unrelated")),
  ).toBe("keep");
});

test("tampered cart data resolves current prices and enforces the product limit", async ({
  page,
}) => {
  await prepareStorage(
    page,
    JSON.stringify({
      version: 1,
      state: {
        items: [
          { productId: "dome-lamp", quantity: 99, price: 1 },
          { productId: "dome-lamp", quantity: 5 },
          { productId: "arc-candleholder", quantity: 1.5 },
          { productId: "unknown", quantity: 8 },
        ],
        total: 1,
      },
    }),
  );
  await page.goto("/cart");
  await expect(cartCount(page, 99)).toBeVisible();
  await expect(main(page).getByRole("article")).toHaveCount(1);
  await expect(main(page).getByText(/302\s544\s₽/)).toHaveCount(3);
  await expect(
    page.getByRole("button", { name: "Increase Dome Lamp quantity" }),
  ).toBeDisabled();
  await card(page, "dome-lamp")
    .getByRole("link", { name: "Dome Lamp" })
    .click();
  await expect(add(page, "dome-lamp")).toBeDisabled();
  await expect(cartCount(page, 99)).toBeVisible();
});

test("when storage is unavailable, the in-memory cart still works", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("Test storage denial", "SecurityError");
      },
    });
  });
  await page.goto("/shop/dome-lamp");
  await add(page, "dome-lamp").click();
  await cartCount(page, 1).click();
  await expect(card(page, "dome-lamp")).toBeVisible();
  await expect(
    main(page).getByText(/(this session|won.t be saved|closed or reloaded)/i),
  ).toBeVisible();
  await page.getByRole("link", { name: checkoutLink }).click();
  await page.getByRole("button", { name: confirmButton }).click();
  await expect(
    page.getByRole("heading", { name: "Demo order confirmed" }),
  ).toBeVisible();
  await expect(
    page.getByText(/saved cart may reappear after reloading/i),
  ).toBeVisible();
  await expect(cartCount(page, 0)).toBeVisible();
});

test("checkout confirms once, retains the summary and clears reload and history", async ({
  page,
}) => {
  const errors = errorsOn(page);
  const forbidden: string[] = [];
  await page.goto("/shop/dome-lamp");
  const origin = new URL(page.url()).origin;
  let confirming = false;
  page.on("request", (request) => {
    if (
      new URL(request.url()).origin !== origin ||
      request.method() !== "GET" ||
      (confirming && ["fetch", "xhr"].includes(request.resourceType()))
    ) {
      forbidden.push(`${request.method()} ${request.url()}`);
    }
  });
  await add(page, "dome-lamp").click();
  await add(page, "dome-lamp").click();
  await cartCount(page, 2).click();
  await page.getByRole("link", { name: checkoutLink }).click();
  await expect(
    page.getByRole("heading", { name: "Checkout", level: 1 }),
  ).toBeVisible();
  await expect(
    main(page)
      .getByText(/(demonstration|demo checkout)/i)
      .first(),
  ).toBeVisible();
  await expect(
    main(page)
      .getByText(/6\s112\s₽/)
      .first(),
  ).toBeVisible();

  const confirm = page.getByRole("button", { name: confirmButton });
  await confirm.focus();
  confirming = true;
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  const success = page.getByRole("heading", { name: "Demo order confirmed" });
  await expect(success).toBeFocused();
  await expect(page.getByText(/6\s112\s₽/).first()).toBeVisible();
  await expect(cartCount(page, 0)).toBeVisible();
  await expect(confirm).toHaveCount(0);
  const returnToShop = page.getByRole("link", { name: "Return to Shop" });
  await expect(returnToShop).toBeVisible();
  confirming = false;

  await returnToShop.click();
  const shop = page.getByRole("heading", { name: "Shop", level: 1 });
  await expect(shop).toBeVisible();
  await expect(cartCount(page, 0)).toBeVisible();
  await page.goBack();
  await expect(page.getByText(/cart is empty/i)).toBeVisible();
  await expect(success).toHaveCount(0);
  await page.goForward();
  await expect(shop).toBeVisible();
  await page.goBack();
  await expect(page.getByText(/cart is empty/i)).toBeVisible();

  await page.reload();
  await expect(page.getByText(/cart is empty/i)).toBeVisible();
  await expect(success).toHaveCount(0);
  await expect(confirm).toHaveCount(0);
  expect(forbidden).toEqual([]);
  expect(errors).toEqual([]);
});

test("direct empty checkout and browser back cannot confirm an empty cart", async ({
  page,
}) => {
  await page.goto("/checkout");
  await expect(page.getByText(/cart is empty/i)).toBeVisible();
  const confirm = page.getByRole("button", { name: confirmButton });
  await expect(confirm).toHaveCount(0);
  await page.goto("/shop/arc-candleholder");
  await add(page, "arc-candleholder").click();
  await cartCount(page, 1).click();
  await page.getByRole("link", { name: checkoutLink }).click();
  await expect(confirm).toBeVisible();
  await page.goBack();
  await page
    .getByRole("button", { name: "Remove Arc Candleholder" })
    .press("Enter");
  await expect(
    page.getByRole("link", { name: "Continue shopping" }),
  ).toBeFocused();
  await page.goForward();
  await expect(page.getByText(/cart is empty/i)).toBeVisible();
  await expect(confirm).toHaveCount(0);
});

test("three product cutouts and the checkout controls fit at representative widths", async ({
  page,
}) => {
  await prepareStorage(
    page,
    JSON.stringify({
      version: 1,
      state: {
        items: Object.keys(labels).map((productId) => ({
          productId,
          quantity: 1,
        })),
      },
    }),
  );
  for (const [width, height] of [
    [1920, 1080],
    [1440, 900],
    [1332, 750],
    [1024, 768],
    [768, 1024],
    [390, 844],
    [375, 812],
    [320, 720],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto("/cart");
    await expect(cartCount(page, 3)).toBeVisible();
    const images = main(page).getByRole("img");
    await expect(images).toHaveCount(3);
    for (const image of await images.all()) {
      await image.scrollIntoViewIfNeeded();
      expect(
        await image.evaluate(async (element: HTMLImageElement) => {
          await element.decode();
          const rect = element.getBoundingClientRect();
          return (
            element.currentSrc.includes("/assets/products/") &&
            element.naturalWidth > 0 &&
            rect.x >= 0 &&
            rect.right <= innerWidth &&
            getComputedStyle(element).objectFit === "contain"
          );
        }),
        `product silhouette at ${width}px`,
      ).toBe(true);
    }
    await expect(page.getByRole("link", { name: checkoutLink })).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await page.getByRole("link", { name: checkoutLink }).click();
    const confirm = page.getByRole("button", { name: confirmButton });
    await expect(confirm).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    if (width === 320) {
      await confirm.press("Enter");
      await expect(
        page.getByRole("heading", { name: "Demo order confirmed" }),
      ).toBeFocused();
      await expect(
        page.getByRole("link", { name: "Return to Shop" }),
      ).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    }
  }
});

test.describe("JavaScript disabled", () => {
  test.use({ javaScriptEnabled: false });
  test("product, cart and checkout explain the script requirement", async ({
    page,
  }) => {
    const explanation = main(page).locator("noscript p");
    await page.goto("/shop/fluid-vase");
    await expect(explanation).toBeVisible();
    await expect(explanation).toHaveText(
      "Enable JavaScript to add this product to the demo cart.",
      { useInnerText: true },
    );
    await expect(add(page, "fluid-vase")).toHaveCount(0);
    await page.getByRole("link", { name: "Cart", exact: true }).click();
    await expect(explanation).toBeVisible();
    await expect(explanation).toHaveText(
      "Cart and demo checkout require JavaScript.",
      { useInnerText: true },
    );
    await expect(page.getByText("Loading cart…")).toBeHidden();
    await expect(page.getByText("Your cart is empty.")).toHaveCount(0);
    await page.goto("/checkout");
    await expect(explanation).toBeVisible();
    await expect(explanation).toHaveText("Demo checkout requires JavaScript.", {
      useInnerText: true,
    });
    await expect(page.getByText("Loading cart…")).toBeHidden();
    await expect(page.getByRole("button", { name: confirmButton })).toHaveCount(
      0,
    );
  });
});
