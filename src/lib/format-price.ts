import type { ProductPrice } from "@/domain/products";

export function formatPrice({ minorUnits, currency }: ProductPrice) {
  const hasFraction = minorUnits % 100 !== 0;
  return new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency,
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(minorUnits / 100);
}
