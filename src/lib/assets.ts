import manifest from "@/asset-manifest";

export function getAssetImage(id: string) {
  const asset = manifest.assets.find((entry) => entry.id === id);

  if (!asset?.path || !asset.dimensions) {
    return null;
  }

  return {
    src: `/${asset.path.slice("public/".length)}`,
    width: asset.dimensions.width,
    height: asset.dimensions.height,
  };
}

export function getResponsiveAssetImage(id: string) {
  const asset = manifest.assets.find((entry) => entry.id === id);
  const image = getAssetImage(id);

  if (!asset || !image) return null;

  const variants = "variants" in asset ? (asset.variants ?? []) : [];
  const srcSet = [
    `${image.src} ${image.width}w`,
    ...variants.map(
      ({ path, dimensions }) =>
        `/${path.slice("public/".length)} ${dimensions.width}w`,
    ),
  ].join(", ");

  return { image, srcSet };
}
