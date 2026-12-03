import Link from "next/link";
import styles from "./not-found.module.css";

export default function NotFound() {
  return (
    <main id="main-content" tabIndex={-1} className={styles.page}>
      <h1>Page not found</h1>
      <p>The requested page or product is unavailable.</p>
      <Link href="/shop" prefetch={false}>
        Browse the Shop <span aria-hidden="true">→</span>
      </Link>
    </main>
  );
}
