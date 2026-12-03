import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { collections, collectionShopHref } from "@/domain/collections";
import { getResponsiveAssetImage } from "@/lib/assets";
import styles from "./collections.module.css";

export const metadata: Metadata = { title: "Collections — OOP." };

// Budget extra source pixels for the landscape frame stretched to a square.
const frameSizes =
  "(max-width: 34rem) 120vw, (max-width: 62rem) 65vw, (max-width: 104rem) 53vw, 52rem";
const objectSizes =
  "(max-width: 34rem) 74vw, (max-width: 62rem) 37vw, (max-width: 104rem) 25vw, 26rem";
const vaseSizes =
  "(max-width: 34rem) 53vw, (max-width: 62rem) 27vw, (max-width: 104rem) 17.7vw, 18.3rem";

export default function CollectionsPage() {
  const frame = getResponsiveAssetImage("collection-frame");

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className={styles.page}
      data-collections=""
    >
      <header className={styles.intro}>
        <h1>Collections</h1>
        <p>
          <span>Curated sets</span> <span>of objects</span>{" "}
          <span>with a shared mood</span>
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

      <ul className={styles.gallery}>
        {collections.map(({ slug, name, description, visualId }, index) => {
          const visual = getResponsiveAssetImage(visualId);
          const titleId = `collection-${slug}`;
          const descriptionId = `${titleId}-description`;
          const loading = index === 0 ? "eager" : "lazy";

          return (
            <li className={styles.collection} key={slug}>
              <Link
                className={styles.link}
                href={collectionShopHref(slug)}
                aria-labelledby={titleId}
                aria-describedby={descriptionId}
                prefetch={false}
                data-collection={slug}
              >
                {frame && (
                  <picture className={styles.frame} aria-hidden="true">
                    <source srcSet={frame.srcSet} sizes={frameSizes} />
                    <Image
                      {...frame.image}
                      alt=""
                      unoptimized
                      loading={loading}
                    />
                  </picture>
                )}

                <div className={styles.copy}>
                  <span className={styles.number} aria-hidden="true">
                    {String(index + 1).padStart(2, "0")} /
                  </span>
                  <h2 id={titleId}>
                    {name.split(" ").map((word) => (
                      <span key={word}>{word} </span>
                    ))}
                  </h2>
                  <p id={descriptionId}>{description}</p>
                  <span className={styles.arrow} aria-hidden="true">
                    →
                  </span>
                </div>

                {visual && (
                  <div className={styles.artwork} aria-hidden="true">
                    <picture className={styles.visual}>
                      <source
                        srcSet={visual.srcSet}
                        sizes={
                          visualId === "fluid-vase" ? vaseSizes : objectSizes
                        }
                      />
                      <Image
                        {...visual.image}
                        alt=""
                        unoptimized
                        loading={loading}
                      />
                    </picture>
                  </div>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
