import type { Metadata } from "next";
import { products } from "@/domain/products";
import { getResponsiveAssetImage } from "@/lib/assets";
import { CartContent } from "./cart-content";
import styles from "./cart.module.css";

export const metadata: Metadata = {
  title: "Cart — OOP.",
  robots: { index: false, follow: true },
};

export default function CartPage() {
  const images = Object.fromEntries(
    products.map(({ id }) => [id, getResponsiveAssetImage(id)]),
  );

  return (
    <main id="main-content" tabIndex={-1} className={styles.page}>
      <CartContent images={images}>
        <header className={styles.masthead}>
          <h1>Cart</h1>
          <p>
            Objects
            <br />
            of Protest
          </p>
        </header>
      </CartContent>
    </main>
  );
}
