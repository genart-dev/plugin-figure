import type {
  LayerTypeDefinition,
  LayerPropertySchema,
  LayerProperties,
  LayerBounds,
  RenderResources,
  ValidationError,
} from "@genart-dev/core";
import {
  COMMON_GUIDE_PROPERTIES,
  parseKeypoints,
  keypointsToPixels,
  type Point2D,
} from "./shared.js";
import { getLandmarkSet } from "./proportions/landmarks.js";

const LANDMARKS_PROPERTIES: LayerPropertySchema[] = [
  {
    key: "keypoints",
    label: "Keypoints",
    type: "string",
    default: "{}",
    group: "pose",
  },
  {
    key: "landmarkSet",
    label: "Landmark Set",
    type: "select",
    default: "essential",
    options: [
      { value: "essential", label: "Essential (12)" },
      { value: "full", label: "Full (28)" },
      { value: "custom", label: "Custom" },
    ],
    group: "landmarks",
  },
  {
    key: "showLabels",
    label: "Show Labels",
    type: "boolean",
    default: true,
    group: "display",
  },
  {
    key: "labelSize",
    label: "Label Size",
    type: "number",
    default: 10,
    min: 8,
    max: 18,
    step: 1,
    group: "display",
  },
  {
    key: "markerStyle",
    label: "Marker Style",
    type: "select",
    default: "dot",
    options: [
      { value: "dot", label: "Dot" },
      { value: "cross", label: "Cross" },
      { value: "diamond", label: "Diamond" },
    ],
    group: "display",
  },
  {
    key: "markerSize",
    label: "Marker Size",
    type: "number",
    default: 6,
    min: 3,
    max: 12,
    step: 1,
    group: "display",
  },
  {
    key: "landmarkColor",
    label: "Landmark Color",
    type: "color",
    default: "rgba(255,200,50,0.8)",
    group: "style",
  },
  {
    key: "customLandmarks",
    label: "Custom Landmarks",
    type: "string",
    default: "[]",
    group: "landmarks",
  },
  ...COMMON_GUIDE_PROPERTIES,
];

function drawMarker(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  style: string,
): void {
  if (style === "dot") {
    ctx.beginPath();
    ctx.arc(x, y, size * 0.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (style === "cross") {
    const hs = size * 0.5;
    ctx.beginPath();
    ctx.moveTo(x - hs, y);
    ctx.lineTo(x + hs, y);
    ctx.moveTo(x, y - hs);
    ctx.lineTo(x, y + hs);
    ctx.stroke();
  } else if (style === "diamond") {
    const hs = size * 0.5;
    ctx.beginPath();
    ctx.moveTo(x, y - hs);
    ctx.lineTo(x + hs, y);
    ctx.lineTo(x, y + hs);
    ctx.lineTo(x - hs, y);
    ctx.closePath();
    ctx.fill();
  }
}

export const landmarksLayerType: LayerTypeDefinition = {
  typeId: "figure:landmarks",
  displayName: "Figure Landmarks",
  icon: "landmark",
  category: "guide",
  properties: LANDMARKS_PROPERTIES,
  propertyEditorId: "figure:landmarks-editor",

  createDefault(): LayerProperties {
    const props: LayerProperties = {};
    for (const schema of LANDMARKS_PROPERTIES) {
      props[schema.key] = schema.default;
    }
    return props;
  },

  render(
    properties: LayerProperties,
    ctx: CanvasRenderingContext2D,
    bounds: LayerBounds,
    _resources: RenderResources,
  ): void {
    const keypointsJson = (properties.keypoints as string) ?? "{}";
    const rawKp = parseKeypoints(keypointsJson);
    if (Object.keys(rawKp).length === 0) return;

    const kp = keypointsToPixels(rawKp, bounds);
    const landmarkSetId = (properties.landmarkSet as string) ?? "essential";
    const showLabels = (properties.showLabels as boolean) ?? true;
    const labelSize = (properties.labelSize as number) ?? 10;
    const markerStyle = (properties.markerStyle as string) ?? "dot";
    const markerSize = (properties.markerSize as number) ?? 6;
    const landmarkColor = (properties.landmarkColor as string) ?? "rgba(255,200,50,0.8)";

    ctx.save();

    let landmarks = getLandmarkSet(landmarkSetId);

    // Custom landmarks
    if (landmarkSetId === "custom") {
      try {
        const custom = JSON.parse((properties.customLandmarks as string) ?? "[]");
        if (Array.isArray(custom)) {
          landmarks = custom;
        }
      } catch {
        // Use essential as fallback
      }
    }

    ctx.fillStyle = landmarkColor;
    ctx.strokeStyle = landmarkColor;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([]);

    let labelSide = 1; // Alternate label placement left/right

    for (const lm of landmarks) {
      const joint = kp[lm.joint];
      if (!joint) continue;

      const x = joint.x + lm.offset.x * bounds.width;
      const y = joint.y + lm.offset.y * bounds.height;

      // Draw marker
      drawMarker(ctx, x, y, markerSize, markerStyle);

      // Draw label
      if (showLabels) {
        ctx.font = `${labelSize}px sans-serif`;
        ctx.textBaseline = "middle";
        const offset = markerSize + 4;
        ctx.textAlign = labelSide > 0 ? "left" : "right";
        ctx.fillText(lm.label, x + offset * labelSide, y);
        labelSide *= -1; // Alternate
      }
    }

    ctx.restore();
  },

  validate(properties: LayerProperties): ValidationError[] | null {
    const errors: ValidationError[] = [];
    const ls = properties.labelSize;
    if (typeof ls === "number" && (ls < 8 || ls > 18)) {
      errors.push({ property: "labelSize", message: "Must be 8–18" });
    }
    const ms = properties.markerSize;
    if (typeof ms === "number" && (ms < 3 || ms > 12)) {
      errors.push({ property: "markerSize", message: "Must be 3–12" });
    }
    return errors.length > 0 ? errors : null;
  },
};
