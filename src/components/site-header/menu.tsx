"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { navigationLinks } from "./navigation-links";
import styles from "./site-header.module.css";

export function Menu() {
  const pathname = usePathname();

  return <MenuDisclosure key={pathname} pathname={pathname} />;
}

function MenuDisclosure({ pathname }: { pathname: string }) {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const disclosure = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const restoreFrame = useRef<number | undefined>(undefined);

  useEffect(() => {
    return () => {
      if (restoreFrame.current !== undefined) {
        cancelAnimationFrame(restoreFrame.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!open) return;

    function dismissOutside(event: PointerEvent) {
      const element = disclosure.current;
      if (!element || event.composedPath().includes(element)) return;

      const focusWasInside = element.contains(document.activeElement);
      setOpen(false);

      // Let the pointer move focus to its destination before restoring focus.
      if (focusWasInside) {
        restoreFrame.current = requestAnimationFrame(() => {
          restoreFrame.current = undefined;
          if (document.activeElement === document.body) {
            trigger.current?.focus();
          }
        });
      }
    }

    function dismissOnWindowBlur() {
      setOpen(false);
    }

    document.addEventListener("pointerdown", dismissOutside);
    window.addEventListener("blur", dismissOnWindowBlur);
    return () => {
      document.removeEventListener("pointerdown", dismissOutside);
      window.removeEventListener("blur", dismissOnWindowBlur);
    };
  }, [open]);

  return (
    <div
      className={styles.disclosure}
      ref={disclosure}
      onBlur={(event) => {
        if (
          event.relatedTarget &&
          !event.currentTarget.contains(event.relatedTarget)
        ) {
          setOpen(false);
        }
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.preventDefault();
          event.stopPropagation();
          trigger.current?.focus();
          setOpen(false);
        }
      }}
    >
      <button
        ref={trigger}
        className={styles.trigger}
        type="button"
        aria-label="Menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((expanded) => !expanded)}
      >
        <svg
          width="30"
          height="23"
          viewBox="0 0 30 23"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          aria-hidden="true"
        >
          <path d="M1 5h28M11 11.5h18M1 18h28" />
        </svg>
      </button>
      <nav
        id={menuId}
        className={styles.dropdown}
        aria-label="Site menu"
        data-open={open}
        inert={!open}
      >
        {navigationLinks.map(({ href, label }) => (
          <Link
            className={styles.dropdownLink}
            href={href}
            aria-current={pathname === href ? "page" : undefined}
            key={href}
            prefetch={false}
            onNavigate={() => {
              if (pathname === href) trigger.current?.focus();
              setOpen(false);
            }}
          >
            {label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
