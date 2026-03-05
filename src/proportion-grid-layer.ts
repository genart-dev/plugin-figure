import type {
  LayerTypeDefinition,
  LayerPropertySchema,
  LayerProperties,
  LayerBounds,
  RenderResources,
  ValidationError,
} from "@genart-dev/core";
import { COMMON_GUIDE_PROPERTIES, setupGuideStyle, drawLine } from "./shared.js";
import { getProportionSystem, PROPORTION_SYSTEM_IDS } from "./proportions/systems.js";

const PROPORTION_GRID_PROPERTIES: LayerPropertySchema[] = [
  {
    key: "system",
    label: "System",
    type: "select",
    default: "ideal",
    options: PROPORTION_SYSTEM_IDS.map((id) => ({ value: id, label: id })),
    group: "proportion",
  },
  {
    key: "divisions",
    label: "Divisions",
    type: "number",
    default: 8,
    min: 3,
    max: 12,
    step: 0.5,
    group: "proportion",
  },
  {
    key: "showLabels",
    label: "Show Labels",
    type: "boolean",
    default: true,
    group: "display",
  },
  {
    key: "showLandmarks",
    label: "Show Landmarks",
    type: "boolean",
    default: true,
    group: "display",
  },
  {
    key: "showCenterLine",
    label: "Center Line",
    type: "boolean",
    default: true,
    group: "display",
  },
  {
    key: "showWidthGuides",
    label: "Width Guides",
    type: "boolean",
    default: false,
    group: "display",
  },
  {
    key: "origin",
    label: "Origin",
    type: "point",
    default: { x: 0.5, y: 0.05 },
    group: "position",
  },
  {
    key: "figureHeight",
    label: "Figure Height",
    type: "number",
    default: 0.9,
    min: 0.3,
    max: 1.0,
    step: 0.05,
    group: "position",
  },
  {
    key: "landmarkStyle",
    label: "Landmark Style",
    type: "select",
    default: "tick",
    options: [
      { value: "tick", label: "Tick" },
      { value: "dot", label: "Dot" },
      { value: "label-only", label: "Label Only" },
    ],
    group: "display",
  },
  ...COMMON_GUIDE_PROPERTIES,
];

// Friendly names for proportion landmarks
const LANDMARK_LABELS: Record<string, string> = {
  chin: "Chin",
  nippleLine: "Nipple Line",
  navel: "Navel",
  crotch: "Crotch",
  knee: "Knee",
  midThigh: "Mid-Thigh",
  belowKnee: "Below Knee",
  midShin: "Mid-Shin",
};

export const proportionGridLayerType: LayerTypeDefinition = {
  typeId: "figure:proportion-grid",
  displayName: "Proportion Grid",
  icon: "grid",
  category: "guide",
  properties: PROPORTION_GRID_PROPERTIES,
  propertyEditorId: "figure:proportion-grid-editor",

  createDefault(): LayerProperties {
    const props: LayerProperties = {};
    for (const schema of PROPORTION_GRID_PROPERTIES) {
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
    const systemId = (properties.system as string) ?? "ideal";
    const system = getProportionSystem(systemId);
    const divisions = (properties.divisions as number) ?? system.headUnits;
    const showLabels = (properties.showLabels as boolean) ?? true;
    const showLandmarks = (properties.showLandmarks as boolean) ?? true;
    const showCenterLine = (properties.showCenterLine as boolean) ?? true;
    const showWidthGuides = (properties.showWidthGuides as boolean) ?? false;
    const origin = (properties.origin as { x: number; y: number }) ?? { x: 0.5, y: 0.05 };
    const figureHeight = (properties.figureHeight as number) ?? 0.9;
    const landmarkStyle = (properties.landmarkStyle as string) ?? "tick";
    const color = (properties.guideColor as string) ?? "rgba(0,200,255,0.5)";
    const lineWidth = (properties.lineWidth as number) ?? 1;
    const dashPattern = (properties.dashPattern as string) ?? "6,4";

    ctx.save();
    setupGuideStyle(ctx, color, lineWidth, dashPattern);

    const originX = bounds.x + origin.x * bounds.width;
    const topY = bounds.y + origin.y * bounds.height;
    const totalH = figureHeight * bounds.height;
    const headUnit = totalH / divisions;
    const headWidth = headUnit * 0.7;

    // Figure region left/right
    const figureLeft = originX - headWidth * system.widths.shoulder * 0.5;
    const figureRight = originX + headWidth * system.widths.shoulder * 0.5;

    // --- Division lines ---
    for (let i = 0; i <= divisions; i++) {
      const y = topY + headUnit * i;
      drawLine(ctx, figureLeft - 10, y, figureRight + 10, y);

      // Labels
      if (showLabels) {
        ctx.setLineDash([]);
        ctx.font = `${Math.max(10, headUnit * 0.15)}px sans-serif`;
        ctx.fillStyle = color;
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ctx.fillText(`${i}`, figureLeft - 15, y);
      }
    }

    // --- Center line ---
    if (showCenterLine) {
      ctx.setLineDash([2, 4]);
      ctx.globalAlpha = 0.4;
      drawLine(ctx, originX, topY, originX, topY + totalH);
      ctx.globalAlpha = 1;
      setupGuideStyle(ctx, color, lineWidth, dashPattern);
    }

    // --- Landmark indicators ---
    if (showLandmarks) {
      ctx.setLineDash([]);
      ctx.globalAlpha = 0.8;

      for (const [name, fraction] of Object.entries(system.landmarks)) {
        const y = topY + fraction * totalH;
        const label = LANDMARK_LABELS[name] ?? name;

        if (landmarkStyle === "tick" || landmarkStyle === "label-only") {
          if (landmarkStyle === "tick") {
            // Small tick marks
            ctx.lineWidth = lineWidth * 1.5;
            drawLine(ctx, figureRight + 12, y, figureRight + 22, y);
          }
          // Label text
          ctx.font = `${Math.max(9, headUnit * 0.12)}px sans-serif`;
          ctx.fillStyle = color;
          ctx.textAlign = "left";
          ctx.textBaseline = "middle";
          ctx.fillText(label, figureRight + 25, y);
        } else if (landmarkStyle === "dot") {
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(figureRight + 15, y, 3, 0, Math.PI * 2);
          ctx.fill();

          ctx.font = `${Math.max(9, headUnit * 0.12)}px sans-serif`;
          ctx.textAlign = "left";
          ctx.textBaseline = "middle";
          ctx.fillText(label, figureRight + 22, y);
        }
      }
    }

    // --- Width guides ---
    if (showWidthGuides) {
      ctx.setLineDash([4, 4]);
      ctx.globalAlpha = 0.3;
      ctx.lineWidth = lineWidth * 0.5;

      // Shoulder width at nipple line
      const shoulderY = topY + (system.landmarks["nippleLine"] ?? 0.25) * totalH;
      const shoulderHalf = headWidth * system.widths.shoulder * 0.5;
      drawLine(ctx, originX - shoulderHalf, shoulderY, originX + shoulderHalf, shoulderY);

      // Hip width at crotch
      const hipY = topY + (system.landmarks["crotch"] ?? 0.5) * totalH;
      const hipHalf = headWidth * system.widths.hip * 0.5;
      drawLine(ctx, originX - hipHalf, hipY, originX + hipHalf, hipY);
    }

    ctx.restore();
  },

  validate(properties: LayerProperties): ValidationError[] | null {
    const errors: ValidationError[] = [];
    const d = properties.divisions;
    if (typeof d === "number" && (d < 3 || d > 12)) {
      errors.push({ property: "divisions", message: "Must be 3–12" });
    }
    const h = properties.figureHeight;
    if (typeof h === "number" && (h < 0.3 || h > 1.0)) {
      errors.push({ property: "figureHeight", message: "Must be 0.3–1.0" });
    }
    return errors.length > 0 ? errors : null;
  },
};
