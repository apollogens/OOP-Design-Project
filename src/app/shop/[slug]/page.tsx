import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddToCart } from "@/components/cart/add-to-cart";
import { getCollection } from "@/domain/collections";
import { getProduct, products } from "@/domain/products";
import { getAssetImage } from "@/lib/assets";
import { formatPrice } from "@/lib/format-price";
import styles from "./product.module.css";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return products.map(({ id }) => ({ slug: id }));
}

async function resolveProduct({ params }: Props) {
  const product = getProduct((await params).slug);
  if (!product) notFound();
  return product;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { name, description } = await resolveProduct(props);
  return { title: `${name} — OOP.`, description };
}

export default async function ProductPage(props: Props) {
  const product = await resolveProduct(props);
  const image = getAssetImage(product.id);

  return (
    <main className={styles.page} id="main-content" tabIndex={-1} data-shop="">
      <Link className={styles.back} href="/shop" prefetch={false}>
        <span aria-hidden="true">←</span> Back to Shop
      </Link>
      <article className={styles.editorial}>
        <div className={styles.copy}>
          <p className={styles.category}>
            {product.category} / {getCollection(product.collection)?.name}
          </p>
          <h1>{product.name}</h1>
          <p className={styles.description}>{product.description}</p>
          <p className={styles.price}>
            <span>{formatPrice(product.price)}</span>
            <small>Demo price</small>
          </p>
          <AddToCart productId={product.id} productName={product.name} />
          <noscript>
            <p>Enable JavaScript to add this product to the demo cart.</p>
          </noscript>
        </div>
        {image && (
          <div className={styles.figure}>
            <Image
              {...image}
              alt={product.imageDescription}
              loading="eager"
              unoptimized
            />
          </div>
        )}
      </article>
    </main>
  );
}
