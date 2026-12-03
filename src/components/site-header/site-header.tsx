import Link from "next/link";
import { CartLink } from "./cart-link";
import { Menu } from "./menu";
import { navigationLinks } from "./navigation-links";
import styles from "./site-header.module.css";

export function SiteHeader() {
  return (
    <header className={styles.header}>
      <Link href="/" className={styles.brand} aria-label="OOP. — Home">
        <svg
          className={styles.wordmark}
          width="55"
          height="42"
          viewBox="0 0 55 42"
          fill="currentColor"
          aria-hidden="true"
          focusable="false"
        >
          <path
            fillRule="evenodd"
            d="M7.8 1C3.2 1 1 3.5 1 8.2v25.6C1 38.5 3.2 41 7.8 41h1.7c4.6 0 6.8-2.5 6.8-7.2V8.2C16.3 3.5 14.1 1 9.5 1H7.8Zm.9 5.7c-.8 0-1.1.5-1.1 1.5v25.6c0 1 .3 1.5 1.1 1.5s1.1-.5 1.1-1.5V8.2c0-1-.3-1.5-1.1-1.5Zm16.4-5.7c-4.6 0-6.8 2.5-6.8 7.2v25.6c0 4.7 2.2 7.2 6.8 7.2h1.7c4.6 0 6.8-2.5 6.8-7.2V8.2c0-4.7-2.2-7.2-6.8-7.2h-1.7Zm.9 5.7c-.8 0-1.1.5-1.1 1.5v25.6c0 1 .3 1.5 1.1 1.5s1.1-.5 1.1-1.5V8.2c0-1-.3-1.5-1.1-1.5Zm9.7-5.5h8.2c5 0 7.1 2.4 7.1 7.2v11.2c0 4.8-2.1 7.2-7.1 7.2h-1.7v14h-6.5V1.2Zm6.5 5.7v14.2h1.1c.9 0 1.2-.5 1.2-1.5V8.4c0-1-.3-1.5-1.2-1.5h-1.1ZM49 35h5.5v5.8H49V35Z"
          />
        </svg>
      </Link>

      <nav className={styles.desktopNav} aria-label="Main navigation">
        {navigationLinks.map(({ href, label }) => (
          <Link
            className={styles.navLink}
            href={href}
            key={href}
            prefetch={false}
          >
            {label}
          </Link>
        ))}
      </nav>

      <div className={styles.actions}>
        <CartLink />
        <Menu />
      </div>
    </header>
  );
}
