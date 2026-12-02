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

async function prepare(id) {
  if (!id || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) {
    throw new Error("Usage: npm run assets:prepare -- <asset-id>");
  }

  const master = join(local, "masters", `${id}.png`);
  await verifyPath(master, "isFile");
  const input = await readFile(master);
  const source = await inspect(input, "png");
  // Give low-opacity traces at a master boundary room to fade before resizing.
  const padded =
    source.edgeAlpha <= 1
      ? input
      : await sharp(input)
          .extend({ top: 8, right: 8, bottom: 8, left: 8, background: "#0000" })
          .png()
          .toBuffer();
  const resized = sharp(padded).resize({
    width: maximumEdge,
    height: maximumEdge,
    fit: "inside",
    withoutEnlargement: true,
  });
  let output = await resized
    .clone()
    .webp({ quality: 86, alphaQuality: 100, effort: 5 })
    .toBuffer();
  if (output.length > maximumBytes) {
    output = await resized
      .webp({ quality: 74, alphaQuality: 100, effort: 5 })
      .toBuffer();
  }
  const derivative = await inspect(output, "webp");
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
  await writeFile(join(derivatives, `${id}.webp`), output, { flag: "wx" });
  console.log(JSON.stringify({ id, source, derivative }, null, 2));
}

async function check() {
  const manifestPath = join(root, "assets", "manifest.json");
  await verifyPath(manifestPath, "isFile");
  const { assets } = JSON.parse(await readFile(manifestPath, "utf8"));
  const paths = new Set();
  const ids = new Set();

  for (const asset of assets) {
    const { id, path, format, dimensions, bytes, sha256, publicationStatus } =
      asset;
    if (
      typeof id !== "string" ||
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) ||
      ids.has(id) ||
      !["products", "materials"].some(
        (directory) => path === `public/assets/${directory}/${id}.webp`,
      ) ||
      format !== "webp" ||
      publicationStatus !== "eligible"
    ) {
      throw new Error(`Invalid publishable asset manifest entry: ${id}`);
    }

    const file = join(root, path);
    await verifyPath(file, "isFile");
    const actual = await inspect(await readFile(file), format);
    if (
      dimensions.width !== actual.dimensions.width ||
      dimensions.height !== actual.dimensions.height ||
      Math.max(dimensions.width, dimensions.height) > maximumEdge ||
      bytes !== actual.bytes ||
      bytes > maximumBytes ||
      sha256 !== actual.sha256
    ) {
      throw new Error(`Asset metadata, size, or fingerprint mismatch: ${path}`);
    }
    ids.add(id);
    paths.add(path);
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
  console.log(
    `Verified ${paths.size} public assets, including all three primary products.`,
  );
}

switch (process.argv[2]) {
  case "prepare":
    await prepare(process.argv[3]);
    break;
  case "check":
    await check();
    break;
  default:
    throw new Error("Usage: product-assets.mjs <prepare|check>");
}
