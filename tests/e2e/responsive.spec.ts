import { expect, test } from "@playwright/test";
import sharp from "sharp";

test("the hero artwork leaves the copy and action clear", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const tray = page.locator("img[data-hero-tray]");
  const vase = page.getByRole("img", {
    name: /chrome vase with a red anthurium/i,
  });
  const copy = page.getByText("Design objects with character", { exact: true });
  const action = page.getByRole("link", { name: "Shop collection" });
  await expect(vase).toBeInViewport();
  await expect(action).toBeInViewport();
  await tray.evaluate(async (image) => {
    await Promise.all([
      (image as HTMLImageElement).decode(),
      document.fonts.ready,
    ]);
  });

  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  const controls = await action.boundingBox();
  if (!controls) throw new Error("The hero action is missing");
  expect(controls.height).toBeGreaterThanOrEqual(44);

  const copyBounds = await copy.evaluate((paragraph) => {
    const text = document.createRange();
    text.selectNodeContents(paragraph);
    const { x, y, width, height } = text.getBoundingClientRect();
    return { x, y, width, height };
  });
  const dpr = await page.evaluate(() => devicePixelRatio);
  // Capture the tray's actual coverage without other compositor layers.
  // Visibility leaves the stage geometry and its overflow clipping in place.
  const trayLayer = await page.screenshot({
    scale: "device",
    omitBackground: true,
    style: `
      html, body { background: transparent !important; }
      body * { visibility: hidden !important; }
      img[data-hero-tray] { visibility: visible !important; }
    `,
  });
  const { channels } = await sharp(trayLayer).stats();
  expect(channels[3]?.max, "The isolated tray must be painted").toBe(255);

  for (const { x, y, width, height } of [copyBounds, controls]) {
    const region = {
      left: Math.floor(x * dpr),
      top: Math.floor(y * dpr),
      width: Math.floor(width * dpr),
      height: Math.floor(height * dpr),
    };
    const coverage = await sharp(trayLayer)
      .extract(region)
      .extractChannel("alpha")
      .raw()
      .toBuffer();
    expect(
      // One 8-bit alpha level cannot change a composited color by more than one level.
      coverage.some((alpha) => alpha > 1),
      "Tray pixels render behind the hero copy or action",
    ).toBe(false);
  }
});

test("reduced motion keeps the hero and navigation usable", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const menu = page.getByRole("button", { name: "Menu" });
  await menu.click();
  await expect(
    page.getByRole("navigation", { name: "Site menu" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Objects of Protest" }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () =>
        document
          .getAnimations()
          .filter(
            ({ effect }) =>
              effect instanceof KeyframeEffect &&
              effect.target?.closest("main, body > header") &&
              Number(effect.getComputedTiming().activeDuration) > 0,
          ).length,
    ),
  ).toBe(0);
});
