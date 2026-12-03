import type { Point } from "./fracture";

type Shard = {
  points: Point[];
  center: Point;
  velocity: Point;
  depth: number;
  pitch: number;
  yaw: number;
  roll: number;
  delay: number;
};

function buildShard(points: Point[], impact: Point, index: number): Shard {
  const center = points.reduce(
    (sum, point) => ({
      x: sum.x + point.x / points.length,
      y: sum.y + point.y / points.length,
    }),
    { x: 0, y: 0 },
  );
  const angle = Math.atan2(center.y - impact.y, center.x - impact.x);
  const speed = 16 + (index % 5) * 5;
  const sign = index % 2 ? 1 : -1;
  return {
    points,
    center,
    velocity: { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed - 10 },
    depth: 14 + (index % 6) * 7,
    pitch: sign * (2.1 + (index % 4) * 1.2),
    yaw: -sign * (2.3 + (index % 5) * 0.9),
    roll: sign * (0.28 + (index % 7) * 0.18),
    delay:
      (index % 7) * 0.013 +
      Math.hypot(center.x - impact.x, center.y - impact.y) / 1150,
  };
}

function pose(shard: Shard, elapsed: number) {
  const time = Math.max(0, elapsed - shard.delay);
  const pitch = shard.pitch * time;
  const yaw = shard.yaw * time;
  const roll = shard.roll * time;
  const cosPitch = Math.cos(pitch);
  const sinPitch = Math.sin(pitch);
  const cosYaw = Math.cos(yaw);
  const sinYaw = Math.sin(yaw);
  const cosRoll = Math.cos(roll);
  const sinRoll = Math.sin(roll);
  const depth = shard.depth * time - 35 * time * time;
  const offsetX = shard.center.x + shard.velocity.x * time;
  const offsetY = shard.center.y + shard.velocity.y * time + 143 * time * time;

  function project(point: Point) {
    const x = point.x - shard.center.x;
    const y = point.y - shard.center.y;
    const pitchedY = y * cosPitch;
    const pitchedZ = y * sinPitch;
    const yawedX = x * cosYaw + pitchedZ * sinYaw;
    const z = depth - x * sinYaw + pitchedZ * cosYaw;
    const perspective = 180 / (180 - z);
    return {
      x:
        50 +
        (offsetX - 50 + yawedX * cosRoll - pitchedY * sinRoll) * perspective,
      y:
        50 +
        (offsetY - 50 + yawedX * sinRoll + pitchedY * cosRoll) * perspective,
    };
  }

  return {
    shard,
    depth,
    time,
    project,
    thickness: 0.18 + 0.49 * Math.abs(sinYaw),
  };
}

function outline(context: CanvasRenderingContext2D, points: Point[]) {
  context.beginPath();
  points.forEach(({ x, y }, index) => {
    if (index === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
  });
  context.closePath();
}

export function animateGlass(
  canvas: HTMLCanvasElement,
  texture: HTMLImageElement,
  pieces: Point[][],
  impact: Point,
  imageWidth: number,
  duration: number,
) {
  const renderer = canvas.getContext("2d");
  if (!renderer || !canvas.clientWidth || !texture.naturalWidth) return null;

  const context = renderer;
  const pixels = Math.min(
    960,
    Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2)),
  );
  canvas.width = pixels;
  canvas.height = pixels;
  const shards = pieces.map((points, index) =>
    buildShard(points, impact, index),
  );
  let frame = 0;
  let start: number | undefined;

  function draw(timestamp: number) {
    start ??= timestamp;
    const elapsed = timestamp - start;
    const poses = shards
      .map((shard) => pose(shard, elapsed / 1000))
      .sort((a, b) => a.depth - b.depth);
    context.setTransform(pixels / 100, 0, 0, pixels / 100, 0, 0);
    context.clearRect(0, 0, 100, 100);

    for (const { shard, time, project, thickness } of poses) {
      const points = shard.points.map(project);
      const center = project(shard.center);
      const east = project({ x: shard.center.x + 1, y: shard.center.y });
      const south = project({ x: shard.center.x, y: shard.center.y + 1 });

      context.save();
      context.globalAlpha = Math.min(
        1,
        Math.max(0, (duration - elapsed) / 125),
      );
      outline(context!, points);
      context.lineWidth = thickness;
      context.strokeStyle = `rgba(105, 78, 55, ${Math.min(0.28, 0.11 + time * 0.76)})`;
      context.stroke();
      context.clip();
      context.save();
      context.transform(
        east.x - center.x,
        east.y - center.y,
        south.x - center.x,
        south.y - center.y,
        center.x,
        center.y,
      );
      context.drawImage(
        texture,
        (100 - imageWidth) / 2 - shard.center.x,
        -shard.center.y,
        imageWidth,
        100,
      );
      context.restore();
      context.lineWidth = thickness * 0.9;
      context.strokeStyle = `rgba(255, 252, 235, ${0.44 + 0.39 * Math.abs(Math.cos(shard.yaw * time * 2))})`;
      context.stroke();
      context.restore();
    }
    if (elapsed < duration) frame = requestAnimationFrame(draw);
  }

  draw(performance.now());
  return () => cancelAnimationFrame(frame);
}
