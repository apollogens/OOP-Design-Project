import type { Metadata } from "next";
import { CheckoutContent } from "./checkout-content";
import styles from "./checkout.module.css";

export const metadata: Metadata = {
  title: "Checkout — OOP.",
  robots: { index: false, follow: true },
};

export default function CheckoutPage() {
  return (
    <main id="main-content" tabIndex={-1} className={styles.page}>
      <h1 className={styles.title}>Checkout</h1>
      <CheckoutContent />
    </main>
  );
}
