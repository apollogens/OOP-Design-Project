"use client";

import Image from "next/image";
import {
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { fractureGlass, getImpact, type Point } from "./fracture";
import { animateGlass } from "./glass-motion";
import type { GlassPlateGeometry } from "./plate-geometry";
import styles from "./shop.module.css";

const sequence = {
  impact: { duration: 90, next: "cracking" },
  cracking: { duration: 260, next: "shattering" },
  shattering: { duration: 890, next: "revealed" },
} as const;

type Breaking = keyof typeof sequence;
type Phase = Breaking | "locked" | "focused" | "revealed" | "fallback";
type Props = {
  plate: { src: string; width: number; height: number };
  geometry: GlassPlateGeometry;
  productName: string;
  price: string;
  caption: ReactNode;
  cartAction: ReactNode;
  loading: "eager" | "lazy";
  children: ReactNode;
};

function isBreaking(phase: Phase): phase is Breaking {
  return Object.hasOwn(sequence, phase);
}

export function GlassReveal({
  plate,
  geometry,
  productName,
  price,
  caption,
  cartAction,
  loading,
  children,
}: Props) {
  const [phase, setPhase] = useState<Phase>("locked");
  const [impact, setImpact] = useState<Point | null>(null);
  const details = useRef<HTMLDetailsElement>(null);
  const trigger = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const priceLabel = useRef<HTMLParagraphElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const plateImage = useRef<HTMLImageElement>(null);
  const running = useRef(false);
  const outlineId = useId();
  const breaking = isBreaking(phase);
  const revealed = phase === "revealed" || phase === "fallback";

  const finish = useCallback(
    (result: "revealed" | "fallback", keyboard = false) => {
      running.current = false;
      const restoreFocus = document.activeElement === trigger.current;
      if (details.current) details.current.open = true;
      setPhase(result);
      setImpact(null);
      if (keyboard || restoreFocus) {
        priceLabel.current?.focus({ preventScroll: !keyboard });
      }
    },
    [],
  );

  useEffect(() => {
    // Keep a disclosure the user opened before the client code was ready.
    if (details.current?.open) finish("fallback");
  }, [finish]);

  useEffect(() => {
    if (!isBreaking(phase)) return;

    const { duration, next } = sequence[phase];
    const timer = window.setTimeout(() => {
      if (!running.current) return;
      if (next === "revealed") finish(next);
      else setPhase(next);
    }, duration);
    return () => window.clearTimeout(timer);
  }, [phase, finish]);

  useEffect(() => {
    if (!breaking) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    function interrupt() {
      if (motion.matches || document.hidden) finish("fallback");
    }

    motion.addEventListener("change", interrupt);
    document.addEventListener("visibilitychange", interrupt);
    interrupt();
    return () => {
      motion.removeEventListener("change", interrupt);
      document.removeEventListener("visibilitychange", interrupt);
    };
  }, [breaking, finish]);

  function activate(event: MouseEvent<HTMLElement>) {
    if (details.current?.open && !revealed) return;
    event.preventDefault();
    if (running.current || revealed) return;

    const keyboard = event.detail === 0;
    if (
      keyboard ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !window.CSS?.supports("clip-path", "polygon(0 0, 100% 0, 0 100%)") ||
      !window.CSS?.supports("animation-name", "shatter") ||
      !plateImage.current?.naturalWidth ||
      !stage.current
    ) {
      finish("fallback", keyboard);
      return;
    }

    const box = stage.current.getBoundingClientRect();
    running.current = true;
    setImpact(
      getImpact(
        ((event.clientX - box.left) / box.width) * 100,
        ((event.clientY - box.top) / box.height) * 100,
        geometry,
      ),
    );
    setPhase("impact");
  }

  const fragments = useMemo(
    () => impact && fractureGlass(impact, geometry),
    [impact, geometry],
  );

  useLayoutEffect(() => {
    if (
      phase !== "shattering" ||
      !impact ||
      !fragments ||
      !canvas.current ||
      !plateImage.current
    )
      return;

    const stop = animateGlass(
      canvas.current,
      plateImage.current,
      fragments.flatMap(({ pieces }) => pieces),
      impact,
      geometry.imageWidth,
      sequence.shattering.duration,
    );
    if (stop) return stop;

    const frame = requestAnimationFrame(() => finish("fallback"));
    return () => cancelAnimationFrame(frame);
  }, [phase, impact, fragments, geometry.imageWidth, finish]);

  return (
    <div
      className={styles.display}
      data-phase={phase}
      style={
        {
          "--glass-outline": `polygon(${geometry.outline
            .split(" ")
            .map((point) => point.replace(",", "% ") + "%")
            .join(", ")})`,
          "--plate-width": `${geometry.imageWidth}%`,
          "--plate-turn": `${geometry.rotation}deg`,
          "--plate-scale": (geometry.stretch ?? [1, 1]).join(", "),
          "--plate-rise": `-${geometry.rise ?? 0}%`,
        } as CSSProperties
      }
    >
      <details
        className={styles.disclosure}
        ref={details}
        suppressHydrationWarning
      >
        <summary
          className={styles.trigger}
          ref={trigger}
          aria-disabled={breaking || revealed || undefined}
          tabIndex={revealed ? -1 : undefined}
          onFocus={() =>
            setPhase((value) => (value === "locked" ? "focused" : value))
          }
          onBlur={() =>
            setPhase((value) => (value === "focused" ? "locked" : value))
          }
          onClick={activate}
        >
          <span className={styles.prompt}>
            <svg aria-hidden="true" viewBox="0 0 24 26" fill="none">
              <path
                d="M5 8h14l2 15H3L5 8Zm4 2V5a3 3 0 0 1 6 0v5"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
            </svg>
            <span className={styles.openPrompt}>Break to reveal the price</span>
            <span className={styles.closePrompt}>Hide price</span>
            <span className={styles.promptProduct}>{` — ${productName}`}</span>
          </span>
        </summary>
        <p className={styles.price} ref={priceLabel} tabIndex={-1}>
          {price}
        </p>
      </details>
      {caption}

      <div className={styles.stage} ref={stage}>
        {children}
        <div className={styles.glass} aria-hidden="true">
          <Image
            {...plate}
            className={styles.plate}
            alt=""
            loading={loading}
            unoptimized
            ref={plateImage}
            onError={() => finish("fallback")}
          />
        </div>

        {impact && fragments && (
          <div className={styles.effects} aria-hidden="true">
            <div className={styles.effectPlane}>
              {phase === "shattering" ? (
                <canvas className={styles.shards} ref={canvas} />
              ) : (
                <svg
                  className={styles.cracks}
                  viewBox="0 0 100 100"
                  style={
                    {
                      "--impact-duration": `${sequence.impact.duration}ms`,
                      "--crack-duration": `${sequence.cracking.duration}ms`,
                      transformOrigin: `${impact.x}% ${impact.y}%`,
                    } as CSSProperties
                  }
                >
                  <defs>
                    <clipPath id={outlineId}>
                      <polygon points={geometry.outline} />
                    </clipPath>
                  </defs>
                  <g clipPath={`url(#${outlineId})`}>
                    <g
                      className={styles.impactGlint}
                      transform={`translate(${impact.x} ${impact.y})`}
                    >
                      <circle r="1.75" opacity=".48" />
                      <path d="M-9 .15 -1 -.6 -.1 -6 .55 -.65 7 -.2 .6 .45 .3 4 -.6 .65Z" />
                      <circle r=".95" />
                    </g>
                    {phase === "cracking" &&
                      fragments.map(({ crack, branch, hairline }, index) => (
                        <g
                          className={styles.fracture}
                          key={crack}
                          style={
                            {
                              "--crack-delay": `${(index % 5) * 11}ms`,
                            } as CSSProperties
                          }
                        >
                          <path d={crack} pathLength="1" />
                          <path d={branch} pathLength="1" />
                          <path d={hairline} pathLength="1" />
                        </g>
                      ))}
                  </g>
                </svg>
              )}
            </div>
          </div>
        )}
      </div>
      <div className={styles.cartAction}>{revealed && cartAction}</div>
    </div>
  );
}
