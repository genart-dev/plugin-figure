import type { LayerBounds } from "@genart-dev/core";
import type { MannequinRenderer, MannequinRenderOptions, Keypoints, Point2D } from "../shared.js";
import {
  keypointsToPixels,
  computeExtraKeypoints,
  dist,
  midpoint,
  lerp,
  angle,
} from "../shared.js";
import { blocksRenderer } from "./blocks.js";

interface MuscleGroup {
  name: string;
  color: string;
  getPath(kp: Keypoints): Point2D[] | null;
}

function perpOffset(a: Point2D, b: Point2D, offset: number): Point2D {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  if (len === 0) return a;
  return { x: (-dy / len) * offset, y: (dx / len) * offset };
}

function offsetPoint(pt: Point2D, off: Point2D): Point2D {
  return { x: pt.x + off.x, y: pt.y + off.y };
}

function drawMuscle(
  ctx: CanvasRenderingContext2D,
  points: Point2D[],
  color: string,
  alpha: number,
): void {
  if (points.length < 3) return;
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;

  ctx.beginPath();
  ctx.moveTo(points[0]!.x, points[0]!.y);

  // Smooth curve through points
  for (let i = 0; i < points.length; i++) {
    const p0 = points[Math.max(0, i - 1)]!;
    const p1 = points[i]!;
    const p2 = points[Math.min(points.length - 1, i + 1)]!;
    const p3 = points[Math.min(points.length - 1, i + 2)]!;

    if (i === 0) continue;

    const cp1x = p0.x + (p1.x - p0.x) * 0.5;
    const cp1y = p0.y + (p1.y - p0.y) * 0.5;
    const cp2x = p1.x - (p2.x - p0.x) * 0.15;
    const cp2y = p1.y - (p2.y - p0.y) * 0.15;

    ctx.quadraticCurveTo(cp1x, cp1y, p1.x, p1.y);
  }

  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = alpha * 1.5;
  ctx.stroke();
}

function createMuscleGroups(): MuscleGroup[] {
  return [
    // --- Deltoid (left) ---
    {
      name: "deltoidL",
      color: "rgba(180,80,80,0.3)",
      getPath(kp: Keypoints): Point2D[] | null {
        const sh = kp["lShoulder"];
        const el = kp["lElbow"];
        const neck = kp["neck"];
        if (!sh || !el || !neck) return null;
        const r = dist(sh, el) * 0.25;
        const top = lerp(sh, neck, 0.15);
        return [
          { x: top.x - r * 0.3, y: top.y },
          { x: sh.x + r, y: sh.y - r * 0.3 },
          { x: sh.x + r * 0.8, y: sh.y + r * 1.2 },
          lerp(sh, el, 0.35),
          { x: sh.x - r * 0.5, y: sh.y + r * 0.8 },
          { x: top.x - r * 0.5, y: top.y + r * 0.2 },
        ];
      },
    },
    // --- Deltoid (right) ---
    {
      name: "deltoidR",
      color: "rgba(180,80,80,0.3)",
      getPath(kp: Keypoints): Point2D[] | null {
        const sh = kp["rShoulder"];
        const el = kp["rElbow"];
        const neck = kp["neck"];
        if (!sh || !el || !neck) return null;
        const r = dist(sh, el) * 0.25;
        const top = lerp(sh, neck, 0.15);
        return [
          { x: top.x + r * 0.3, y: top.y },
          { x: sh.x - r, y: sh.y - r * 0.3 },
          { x: sh.x - r * 0.8, y: sh.y + r * 1.2 },
          lerp(sh, el, 0.35),
          { x: sh.x + r * 0.5, y: sh.y + r * 0.8 },
          { x: top.x + r * 0.5, y: top.y + r * 0.2 },
        ];
      },
    },
    // --- Pectorals ---
    {
      name: "pec",
      color: "rgba(200,100,80,0.25)",
      getPath(kp: Keypoints): Point2D[] | null {
        const rSh = kp["rShoulder"];
        const lSh = kp["lShoulder"];
        const neck = kp["neck"];
        const midHip = kp["midHip"];
        if (!rSh || !lSh || !neck || !midHip) return null;
        const w = dist(rSh, lSh);
        const top = lerp(neck, midHip, 0.08);
        const bottom = lerp(neck, midHip, 0.35);
        return [
          { x: rSh.x + w * 0.02, y: rSh.y },
          { x: top.x - w * 0.08, y: top.y },
          { x: top.x, y: top.y },
          { x: top.x + w * 0.08, y: top.y },
          { x: lSh.x - w * 0.02, y: lSh.y },
          { x: lSh.x - w * 0.05, y: bottom.y - w * 0.05 },
          { x: top.x, y: bottom.y },
          { x: rSh.x + w * 0.05, y: bottom.y - w * 0.05 },
        ];
      },
    },
    // --- Abdominals ---
    {
      name: "abs",
      color: "rgba(160,120,100,0.2)",
      getPath(kp: Keypoints): Point2D[] | null {
        const rSh = kp["rShoulder"];
        const lSh = kp["lShoulder"];
        const neck = kp["neck"];
        const midHip = kp["midHip"];
        if (!rSh || !lSh || !neck || !midHip) return null;
        const w = dist(rSh, lSh);
        const top = lerp(neck, midHip, 0.35);
        const bottom = lerp(neck, midHip, 0.9);
        const absW = w * 0.28;
        return [
          { x: top.x - absW, y: top.y },
          { x: top.x + absW, y: top.y },
          { x: top.x + absW * 0.9, y: lerp(top, bottom, 0.5).y },
          { x: bottom.x + absW * 0.7, y: bottom.y },
          { x: bottom.x, y: bottom.y + w * 0.03 },
          { x: bottom.x - absW * 0.7, y: bottom.y },
          { x: top.x - absW * 0.9, y: lerp(top, bottom, 0.5).y },
        ];
      },
    },
    // --- External obliques (left) ---
    {
      name: "obliqueL",
      color: "rgba(140,110,130,0.18)",
      getPath(kp: Keypoints): Point2D[] | null {
        const lSh = kp["lShoulder"];
        const lHip = kp["lHip"];
        const neck = kp["neck"];
        const midHip = kp["midHip"];
        if (!lSh || !lHip || !neck || !midHip) return null;
        const ribBottom = lerp(neck, midHip, 0.35);
        // Outer edge follows line from shoulder to hip
        const outerTop = lerp(lSh, lHip, 0.25);
        const outerMid = lerp(lSh, lHip, 0.5);
        const outerBot = lerp(lSh, lHip, 0.75);
        // Inner edge is the abs boundary
        const center = midpoint(lSh, { x: midHip.x, y: midHip.y });
        const w = dist(lSh, lHip) * 0.04;
        return [
          { x: outerTop.x + w * 0.3, y: ribBottom.y },
          { x: outerMid.x + w * 0.5, y: outerMid.y },
          { x: outerBot.x + w * 0.3, y: outerBot.y },
          { x: lHip.x, y: lHip.y - w },
          { x: lerp(lHip, midHip, 0.4).x, y: lHip.y - w },
          { x: lerp(lSh, midHip, 0.6).x, y: ribBottom.y },
        ];
      },
    },
    // --- External obliques (right) ---
    {
      name: "obliqueR",
      color: "rgba(140,110,130,0.18)",
      getPath(kp: Keypoints): Point2D[] | null {
        const rSh = kp["rShoulder"];
        const rHip = kp["rHip"];
        const neck = kp["neck"];
        const midHip = kp["midHip"];
        if (!rSh || !rHip || !neck || !midHip) return null;
        const ribBottom = lerp(neck, midHip, 0.35);
        const outerTop = lerp(rSh, rHip, 0.25);
        const outerMid = lerp(rSh, rHip, 0.5);
        const outerBot = lerp(rSh, rHip, 0.75);
        const w = dist(rSh, rHip) * 0.04;
        return [
          { x: outerTop.x - w * 0.3, y: ribBottom.y },
          { x: outerMid.x - w * 0.5, y: outerMid.y },
          { x: outerBot.x - w * 0.3, y: outerBot.y },
          { x: rHip.x, y: rHip.y - w },
          { x: lerp(rHip, midHip, 0.4).x, y: rHip.y - w },
          { x: lerp(rSh, midHip, 0.6).x, y: ribBottom.y },
        ];
      },
    },
    // --- Latissimus dorsi (left, visible from front as side mass) ---
    {
      name: "latL",
      color: "rgba(120,100,160,0.2)",
      getPath(kp: Keypoints): Point2D[] | null {
        const sh = kp["lShoulder"];
        const hip = kp["lHip"];
        const neck = kp["neck"];
        const midHip = kp["midHip"];
        if (!sh || !hip || !neck || !midHip) return null;
        const ribBottom = lerp(neck, midHip, 0.35);
        const w = dist(sh, hip) * 0.06;
        return [
          { x: sh.x + w * 0.3, y: sh.y + w },
          { x: sh.x + w * 1.0, y: lerp(sh, ribBottom, 0.5).y },
          { x: sh.x + w * 0.6, y: ribBottom.y },
          { x: hip.x + w * 0.2, y: lerp(ribBottom, hip, 0.4).y },
          { x: sh.x - w * 0.2, y: lerp(sh, ribBottom, 0.5).y },
        ];
      },
    },
    // --- Latissimus dorsi (right) ---
    {
      name: "latR",
      color: "rgba(120,100,160,0.2)",
      getPath(kp: Keypoints): Point2D[] | null {
        const sh = kp["rShoulder"];
        const hip = kp["rHip"];
        const neck = kp["neck"];
        const midHip = kp["midHip"];
        if (!sh || !hip || !neck || !midHip) return null;
        const ribBottom = lerp(neck, midHip, 0.35);
        const w = dist(sh, hip) * 0.06;
        return [
          { x: sh.x - w * 0.3, y: sh.y + w },
          { x: sh.x - w * 1.0, y: lerp(sh, ribBottom, 0.5).y },
          { x: sh.x - w * 0.6, y: ribBottom.y },
          { x: hip.x - w * 0.2, y: lerp(ribBottom, hip, 0.4).y },
          { x: sh.x + w * 0.2, y: lerp(sh, ribBottom, 0.5).y },
        ];
      },
    },
    // --- Quadriceps (left) ---
    {
      name: "quadL",
      color: "rgba(100,150,180,0.25)",
      getPath(kp: Keypoints): Point2D[] | null {
        const hip = kp["lHip"];
        const knee = kp["lKnee"];
        if (!hip || !knee) return null;
        const w = dist(hip, knee) * 0.12;
        const perp = perpOffset(hip, knee, 1);
        return [
          offsetPoint(hip, { x: perp.x * w, y: perp.y * w }),
          offsetPoint(lerp(hip, knee, 0.3), { x: perp.x * w * 1.4, y: perp.y * w * 1.4 }),
          offsetPoint(lerp(hip, knee, 0.7), { x: perp.x * w * 1.3, y: perp.y * w * 1.3 }),
          offsetPoint(knee, { x: perp.x * w * 0.5, y: perp.y * w * 0.5 }),
          offsetPoint(knee, { x: -perp.x * w * 0.5, y: -perp.y * w * 0.5 }),
          offsetPoint(lerp(hip, knee, 0.7), { x: -perp.x * w * 0.8, y: -perp.y * w * 0.8 }),
          offsetPoint(lerp(hip, knee, 0.3), { x: -perp.x * w * 0.6, y: -perp.y * w * 0.6 }),
          offsetPoint(hip, { x: -perp.x * w * 0.3, y: -perp.y * w * 0.3 }),
        ];
      },
    },
    // --- Quadriceps (right) ---
    {
      name: "quadR",
      color: "rgba(100,150,180,0.25)",
      getPath(kp: Keypoints): Point2D[] | null {
        const hip = kp["rHip"];
        const knee = kp["rKnee"];
        if (!hip || !knee) return null;
        const w = dist(hip, knee) * 0.12;
        const perp = perpOffset(hip, knee, 1);
        return [
          offsetPoint(hip, { x: perp.x * w, y: perp.y * w }),
          offsetPoint(lerp(hip, knee, 0.3), { x: perp.x * w * 1.4, y: perp.y * w * 1.4 }),
          offsetPoint(lerp(hip, knee, 0.7), { x: perp.x * w * 1.3, y: perp.y * w * 1.3 }),
          offsetPoint(knee, { x: perp.x * w * 0.5, y: perp.y * w * 0.5 }),
          offsetPoint(knee, { x: -perp.x * w * 0.5, y: -perp.y * w * 0.5 }),
          offsetPoint(lerp(hip, knee, 0.7), { x: -perp.x * w * 0.8, y: -perp.y * w * 0.8 }),
          offsetPoint(lerp(hip, knee, 0.3), { x: -perp.x * w * 0.6, y: -perp.y * w * 0.6 }),
          offsetPoint(hip, { x: -perp.x * w * 0.3, y: -perp.y * w * 0.3 }),
        ];
      },
    },
    // --- Calf (left) ---
    {
      name: "calfL",
      color: "rgba(100,160,140,0.25)",
      getPath(kp: Keypoints): Point2D[] | null {
        const knee = kp["lKnee"];
        const ankle = kp["lAnkle"];
        if (!knee || !ankle) return null;
        const w = dist(knee, ankle) * 0.1;
        const perp = perpOffset(knee, ankle, 1);
        return [
          offsetPoint(knee, { x: perp.x * w * 0.5, y: perp.y * w * 0.5 }),
          offsetPoint(lerp(knee, ankle, 0.25), { x: perp.x * w * 1.3, y: perp.y * w * 1.3 }),
          offsetPoint(lerp(knee, ankle, 0.5), { x: perp.x * w * 1.1, y: perp.y * w * 1.1 }),
          offsetPoint(ankle, { x: perp.x * w * 0.3, y: perp.y * w * 0.3 }),
          offsetPoint(ankle, { x: -perp.x * w * 0.3, y: -perp.y * w * 0.3 }),
          offsetPoint(lerp(knee, ankle, 0.5), { x: -perp.x * w * 0.5, y: -perp.y * w * 0.5 }),
          offsetPoint(knee, { x: -perp.x * w * 0.5, y: -perp.y * w * 0.5 }),
        ];
      },
    },
    // --- Calf (right) ---
    {
      name: "calfR",
      color: "rgba(100,160,140,0.25)",
      getPath(kp: Keypoints): Point2D[] | null {
        const knee = kp["rKnee"];
        const ankle = kp["rAnkle"];
        if (!knee || !ankle) return null;
        const w = dist(knee, ankle) * 0.1;
        const perp = perpOffset(knee, ankle, 1);
        return [
          offsetPoint(knee, { x: perp.x * w * 0.5, y: perp.y * w * 0.5 }),
          offsetPoint(lerp(knee, ankle, 0.25), { x: perp.x * w * 1.3, y: perp.y * w * 1.3 }),
          offsetPoint(lerp(knee, ankle, 0.5), { x: perp.x * w * 1.1, y: perp.y * w * 1.1 }),
          offsetPoint(ankle, { x: perp.x * w * 0.3, y: perp.y * w * 0.3 }),
          offsetPoint(ankle, { x: -perp.x * w * 0.3, y: -perp.y * w * 0.3 }),
          offsetPoint(lerp(knee, ankle, 0.5), { x: -perp.x * w * 0.5, y: -perp.y * w * 0.5 }),
          offsetPoint(knee, { x: -perp.x * w * 0.5, y: -perp.y * w * 0.5 }),
        ];
      },
    },
    // --- Bicep (left) ---
    {
      name: "bicepL",
      color: "rgba(180,120,100,0.25)",
      getPath(kp: Keypoints): Point2D[] | null {
        const sh = kp["lShoulder"];
        const el = kp["lElbow"];
        if (!sh || !el) return null;
        const w = dist(sh, el) * 0.12;
        const perp = perpOffset(sh, el, 1);
        return [
          offsetPoint(lerp(sh, el, 0.15), { x: perp.x * w * 0.6, y: perp.y * w * 0.6 }),
          offsetPoint(lerp(sh, el, 0.4), { x: perp.x * w * 1.2, y: perp.y * w * 1.2 }),
          offsetPoint(lerp(sh, el, 0.7), { x: perp.x * w * 1.0, y: perp.y * w * 1.0 }),
          offsetPoint(el, { x: perp.x * w * 0.4, y: perp.y * w * 0.4 }),
          offsetPoint(el, { x: -perp.x * w * 0.3, y: -perp.y * w * 0.3 }),
          offsetPoint(lerp(sh, el, 0.5), { x: -perp.x * w * 0.4, y: -perp.y * w * 0.4 }),
          offsetPoint(lerp(sh, el, 0.15), { x: -perp.x * w * 0.3, y: -perp.y * w * 0.3 }),
        ];
      },
    },
    // --- Bicep (right) ---
    {
      name: "bicepR",
      color: "rgba(180,120,100,0.25)",
      getPath(kp: Keypoints): Point2D[] | null {
        const sh = kp["rShoulder"];
        const el = kp["rElbow"];
        if (!sh || !el) return null;
        const w = dist(sh, el) * 0.12;
        const perp = perpOffset(sh, el, 1);
        return [
          offsetPoint(lerp(sh, el, 0.15), { x: -perp.x * w * 0.6, y: -perp.y * w * 0.6 }),
          offsetPoint(lerp(sh, el, 0.4), { x: -perp.x * w * 1.2, y: -perp.y * w * 1.2 }),
          offsetPoint(lerp(sh, el, 0.7), { x: -perp.x * w * 1.0, y: -perp.y * w * 1.0 }),
          offsetPoint(el, { x: -perp.x * w * 0.4, y: -perp.y * w * 0.4 }),
          offsetPoint(el, { x: perp.x * w * 0.3, y: perp.y * w * 0.3 }),
          offsetPoint(lerp(sh, el, 0.5), { x: perp.x * w * 0.4, y: perp.y * w * 0.4 }),
          offsetPoint(lerp(sh, el, 0.15), { x: perp.x * w * 0.3, y: perp.y * w * 0.3 }),
        ];
      },
    },
    // --- Tricep (left) ---
    {
      name: "tricepL",
      color: "rgba(160,100,120,0.2)",
      getPath(kp: Keypoints): Point2D[] | null {
        const sh = kp["lShoulder"];
        const el = kp["lElbow"];
        if (!sh || !el) return null;
        const w = dist(sh, el) * 0.1;
        const perp = perpOffset(sh, el, 1);
        return [
          offsetPoint(lerp(sh, el, 0.2), { x: -perp.x * w * 0.5, y: -perp.y * w * 0.5 }),
          offsetPoint(lerp(sh, el, 0.5), { x: -perp.x * w * 1.0, y: -perp.y * w * 1.0 }),
          offsetPoint(lerp(sh, el, 0.85), { x: -perp.x * w * 0.7, y: -perp.y * w * 0.7 }),
          offsetPoint(el, { x: -perp.x * w * 0.2, y: -perp.y * w * 0.2 }),
          offsetPoint(lerp(sh, el, 0.6), { x: perp.x * w * 0.1, y: perp.y * w * 0.1 }),
          offsetPoint(lerp(sh, el, 0.2), { x: perp.x * w * 0.1, y: perp.y * w * 0.1 }),
        ];
      },
    },
    // --- Tricep (right) ---
    {
      name: "tricepR",
      color: "rgba(160,100,120,0.2)",
      getPath(kp: Keypoints): Point2D[] | null {
        const sh = kp["rShoulder"];
        const el = kp["rElbow"];
        if (!sh || !el) return null;
        const w = dist(sh, el) * 0.1;
        const perp = perpOffset(sh, el, 1);
        return [
          offsetPoint(lerp(sh, el, 0.2), { x: perp.x * w * 0.5, y: perp.y * w * 0.5 }),
          offsetPoint(lerp(sh, el, 0.5), { x: perp.x * w * 1.0, y: perp.y * w * 1.0 }),
          offsetPoint(lerp(sh, el, 0.85), { x: perp.x * w * 0.7, y: perp.y * w * 0.7 }),
          offsetPoint(el, { x: perp.x * w * 0.2, y: perp.y * w * 0.2 }),
          offsetPoint(lerp(sh, el, 0.6), { x: -perp.x * w * 0.1, y: -perp.y * w * 0.1 }),
          offsetPoint(lerp(sh, el, 0.2), { x: -perp.x * w * 0.1, y: -perp.y * w * 0.1 }),
        ];
      },
    },
  ];
}

const MUSCLE_GROUPS = createMuscleGroups();

export const anatomyRenderer: MannequinRenderer = {
  method: "anatomy",

  render(
    keypoints: Keypoints,
    ctx: CanvasRenderingContext2D,
    bounds: LayerBounds,
    options: MannequinRenderOptions,
  ): void {
    // First render block forms as the base
    blocksRenderer.render(keypoints, ctx, bounds, options);

    // Then overlay muscle groups
    const extra = computeExtraKeypoints(keypoints);
    const allKp = { ...keypoints, ...extra };
    const kp = keypointsToPixels(allKp, bounds);

    ctx.lineWidth = options.lineWidth * 0.5;

    for (const muscle of MUSCLE_GROUPS) {
      const path = muscle.getPath(kp);
      if (path) {
        drawMuscle(ctx, path, muscle.color, options.transparency * 0.6);
      }
    }

    // Reset alpha
    ctx.globalAlpha = 1;
  },
};
