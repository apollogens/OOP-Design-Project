type Collection = Readonly<{
  slug: string;
  name: string;
  description: string;
  visualId: string;
}>;

export const collections = [
  {
    slug: "fluid-forms",
    name: "Fluid Forms",
    description: "Vases / Bowls / Sculptures",
    visualId: "fluid-vase",
  },
  {
    slug: "light-objects",
    name: "Light Objects",
    description: "Lamps / Candleholders / Sconces",
    visualId: "dome-lamp",
  },
  {
    slug: "decor-essentials",
    name: "Decor Essentials",
    description: "Trays / Accessories / Accents",
    visualId: "sculptural-bowl",
  },
] as const satisfies readonly Collection[];

export type CollectionSlug = (typeof collections)[number]["slug"];

export function getCollection(slug: string | string[] | undefined) {
  return collections.find((collection) => collection.slug === slug);
}

export function collectionShopHref(slug: CollectionSlug) {
  return `/shop?collection=${slug}`;
}
