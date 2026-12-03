import { expect, test, type Page } from "@playwright/test";

const prompt = "Break to reveal the price";
const dome = {
  name: "Dome Lamp",
  slug: "dome-lamp",
  price: /3\s056\s₽/,
  plate: "glass-scallop",
};
const arc = {
  name: "Arc Candleholder",
  slug: "arc-candleholder",
  price: /2\s741\s₽/,
  plate: "glass-ornate",
};
const vase = {
  name: "Fluid Vase",
  slug: "fluid-vase",
  price: /3\s476\s₽/,
  plate: "glass-oval",
};
const catalog = [dome, arc, vase];

function productCard(page: Page, product: (typeof catalog)[number]) {
  const card = page.getByRole("article", { name: product.name, exact: true });
  const trigger = card.locator("summary");
  const stage = card.locator("[data-phase]");
  const price = card.getByText(product.price);
  return { card, trigger, stage, price };
}

async function ready(page: Page, product = arc) {
  const productView = productCard(page, product);
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await productView.card.scrollIntoViewIfNeeded();
  await productView.card
    .locator("img")
    .evaluateAll((images) =>
      Promise.all(images.map((image) => (image as HTMLImageElement).decode())),
    );
  return productView;
}

async function insideTrigger(
  trigger: ReturnType<typeof productCard>["trigger"],
) {
  const box = await trigger.boundingBox();
  if (!box) throw new Error("Missing glass trigger");
  return { x: box.x + box.width * 0.63, y: box.y + box.height * 0.43 };
}

test("all products have the correct plate and native disclosure", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (
      message.type() === "error" ||
      /hydration|did not match/i.test(message.text())
    ) {
      errors.push(message.text());
    }
  });
  await page.goto("/shop");
  await expect(
    page.getByRole("heading", { name: "Shop", level: 1 }),
  ).toBeVisible();
  await expect(page.getByRole("article")).toHaveCount(3);
  for (const product of catalog) {
    const { card, trigger, stage, price } = await ready(page, product);
    await expect(trigger).toHaveAccessibleName(`${prompt} — ${product.name}`);
    await expect(price).toBeHidden();
    await expect(stage).toHaveAttribute("data-phase", "locked");
    expect(
      await card
        .getByRole("img")
        .evaluate(
          (image: HTMLImageElement) => new URL(image.currentSrc).pathname,
        ),
    ).toBe(`/assets/products/${product.slug}.webp`);
    expect(
      await card
        .locator("img[alt='']")
        .evaluate(
          (image: HTMLImageElement) => new URL(image.currentSrc).pathname,
        ),
    ).toBe(`/assets/materials/${product.plate}.webp`);
  }
  expect(errors).toEqual([]);
});

test("@smoke pointer impact cracks and shatters the plate once", async ({
  page,
}) => {
  await page.goto("/shop");
  const { trigger, stage, price } = await ready(page);
  const phases = await stage.evaluateHandle((element) => {
    const history: string[] = [];
    const observer = new MutationObserver(() => {
      const state = element.getAttribute("data-phase");
      if (state) history.push(state);
      if (state === "revealed" || state === "fallback") observer.disconnect();
    });
    observer.observe(element, { attributeFilter: ["data-phase"] });
    return history;
  });

  const box = await trigger.boundingBox();
  if (!box) throw new Error("Missing glass trigger");
  const position = { x: box.width * 0.63, y: box.height * 0.43 };
  await trigger.dblclick({ position });
  const shards = stage.locator("canvas");
  await expect(shards).toBeVisible();
  await expect
    .poll(() =>
      shards.evaluate((canvas: HTMLCanvasElement) => {
        const pixels = canvas
          .getContext("2d")
          ?.getImageData(0, 0, canvas.width, canvas.height).data;
        return pixels?.some((value, index) => index % 4 === 3 && value > 32);
      }),
    )
    .toBe(true);
  await expect(price).toBeVisible();
  await expect(shards).toHaveCount(0);
  await expect(stage).toHaveAttribute("data-phase", "revealed");
  expect(
    (await phases.jsonValue()).filter((value) => value !== "focused"),
  ).toEqual(["impact", "cracking", "shattering", "revealed"]);
  await phases.dispose();

  await page.mouse.click(box.x + position.x, box.y + position.y);
  await expect(price).toBeVisible();
  await expect(stage.locator("img[alt='']")).toBeHidden();
  await expect(productCard(page, dome).price).toBeHidden();
  await expect(productCard(page, vase).price).toBeHidden();
});

test("overlapping reveals stay independent and preserve the layout", async ({
  page,
}) => {
  await page.goto("/shop");
  const first = await ready(page, vase);
  const second = await ready(page, dome);
  const middle = await ready(page, arc);
  const firstHeading = await first.card.getByRole("heading").boundingBox();
  const secondHeading = await second.card.getByRole("heading").boundingBox();
  const middleHeading = await middle.card.getByRole("heading").boundingBox();

  const firstPoint = await insideTrigger(first.trigger);
  const secondPoint = await insideTrigger(second.trigger);
  await page.mouse.click(firstPoint.x, firstPoint.y);
  await page.mouse.click(secondPoint.x, secondPoint.y);
  await expect(first.trigger).toHaveAttribute("aria-disabled", "true");
  await expect(second.trigger).toHaveAttribute("aria-disabled", "true");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    await page.evaluate(() => innerWidth),
  );
  await expect(first.price).toBeVisible();
  await expect(second.price).toBeVisible();
  await expect(middle.price).toBeHidden();
  await expect(middle.stage).toHaveAttribute("data-phase", "locked");
  await middle.trigger.click();
  await expect(middle.price).toBeVisible();
  expect(await first.card.getByRole("heading").boundingBox()).toEqual(
    firstHeading,
  );
  expect(await second.card.getByRole("heading").boundingBox()).toEqual(
    secondHeading,
  );
  expect(await middle.card.getByRole("heading").boundingBox()).toEqual(
    middleHeading,
  );
});

for (const [product, key] of [
  [dome, "Enter"],
  [vase, "Space"],
] as const) {
  test(`${key} immediately reveals ${product.name} and focuses the price`, async ({
    browserName,
    page,
  }) => {
    await page.goto("/shop");
    const { card, trigger, stage, price } = await ready(page, product);
    await trigger.focus();
    await expect(trigger).toBeFocused();
    expect(
      await trigger.evaluate((element) => element.matches(":focus-visible")),
    ).toBe(true);
    await expect(stage).toHaveAttribute("data-phase", "focused");
    await trigger.press(key);
    await expect(stage).toHaveAttribute("data-phase", "fallback");
    await expect(price).toBeFocused();
    await expect(price).toBeVisible();
    // macOS WebKit uses Option-Tab to include links in keyboard navigation.
    await page.keyboard.press(
      browserName === "webkit" && process.platform === "darwin"
        ? "Alt+Tab"
        : "Tab",
    );
    await expect(card.getByRole("link", { name: product.name })).toBeFocused();
    await expect(productCard(page, arc).price).toBeHidden();
  });
}

test("each price fits at the reference aspect ratio with reduced motion", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1332, height: 750 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/shop");
  for (const product of catalog) {
    const { trigger, stage, price } = productCard(page, product);
    await trigger.click();
    await expect(stage).toHaveAttribute("data-phase", "fallback");
    await expect(price).toBeInViewport({ ratio: 1 });
  }
});

test("changing motion preference interrupts the break and keeps the price", async ({
  page,
}) => {
  await page.goto("/shop");
  const { trigger, stage, price } = await ready(page);
  await trigger.click();
  await expect(trigger).toHaveAttribute("aria-disabled", "true");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(stage).toHaveAttribute("data-phase", "fallback");
  await expect(price).toBeVisible();
  await expect(productCard(page, vase).price).toBeHidden();
});

test("leaving mid-break cleans up the reveal for a fresh visit", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/shop");
  const { trigger, stage, price, card } = await ready(page);
  await trigger.click();
  await expect(trigger).toHaveAttribute("aria-disabled", "true");
  await card.getByRole("link", { name: arc.name }).click();
  await expect(
    page.getByRole("heading", { name: arc.name, level: 1 }),
  ).toBeVisible();
  await expect(page.getByText(arc.price)).toBeVisible();
  await page.goBack();
  await expect(trigger).toBeVisible();
  await expect(stage).toHaveAttribute("data-phase", "locked");
  await expect(price).toBeHidden();
  expect(errors).toEqual([]);
});

test("details display consistent products, prices, and back links", async ({
  page,
}) => {
  await page.goto("/shop");
  for (const product of catalog) {
    const { card } = productCard(page, product);
    await card.getByRole("link", { name: product.name }).click();
    await expect(page).toHaveURL(new RegExp(`/shop/${product.slug}$`));
    await expect(
      page.getByRole("heading", { name: product.name, level: 1 }),
    ).toBeVisible();
    await expect(page.getByText(product.price)).toBeVisible();
    await expect(page.getByText("Demo price", { exact: true })).toBeVisible();
    await expect(page.getByRole("main").getByRole("img")).toHaveAttribute(
      "src",
      `/assets/products/${product.slug}.webp`,
    );
    await page.getByRole("link", { name: "Back to Shop" }).click();
    await expect(
      page.getByRole("heading", { name: "Shop", level: 1 }),
    ).toBeVisible();
  }
  expect((await page.request.get("/shop/unknown-product")).status()).toBe(404);
});

test("unsupported clipping still reveals the selected price", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const supports = CSS.supports.bind(CSS);
    CSS.supports = (property: string, value?: string) => {
      if (property === "clip-path") return false;
      return value === undefined
        ? supports(property)
        : supports(property, value);
    };
  });
  await page.goto("/shop");
  const { trigger, stage, price } = await ready(page, vase);
  await trigger.click();
  await expect(stage).toHaveAttribute("data-phase", "fallback");
  await expect(price).toBeVisible();
  await expect(productCard(page, arc).price).toBeHidden();
});

test.describe("touch catalog", () => {
  test.use({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
  });

  test("taps reveal three products in one row without overflow", async ({
    page,
  }) => {
    await page.goto("/shop");
    for (const product of [dome, vase, arc]) {
      const { card, trigger, stage, price } = await ready(page, product);
      const object = card.getByRole("img");
      const filename =
        product === arc ? "arc-candleholder.webp" : `${product.slug}-320w.webp`;
      await expect
        .poll(() =>
          object.evaluate(
            (image: HTMLImageElement) => new URL(image.currentSrc).pathname,
          ),
        )
        .toBe(`/assets/products/${filename}`);
      await trigger.tap();
      await expect(price).toBeVisible();
      await expect(stage).toHaveAttribute("data-phase", "revealed");
    }
    await expect(
      page.getByText("Tap the glass to reveal the price."),
    ).toBeHidden();

    for (const width of [390, 320, 768]) {
      await page.setViewportSize({ width, height: 844 });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width);
      const cards = await Promise.all(
        catalog.map(({ name }) =>
          page.getByRole("article", { name }).boundingBox(),
        ),
      );
      const [left, middle, right] = cards;
      if (!left || !middle || !right) throw new Error("Missing catalog card");
      expect(left.x + left.width).toBeLessThanOrEqual(middle.x);
      expect(middle.x + middle.width).toBeLessThanOrEqual(right.x);
      expect(right.x + right.width).toBeLessThanOrEqual(width);
      expect(left.y + left.height).toBeCloseTo(middle.y + middle.height, 0);
      expect(middle.y + middle.height).toBeCloseTo(right.y + right.height, 0);
    }
  });
});

test("hydration keeps the price a shopper opened natively and exposes purchasing", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (
      message.type() === "error" ||
      /hydration|did not match/i.test(message.text())
    )
      errors.push(message.text());
  });

  let releaseScripts: () => void = () => {};
  const gate = new Promise<void>((resolve) => {
    releaseScripts = resolve;
  });
  await page.route(/\/_next\/static\/.*\.js(?:\?|$)/, async (route) => {
    await gate;
    await route.continue();
  });

  const { card, trigger, price } = productCard(page, dome);
  const add = card.getByRole("button", { name: "Add to cart — Dome Lamp" });
  try {
    await page.goto("/shop", { waitUntil: "commit" });
    await trigger.press("Enter");
    await expect(price).toBeVisible();
    await expect(trigger).toBeFocused();
    await expect(add).toHaveCount(0);
  } finally {
    releaseScripts();
  }

  await expect(add).toBeVisible();
  await expect(price).toBeFocused();
  await expect(productCard(page, arc).price).toBeHidden();
  await expect(productCard(page, vase).price).toBeHidden();
  await add.click();
  await expect(page.getByRole("link", { name: "Cart, 1 item" })).toBeVisible();
  expect(errors).toEqual([]);
});

test.describe("static disclosure", () => {
  test.use({ javaScriptEnabled: false });

  test("each price and details route works without JavaScript", async ({
    page,
  }) => {
    await page.goto("/shop");
    for (const product of [vase, arc, dome]) {
      const { trigger, price } = productCard(page, product);
      await expect(price).toBeHidden();
      await trigger.click();
      await expect(price).toBeVisible();
    }
    await productCard(page, vase)
      .card.getByRole("link", { name: vase.name })
      .click();
    await expect(
      page.getByRole("heading", { name: vase.name, level: 1 }),
    ).toBeVisible();
    await expect(page.getByText(vase.price)).toBeVisible();
  });

  test("native keyboard disclosure keeps focus and can close again", async ({
    page,
  }) => {
    await page.goto("/shop");
    const { trigger, price } = productCard(page, arc);
    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(price).toBeVisible();
    await expect(trigger).toBeFocused();
    await expect(trigger).toHaveAccessibleName(`Hide price — ${arc.name}`);
    await page.keyboard.press("Space");
    await expect(price).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(trigger).toHaveAccessibleName(`${prompt} — ${arc.name}`);
  });
});
