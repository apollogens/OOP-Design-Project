export type ProductPrice = Readonly<{
  minorUnits: number;
  currency: "RUB";
}>;

export type GlassPlateId = "glass-scallop" | "glass-ornate" | "glass-oval";

type Product = Readonly<{
  id: string;
  name: string;
  category: string;
  collection: CollectionSlug;
  price: ProductPrice;
  imageDescription: string;
  description: string;
  glass: GlassPlateId;
}>;

const domeLamp = {
  id: "dome-lamp",
  name: "Dome Lamp",
  category: "Lighting",
  collection: "light-objects",
  price: { minorUnits: 305_600, currency: "RUB" },
  imageDescription: "Polished chrome mushroom lamp with a warm glow",
  description:
    "A rounded chrome dome sits above a simple stem, with a warm glow beneath the shade.",
  glass: "glass-scallop",
} as const satisfies Product;

const arcCandleholder = {
  id: "arc-candleholder",
  name: "Arc Candleholder",
  category: "Candleholders",
  collection: "light-objects",
  price: { minorUnits: 274_100, currency: "RUB" },
  imageDescription: "Curved chrome candleholder with a lit ivory taper",
  description:
    "A single, sweeping curve carries an ivory taper at one end and comes to rest on the other.",
  glass: "glass-ornate",
} as const satisfies Product;

export const fluidVase = {
  id: "fluid-vase",
  name: "Fluid Vase",
  category: "Vases",
  collection: "fluid-forms",
  price: { minorUnits: 347_600, currency: "RUB" },
  imageDescription: "Asymmetrical chrome vase with a red anthurium",
  description:
    "An asymmetric vessel with a reflective finish, shown with a single red anthurium.",
  glass: "glass-oval",
} as const satisfies Product;

// Product IDs also serve as route slugs and canonical image references.
export const products = [domeLamp, arcCandleholder, fluidVase] as const;

export function getProduct(slug: string) {
  return products.find(({ id }) => id === slug);
}
import type { CollectionSlug } from "./collections";
