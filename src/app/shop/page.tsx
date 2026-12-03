import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { AddToCart } from "@/components/cart/add-to-cart";
import { getCollection } from "@/domain/collections";
import { products } from "@/domain/products";
import { getAssetImage, getResponsiveAssetImage } from "@/lib/assets";
import { formatPrice } from "@/lib/format-price";
import { GlassReveal } from "./glass-reveal";
import { plateGeometry } from "./plate-geometry";
import styles from "./shop.module.css";

type Props = { searchParams: Promise<{ collection?: string | string[] }> };

export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  const collection = getCollection((await searchParams).collection);
  return {
    title: collection ? `${collection.name} — Shop — OOP.` : "Shop — OOP.",
  };
}

export default async function Shop({ searchParams }: Props) {
  const collection = getCollection((await searchParams).collection);
  const catalog = collection
    ? products.filter((product) => product.collection === collection.slug)
    : products;
  const narrowProductSize = !collection
    ? "25vw"
    : catalog.length === 1
      ? "min(75vw, 14.25rem)"
      : "38vw";
  return (
    <main id="main-content" tabIndex={-1} className={styles.shop} data-shop="">
      <header className={styles.intro}>
        <h1>Shop</h1>
        <p>
          <span>Design objects</span> <span>for interiors</span>{" "}
          <span>with character</span>
        </p>
        <svg
          className={styles.orbit}
          aria-hidden="true"
          viewBox="0 0 228 104"
          fill="none"
        >
          <ellipse
            cx="114"
            cy="54"
            rx="116"
            ry="24"
            transform="rotate(-21 114 54)"
            stroke="currentColor"
          />
          <path
            d="M114 3c2 18 5 22 24 24-19 2-22 6-24 24-2-18-5-22-24-24 19-2 22-6 24-24Z"
            fill="currentColor"
          />
        </svg>
      </header>

      {collection && (
        <div className={styles.collectionIntro}>
          <h2>{collection.name}</h2>
          <nav aria-label="Catalog navigation">
            <Link href="/shop" prefetch={false}>
              All products
            </Link>
            <Link href="/collections" prefetch={false}>
              Browse collections
            </Link>
          </nav>
          {catalog.length === 0 && (
            <p>This collection is a design concept. No products are listed.</p>
          )}
        </div>
      )}

      <div
        className={styles.catalog}
        data-count={collection ? catalog.length : undefined}
        key={collection?.slug ?? "all"}
      >
        {catalog.map((product, index) => {
          const asset = getResponsiveAssetImage(product.id);
          const plate = getAssetImage(product.glass);
          const price = formatPrice(product.price);
          const nameId = `${product.id}-name`;
          const cartAction = (
            <AddToCart
              productId={product.id}
              productName={product.name}
              compact
            />
          );
          const loading = index === 0 ? "eager" : "lazy";
          const caption = (
            <h2 className={styles.caption} id={nameId}>
              <Link href={`/shop/${product.id}`} prefetch={false}>
                {product.name}
                <svg aria-hidden="true" viewBox="0 0 24 16" fill="none">
                  <path
                    d="M1 8h20m-6-6 6 6-6 6"
                    stroke="currentColor"
                    strokeWidth="1.25"
                  />
                </svg>
              </Link>
            </h2>
          );
          const productImage = asset && (
            <picture>
              <source
                media="(max-width: 39rem)"
                sizes={narrowProductSize}
                srcSet={asset.srcSet}
              />
              <Image
                {...asset.image}
                alt={product.imageDescription}
                className={styles.product}
                loading={loading}
                unoptimized
              />
            </picture>
          );

          return (
            <article
              className={styles.card}
              key={product.id}
              data-product={product.id}
              aria-labelledby={nameId}
            >
              {plate ? (
                <GlassReveal
                  plate={plate}
                  geometry={plateGeometry[product.glass]}
                  productName={product.name}
                  price={price}
                  caption={caption}
                  cartAction={cartAction}
                  loading={loading}
                >
                  {productImage}
                </GlassReveal>
              ) : (
                <div className={styles.display}>
                  {caption}
                  <div className={styles.stage}>{productImage}</div>
                  <p className={styles.price}>{price}</p>
                  <div className={styles.cartAction}>{cartAction}</div>
                </div>
              )}
            </article>
          );
        })}
      </div>
      {catalog.length > 0 && (
        <p className={styles.touchHint}>Tap the glass to reveal the price.</p>
      )}
      {catalog.length > 0 && (
        <noscript>
          <p>Enable JavaScript to add products to the demo cart.</p>
        </noscript>
      )}
    </main>
  );
}
