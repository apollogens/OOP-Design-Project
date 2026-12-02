import Image from "next/image";
import { getProductImage, products } from "@/domain/products";
import styles from "./page.module.css";

export default function Home() {
  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <span className={styles.wordmark}>OOP.</span>
      </header>
      <main>
        <div className={styles.hero}>
          <h1 className={styles.title}>
            <span className={styles.editorial}>Objects</span>{" "}
            <span className={styles.condensed}>of Protest</span>
          </h1>
          <p className={styles.tagline}>Design objects with character</p>
        </div>
        <ul className={styles.products} aria-label="Design objects">
          {products.map((product) => {
            const image = getProductImage(product.id);

            return (
              <li className={styles.product} key={product.id}>
                {image && (
                  <Image
                    {...image}
                    className={styles.productImage}
                    alt={product.imageDescription}
                    unoptimized
                  />
                )}
                <span className={styles.productName}>{product.name}</span>
              </li>
            );
          })}
        </ul>
      </main>
    </div>
  );
}
