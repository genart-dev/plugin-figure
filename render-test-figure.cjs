/**
 * Figure Plugin — Visual Render Test
 *
 * Montage layout (5 columns × 4 rows):
 *   Row 0: Mannequin methods — stick, bean, blocks, loomis, anatomy
 *   Row 1: Proportion grids — child-4, child-6, ideal, heroic, fashion
 *   Row 2: Head construction — loomis front, loomis turned, asaro, simple, loomis nodded
 *   Row 3: Gesture line, Gesture + rhythm, Landmarks essential, Landmarks full, Combined figure
 *
 * Output: test-renders/figure-layers.png
 */
const { createCanvas } = require("canvas");
const fs   = require("fs");
const path = require("path");

const {
  mannequinLayerType,
  proportionGridLayerType,
  gestureLayerType,
  headLayerType,
  landmarksLayerType,
  DEFAULT_STANDING_POSE,
} = require("./dist/index.cjs");

const CW = 300;
const CH = 420;
const PAD = 8;
const LABEL_H = 32;
const COLS = 5;
const ROWS = 4;
const W = COLS * CW + (COLS + 1) * PAD;
const H = ROWS * (CH + LABEL_H) + (ROWS + 1) * PAD;

const outDir = path.join(__dirname, "test-renders");
fs.mkdirSync(outDir, { recursive: true });

const resources = { getFont: () => null, getImage: () => null, theme: "dark", pixelRatio: 1 };

function cellBounds(col, row) {
  const x = PAD + col * (CW + PAD);
  const y = PAD + row * (CH + LABEL_H + PAD) + LABEL_H;
  return { x, y, width: CW, height: CH, rotation: 0, scaleX: 1, scaleY: 1 };
}

function drawLabel(ctx, col, row, title, subtitle) {
  const x = PAD + col * (CW + PAD);
  const y = PAD + row * (CH + LABEL_H + PAD);
  ctx.fillStyle = "#cccccc";
  ctx.font = "bold 13px sans-serif";
  ctx.fillText(title, x + 6, y + 15);
  ctx.fillStyle = "#888888";
  ctx.font = "10px sans-serif";
  ctx.fillText(subtitle, x + 6, y + 28);
}

function cellBackground(ctx, b) {
  ctx.fillStyle = "#1a1a2e";
  ctx.fillRect(b.x, b.y, b.width, b.height);
  ctx.strokeStyle = "#333344";
  ctx.lineWidth = 0.5;
  ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.width - 1, b.height - 1);
}

// Main canvas
const canvas = createCanvas(W, H);
const ctx = canvas.getContext("2d");

// Dark background
ctx.fillStyle = "#0d0d1a";
ctx.fillRect(0, 0, W, H);

const kpJson = JSON.stringify(DEFAULT_STANDING_POSE);

// ─── Row 0: Mannequin methods ─────────────────────────────────────────────
const methods = ["stick", "bean", "blocks", "loomis", "anatomy"];
for (let i = 0; i < methods.length; i++) {
  const method = methods[i];
  const b = cellBounds(i, 0);
  cellBackground(ctx, b);
  drawLabel(ctx, i, 0, `Mannequin: ${method}`, "DEFAULT_STANDING_POSE, ideal proportions");

  const props = {
    ...mannequinLayerType.createDefault(),
    method,
    keypoints: kpJson,
  };
  mannequinLayerType.render(props, ctx, b, resources);
}

// ─── Row 1: Proportion grids ──────────────────────────────────────────────
const systems = ["child-4", "child-6", "ideal", "heroic", "fashion"];
const systemLabels = ["Toddler (4 heads)", "Older Child (6)", "Ideal (8)", "Heroic (8.5)", "Fashion (9)"];
for (let i = 0; i < systems.length; i++) {
  const b = cellBounds(i, 1);
  cellBackground(ctx, b);
  drawLabel(ctx, i, 1, `Proportions: ${systemLabels[i]}`, `system: ${systems[i]}`);

  const props = {
    ...proportionGridLayerType.createDefault(),
    system: systems[i],
  };
  proportionGridLayerType.render(props, ctx, b, resources);
}

// ─── Row 2: Head construction ─────────────────────────────────────────────
const headVariants = [
  { method: "loomis", tiltX: 0,  tiltY: 15, tiltZ: 0,  label: "Loomis (3/4 view)", sub: "tiltY: 15" },
  { method: "loomis", tiltX: 0,  tiltY: 45, tiltZ: 0,  label: "Loomis (turned)",   sub: "tiltY: 45" },
  { method: "asaro",  tiltX: 0,  tiltY: 20, tiltZ: 0,  label: "Asaro Planes",      sub: "tiltY: 20" },
  { method: "simple", tiltX: 0,  tiltY: 0,  tiltZ: 0,  label: "Simple Oval",       sub: "front view" },
  { method: "loomis", tiltX: 25, tiltY: 10, tiltZ: 0,  label: "Loomis (nodded)",   sub: "tiltX: 25, tiltY: 10" },
];
for (let i = 0; i < headVariants.length; i++) {
  const v = headVariants[i];
  const b = cellBounds(i, 2);
  cellBackground(ctx, b);
  drawLabel(ctx, i, 2, `Head: ${v.label}`, v.sub);

  const props = {
    ...headLayerType.createDefault(),
    method: v.method,
    tiltX: v.tiltX,
    tiltY: v.tiltY,
    tiltZ: v.tiltZ,
    headSize: 0.35,
  };
  headLayerType.render(props, ctx, b, resources);
}

// ─── Row 3: Gesture, Landmarks, Combined ─────────────────────────────────

// Gesture: line of action
{
  const b = cellBounds(0, 3);
  cellBackground(ctx, b);
  drawLabel(ctx, 0, 3, "Gesture: Line of Action", "4-point S-curve, tapered");

  const points = [
    { x: 0.5, y: 0.08 },
    { x: 0.45, y: 0.30 },
    { x: 0.55, y: 0.60 },
    { x: 0.48, y: 0.88 },
  ];
  const props = {
    ...gestureLayerType.createDefault(),
    lineOfAction: JSON.stringify(points),
  };
  gestureLayerType.render(props, ctx, b, resources);
}

// Gesture: line of action + rhythm curves
{
  const b = cellBounds(1, 3);
  cellBackground(ctx, b);
  drawLabel(ctx, 1, 3, "Gesture: + Rhythm Curves", "line of action + 2 rhythm curves");

  const points = [
    { x: 0.5, y: 0.08 },
    { x: 0.47, y: 0.35 },
    { x: 0.53, y: 0.65 },
    { x: 0.5, y: 0.90 },
  ];
  const rhythmCurves = [
    { points: [{ x: 0.35, y: 0.15 }, { x: 0.30, y: 0.35 }, { x: 0.35, y: 0.55 }], label: "C-curve" },
    { points: [{ x: 0.65, y: 0.20 }, { x: 0.70, y: 0.45 }, { x: 0.65, y: 0.65 }], label: "S-curve" },
  ];
  const props = {
    ...gestureLayerType.createDefault(),
    lineOfAction: JSON.stringify(points),
    rhythmCurves: JSON.stringify(rhythmCurves),
  };
  gestureLayerType.render(props, ctx, b, resources);
}

// Landmarks: essential
{
  const b = cellBounds(2, 3);
  cellBackground(ctx, b);
  drawLabel(ctx, 2, 3, "Landmarks: Essential (12)", "dot markers + labels");

  const props = {
    ...landmarksLayerType.createDefault(),
    keypoints: kpJson,
    landmarkSet: "essential",
  };
  landmarksLayerType.render(props, ctx, b, resources);
}

// Landmarks: full
{
  const b = cellBounds(3, 3);
  cellBackground(ctx, b);
  drawLabel(ctx, 3, 3, "Landmarks: Full (28)", "all anatomical landmarks");

  const props = {
    ...landmarksLayerType.createDefault(),
    keypoints: kpJson,
    landmarkSet: "full",
  };
  landmarksLayerType.render(props, ctx, b, resources);
}

// Combined: mannequin + proportion grid + landmarks
{
  const b = cellBounds(4, 3);
  cellBackground(ctx, b);
  drawLabel(ctx, 4, 3, "Combined Layers", "bean + proportion grid + landmarks");

  // Proportion grid
  const gridProps = {
    ...proportionGridLayerType.createDefault(),
    system: "ideal",
    guideColor: "rgba(0,200,255,0.3)",
  };
  proportionGridLayerType.render(gridProps, ctx, b, resources);

  // Mannequin
  const mannProps = {
    ...mannequinLayerType.createDefault(),
    method: "bean",
    keypoints: kpJson,
    guideColor: "rgba(255,180,50,0.6)",
  };
  mannequinLayerType.render(mannProps, ctx, b, resources);

  // Landmarks
  const lmProps = {
    ...landmarksLayerType.createDefault(),
    keypoints: kpJson,
    landmarkSet: "essential",
    showLabels: false,
    markerStyle: "cross",
    landmarkColor: "rgba(255,80,80,0.7)",
  };
  landmarksLayerType.render(lmProps, ctx, b, resources);
}

// Write output
const outPath = path.join(outDir, "figure-layers.png");
const buf = canvas.toBuffer("image/png");
fs.writeFileSync(outPath, buf);
console.log(`Wrote ${outPath} (${W}x${H}, ${(buf.length / 1024).toFixed(1)} KB)`);
