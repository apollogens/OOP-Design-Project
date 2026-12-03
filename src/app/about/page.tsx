import type { Metadata } from "next";
import Image from "next/image";
import { getResponsiveAssetImage } from "@/lib/assets";
import styles from "./about.module.css";

export const metadata: Metadata = {
  title: "About — OOP.",
  description:
    "The idea behind Objects of Protest, a conceptual storefront for design objects with character.",
};

export default function About() {
  const plate = getResponsiveAssetImage("about-plate");

  return (
    <main id="main-content" tabIndex={-1} className={styles.page} data-about="">
      <div className={styles.editorial}>
        <header className={styles.masthead}>
          <h1 className={styles.title}>About</h1>
          <p id="about-brand">OOP. — Design objects with character</p>
        </header>
        <section className={styles.copy} aria-labelledby="about-brand">
          <p>
            We design objects that bring emotion, form, and a story to the
            spaces we live in.
          </p>
          <p className={styles.secondary}>
            We pair classical aesthetics with contemporary design and an eye for
            detail.
          </p>
        </section>
        {plate && (
          <picture className={styles.plate}>
            <source
              srcSet={plate.srcSet}
              sizes="(max-width: 35rem) 105vw, (max-width: 47rem) 35rem, (max-width: 90rem) 51vw, 46rem"
            />
            <Image {...plate.image} alt="" loading="eager" unoptimized />
          </picture>
        )}
      </div>
    </main>
  );
}
