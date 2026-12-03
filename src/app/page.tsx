import Image from "next/image";
import Link from "next/link";
import { fluidVase } from "@/domain/products";
import { getResponsiveAssetImage } from "@/lib/assets";
import styles from "./page.module.css";

export default function Home() {
  const vase =
    getResponsiveAssetImage("fluid-vase-home") ??
    getResponsiveAssetImage(fluidVase.id);
  const tray = getResponsiveAssetImage("hero-tray");

  return (
    <main id="main-content" tabIndex={-1}>
      <section className={styles.hero} aria-labelledby="home-title">
        <div className={styles.copy}>
          <h1 className={styles.title} id="home-title">
            <span className={styles.editorial}>Objects</span>{" "}
            <span className={styles.condensed}>of Protest</span>
          </h1>
          <p className={styles.tagline}>Design objects with character</p>
          <Link className={styles.cta} href="/collections" prefetch={false}>
            Shop collection
            <svg aria-hidden="true" viewBox="0 0 28 12" fill="none">
              <path d="M1 6h25m-5-5 5 5-5 5" stroke="currentColor" />
            </svg>
          </Link>
        </div>

        <div className={styles.stage}>
          <div className={styles.arch} aria-hidden="true" />
          <svg aria-hidden="true" className={styles.spark} viewBox="0 0 48 48">
            <path
              d="M24 0c1.9 18.2 5.8 22.1 24 24C29.8 25.9 25.9 29.8 24 48 22.1 29.8 18.2 25.9 0 24 18.2 22.1 22.1 18.2 24 0Z"
              fill="currentColor"
            />
          </svg>
          {tray && (
            <picture>
              <source
                srcSet={tray.srcSet}
                sizes="(max-width: 800px) 113vw, 87vw"
              />
              <Image
                {...tray.image}
                alt=""
                className={styles.tray}
                loading="eager"
                unoptimized
                data-hero-tray=""
              />
            </picture>
          )}
          {vase && (
            <>
              <div className={styles.contactShadow} aria-hidden="true" />
              <picture>
                <source
                  srcSet={vase.srcSet}
                  sizes="(max-width: 514px) 72vw, (max-width: 800px) 370px, (max-width: 1936px) 38vw, 736px"
                />
                <Image
                  {...vase.image}
                  alt={fluidVase.imageDescription}
                  className={styles.vase}
                  loading="eager"
                  fetchPriority="high"
                  unoptimized
                  data-hero-vase=""
                />
              </picture>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
