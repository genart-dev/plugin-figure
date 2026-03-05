import type { LayerBounds } from "@genart-dev/core";
import type { MannequinRenderer, MannequinRenderOptions, Keypoints, Point2D } from "../shared.js";
import {
  keypointsToPixels,
  computeExtraKeypoints,
  drawLine,
  drawCircle,
  drawEllipse,
  drawBezierCurve,
  dist,
  angle,
  midpoint,
} from "../shared.js";

export const beanRenderer: MannequinRenderer = {
  method: "bean",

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
    ctx.lineWidth = options.lineWidth * 1.5;
    ctx.setLineDash([]);
    ctx.globalAlpha = options.transparency;

    const neck = kp["neck"];
    const midHip = kp["midHip"];
    const rShoulder = kp["rShoulder"];
    const lShoulder = kp["lShoulder"];
    const rHip = kp["rHip"];
    const lHip = kp["lHip"];
    const ribcageCenter = kp["ribcageCenter"];
    const pelvisCenter = kp["pelvisCenter"];

    // --- Ribcage ellipse ---
    if (ribcageCenter && rShoulder && lShoulder && neck) {
      const shoulderWidth = dist(rShoulder, lShoulder);
      const ribRx = shoulderWidth * 0.5;
      const ribRy = ribRx * 0.7;
      const ribAngle = (options.ribcageTilt * Math.PI) / 180;
      drawEllipse(ctx, ribcageCenter.x, ribcageCenter.y, ribRx, ribRy, ribAngle);
    }

    // --- Pelvis ellipse ---
    if (pelvisCenter && rHip && lHip) {
      const hipWidth = dist(rHip, lHip);
      const pelRx = hipWidth * 0.55;
      const pelRy = pelRx * 0.6;
      const pelAngle = (options.pelvisTilt * Math.PI) / 180;
      drawEllipse(ctx, pelvisCenter.x, pelvisCenter.y, pelRx, pelRy, pelAngle);
    }

    // --- Spine curve connecting ribcage to pelvis ---
    if (ribcageCenter && pelvisCenter && neck && midHip) {
      const spineLength = dist(ribcageCenter, pelvisCenter);
      const tiltDiff = options.ribcageTilt - options.pelvisTilt;
      const curvature = (tiltDiff * spineLength * 0.01) / 180;

      // Ribcage bottom (bottom of ribcage ellipse)
      const ribBottom: Point2D = {
        x: ribcageCenter.x + Math.sin((options.ribcageTilt * Math.PI) / 180) * (spineLength * 0.2),
        y: ribcageCenter.y + Math.abs(Math.cos((options.ribcageTilt * Math.PI) / 180)) * (spineLength * 0.3),
      };
      // Pelvis top
      const pelTop: Point2D = {
        x: pelvisCenter.x - Math.sin((options.pelvisTilt * Math.PI) / 180) * (spineLength * 0.15),
        y: pelvisCenter.y - Math.abs(Math.cos((options.pelvisTilt * Math.PI) / 180)) * (spineLength * 0.25),
      };
      // Control point for spine curve
      const spineMid = midpoint(ribBottom, pelTop);
      const spineControl: Point2D = {
        x: spineMid.x + curvature,
        y: spineMid.y,
      };

      drawBezierCurve(ctx, [ribBottom, spineControl, pelTop]);
    }

    // --- Limb lines ---
    ctx.lineWidth = options.lineWidth;
    const limbConnections: [string, string][] = [
      ["rShoulder", "rElbow"],
      ["rElbow", "rWrist"],
      ["lShoulder", "lElbow"],
      ["lElbow", "lWrist"],
      ["rHip", "rKnee"],
      ["rKnee", "rAnkle"],
      ["lHip", "lKnee"],
      ["lKnee", "lAnkle"],
    ];

    for (const [a, b] of limbConnections) {
      const pa = kp[a];
      const pb = kp[b];
      if (pa && pb) {
        drawLine(ctx, pa.x, pa.y, pb.x, pb.y);
      }
    }

    // --- Neck line ---
    if (neck && ribcageCenter) {
      drawLine(ctx, neck.x, neck.y, ribcageCenter.x, ribcageCenter.y);
    }

    // --- Head (small circle at nose/neck) ---
    if (neck && kp["nose"]) {
      const headCenter = midpoint(neck, kp["nose"]);
      const headRadius = dist(neck, kp["nose"]) * 0.8;
      drawCircle(ctx, headCenter.x, headCenter.y, headRadius);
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

    // --- Symmetry line ---
    if (options.showSymmetryLine && neck && midHip) {
      ctx.setLineDash([4, 4]);
      ctx.globalAlpha = options.transparency * 0.5;
      const topPt = kp["nose"] ?? neck;
      const bottomPt = midpoint(kp["lAnkle"] ?? midHip, kp["rAnkle"] ?? midHip);
      drawLine(ctx, topPt.x, topPt.y, bottomPt.x, bottomPt.y);
      ctx.setLineDash([]);
      ctx.globalAlpha = options.transparency;
    }

    // --- Center of gravity ---
    if (options.showCenterOfGravity && midHip) {
      ctx.fillStyle = "rgba(255,100,100,0.7)";
      drawCircle(ctx, midHip.x, midHip.y, options.jointRadius * 1.5, true);
    }
  },
};
