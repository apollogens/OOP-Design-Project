import { getProduct, type products } from "./products.ts";

type CatalogProduct = (typeof products)[number];
type ProductId = CatalogProduct["id"];

export type CartItem = Readonly<{ productId: ProductId; quantity: number }>;
type CartItems = readonly CartItem[];

type CartLine = Readonly<{
  product: CatalogProduct;
  quantity: number;
  lineTotalMinorUnits: number;
}>;

export type CartSummary = Readonly<{
  lines: readonly CartLine[];
  totalUnits: number;
  subtotalMinorUnits: number;
  totalMinorUnits: number;
}>;

export const MAX_CART_QUANTITY = 99;
export const EMPTY_CART: CartItems = Object.freeze([]);

export function isCartQuantity(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= 1 &&
    value <= MAX_CART_QUANTITY
  );
}

export function getCartQuantity(items: CartItems, productId: string): number {
  return items.find((item) => item.productId === productId)?.quantity ?? 0;
}

export function countCartUnits(items: CartItems): number {
  return items.reduce((units, item) => units + item.quantity, 0);
}

export function setCartQuantity(
  items: CartItems,
  productId: string,
  quantity: number,
): CartItems {
  if (!isCartQuantity(quantity)) return items;

  const current = getCartQuantity(items, productId);
  if (current === 0 || current === quantity) return items;

  return items.map((item) =>
    item.productId === productId ? { ...item, quantity } : item,
  );
}

export function addCartItem(
  items: CartItems,
  productId: string,
  quantity: number,
): CartItems {
  const product = getProduct(productId);
  if (!product || !isCartQuantity(quantity)) return items;

  const current = getCartQuantity(items, productId);
  return current
    ? setCartQuantity(items, productId, current + quantity)
    : [...items, { productId: product.id, quantity }];
}

export function removeCartItem(items: CartItems, productId: string): CartItems {
  if (getCartQuantity(items, productId) === 0) return items;
  return items.filter((item) => item.productId !== productId);
}

export function summarizeCart(items: CartItems): CartSummary {
  const lines: CartLine[] = [];
  let totalUnits = 0;
  let subtotalMinorUnits = 0;

  for (const { productId, quantity } of items) {
    const product = getProduct(productId);
    if (!product || !isCartQuantity(quantity)) continue;

    const lineTotalMinorUnits = product.price.minorUnits * quantity;
    lines.push({ product, quantity, lineTotalMinorUnits });
    totalUnits += quantity;
    subtotalMinorUnits += lineTotalMinorUnits;
  }

  return {
    lines,
    totalUnits,
    subtotalMinorUnits,
    totalMinorUnits: subtotalMinorUnits,
  };
}
