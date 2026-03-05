import type { LayerPropertySchema, LayerBounds } from "@genart-dev/core";

// ---------------------------------------------------------------------------
// BODY_25 keypoint format (shared with plugin-poses)
// ---------------------------------------------------------------------------

export const BODY_25_KEYPOINTS = [
  "nose",
  "neck",
  "rShoulder",
  "rElbow",
  "rWrist",
  "lShoulder",
  "lElbow",
  "lWrist",
  "midHip",
  "rHip",
  "rKnee",
  "rAnkle",
  "lHip",
  "lKnee",
  "lAnkle",
  "rEye",
  "lEye",
  "rEar",
  "lEar",
  "lBigToe",
  "lSmallToe",
  "lHeel",
  "rBigToe",
  "rSmallToe",
  "rHeel",
] as const;

export type Body25Keypoint = (typeof BODY_25_KEYPOINTS)[number];

// Construction-specific extra keypoints derived from BODY_25
export const FIGURE_EXTRA_KEYPOINTS = [
  "ribcageCenter",
  "pelvisCenter",
  "c7",
  "xiphoid",
  "navelPoint",
  "pubicSymphysis",
  "lScapulaInf",
  "rScapulaInf",
] as const;

export type FigureExtraKeypoint = (typeof FIGURE_EXTRA_KEYPOINTS)[number];
export type FigureKeypoint = Body25Keypoint | FigureExtraKeypoint;

export type Point2D = { x: number; y: number };
export type Keypoints = Record<string, Point2D>;

// ---------------------------------------------------------------------------
// Compute construction keypoints from BODY_25
// ---------------------------------------------------------------------------

export function computeExtraKeypoints(kp: Keypoints): Keypoints {
  const result: Keypoints = {};
  const neck = kp["neck"];
  const midHip = kp["midHip"];
  const rShoulder = kp["rShoulder"];
  const lShoulder = kp["lShoulder"];

  if (neck && midHip) {
    // Ribcage center: 1/3 from neck toward midHip
    result["ribcageCenter"] = {
      x: neck.x * 0.67 + midHip.x * 0.33,
      y: neck.y * 0.67 + midHip.y * 0.33,
    };
    // Pelvis center: 2/3 from neck toward midHip
    result["pelvisCenter"] = {
      x: neck.x * 0.33 + midHip.x * 0.67,
      y: neck.y * 0.33 + midHip.y * 0.67,
    };
    // C7: slightly above and behind neck
    result["c7"] = {
      x: neck.x,
      y: neck.y - (midHip.y - neck.y) * 0.03,
    };
    // Xiphoid: about 40% from neck to midHip
    result["xiphoid"] = {
      x: neck.x * 0.6 + midHip.x * 0.4,
      y: neck.y * 0.6 + midHip.y * 0.4,
    };
    // Navel: about 60% from neck to midHip
    result["navelPoint"] = {
      x: neck.x * 0.4 + midHip.x * 0.6,
      y: neck.y * 0.4 + midHip.y * 0.6,
    };
    // Pubic symphysis: at midHip level
    result["pubicSymphysis"] = { x: midHip.x, y: midHip.y };
  }

  if (rShoulder && neck) {
    result["rScapulaInf"] = {
      x: rShoulder.x * 0.7 + neck.x * 0.3,
      y: rShoulder.y + (midHip ? (midHip.y - neck.y) * 0.15 : 20),
    };
  }
  if (lShoulder && neck) {
    result["lScapulaInf"] = {
      x: lShoulder.x * 0.7 + neck.x * 0.3,
      y: lShoulder.y + (midHip ? (midHip.y - neck.y) * 0.15 : 20),
    };
  }

  return result;
}

// ---------------------------------------------------------------------------
// Mannequin method type
// ---------------------------------------------------------------------------

export type MannequinMethod = "stick" | "bean" | "blocks" | "loomis" | "anatomy";

export interface MannequinRenderOptions {
  showJoints: boolean;
  jointRadius: number;
  showSymmetryLine: boolean;
  showCenterOfGravity: boolean;
  showRibcagePelvis: boolean;
  ribcageTilt: number;
  pelvisTilt: number;
  ribcageTwist: number;
  pelvisTwist: number;
  transparency: number;
  guideColor: string;
  lineWidth: number;
  dashPattern: string;
  proportionSystem: string;
}

export interface MannequinRenderer {
  method: MannequinMethod;
  render(
    keypoints: Keypoints,
    ctx: CanvasRenderingContext2D,
    bounds: LayerBounds,
    options: MannequinRenderOptions,
  ): void;
}

// ---------------------------------------------------------------------------
// Proportion system types
// ---------------------------------------------------------------------------

export interface ProportionSystem {
  id: string;
  label: string;
  headUnits: number;
  landmarks: Record<string, number>; // name -> fraction of total height (0=top, 1=bottom)
  widths: {
    shoulder: number; // in head-width units
    hip: number;
    head: number; // always 1
  };
}

// ---------------------------------------------------------------------------
// Anatomical landmark types
// ---------------------------------------------------------------------------

export interface AnatomicalLandmark {
  name: string;
  label: string;
  joint: string; // nearest BODY_25 keypoint
  offset: Point2D; // normalized offset from joint
  side?: "left" | "right" | "center";
}

// ---------------------------------------------------------------------------
// Common guide properties (same pattern as plugin-perspective)
// ---------------------------------------------------------------------------

export const COMMON_GUIDE_PROPERTIES: LayerPropertySchema[] = [
  {
    key: "guideColor",
    label: "Guide Color",
    type: "color",
    default: "rgba(0,200,255,0.5)",
    group: "style",
  },
  {
    key: "lineWidth",
    label: "Line Width",
    type: "number",
    default: 1,
    min: 0.5,
    max: 5,
    step: 0.5,
    group: "style",
  },
  {
    key: "dashPattern",
    label: "Dash Pattern",
    type: "string",
    default: "6,4",
    group: "style",
  },
];

// ---------------------------------------------------------------------------
// Drawing helpers
// ---------------------------------------------------------------------------

export function setupGuideStyle(
  ctx: CanvasRenderingContext2D,
  color: string,
  lineWidth: number,
  dashPattern: string,
): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  const dashes = dashPattern
    .split(",")
    .map(Number)
    .filter((n) => !isNaN(n) && n > 0);
  ctx.setLineDash(dashes.length > 0 ? dashes : [6, 4]);
}

export function drawLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

export function drawCircle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  fill = false,
): void {
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  if (fill) ctx.fill();
  else ctx.stroke();
}

export function drawEllipse(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  rotation = 0,
  fill = false,
): void {
  ctx.beginPath();
  ctx.ellipse(cx, cy, Math.abs(rx), Math.abs(ry), rotation, 0, Math.PI * 2);
  if (fill) ctx.fill();
  else ctx.stroke();
}

export function drawBezierCurve(
  ctx: CanvasRenderingContext2D,
  points: Point2D[],
  closed = false,
): void {
  if (points.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(points[0]!.x, points[0]!.y);

  if (points.length === 2) {
    ctx.lineTo(points[1]!.x, points[1]!.y);
  } else if (points.length === 3) {
    ctx.quadraticCurveTo(points[1]!.x, points[1]!.y, points[2]!.x, points[2]!.y);
  } else {
    // Catmull-Rom to bezier conversion for smooth curves
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[Math.max(0, i - 1)]!;
      const p1 = points[i]!;
      const p2 = points[Math.min(points.length - 1, i + 1)]!;
      const p3 = points[Math.min(points.length - 1, i + 2)]!;

      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = p1.y + (p2.y - p0.y) / 6;
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = p2.y - (p3.y - p1.y) / 6;

      ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, p2.x, p2.y);
    }
  }

  if (closed) ctx.closePath();
  ctx.stroke();
}

export function drawTaperedCurve(
  ctx: CanvasRenderingContext2D,
  points: Point2D[],
  baseWidth: number,
  taperAmount: number,
): void {
  if (points.length < 2) return;

  for (let i = 0; i < points.length - 1; i++) {
    const p1 = points[i]!;
    const p2 = points[i + 1]!;
    // Taper: thick in middle, thin at ends
    const t = i / (points.length - 1);
    const widthFactor = 1 - taperAmount * Math.abs(t - 0.5) * 2;
    ctx.lineWidth = baseWidth * Math.max(0.1, widthFactor);
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
  }
}

/** Interpolate a smooth path through points using Catmull-Rom splines. */
export function interpolatePath(points: Point2D[], segments = 8): Point2D[] {
  if (points.length < 2) return [...points];
  if (points.length === 2) return [...points];

  const result: Point2D[] = [];

  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)]!;
    const p1 = points[i]!;
    const p2 = points[Math.min(points.length - 1, i + 1)]!;
    const p3 = points[Math.min(points.length - 1, i + 2)]!;

    for (let s = 0; s < segments; s++) {
      const t = s / segments;
      const t2 = t * t;
      const t3 = t2 * t;

      const x =
        0.5 *
        (2 * p1.x +
          (-p0.x + p2.x) * t +
          (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
          (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
      const y =
        0.5 *
        (2 * p1.y +
          (-p0.y + p2.y) * t +
          (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
          (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3);

      result.push({ x, y });
    }
  }
  // Add the last point
  result.push(points[points.length - 1]!);
  return result;
}

/** Convert normalized keypoints to pixel coordinates within bounds. */
export function keypointsToPixels(
  keypoints: Keypoints,
  bounds: LayerBounds,
): Keypoints {
  const result: Keypoints = {};
  for (const [key, pt] of Object.entries(keypoints)) {
    result[key] = {
      x: bounds.x + pt.x * bounds.width,
      y: bounds.y + pt.y * bounds.height,
    };
  }
  return result;
}

/** Parse JSON keypoints string safely. */
export function parseKeypoints(json: string): Keypoints {
  try {
    const parsed = JSON.parse(json);
    if (typeof parsed !== "object" || parsed === null) return {};
    return parsed as Keypoints;
  } catch {
    return {};
  }
}

/** Distance between two points. */
export function dist(a: Point2D, b: Point2D): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

/** Midpoint between two points. */
export function midpoint(a: Point2D, b: Point2D): Point2D {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

/** Lerp between two points. */
export function lerp(a: Point2D, b: Point2D, t: number): Point2D {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

/** Angle from a to b in radians. */
export function angle(a: Point2D, b: Point2D): number {
  return Math.atan2(b.y - a.y, b.x - a.x);
}

/** Rotate a point around a center by angle (radians). */
export function rotatePoint(
  point: Point2D,
  center: Point2D,
  rad: number,
): Point2D {
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const dx = point.x - center.x;
  const dy = point.y - center.y;
  return {
    x: center.x + dx * cos - dy * sin,
    y: center.y + dx * sin + dy * cos,
  };
}

// ---------------------------------------------------------------------------
// Default standing pose (8-head ideal, contrapposto)
// ---------------------------------------------------------------------------

export const DEFAULT_STANDING_POSE: Keypoints = {
  nose: { x: 0.50, y: 0.06 },
  neck: { x: 0.50, y: 0.10 },
  rShoulder: { x: 0.42, y: 0.14 },
  rElbow: { x: 0.38, y: 0.26 },
  rWrist: { x: 0.36, y: 0.38 },
  lShoulder: { x: 0.58, y: 0.14 },
  lElbow: { x: 0.62, y: 0.26 },
  lWrist: { x: 0.64, y: 0.38 },
  midHip: { x: 0.50, y: 0.46 },
  rHip: { x: 0.46, y: 0.46 },
  rKnee: { x: 0.44, y: 0.64 },
  rAnkle: { x: 0.43, y: 0.82 },
  lHip: { x: 0.54, y: 0.46 },
  lKnee: { x: 0.56, y: 0.64 },
  lAnkle: { x: 0.57, y: 0.82 },
  rEye: { x: 0.48, y: 0.05 },
  lEye: { x: 0.52, y: 0.05 },
  rEar: { x: 0.46, y: 0.06 },
  lEar: { x: 0.54, y: 0.06 },
  lBigToe: { x: 0.58, y: 0.86 },
  lSmallToe: { x: 0.56, y: 0.86 },
  lHeel: { x: 0.57, y: 0.84 },
  rBigToe: { x: 0.42, y: 0.86 },
  rSmallToe: { x: 0.44, y: 0.86 },
  rHeel: { x: 0.43, y: 0.84 },
};

// BODY_25 skeleton connections
export const SKELETON_CONNECTIONS: [string, string][] = [
  ["nose", "neck"],
  ["neck", "rShoulder"],
  ["rShoulder", "rElbow"],
  ["rElbow", "rWrist"],
  ["neck", "lShoulder"],
  ["lShoulder", "lElbow"],
  ["lElbow", "lWrist"],
  ["neck", "midHip"],
  ["midHip", "rHip"],
  ["rHip", "rKnee"],
  ["rKnee", "rAnkle"],
  ["midHip", "lHip"],
  ["lHip", "lKnee"],
  ["lKnee", "lAnkle"],
  ["rAnkle", "rHeel"],
  ["rAnkle", "rBigToe"],
  ["rBigToe", "rSmallToe"],
  ["lAnkle", "lHeel"],
  ["lAnkle", "lBigToe"],
  ["lBigToe", "lSmallToe"],
  ["nose", "rEye"],
  ["rEye", "rEar"],
  ["nose", "lEye"],
  ["lEye", "lEar"],
];
