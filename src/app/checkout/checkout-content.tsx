"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useCartStore } from "@/components/cart/cart-provider";
import { type CartSummary, summarizeCart } from "@/domain/cart";
import { formatPrice } from "@/lib/format-price";
import styles from "./checkout.module.css";

function CheckoutSummary({ summary }: { summary: CartSummary }) {
  return (
    <section
      className={styles.summary}
      aria-labelledby="checkout-summary-title"
    >
      <h2 id="checkout-summary-title">Order summary</h2>
      <ul className={styles.lines} role="list">
        {summary.lines.map(({ product, quantity, lineTotalMinorUnits }) => (
          <li key={product.id}>
            <span>
              {product.name}{" "}
              <span className={styles.quantity}>× {quantity}</span>
            </span>
            <span>
              {formatPrice({
                currency: product.price.currency,
                minorUnits: lineTotalMinorUnits,
              })}
            </span>
          </li>
        ))}
      </ul>
      <dl className={styles.total}>
        <dt>
          Total ({summary.totalUnits}{" "}
          {summary.totalUnits === 1 ? "item" : "items"})
        </dt>
        <dd>
          {formatPrice({
            currency: "RUB",
            minorUnits: summary.totalMinorUnits,
          })}
        </dd>
      </dl>
    </section>
  );
}

export function CheckoutContent() {
  const ready = useCartStore((state) => state.ready);
  const items = useCartStore((state) => state.items);
  const storageStatus = useCartStore((state) => state.storageStatus);
  const confirm = useCartStore((state) => state.confirm);
  const [confirmed, setConfirmed] = useState<CartSummary | null>(null);
  const confirmationHeading = useRef<HTMLHeadingElement>(null);
  const summary = confirmed ?? summarizeCart(items);

  useEffect(() => {
    if (confirmed) confirmationHeading.current?.focus();
  }, [confirmed]);

  return (
    <>
      <noscript>
        <p className={styles.noScript}>Demo checkout requires JavaScript.</p>
        <Link className={styles.back} href="/shop" prefetch={false}>
          <span aria-hidden="true">←</span> Return to Shop
        </Link>
      </noscript>
      {!ready ? (
        <p className={styles.loading} role="status">
          Loading cart…
        </p>
      ) : summary.totalUnits === 0 ? (
        <section
          className={styles.empty}
          aria-labelledby="checkout-empty-title"
        >
          <h2 id="checkout-empty-title">Your cart is empty.</h2>
          <Link className={styles.back} href="/shop" prefetch={false}>
            <span aria-hidden="true">←</span> Return to Shop
          </Link>
        </section>
      ) : (
        <div className={styles.layout}>
          <section
            className={styles.intro}
            aria-labelledby="checkout-intro-title"
          >
            {confirmed ? (
              <>
                <h2
                  id="checkout-intro-title"
                  tabIndex={-1}
                  ref={confirmationHeading}
                >
                  Demo order confirmed
                </h2>
                <p>The simulation is complete. Your cart is now empty.</p>
                {storageStatus === "unavailable" && (
                  <p>
                    A previously saved cart may reappear after reloading because
                    browser storage is unavailable.
                  </p>
                )}
              </>
            ) : (
              <>
                <h2 id="checkout-intro-title">Demo checkout</h2>
                <p id="checkout-description">
                  This checkout simulates order confirmation in your browser
                  using only the items in your cart.
                </p>
              </>
            )}
          </section>
          <CheckoutSummary summary={summary} />
          <div className={styles.actions}>
            {confirmed ? (
              <Link className={styles.back} href="/shop" prefetch={false}>
                <span aria-hidden="true">←</span> Return to Shop
              </Link>
            ) : (
              <>
                <button
                  type="button"
                  className={styles.confirm}
                  aria-describedby="checkout-description"
                  onClick={() => {
                    const order = confirm();
                    if (order) setConfirmed(order);
                  }}
                >
                  Confirm demo order <span aria-hidden="true">→</span>
                </button>
                <Link className={styles.back} href="/cart" prefetch={false}>
                  <span aria-hidden="true">←</span> Back to Cart
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
