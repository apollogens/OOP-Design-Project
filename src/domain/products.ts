import manifest from "@/asset-manifest";

export const products = [
  {
    id: "fluid-vase",
    name: "Fluid Vase",
    imageDescription: "Asymmetrical chrome vase with a red anthurium",
  },
  {
    id: "dome-lamp",
    name: "Dome Lamp",
    imageDescription: "Polished chrome mushroom lamp with a warm glow",
  },
  {
    id: "arc-candleholder",
    name: "Arc Candleholder",
    imageDescription: "Curved chrome candleholder with a lit ivory taper",
  },
] as const;

export function getProductImage(id: (typeof products)[number]["id"]) {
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
