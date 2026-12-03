"use client";

import Image from "next/image";
import Link from "next/link";
import {
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useCartStore } from "@/components/cart/cart-provider";
import {
  type CartSummary,
  MAX_CART_QUANTITY,
  summarizeCart,
} from "@/domain/cart";
import type { getResponsiveAssetImage } from "@/lib/assets";
import { formatPrice } from "@/lib/format-price";
import styles from "./cart.module.css";

type Props = {
  children: ReactNode;
  images: Record<string, ReturnType<typeof getResponsiveAssetImage>>;
};

function OrderSummary({
  subtotalMinorUnits,
  totalMinorUnits,
  totalUnits,
  saved,
}: Pick<
  CartSummary,
  "subtotalMinorUnits" | "totalMinorUnits" | "totalUnits"
> & {
  saved: boolean;
}) {
  return (
    <aside className={styles.order} aria-labelledby="cart-order-title">
      <h2 id="cart-order-title">Order</h2>
      <dl className={styles.totals}>
        <div>
          <dt>Items ({totalUnits})</dt>
          <dd>
            {formatPrice({ minorUnits: subtotalMinorUnits, currency: "RUB" })}
          </dd>
        </div>
        <div className={styles.finalTotal}>
          <dt>Total</dt>
          <dd>
            {formatPrice({ minorUnits: totalMinorUnits, currency: "RUB" })}
          </dd>
        </div>
      </dl>
      <Link className={styles.checkout} href="/checkout" prefetch={false}>
        Go to checkout <span aria-hidden="true">→</span>
      </Link>
      <p className={styles.orderNote}>Demo checkout</p>
      {saved && <p className={styles.saved}>Saved in this browser</p>}
    </aside>
  );
}

export function CartContent({ children, images }: Props) {
  const ready = useCartStore((state) => state.ready);
  const storageStatus = useCartStore((state) => state.storageStatus);
  const items = useCartStore((state) => state.items);
  const increment = useCartStore((state) => state.increment);
  const decrement = useCartStore((state) => state.decrement);
  const remove = useCartStore((state) => state.remove);
  const summary = summarizeCart(items);
  const [announcement, setAnnouncement] = useState("");
  const announcementTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const removeButtons = useRef(new Map<string, HTMLButtonElement>());
  const continueLink = useRef<HTMLAnchorElement>(null);
  const nextFocus = useRef<string | null | undefined>(undefined);

  useEffect(
    () => () => {
      if (announcementTimer.current !== null)
        clearTimeout(announcementTimer.current);
    },
    [],
  );

  useLayoutEffect(() => {
    if (nextFocus.current === undefined) return;
    const target = nextFocus.current
      ? removeButtons.current.get(nextFocus.current)
      : continueLink.current;
    target?.focus();
    nextFocus.current = undefined;
  }, [items]);

  function announce(message: string) {
    if (announcementTimer.current !== null)
      clearTimeout(announcementTimer.current);
    announcementTimer.current = setTimeout(() => setAnnouncement(message), 200);
  }

  return (
    <div className={styles.layout}>
      {children}
      <div className={styles.contents}>
        <noscript>
          <p className={styles.noScript}>
            Cart and demo checkout require JavaScript.
          </p>
        </noscript>
        {!ready && (
          <p className={styles.loading} role="status">
            Loading cart…
          </p>
        )}
        {ready && summary.lines.length === 0 && (
          <p className={styles.empty} id="cart-empty">
            Your cart is empty.
          </p>
        )}
        {ready && summary.lines.length > 0 && (
          <ul className={styles.items} role="list" aria-label="Cart items">
            {summary.lines.map(
              ({ product, quantity, lineTotalMinorUnits }, index) => {
                const { id, name, category, price, imageDescription } = product;
                const titleId = `cart-product-${id}`;
                const asset = images[id];
                return (
                  <li key={id}>
                    <article
                      className={styles.item}
                      aria-labelledby={titleId}
                      data-cart-product={id}
                    >
                      {asset && (
                        <picture className={styles.artwork}>
                          <source
                            srcSet={asset.srcSet}
                            sizes="(max-width: 40rem) 23vw, 11rem"
                          />
                          <Image
                            {...asset.image}
                            alt={imageDescription}
                            unoptimized
                            loading={index === 0 ? "eager" : "lazy"}
                          />
                        </picture>
                      )}
                      <div className={styles.identity}>
                        <h2 id={titleId}>
                          <Link href={`/shop/${id}`} prefetch={false}>
                            {name}
                          </Link>
                        </h2>
                        <p>{category}</p>
                      </div>
                      <div className={styles.itemValues}>
                        <div
                          className={styles.quantity}
                          role="group"
                          aria-label={`${name} quantity`}
                        >
                          <button
                            type="button"
                            aria-disabled={quantity === 1}
                            aria-label={`Decrease ${name} quantity`}
                            onClick={() => {
                              if (decrement(id))
                                announce(`${name} quantity: ${quantity - 1}.`);
                            }}
                          >
                            −
                          </button>
                          <span>{quantity}</span>
                          <button
                            type="button"
                            aria-disabled={quantity === MAX_CART_QUANTITY}
                            aria-label={`Increase ${name} quantity`}
                            onClick={() => {
                              if (increment(id))
                                announce(`${name} quantity: ${quantity + 1}.`);
                            }}
                          >
                            +
                          </button>
                        </div>
                        <dl className={styles.prices}>
                          <div
                            className={
                              quantity === 1
                                ? styles.linePrice
                                : styles.unitPrice
                            }
                          >
                            <dt
                              className={
                                quantity === 1
                                  ? styles.visuallyHidden
                                  : undefined
                              }
                            >
                              Unit price
                            </dt>
                            <dd>{formatPrice(price)}</dd>
                          </div>
                          {quantity > 1 && (
                            <div className={styles.linePrice}>
                              <dt className={styles.visuallyHidden}>
                                Line total
                              </dt>
                              <dd>
                                {formatPrice({
                                  currency: price.currency,
                                  minorUnits: lineTotalMinorUnits,
                                })}
                              </dd>
                            </div>
                          )}
                        </dl>
                      </div>
                      <button
                        ref={(button) => {
                          if (button) removeButtons.current.set(id, button);
                          else removeButtons.current.delete(id);
                        }}
                        className={styles.remove}
                        type="button"
                        aria-label={`Remove ${name}`}
                        onClick={() => {
                          nextFocus.current =
                            (
                              summary.lines[index + 1] ??
                              summary.lines[index - 1]
                            )?.product.id ?? null;
                          if (remove(id)) announce(`${name} removed.`);
                          else nextFocus.current = undefined;
                        }}
                      >
                        <span aria-hidden="true">×</span>
                      </button>
                    </article>
                  </li>
                );
              },
            )}
          </ul>
        )}
        {ready && storageStatus === "recovered" && (
          <p className={styles.notice}>
            Some saved cart data could not be restored.
          </p>
        )}
        {ready && storageStatus === "unavailable" && (
          <p className={styles.notice}>
            Cart changes are available for this session. Browser storage is
            unavailable.
          </p>
        )}
        <Link
          ref={continueLink}
          aria-describedby={
            ready && summary.totalUnits === 0 ? "cart-empty" : undefined
          }
          className={styles.continue}
          href="/shop"
          prefetch={false}
        >
          <span aria-hidden="true">←</span> Continue shopping
        </Link>
        <p className={styles.visuallyHidden} role="status" aria-atomic="true">
          {announcement}
        </p>
      </div>
      {ready && summary.totalUnits > 0 && (
        <OrderSummary {...summary} saved={storageStatus === "available"} />
      )}
    </div>
  );
}
