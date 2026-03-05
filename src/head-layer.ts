import type {
  LayerTypeDefinition,
  LayerPropertySchema,
  LayerProperties,
  LayerBounds,
  RenderResources,
  ValidationError,
} from "@genart-dev/core";
import { COMMON_GUIDE_PROPERTIES, setupGuideStyle, drawLine, drawEllipse } from "./shared.js";

const HEAD_PROPERTIES: LayerPropertySchema[] = [
  {
    key: "position",
    label: "Position",
    type: "point",
    default: { x: 0.5, y: 0.3 },
    group: "position",
  },
  {
    key: "headSize",
    label: "Head Size",
    type: "number",
    default: 0.2,
    min: 0.05,
    max: 0.5,
    step: 0.01,
    group: "position",
  },
  {
    key: "tiltX",
    label: "Tilt X (nod)",
    type: "number",
    default: 0,
    min: -60,
    max: 60,
    step: 5,
    group: "rotation",
  },
  {
    key: "tiltY",
    label: "Tilt Y (turn)",
    type: "number",
    default: 15,
    min: -90,
    max: 90,
    step: 5,
    group: "rotation",
  },
  {
    key: "tiltZ",
    label: "Tilt Z (roll)",
    type: "number",
    default: 0,
    min: -30,
    max: 30,
    step: 5,
    group: "rotation",
  },
  {
    key: "method",
    label: "Method",
    type: "select",
    default: "loomis",
    options: [
      { value: "loomis", label: "Loomis" },
      { value: "asaro", label: "Asaro" },
      { value: "simple", label: "Simple" },
    ],
    group: "method",
  },
  {
    key: "showCrossLines",
    label: "Cross Lines",
    type: "boolean",
    default: true,
    group: "display",
  },
  {
    key: "showJawPlane",
    label: "Jaw Plane",
    type: "boolean",
    default: true,
    group: "display",
  },
  {
    key: "showEyeLine",
    label: "Eye Line",
    type: "boolean",
    default: true,
    group: "display",
  },
  {
    key: "showNoseLine",
    label: "Nose Line",
    type: "boolean",
    default: true,
    group: "display",
  },
  {
    key: "showChinLine",
    label: "Chin Line",
    type: "boolean",
    default: true,
    group: "display",
  },
  {
    key: "showEarLine",
    label: "Ear Line",
    type: "boolean",
    default: true,
    group: "display",
  },
  {
    key: "showBrowLine",
    label: "Brow Line",
    type: "boolean",
    default: true,
    group: "display",
  },
  {
    key: "showHairline",
    label: "Hairline",
    type: "boolean",
    default: false,
    group: "display",
  },
  {
    key: "jawWidth",
    label: "Jaw Width",
    type: "number",
    default: 0.7,
    min: 0.4,
    max: 1.0,
    step: 0.05,
    group: "anatomy",
  },
  {
    key: "jawLength",
    label: "Jaw Length",
    type: "number",
    default: 0.35,
    min: 0.2,
    max: 0.6,
    step: 0.05,
    group: "anatomy",
  },
  ...COMMON_GUIDE_PROPERTIES,
];

function renderLoomisHead(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  tiltX: number,
  tiltY: number,
  tiltZ: number,
  props: {
    showCrossLines: boolean;
    showJawPlane: boolean;
    showEyeLine: boolean;
    showNoseLine: boolean;
    showChinLine: boolean;
    showEarLine: boolean;
    showBrowLine: boolean;
    showHairline: boolean;
    jawWidth: number;
    jawLength: number;
  },
): void {
  const radX = (tiltX * Math.PI) / 180; // nod
  const radY = (tiltY * Math.PI) / 180; // turn
  const radZ = (tiltZ * Math.PI) / 180; // roll

  // The skull sphere, foreshortened by turn
  const cosY = Math.cos(radY);
  const sinY = Math.sin(radY);
  const cosX = Math.cos(radX);

  // Draw skull sphere
  ctx.setLineDash([]);
  drawEllipse(ctx, cx, cy, radius, radius);

  // Side plane cut (temporal bone area) — flattened sides
  const sideOffset = radius * 0.85;
  const sideX = cx + sinY * sideOffset;
  const sideTop = cy - radius * 0.7;
  const sideBottom = cy + radius * 0.4;

  // Side plane line (where sphere is "cut")
  if (Math.abs(tiltY) > 5) {
    ctx.setLineDash([4, 3]);
    drawLine(ctx, sideX, sideTop, sideX, sideBottom);
  }

  // --- Cross lines (center vertical + center horizontal) ---
  if (props.showCrossLines) {
    ctx.setLineDash([4, 3]);

    // Center vertical line (turns with head)
    const cvx = cx + sinY * radius * 0.1;
    const cvTop = cy - radius;
    const cvBottom = cy + radius;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(radZ);
    ctx.translate(-cx, -cy);
    drawLine(ctx, cvx, cvTop, cvx, cvBottom + radius * props.jawLength);
    ctx.restore();

    // Center horizontal (brow line position, affected by nod)
    const browY = cy + sinY * 0; // center of sphere
    const horizShift = radius * Math.sin(radX) * 0.3;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(radZ);
    ctx.translate(-cx, -cy);
    drawEllipse(ctx, cx, cy + horizShift, radius * Math.abs(cosY), radius * 0.02 + Math.abs(Math.sin(radX)) * radius * 0.3);
    ctx.restore();
  }

  // --- Jaw plane ---
  if (props.showJawPlane) {
    ctx.setLineDash([]);
    const jawW = radius * props.jawWidth;
    const jawH = radius * props.jawLength;
    const noseY = cy + radius * cosX * 0.95; // bottom of sphere
    const chinY = noseY + jawH * radius / radius;

    // Jaw is a triangular wedge from side-plane bottom edges to chin
    const jawLeftX = cx + sinY * radius * 0.1 - jawW * 0.5 * cosY;
    const jawRightX = cx + sinY * radius * 0.1 + jawW * 0.5 * cosY;
    const chinX = cx + sinY * radius * 0.15;

    ctx.beginPath();
    ctx.moveTo(jawLeftX, noseY);
    ctx.lineTo(chinX, chinY);
    ctx.lineTo(jawRightX, noseY);
    ctx.stroke();

    // Chin line
    if (props.showChinLine) {
      ctx.setLineDash([2, 3]);
      drawLine(ctx, cx - radius, chinY, cx + radius, chinY);
    }
  }

  // --- Feature guidelines ---
  const guideLeft = cx - radius * 1.1;
  const guideRight = cx + radius * 1.1;

  // Hairline: 1/3 from top of sphere
  if (props.showHairline) {
    ctx.setLineDash([2, 4]);
    ctx.globalAlpha = 0.4;
    const hairY = cy - radius * 0.67 + Math.sin(radX) * radius * 0.2;
    drawLine(ctx, guideLeft, hairY, guideRight, hairY);
    ctx.globalAlpha = 1;
  }

  // Brow line: center horizontal of sphere
  if (props.showBrowLine) {
    ctx.setLineDash([3, 3]);
    ctx.globalAlpha = 0.6;
    const browY = cy + Math.sin(radX) * radius * 0.3;
    drawLine(ctx, guideLeft, browY, guideRight, browY);
    ctx.globalAlpha = 1;
  }

  // Eye line: slightly below center
  if (props.showEyeLine) {
    ctx.setLineDash([2, 2]);
    ctx.globalAlpha = 0.5;
    const eyeY = cy + radius * 0.1 + Math.sin(radX) * radius * 0.3;
    drawLine(ctx, guideLeft, eyeY, guideRight, eyeY);
    ctx.globalAlpha = 1;
  }

  // Nose line: bottom of sphere
  if (props.showNoseLine) {
    ctx.setLineDash([3, 3]);
    ctx.globalAlpha = 0.5;
    const noseY = cy + radius * cosX * 0.95;
    drawLine(ctx, guideLeft, noseY, guideRight, noseY);
    ctx.globalAlpha = 1;
  }

  // Ear line: vertical from brow to nose, behind center vertical
  if (props.showEarLine) {
    ctx.setLineDash([2, 4]);
    ctx.globalAlpha = 0.4;
    const earX = cx - sinY * radius * 0.6;
    const browY = cy + Math.sin(radX) * radius * 0.3;
    const noseY = cy + radius * cosX * 0.95;
    drawLine(ctx, earX, browY, earX, noseY);
    ctx.globalAlpha = 1;
  }
}

function renderSimpleHead(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  tiltX: number,
  tiltY: number,
  tiltZ: number,
  props: { showCrossLines: boolean },
): void {
  // Simple egg/oval shape
  ctx.setLineDash([]);
  drawEllipse(ctx, cx, cy, radius * 0.8, radius);

  if (props.showCrossLines) {
    ctx.setLineDash([4, 3]);
    const radZ = (tiltZ * Math.PI) / 180;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(radZ);
    // Vertical
    drawLine(ctx, 0, -radius, 0, radius);
    // Horizontal
    const horizY = Math.sin((tiltX * Math.PI) / 180) * radius * 0.3;
    drawLine(ctx, -radius * 0.8, horizY, radius * 0.8, horizY);
    ctx.restore();
  }
}

function renderAsaroHead(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  tiltX: number,
  tiltY: number,
  tiltZ: number,
): void {
  const sinY = Math.sin((tiltY * Math.PI) / 180);
  const cosY = Math.cos((tiltY * Math.PI) / 180);

  ctx.setLineDash([]);
  const r = radius;

  // Front plane
  const frontW = r * 0.6 * cosY;
  const frontShift = sinY * r * 0.2;

  ctx.beginPath();
  ctx.moveTo(cx + frontShift - frontW, cy - r * 0.6);
  ctx.lineTo(cx + frontShift + frontW, cy - r * 0.6);
  ctx.lineTo(cx + frontShift + frontW * 0.9, cy + r * 0.3);
  ctx.lineTo(cx + frontShift, cy + r * 0.8); // chin
  ctx.lineTo(cx + frontShift - frontW * 0.9, cy + r * 0.3);
  ctx.closePath();
  ctx.stroke();

  // Top plane
  ctx.beginPath();
  ctx.moveTo(cx + frontShift - frontW, cy - r * 0.6);
  ctx.lineTo(cx + frontShift, cy - r);
  ctx.lineTo(cx + frontShift + frontW, cy - r * 0.6);
  ctx.stroke();

  // Side plane (visible side based on turn)
  if (Math.abs(tiltY) > 10) {
    const sideSign = tiltY > 0 ? 1 : -1;
    const sideEdge = cx + frontShift + sideSign * frontW;
    const farEdge = sideEdge + sideSign * r * 0.3 * Math.abs(sinY);

    ctx.beginPath();
    ctx.moveTo(sideEdge, cy - r * 0.6);
    ctx.lineTo(farEdge, cy - r * 0.5);
    ctx.lineTo(farEdge, cy + r * 0.2);
    ctx.lineTo(sideEdge, cy + r * 0.3);
    ctx.stroke();
  }

  // Cheek planes
  const cheekY = cy + r * 0.1;
  ctx.setLineDash([3, 3]);
  drawLine(ctx, cx + frontShift - frontW * 0.8, cheekY, cx + frontShift, cy + r * 0.8);
  drawLine(ctx, cx + frontShift + frontW * 0.8, cheekY, cx + frontShift, cy + r * 0.8);
}

export const headLayerType: LayerTypeDefinition = {
  typeId: "figure:head",
  displayName: "Head Construction",
  icon: "head",
  category: "guide",
  properties: HEAD_PROPERTIES,
  propertyEditorId: "figure:head-editor",

  createDefault(): LayerProperties {
    const props: LayerProperties = {};
    for (const schema of HEAD_PROPERTIES) {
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
    const pos = (properties.position as { x: number; y: number }) ?? { x: 0.5, y: 0.3 };
    const headSize = (properties.headSize as number) ?? 0.2;
    const tiltX = (properties.tiltX as number) ?? 0;
    const tiltY = (properties.tiltY as number) ?? 15;
    const tiltZ = (properties.tiltZ as number) ?? 0;
    const method = (properties.method as string) ?? "loomis";
    const color = (properties.guideColor as string) ?? "rgba(0,200,255,0.5)";
    const lineWidth = (properties.lineWidth as number) ?? 1;
    const dashPattern = (properties.dashPattern as string) ?? "6,4";

    ctx.save();
    setupGuideStyle(ctx, color, lineWidth, dashPattern);

    const cx = bounds.x + pos.x * bounds.width;
    const cy = bounds.y + pos.y * bounds.height;
    const radius = headSize * Math.min(bounds.width, bounds.height) * 0.5;

    if (method === "loomis") {
      renderLoomisHead(ctx, cx, cy, radius, tiltX, tiltY, tiltZ, {
        showCrossLines: (properties.showCrossLines as boolean) ?? true,
        showJawPlane: (properties.showJawPlane as boolean) ?? true,
        showEyeLine: (properties.showEyeLine as boolean) ?? true,
        showNoseLine: (properties.showNoseLine as boolean) ?? true,
        showChinLine: (properties.showChinLine as boolean) ?? true,
        showEarLine: (properties.showEarLine as boolean) ?? true,
        showBrowLine: (properties.showBrowLine as boolean) ?? true,
        showHairline: (properties.showHairline as boolean) ?? false,
        jawWidth: (properties.jawWidth as number) ?? 0.7,
        jawLength: (properties.jawLength as number) ?? 0.35,
      });
    } else if (method === "asaro") {
      renderAsaroHead(ctx, cx, cy, radius, tiltX, tiltY, tiltZ);
    } else {
      renderSimpleHead(ctx, cx, cy, radius, tiltX, tiltY, tiltZ, {
        showCrossLines: (properties.showCrossLines as boolean) ?? true,
      });
    }

    ctx.restore();
  },

  validate(properties: LayerProperties): ValidationError[] | null {
    const errors: ValidationError[] = [];
    const hs = properties.headSize;
    if (typeof hs === "number" && (hs < 0.05 || hs > 0.5)) {
      errors.push({ property: "headSize", message: "Must be 0.05–0.5" });
    }
    const jw = properties.jawWidth;
    if (typeof jw === "number" && (jw < 0.4 || jw > 1.0)) {
      errors.push({ property: "jawWidth", message: "Must be 0.4–1.0" });
    }
    return errors.length > 0 ? errors : null;
  },
};
