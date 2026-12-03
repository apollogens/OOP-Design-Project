import { Buffer } from "node:buffer";
import { createHash } from "node:crypto";
import {
  lstat,
  mkdir,
  readFile,
  readdir,
  realpath,
  writeFile,
} from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath, URL } from "node:url";
import sharp from "sharp";

const root = await realpath(fileURLToPath(new URL("..", import.meta.url)));
const local = join(root, ".local");
const publicImages = join(root, "public", "assets");
const maximumEdge = 960;
const maximumBytes = 250_000;
const responsiveProfiles = new Map([
  [
    "fluid-vase-home",
    new Map([
      [320, 84],
      [512, 84],
      [640, 84],
      [1145, 86],
    ]),
  ],
  [
    "hero-tray",
    new Map([
      [480, 84],
      [640, 84],
      [1280, 84],
      [1774, 84],
    ]),
  ],
  [
    "collection-frame",
    new Map([
      [384, 86],
      [560, 86],
      [768, 86],
    ]),
  ],
  [
    "about-plate",
    new Map([
      [320, 86],
      [480, 86],
      [640, 86],
      [768, 86],
    ]),
  ],
  [
    "fluid-vase",
    new Map([
      [320, 86],
      [512, 86],
    ]),
  ],
  [
    "dome-lamp",
    new Map([
      [320, 86],
      [512, 86],
      [640, 86],
    ]),
  ],
  [
    "sculptural-bowl",
    new Map([
      [320, 86],
      [512, 86],
      [640, 86],
    ]),
  ],
]);
const homeVaseWidth = 800;
const glassPlates = new Set(["glass-scallop", "glass-ornate", "glass-oval"]);

async function verifyPath(path, type) {
  const stat = await lstat(path);
  if ((await realpath(path)) !== path || !stat[type]()) {
    throw new Error(
      `Unexpected ${type === "isFile" ? "file" : "directory"}: ${path}`,
    );
  }
}

async function inspect(data, format) {
  const image = sharp(data);
  const {
    width,
    height,
    format: actualFormat,
    hasAlpha,
  } = await image.metadata();

  if (
    actualFormat !== format ||
    !hasAlpha ||
    !width ||
    !height ||
    width > 8192 ||
    height > 8192
  ) {
    throw new Error(
      `Expected a decodable ${format} image with an alpha channel`,
    );
  }

  const alpha = await image.extractChannel("alpha").raw().toBuffer();
  let edgeAlpha = Math.max(
    ...alpha.subarray(0, width),
    ...alpha.subarray(-width),
  );
  for (let row = 1; row < height - 1; row++) {
    edgeAlpha = Math.max(
      edgeAlpha,
      alpha[row * width],
      alpha[row * width + width - 1],
    );
  }
  const maximumEdgeAlpha = format === "png" ? 16 : 1;
  if (!alpha.some((value) => value >= 240) || edgeAlpha > maximumEdgeAlpha) {
    throw new Error(
      "Expected opaque subject pixels and transparent canvas edges",
    );
  }

  return {
    dimensions: { width, height },
    bytes: data.length,
    sha256: createHash("sha256").update(data).digest("hex"),
    edgeAlpha,
  };
}

async function composeHomeVase(input) {
  const { data: source, info } = await sharp(input)
    .toColourspace("srgb")
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  const pixels = Buffer.alloc(source.length);

  for (let y = 0; y < height; y++) {
    // Keep the original bloom and vase surfaces. Shift their proportions
    // smoothly through the stem without putting a seam across the cutout.
    const position = Math.max(0, Math.min(1, (y / height - 0.31) / 0.23));
    const blend = position * position * (3 - 2 * position);
    const scale = 1.18 - 0.43 * blend;
    const shift = width * (-0.095 + 0.114 * blend);
    const row = y * width * channels;

    for (let x = 0; x < width; x++) {
      const sample = (x - shift) / scale;
      const left = Math.floor(sample);
      if (left < 0 || left >= width - 1) continue;

      const first = row + left * channels;
      const second = first + channels;
      const rightWeight = sample - left;
      const leftAlpha = source[first + 3] * (1 - rightWeight);
      const rightAlpha = source[second + 3] * rightWeight;
      const alpha = leftAlpha + rightAlpha;
      if (alpha < 0.5) continue;

      const destination = row + x * channels;
      for (let channel = 0; channel < 3; channel++) {
        pixels[destination + channel] = Math.round(
          (source[first + channel] * leftAlpha +
            source[second + channel] * rightAlpha) /
            alpha,
        );
      }
      pixels[destination + 3] = Math.round(alpha);
    }
  }

  return sharp(pixels, { raw: { width, height, channels } }).png().toBuffer();
}

async function gradeGlass(input) {
  const { data, info } = await sharp(input)
    .toColourspace("srgb")
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { height, channels } = info;
  const luminance = await sharp(data, { raw: info })
    .removeAlpha()
    .blur(Math.max(1, height / 240))
    .toColourspace("b-w")
    .raw()
    .toBuffer();

  // Keep the fine bevel highlights while reducing the diffuse grey in the glass.
  for (let pixel = 0; pixel < luminance.length; pixel++) {
    const offset = pixel * channels;
    const alpha = data[offset + 3];
    if (!alpha) continue;

    const light = (data[offset] + data[offset + 1] + data[offset + 2]) / 3;
    const detail = light - luminance[pixel];
    const highlight = Math.max(
      0,
      Math.min(1, (light + 1.6 * detail - 206) / 46),
    );
    const shadow = Math.max(0, Math.min(1, (170 - light - detail) / 68));
    const transmission =
      0.39 + 0.61 * highlight + 0.13 * shadow * (1 - highlight);
    data[offset + 3] = Math.round(alpha * transmission);

    const tone = light + 0.45 * detail + 7;
    data[offset] = Math.max(0, Math.min(255, tone + 6));
    data[offset + 1] = Math.max(0, Math.min(255, tone + 1));
    data[offset + 2] = Math.max(0, Math.min(255, tone - 8));
  }

  return sharp(data, { raw: info }).png().toBuffer();
}

async function prepare(id, requestedWidth) {
  const homeVase = id === "fluid-vase-home";
  const glassPlate = glassPlates.has(id);
  const alphaQuality = id === "glass-oval" ? 61 : glassPlate ? 72 : 100;
  const variantWidth =
    requestedWidth === undefined ? undefined : Number(requestedWidth);
  const width = variantWidth ?? (homeVase ? homeVaseWidth : undefined);
  const quality =
    variantWidth === undefined
      ? 86
      : responsiveProfiles.get(id)?.get(variantWidth);
  if (
    !id ||
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) ||
    (variantWidth !== undefined && String(variantWidth) !== requestedWidth) ||
    !quality
  ) {
    throw new Error(
      "Usage: npm run assets:prepare -- <asset-id> [variant-width]",
    );
  }

  const masterId = homeVase ? "fluid-vase" : id;
  const master = join(local, "masters", `${masterId}.png`);
  await verifyPath(master, "isFile");
  const input = await readFile(master);
  const source = await inspect(input, "png");
  let composed = input;
  if (homeVase) composed = await composeHomeVase(input);
  if (glassPlate) composed = await gradeGlass(input);
  // The smallest About image needs more room for the downsampled plate edge.
  const edgePadding =
    id === "about-plate" && width === 320 ? 12 : source.edgeAlpha > 1 ? 8 : 0;
  const padded = edgePadding
    ? await sharp(composed)
        .extend({
          top: edgePadding,
          right: edgePadding,
          bottom: edgePadding,
          left: edgePadding,
          background: "#0000",
        })
        .png()
        .toBuffer()
    : composed;
  const dimensions =
    width === undefined
      ? { width: maximumEdge, height: maximumEdge }
      : { width };
  const resized = sharp(padded).resize({
    ...dimensions,
    fit: "inside",
    withoutEnlargement: true,
  });
  let output = await resized
    .clone()
    .webp({ quality, alphaQuality, effort: 5 })
    .toBuffer();
  if (output.length > maximumBytes && width === undefined) {
    output = await resized
      .webp({ quality: 74, alphaQuality, effort: 5 })
      .toBuffer();
  }
  const derivative = await inspect(output, "webp");
  if (width !== undefined && derivative.dimensions.width !== width) {
    throw new Error(
      `The master does not provide a ${width}px derivative: ${id}`,
    );
  }
  if (derivative.bytes > maximumBytes) {
    throw new Error(
      `Optimize ${id} before promotion (over ${maximumBytes} bytes)`,
    );
  }

  const derivatives = join(local, "derivatives");
  await verifyPath(local, "isDirectory");
  await mkdir(derivatives).catch((error) => {
    if (error.code !== "EEXIST") throw error;
  });
  await verifyPath(derivatives, "isDirectory");
  const name = variantWidth ? `${id}-${variantWidth}w.webp` : `${id}.webp`;
  await writeFile(join(derivatives, name), output, { flag: "wx" });
  console.log(JSON.stringify({ id, name, source, derivative }, null, 2));
}

async function checkDerivative(asset, maximumDimensions) {
  const { path, format, dimensions, bytes, sha256, publicationStatus } = asset;
  const file = join(root, path);
  await verifyPath(file, "isFile");
  const actual = await inspect(await readFile(file), format);

  if (
    format !== "webp" ||
    publicationStatus !== "eligible" ||
    dimensions.width !== actual.dimensions.width ||
    dimensions.height !== actual.dimensions.height ||
    dimensions.width > maximumDimensions.width ||
    dimensions.height > maximumDimensions.height ||
    bytes !== actual.bytes ||
    bytes > maximumBytes ||
    sha256 !== actual.sha256
  ) {
    throw new Error(`Asset metadata, size, or fingerprint mismatch: ${path}`);
  }
}

async function check() {
  const manifestPath = join(root, "assets", "manifest.json");
  await verifyPath(manifestPath, "isFile");
  const { assets, additional } = JSON.parse(
    await readFile(manifestPath, "utf8"),
  );
  const paths = new Set();
  const ids = new Set();

  for (const asset of assets) {
    const { id, path, variants = [], master } = asset;
    if (
      typeof id !== "string" ||
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) ||
      ids.has(id) ||
      !["products", "materials"].some(
        (directory) => path === `public/assets/${directory}/${id}.webp`,
      )
    ) {
      throw new Error(`Invalid publishable asset manifest entry: ${id}`);
    }

    await checkDerivative(asset, { width: maximumEdge, height: maximumEdge });
    ids.add(id);
    paths.add(path);

    const widths = responsiveProfiles.get(id);
    const seenWidths = new Set([asset.dimensions.width]);
    for (const variant of variants) {
      const width = variant.dimensions?.width;
      if (
        !widths?.has(width) ||
        seenWidths.has(width) ||
        variant.path !== path.replace(/\.webp$/, `-${width}w.webp`)
      ) {
        throw new Error(`Invalid responsive variant: ${id} at ${width}px`);
      }
      await checkDerivative(variant, master.dimensions);
      seenWidths.add(width);
      paths.add(variant.path);
    }
  }

  for (const directory of ["products", "materials"]) {
    const folder = join(publicImages, directory);
    const present = await lstat(folder).catch((error) => {
      if (error.code === "ENOENT") return null;
      throw error;
    });
    if (!present) continue;

    await verifyPath(folder, "isDirectory");
    for (const entry of await readdir(folder)) {
      if (!paths.has(`public/assets/${directory}/${entry}`)) {
        throw new Error(`Unmanifested public asset: ${directory}/${entry}`);
      }
    }
  }

  for (const id of ["fluid-vase", "dome-lamp", "arc-candleholder"]) {
    if (!paths.has(`public/assets/products/${id}.webp`)) {
      throw new Error(`Missing primary product: ${id}`);
    }
  }

  const social = additional.find(({ id }) => id === "social-preview");
  const socialPath = join(root, "public", "social-preview.jpg");
  await verifyPath(socialPath, "isFile");
  const socialBytes = await readFile(socialPath);
  const socialImage = await sharp(socialBytes).metadata();
  if (
    social?.path !== "public/social-preview.jpg" ||
    social.publicationStatus !== "eligible" ||
    social.format !== "jpeg" ||
    socialImage.format !== social.format ||
    socialImage.width !== social.dimensions.width ||
    socialImage.height !== social.dimensions.height ||
    socialImage.width !== 1200 ||
    socialImage.height !== 630 ||
    socialImage.exif ||
    social.bytes !== socialBytes.length ||
    social.sha256 !== createHash("sha256").update(socialBytes).digest("hex")
  ) {
    throw new Error("Social preview metadata or fingerprint mismatch");
  }
  console.log(
    `Verified ${paths.size} WebP assets and the social preview JPEG.`,
  );
}

switch (process.argv[2]) {
  case "prepare":
    await prepare(process.argv[3], process.argv[4]);
    break;
  case "check":
    await check();
    break;
  default:
    throw new Error("Usage: product-assets.mjs <prepare|check>");
}
