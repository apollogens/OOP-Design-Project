"use client";

import Link from "next/link";
import { useCartStore } from "@/components/cart/cart-provider";
import { selectCartUnits } from "@/components/cart/cart-store";
import styles from "./site-header.module.css";

export function CartLink() {
  const ready = useCartStore((state) => state.ready);
  const count = useCartStore(selectCartUnits);

  return (
    <Link
      href="/cart"
      className={styles.cart}
      aria-label={
        ready ? `Cart, ${count} ${count === 1 ? "item" : "items"}` : "Cart"
      }
      prefetch={false}
    >
      <svg
        width="25"
        height="28"
        viewBox="0 0 25 28"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M4.6 8.3h15.8l1.5 16.3H3.1L4.6 8.3Z" />
        <path d="M8.8 10.1V6a3.7 3.7 0 1 1 7.4 0v4.1" />
      </svg>
      <span aria-hidden="true">{ready ? count : "–"}</span>
    </Link>
  );
}
