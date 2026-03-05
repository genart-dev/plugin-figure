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
  lerp,
} from "../shared.js";
import { getProportionSystem } from "../proportions/systems.js";

export const loomisRenderer: MannequinRenderer = {
  method: "loomis",

  render(
    keypoints: Keypoints,
    ctx: CanvasRenderingContext2D,
    bounds: LayerBounds,
    options: MannequinRenderOptions,
  ): void {
    const extra = computeExtraKeypoints(keypoints);
    const allKp = { ...keypoints, ...extra };
    const kp = keypointsToPixels(allKp, bounds);

    const system = getProportionSystem(options.proportionSystem);

    ctx.strokeStyle = options.guideColor;
    ctx.lineWidth = options.lineWidth;
    ctx.setLineDash([]);
    ctx.globalAlpha = options.transparency;

    const neck = kp["neck"];
    const nose = kp["nose"];
    const midHip = kp["midHip"];
    const rShoulder = kp["rShoulder"];
    const lShoulder = kp["lShoulder"];
    const rHip = kp["rHip"];
    const lHip = kp["lHip"];
    const ribcageCenter = kp["ribcageCenter"];
    const pelvisCenter = kp["pelvisCenter"];

    if (!neck || !midHip) return;

    // Estimate total figure height from keypoints
    const topPt = nose ?? neck;
    const bottomPt = kp["lAnkle"] ?? kp["rAnkle"] ?? midHip;
    const figureHeight = bottomPt.y - topPt.y;
    const headUnit = figureHeight / system.headUnits;
    const headWidth = headUnit * 0.7;

    // --- Head (oval) ---
    if (nose) {
      const headCenter: Point2D = { x: nose.x, y: topPt.y + headUnit * 0.45 };
      drawEllipse(ctx, headCenter.x, headCenter.y, headWidth * 0.5, headUnit * 0.5);
    }

    // --- Ribcage (oval mass) ---
    if (ribcageCenter && rShoulder && lShoulder) {
      const shoulderWidth = dist(rShoulder, lShoulder);
      const ribH = headUnit * 1.5;
      ctx.beginPath();
      ctx.ellipse(ribcageCenter.x, ribcageCenter.y, shoulderWidth * 0.45, ribH * 0.5,
        (options.ribcageTilt * Math.PI) / 180, 0, Math.PI * 2);
      ctx.stroke();
    }

    // --- Pelvis (triangular connector) ---
    if (pelvisCenter && rHip && lHip) {
      const waistPoint = ribcageCenter
        ? { x: ribcageCenter.x, y: ribcageCenter.y + headUnit * 0.6 }
        : { x: neck.x, y: neck.y + headUnit * 2.5 };

      ctx.beginPath();
      ctx.moveTo(waistPoint.x - headWidth * 0.4, waistPoint.y);
      ctx.lineTo(rHip.x, rHip.y);
      ctx.lineTo(lHip.x, lHip.y);
      ctx.lineTo(waistPoint.x + headWidth * 0.4, waistPoint.y);
      ctx.closePath();
      ctx.stroke();
    }

    // --- Spine line ---
    if (ribcageCenter && pelvisCenter) {
      ctx.setLineDash([3, 3]);
      drawLine(ctx, ribcageCenter.x, ribcageCenter.y, pelvisCenter.x, pelvisCenter.y);
      ctx.setLineDash([]);
    }

    // --- Limbs with joint articulation ---
    const limbSegments: [string, string][] = [
      ["rShoulder", "rElbow"],
      ["rElbow", "rWrist"],
      ["lShoulder", "lElbow"],
      ["lElbow", "lWrist"],
      ["rHip", "rKnee"],
      ["rKnee", "rAnkle"],
      ["lHip", "lKnee"],
      ["lKnee", "lAnkle"],
    ];

    for (const [a, b] of limbSegments) {
      const pa = kp[a];
      const pb = kp[b];
      if (pa && pb) {
        drawLine(ctx, pa.x, pa.y, pb.x, pb.y);
      }
    }

    // --- Proportion measurement marks ---
    ctx.setLineDash([2, 4]);
    ctx.globalAlpha = options.transparency * 0.4;
    const markX = topPt.x + headWidth * 1.5;
    const markW = headUnit * 0.3;

    for (let i = 1; i < system.headUnits; i++) {
      const y = topPt.y + headUnit * i;
      drawLine(ctx, markX - markW, y, markX + markW, y);
    }
    ctx.setLineDash([]);
    ctx.globalAlpha = options.transparency;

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

    // --- Center of gravity ---
    if (options.showCenterOfGravity && midHip) {
      ctx.fillStyle = "rgba(255,100,100,0.7)";
      drawCircle(ctx, midHip.x, midHip.y, options.jointRadius * 1.5, true);
    }
  },
};
