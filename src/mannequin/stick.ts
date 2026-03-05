import type { LayerBounds } from "@genart-dev/core";
import type { MannequinRenderer, MannequinRenderOptions, Keypoints } from "../shared.js";
import {
  keypointsToPixels,
  drawLine,
  drawCircle,
  SKELETON_CONNECTIONS,
} from "../shared.js";

export const stickRenderer: MannequinRenderer = {
  method: "stick",

  render(
    keypoints: Keypoints,
    ctx: CanvasRenderingContext2D,
    bounds: LayerBounds,
    options: MannequinRenderOptions,
  ): void {
    const kp = keypointsToPixels(keypoints, bounds);

    ctx.strokeStyle = options.guideColor;
    ctx.lineWidth = options.lineWidth;
    ctx.setLineDash([]);
    ctx.globalAlpha = options.transparency;

    // Draw skeleton lines
    for (const [a, b] of SKELETON_CONNECTIONS) {
      const pa = kp[a];
      const pb = kp[b];
      if (pa && pb) {
        drawLine(ctx, pa.x, pa.y, pb.x, pb.y);
      }
    }

    // Draw joints
    if (options.showJoints) {
      ctx.fillStyle = options.guideColor;
      for (const key of Object.keys(kp)) {
        const pt = kp[key];
        if (pt) {
          drawCircle(ctx, pt.x, pt.y, options.jointRadius, true);
        }
      }
    }
  },
};
