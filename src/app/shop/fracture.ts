import type { GlassPlateGeometry } from "./plate-geometry";

export type Point = { x: number; y: number };

const center: Point = { x: 50, y: 50 };

function between(
  start: Point,
  end: Point,
  fraction: number,
  offset = 0,
): Point {
  return {
    x: start.x + (end.x - start.x) * fraction - (end.y - start.y) * offset,
    y: start.y + (end.y - start.y) * fraction + (end.x - start.x) * offset,
  };
}

function path(points: Point[]) {
  return points
    .map(
      ({ x, y }, index) =>
        `${index === 0 ? "M" : "L"}${x.toFixed(2)} ${y.toFixed(2)}`,
    )
    .join(" ");
}

export function getImpact(
  x: number,
  y: number,
  geometry: GlassPlateGeometry,
): Point {
  const angle = (-geometry.rotation / 180) * Math.PI;
  const [scaleX, scaleY] = geometry.stretch ?? [1, 1];
  const dx = (x - center.x) / scaleX;
  const dy = (y - center.y + (geometry.rise ?? 0)) / scaleY;
  const localX = dx * Math.cos(angle) - dy * Math.sin(angle);
  const localY = dx * Math.sin(angle) + dy * Math.cos(angle);
  const [radiusX, radiusY] = geometry.impactRadius;
  const distance = Math.hypot(localX / radiusX, localY / radiusY);
  return between(
    center,
    { x: center.x + localX, y: center.y + localY },
    1 / Math.max(1, distance),
  );
}

export function fractureGlass(impact: Point, geometry: GlassPlateGeometry) {
  const outline = geometry.outline.split(" ").map((pair) => {
    const [x, y] = pair.split(",").map(Number);
    return { x, y };
  });
  const fractures = geometry.rays.map((degrees, index) => {
    const rimIndex =
      ((Math.round((degrees / 360) * outline.length) % outline.length) +
        outline.length) %
      outline.length;
    const edge = outline[rimIndex];
    const kinks = [
      between(
        impact,
        edge,
        0.1 + (index % 4) * 0.04,
        index % 2 ? 0.023 : -0.02,
      ),
      between(
        impact,
        edge,
        0.37 + (index % 3) * 0.08,
        index % 2 ? -0.026 : 0.029,
      ),
    ];
    return { edge, kinks, rimIndex };
  });

  return fractures.map(({ edge, kinks, rimIndex }, index) => {
    const next = fractures[(index + 1) % fractures.length];
    const [first, second] = kinks;
    const [nextFirst, nextSecond] = next.kinks;
    const steps = (next.rimIndex - rimIndex + outline.length) % outline.length;
    const rim = Array.from(
      { length: steps + 1 },
      (_, step) => outline[(rimIndex + step) % outline.length],
    );
    const splitRim = index % 3 !== 2;
    const junction = splitRim ? second : between(first, second, 0.28);
    const branchEnd = splitRim
      ? nextSecond
      : between(junction, nextSecond, 0.72, 0.11);
    const bend = between(junction, branchEnd, 0.51, index % 2 ? -0.14 : 0.13);
    const pieces = splitRim
      ? [
          [second, ...rim, nextSecond, bend],
          [impact, first, second, bend, nextSecond, nextFirst],
        ]
      : [[impact, first, second, ...rim, nextSecond, nextFirst]];

    return {
      crack: path([impact, ...kinks, edge]),
      branch: path([junction, bend, branchEnd]),
      hairline: path([first, between(first, nextFirst, 0.49, 0.18), nextFirst]),
      pieces,
    };
  });
}
