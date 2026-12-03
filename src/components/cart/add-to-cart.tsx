"use client";

import { useState } from "react";
import { MAX_CART_QUANTITY } from "@/domain/cart";
import { useCartStore } from "./cart-provider";
import styles from "./add-to-cart.module.css";

export function AddToCart({
  productId,
  productName,
  compact = false,
}: {
  productId: string;
  productName: string;
  compact?: boolean;
}) {
  const ready = useCartStore((state) => state.ready);
  const quantity = useCartStore(
    (state) =>
      state.items.find((item) => item.productId === productId)?.quantity ?? 0,
  );
  const add = useCartStore((state) => state.add);
  const [interacted, setInteracted] = useState(false);
  const atLimit = quantity >= MAX_CART_QUANTITY;

  if (!ready) return null;

  return (
    <div className={compact ? styles.compact : styles.control}>
      <button
        type="button"
        aria-label={`Add to cart — ${productName}`}
        aria-disabled={atLimit}
        onClick={() => {
          if (add(productId)) setInteracted(true);
        }}
      >
        Add to cart
      </button>
      {atLimit && !interacted && (
        <p className={styles.feedback}>{MAX_CART_QUANTITY} in cart (max).</p>
      )}
      <p className={styles.feedback} role="status">
        {interacted && `${quantity} in cart${atLimit ? " (max)" : ""}.`}
      </p>
    </div>
  );
}
