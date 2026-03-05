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
  type Point2D,
  interpolatePath,
  drawTaperedCurve,
  drawBezierCurve,
} from "./shared.js";

const GESTURE_PROPERTIES: LayerPropertySchema[] = [
  {
    key: "lineOfAction",
    label: "Line of Action",
    type: "string",
    default: "[]",
    group: "gesture",
  },
  {
    key: "rhythmCurves",
    label: "Rhythm Curves",
    type: "string",
    default: "[]",
    group: "gesture",
  },
  {
    key: "showLineOfAction",
    label: "Show Line of Action",
    type: "boolean",
    default: true,
    group: "display",
  },
  {
    key: "showRhythmCurves",
    label: "Show Rhythm Curves",
    type: "boolean",
    default: true,
    group: "display",
  },
  {
    key: "curveStyle",
    label: "Curve Style",
    type: "select",
    default: "smooth",
    options: [
      { value: "smooth", label: "Smooth" },
      { value: "angular", label: "Angular" },
      { value: "organic", label: "Organic" },
    ],
    group: "style",
  },
  {
    key: "taper",
    label: "Taper",
    type: "boolean",
    default: true,
    group: "style",
  },
  {
    key: "taperAmount",
    label: "Taper Amount",
    type: "number",
    default: 0.7,
    min: 0,
    max: 1,
    step: 0.05,
    group: "style",
  },
  {
    key: "flowDirection",
    label: "Flow Direction",
    type: "select",
    default: "head-to-feet",
    options: [
      { value: "head-to-feet", label: "Head to Feet" },
      { value: "feet-to-head", label: "Feet to Head" },
      { value: "custom", label: "Custom" },
    ],
    group: "gesture",
  },
  {
    key: "lineOfActionColor",
    label: "Line of Action Color",
    type: "color",
    default: "rgba(255,50,50,0.6)",
    group: "style",
  },
  {
    key: "rhythmColor",
    label: "Rhythm Color",
    type: "color",
    default: "rgba(50,150,255,0.5)",
    group: "style",
  },
  {
    key: "rhythmWidth",
    label: "Rhythm Width",
    type: "number",
    default: 1.5,
    min: 0.5,
    max: 5,
    step: 0.5,
    group: "style",
  },
  ...COMMON_GUIDE_PROPERTIES,
];

interface RhythmCurve {
  points: Point2D[];
  label?: string;
}

function parsePoints(json: string): Point2D[] {
  try {
    const parsed = JSON.parse(json);
    if (!Array.isArray(parsed)) return [];
    return parsed as Point2D[];
  } catch {
    return [];
  }
}

function parseRhythmCurves(json: string): RhythmCurve[] {
  try {
    const parsed = JSON.parse(json);
    if (!Array.isArray(parsed)) return [];
    return parsed as RhythmCurve[];
  } catch {
    return [];
  }
}

function toPixelPoints(points: Point2D[], bounds: LayerBounds): Point2D[] {
  return points.map((p) => ({
    x: bounds.x + p.x * bounds.width,
    y: bounds.y + p.y * bounds.height,
  }));
}

export const gestureLayerType: LayerTypeDefinition = {
  typeId: "figure:gesture",
  displayName: "Gesture Line",
  icon: "gesture",
  category: "guide",
  properties: GESTURE_PROPERTIES,
  propertyEditorId: "figure:gesture-editor",

  createDefault(): LayerProperties {
    const props: LayerProperties = {};
    for (const schema of GESTURE_PROPERTIES) {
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
    const showLoA = (properties.showLineOfAction as boolean) ?? true;
    const showRhythm = (properties.showRhythmCurves as boolean) ?? true;
    const curveStyle = (properties.curveStyle as string) ?? "smooth";
    const taper = (properties.taper as boolean) ?? true;
    const taperAmount = (properties.taperAmount as number) ?? 0.7;
    const loaColor = (properties.lineOfActionColor as string) ?? "rgba(255,50,50,0.6)";
    const rhythmColor = (properties.rhythmColor as string) ?? "rgba(50,150,255,0.5)";
    const rhythmWidth = (properties.rhythmWidth as number) ?? 1.5;
    const lineWidth = (properties.lineWidth as number) ?? 1;

    ctx.save();

    // --- Line of Action ---
    if (showLoA) {
      const rawPoints = parsePoints((properties.lineOfAction as string) ?? "[]");
      if (rawPoints.length >= 2) {
        const pixelPoints = toPixelPoints(rawPoints, bounds);
        const smoothed = curveStyle === "angular"
          ? pixelPoints
          : interpolatePath(pixelPoints, curveStyle === "organic" ? 12 : 8);

        ctx.strokeStyle = loaColor;
        ctx.setLineDash([]);

        if (taper) {
          drawTaperedCurve(ctx, smoothed, lineWidth * 3, taperAmount);
        } else {
          ctx.lineWidth = lineWidth * 2;
          drawBezierCurve(ctx, smoothed);
        }
      }
    }

    // --- Rhythm Curves ---
    if (showRhythm) {
      const curves = parseRhythmCurves((properties.rhythmCurves as string) ?? "[]");

      ctx.strokeStyle = rhythmColor;
      ctx.lineWidth = rhythmWidth;
      ctx.setLineDash([]);

      for (const curve of curves) {
        if (curve.points.length < 2) continue;
        const pixelPoints = toPixelPoints(curve.points, bounds);
        const smoothed = curveStyle === "angular"
          ? pixelPoints
          : interpolatePath(pixelPoints, curveStyle === "organic" ? 12 : 8);

        drawBezierCurve(ctx, smoothed);

        // Draw curve type label
        if (curve.label) {
          const mid = smoothed[Math.floor(smoothed.length / 2)];
          if (mid) {
            ctx.font = "11px sans-serif";
            ctx.fillStyle = rhythmColor;
            ctx.textAlign = "center";
            ctx.textBaseline = "bottom";
            ctx.fillText(curve.label, mid.x, mid.y - 5);
          }
        }
      }
    }

    ctx.restore();
  },

  validate(properties: LayerProperties): ValidationError[] | null {
    const errors: ValidationError[] = [];
    const ta = properties.taperAmount;
    if (typeof ta === "number" && (ta < 0 || ta > 1)) {
      errors.push({ property: "taperAmount", message: "Must be 0–1" });
    }
    const rw = properties.rhythmWidth;
    if (typeof rw === "number" && (rw < 0.5 || rw > 5)) {
      errors.push({ property: "rhythmWidth", message: "Must be 0.5–5" });
    }
    return errors.length > 0 ? errors : null;
  },
};
