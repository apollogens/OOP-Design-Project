import { expect, test } from "@playwright/test";
import sharp from "sharp";
import manifest from "../../assets/manifest.json";

const heroAssets = manifest.assets.filter(({ id }) =>
  ["fluid-vase-home", "hero-tray"].includes(id),
);
const eligibleImages = heroAssets.flatMap((asset) => [
  asset,
  ...("variants" in asset ? (asset.variants ?? []) : []),
]);

test("responsive hero assets decode at their served WebP dimensions", async ({
  page,
}, testInfo) => {
  const imageResponses = new Map<string, import("@playwright/test").Response>();
  const failures: string[] = [];
  page.on("response", (response) => {
    if (response.request().resourceType() === "image") {
      imageResponses.set(response.url(), response);
    }
  });
  page.on("requestfailed", (request) => {
    if (["image", "font"].includes(request.resourceType()))
      failures.push(request.url());
  });
  await page.goto("/");
  const evidence = await page
    .locator("img[data-hero-vase], img[data-hero-tray]")
    .evaluateAll(async (images: HTMLImageElement[]) => {
      await Promise.all(images.map((image) => image.decode()));
      return images.map((image) => {
        const { width, height } = image.getBoundingClientRect();
        const style = getComputedStyle(image);
        const matrix = new DOMMatrix(
          style.transform === "none" ? undefined : style.transform,
        );
        const layoutWidth = Number.parseFloat(style.width);
        const layoutHeight = Number.parseFloat(style.height);
        const resource = performance
          .getEntriesByName(image.currentSrc, "resource")
          .at(-1) as PerformanceResourceTiming | undefined;
        return {
          currentSrc: image.currentSrc,
          width,
          height,
          layoutWidth,
          layoutHeight,
          transformedWidth: layoutWidth * Math.hypot(matrix.a, matrix.b),
          transformedHeight: layoutHeight * Math.hypot(matrix.c, matrix.d),
          naturalWidth: image.naturalWidth,
          naturalHeight: image.naturalHeight,
          transform: style.transform,
          dpr: devicePixelRatio,
          transferred: resource?.transferSize,
        };
      });
    });
  expect(failures).toEqual([]);
  expect(evidence).toHaveLength(2);
  const measurements = await Promise.all(
    evidence.map(async (image) => {
      const asset = eligibleImages.find(
        ({ path }) => path === `public${new URL(image.currentSrc).pathname}`,
      );
      const response = imageResponses.get(image.currentSrc);
      if (!asset || !response)
        throw new Error(`Unexpected hero image: ${image.currentSrc}`);
      expect(response.ok()).toBe(true);
      expect(image.naturalWidth).toBeGreaterThan(0);
      const payload = await response.body();
      const metadata = await sharp(payload).metadata();
      expect(metadata).toMatchObject({
        format: "webp",
        hasAlpha: true,
        ...asset.dimensions,
      });
      expect(payload.length).toBe(asset.bytes);
      return {
        ...image,
        encodedWidth: metadata.width,
        encodedHeight: metadata.height,
        payload: payload.length,
        widthCoverage: metadata.width / (image.transformedWidth * image.dpr),
        heightCoverage: metadata.height / (image.transformedHeight * image.dpr),
      };
    }),
  );
  await testInfo.attach("hero-image-evidence", {
    body: JSON.stringify(measurements, null, 2),
    contentType: "application/json",
  });
});

test("the bundled heading and interface fonts load", async ({ page }) => {
  await page.goto("/");
  const heading = page.getByRole("heading", { name: "Objects of Protest" });
  const cta = page.getByRole("link", { name: "Shop collection" });
  for (const locator of [
    heading.getByText("Objects", { exact: true }),
    heading.getByText("of Protest"),
    cta,
  ]) {
    const loaded = await locator.evaluate(async (element) => {
      await document.fonts.ready;
      const { fontStyle, fontWeight, fontFamily } = getComputedStyle(element);
      const faces = await document.fonts.load(
        `${fontStyle} ${fontWeight} 24px ${fontFamily}`,
        element.textContent ?? "",
      );
      return (
        faces.length > 0 && faces.every(({ status }) => status === "loaded")
      );
    });
    expect(loaded).toBe(true);
  }
});
