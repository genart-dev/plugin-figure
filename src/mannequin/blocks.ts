import type { LayerBounds } from "@genart-dev/core";
import type { MannequinRenderer, MannequinRenderOptions, Keypoints, Point2D } from "../shared.js";
import {
  keypointsToPixels,
  computeExtraKeypoints,
  drawLine,
  drawCircle,
  drawEllipse,
  dist,
  midpoint,
  rotatePoint,
} from "../shared.js";

function drawQuad(
  ctx: CanvasRenderingContext2D,
  points: [Point2D, Point2D, Point2D, Point2D],
): void {
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  ctx.lineTo(points[1].x, points[1].y);
  ctx.lineTo(points[2].x, points[2].y);
  ctx.lineTo(points[3].x, points[3].y);
  ctx.closePath();
  ctx.stroke();
}

function drawCylinderLimb(
  ctx: CanvasRenderingContext2D,
  start: Point2D,
  end: Point2D,
  width: number,
): void {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const len = Math.hypot(dx, dy);
  if (len === 0) return;

  // Perpendicular direction
  const px = (-dy / len) * width * 0.5;
  const py = (dx / len) * width * 0.5;

  // Draw two parallel lines
  drawLine(ctx, start.x + px, start.y + py, end.x + px, end.y + py);
  drawLine(ctx, start.x - px, start.y - py, end.x - px, end.y - py);

  // End ellipses
  const angle = Math.atan2(dy, dx);
  drawEllipse(ctx, end.x, end.y, width * 0.5, width * 0.15, angle);
}

function makeBox(
  center: Point2D,
  width: number,
  height: number,
  tilt: number,
  twist: number,
): [Point2D, Point2D, Point2D, Point2D] {
  const rad = (tilt * Math.PI) / 180;
  const hw = width * 0.5 * Math.cos((twist * Math.PI) / 180);
  const hh = height * 0.5;

  const tl: Point2D = { x: center.x - hw, y: center.y - hh };
  const tr: Point2D = { x: center.x + hw, y: center.y - hh };
  const br: Point2D = { x: center.x + hw, y: center.y + hh };
  const bl: Point2D = { x: center.x - hw, y: center.y + hh };

  return [
    rotatePoint(tl, center, rad),
    rotatePoint(tr, center, rad),
    rotatePoint(br, center, rad),
    rotatePoint(bl, center, rad),
  ];
}

function drawWedge(
  ctx: CanvasRenderingContext2D,
  center: Point2D,
  width: number,
  height: number,
  angle: number,
): void {
  const rad = (angle * Math.PI) / 180;
  const hw = width * 0.5;
  const hh = height * 0.5;
  const topW = hw * 0.6;

  const points: Point2D[] = [
    rotatePoint({ x: center.x - topW, y: center.y - hh }, center, rad),
    rotatePoint({ x: center.x + topW, y: center.y - hh }, center, rad),
    rotatePoint({ x: center.x + hw, y: center.y + hh }, center, rad),
    rotatePoint({ x: center.x - hw, y: center.y + hh }, center, rad),
  ];

  ctx.beginPath();
  ctx.moveTo(points[0]!.x, points[0]!.y);
  for (let i = 1; i < points.length; i++) {
    ctx.lineTo(points[i]!.x, points[i]!.y);
  }
  ctx.closePath();
  ctx.stroke();
}

export const blocksRenderer: MannequinRenderer = {
  method: "blocks",

  render(
    keypoints: Keypoints,
    ctx: CanvasRenderingContext2D,
    bounds: LayerBounds,
    options: MannequinRenderOptions,
  ): void {
    const extra = computeExtraKeypoints(keypoints);
    const allKp = { ...keypoints, ...extra };
    const kp = keypointsToPixels(allKp, bounds);

    ctx.strokeStyle = options.guideColor;
    ctx.lineWidth = options.lineWidth;
    ctx.setLineDash([]);
    ctx.globalAlpha = options.transparency;

    const neck = kp["neck"];
    const ribcageCenter = kp["ribcageCenter"];
    const pelvisCenter = kp["pelvisCenter"];
    const rShoulder = kp["rShoulder"];
    const lShoulder = kp["lShoulder"];
    const rHip = kp["rHip"];
    const lHip = kp["lHip"];
    const midHip = kp["midHip"];

    // --- Ribcage box ---
    if (ribcageCenter && rShoulder && lShoulder && neck) {
      const shoulderWidth = dist(rShoulder, lShoulder);
      const ribHeight = neck && midHip
        ? dist(neck, midHip) * 0.35
        : shoulderWidth * 0.6;
      drawQuad(ctx, makeBox(
        ribcageCenter,
        shoulderWidth,
        ribHeight,
        options.ribcageTilt,
        options.ribcageTwist,
      ));
    }

    // --- Pelvis box (wedge) ---
    if (pelvisCenter && rHip && lHip) {
      const hipWidth = dist(rHip, lHip);
      const pelHeight = hipWidth * 0.5;
      drawWedge(ctx, pelvisCenter, hipWidth, pelHeight, options.pelvisTilt);
    }

    // --- Spine connector ---
    if (ribcageCenter && pelvisCenter) {
      drawLine(ctx, ribcageCenter.x, ribcageCenter.y, pelvisCenter.x, pelvisCenter.y);
    }

    // --- Head (ovoid) ---
    if (neck && kp["nose"]) {
      const headCenter = midpoint(neck, kp["nose"]);
      const headH = dist(neck, kp["nose"]);
      const headW = headH * 0.7;
      drawEllipse(ctx, headCenter.x, headCenter.y, headW, headH);
    }

    // --- Neck ---
    if (neck && ribcageCenter) {
      const neckWidth = rShoulder && lShoulder
        ? dist(rShoulder, lShoulder) * 0.15
        : 8;
      drawCylinderLimb(ctx, neck, ribcageCenter, neckWidth);
    }

    // --- Limbs as cylinders ---
    const limbPairs: [string, string, number][] = [
      ["rShoulder", "rElbow", 0.3],
      ["rElbow", "rWrist", 0.22],
      ["lShoulder", "lElbow", 0.3],
      ["lElbow", "lWrist", 0.22],
      ["rHip", "rKnee", 0.35],
      ["rKnee", "rAnkle", 0.25],
      ["lHip", "lKnee", 0.35],
      ["lKnee", "lAnkle", 0.25],
    ];

    for (const [a, b, widthRatio] of limbPairs) {
      const pa = kp[a];
      const pb = kp[b];
      if (pa && pb) {
        const limbLen = dist(pa, pb);
        drawCylinderLimb(ctx, pa, pb, limbLen * widthRatio);
      }
    }

    // --- Hands/feet wedges ---
    const extremities: [string, string, number][] = [
      ["rWrist", "rElbow", 0.3],
      ["lWrist", "lElbow", 0.3],
      ["rAnkle", "rKnee", 0.25],
      ["lAnkle", "lKnee", 0.25],
    ];

    for (const [tip, parent, sizeFactor] of extremities) {
      const ptip = kp[tip];
      const pparent = kp[parent];
      if (ptip && pparent) {
        const limbLen = dist(ptip, pparent);
        const extAngle = (Math.atan2(ptip.y - pparent.y, ptip.x - pparent.x) * 180) / Math.PI;
        drawWedge(ctx, ptip, limbLen * sizeFactor, limbLen * sizeFactor * 0.6, extAngle);
      }
    }

    // --- Joints ---
    if (options.showJoints) {
      ctx.fillStyle = options.guideColor;
      const jointKeys = [
        "neck", "rShoulder", "rElbow", "rWrist",
        "lShoulder", "lElbow", "lWrist",
        "rHip", "rKnee", "rAnkle",
        "lHip", "lKnee", "lAnkle",
      ];
      for (const key of jointKeys) {
        const pt = kp[key];
        if (pt) {
          drawCircle(ctx, pt.x, pt.y, options.jointRadius, true);
        }
      }
    }
  },
};
