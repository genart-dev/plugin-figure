import { describe, it, expect, beforeAll } from "vitest";
import { createCanvas, type Canvas } from "canvas";
import fs from "fs";
import path from "path";
import { mannequinLayerType } from "../src/mannequin-layer.js";
import { proportionGridLayerType } from "../src/proportion-grid-layer.js";
import { gestureLayerType } from "../src/gesture-layer.js";
import { headLayerType } from "../src/head-layer.js";
import { landmarksLayerType } from "../src/landmarks-layer.js";
import { DEFAULT_STANDING_POSE } from "../src/shared.js";
import { PROPORTION_SYSTEM_IDS } from "../src/proportions/systems.js";
import type { LayerBounds, RenderResources } from "@genart-dev/core";

const SNAPSHOT_DIR = path.join(__dirname, "snapshots");

const BOUNDS_400x600: LayerBounds = {
  x: 0, y: 0, width: 400, height: 600,
  rotation: 0, scaleX: 1, scaleY: 1,
};

const RESOURCES: RenderResources = {
  getFont: () => null,
  getImage: () => null,
  theme: "dark",
  pixelRatio: 1,
};

beforeAll(() => {
  fs.mkdirSync(SNAPSHOT_DIR, { recursive: true });
});

function savePng(canvas: Canvas, name: string): void {
  const buf = canvas.toBuffer("image/png");
  fs.writeFileSync(path.join(SNAPSHOT_DIR, `${name}.png`), buf);
}

/** Count non-transparent pixels in a rectangular region of imageData. */
function countOpaquePixels(
  data: Uint8ClampedArray,
  imgWidth: number,
  x: number,
  y: number,
  w: number,
  h: number,
): number {
  let count = 0;
  for (let row = y; row < y + h; row++) {
    for (let col = x; col < x + w; col++) {
      const idx = (row * imgWidth + col) * 4;
      if (data[idx + 3]! > 0) count++;
    }
  }
  return count;
}

function hasPixelsInRegion(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
): boolean {
  const imgData = ctx.getImageData(x, y, w, h);
  for (let i = 3; i < imgData.data.length; i += 4) {
    if (imgData.data[i]! > 0) return true;
  }
  return false;
}

// ---------------------------------------------------------------------------
// Mannequin render tests
// ---------------------------------------------------------------------------

describe("Mannequin render tests", () => {
  const methods = ["stick", "bean", "blocks", "loomis", "anatomy"] as const;

  for (const method of methods) {
    it(`renders ${method} mannequin with DEFAULT_STANDING_POSE`, () => {
      const canvas = createCanvas(400, 600);
      const ctx = canvas.getContext("2d");

      const props = {
        ...mannequinLayerType.createDefault(),
        method,
        keypoints: JSON.stringify(DEFAULT_STANDING_POSE),
      };
      mannequinLayerType.render(props, ctx, BOUNDS_400x600, RESOURCES);

      savePng(canvas, `mannequin-${method}`);

      // Torso region (center, roughly y=60..280 for a 600px canvas)
      expect(hasPixelsInRegion(ctx, 140, 60, 120, 220)).toBe(true);

      // Left arm region
      expect(hasPixelsInRegion(ctx, 220, 80, 80, 160)).toBe(true);

      // Right arm region
      expect(hasPixelsInRegion(ctx, 100, 80, 80, 160)).toBe(true);

      // Left leg region
      expect(hasPixelsInRegion(ctx, 200, 280, 60, 220)).toBe(true);

      // Right leg region
      expect(hasPixelsInRegion(ctx, 140, 280, 60, 220)).toBe(true);
    });
  }
});

// ---------------------------------------------------------------------------
// Proportion grid render tests
// ---------------------------------------------------------------------------

describe("Proportion grid render tests", () => {
  for (const systemId of PROPORTION_SYSTEM_IDS) {
    it(`renders proportion grid with ${systemId} system`, () => {
      const canvas = createCanvas(400, 600);
      const ctx = canvas.getContext("2d");

      const props = {
        ...proportionGridLayerType.createDefault(),
        system: systemId,
      };
      proportionGridLayerType.render(props, ctx, BOUNDS_400x600, RESOURCES);

      savePng(canvas, `proportion-grid-${systemId}`);

      // Should have drawn horizontal division lines across the figure area
      // Check the middle horizontal band where division lines cross
      expect(hasPixelsInRegion(ctx, 100, 100, 200, 400)).toBe(true);
    });
  }
});

// ---------------------------------------------------------------------------
// Gesture layer render tests
// ---------------------------------------------------------------------------

describe("Gesture layer render tests", () => {
  it("renders a 4-point line of action", () => {
    const canvas = createCanvas(400, 600);
    const ctx = canvas.getContext("2d");

    const points = [
      { x: 0.5, y: 0.1 },
      { x: 0.48, y: 0.3 },
      { x: 0.52, y: 0.6 },
      { x: 0.5, y: 0.85 },
    ];

    const props = {
      ...gestureLayerType.createDefault(),
      lineOfAction: JSON.stringify(points),
    };
    gestureLayerType.render(props, ctx, BOUNDS_400x600, RESOURCES);

    savePng(canvas, "gesture-line-of-action");

    // Stroke should appear along the vertical center path
    // Check near each defined point
    expect(hasPixelsInRegion(ctx, 180, 50, 40, 30)).toBe(true);   // near top
    expect(hasPixelsInRegion(ctx, 180, 170, 40, 30)).toBe(true);  // near middle-upper
    expect(hasPixelsInRegion(ctx, 190, 350, 40, 30)).toBe(true);  // near middle-lower
    expect(hasPixelsInRegion(ctx, 185, 500, 40, 30)).toBe(true);  // near bottom
  });

  it("renders rhythm curves", () => {
    const canvas = createCanvas(400, 600);
    const ctx = canvas.getContext("2d");

    const points = [
      { x: 0.5, y: 0.1 },
      { x: 0.5, y: 0.9 },
    ];
    const rhythmCurves = [
      {
        points: [
          { x: 0.3, y: 0.2 },
          { x: 0.4, y: 0.4 },
          { x: 0.35, y: 0.6 },
        ],
        label: "S-curve",
      },
    ];

    const props = {
      ...gestureLayerType.createDefault(),
      lineOfAction: JSON.stringify(points),
      rhythmCurves: JSON.stringify(rhythmCurves),
    };
    gestureLayerType.render(props, ctx, BOUNDS_400x600, RESOURCES);

    savePng(canvas, "gesture-rhythm-curves");

    // Rhythm curve region (left side of canvas)
    expect(hasPixelsInRegion(ctx, 100, 100, 80, 280)).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Head layer render tests
// ---------------------------------------------------------------------------

describe("Head layer render tests", () => {
  const methods = ["loomis", "asaro", "simple"] as const;
  const tilts = [
    { name: "front", tiltX: 0, tiltY: 0, tiltZ: 0 },
    { name: "turned", tiltX: 0, tiltY: 30, tiltZ: 0 },
    { name: "nodded", tiltX: 20, tiltY: 0, tiltZ: 0 },
    { name: "tilted", tiltX: 0, tiltY: 0, tiltZ: 15 },
  ];

  for (const method of methods) {
    for (const tilt of tilts) {
      it(`renders ${method} head at ${tilt.name} angle`, () => {
        const canvas = createCanvas(400, 600);
        const ctx = canvas.getContext("2d");

        const props = {
          ...headLayerType.createDefault(),
          method,
          tiltX: tilt.tiltX,
          tiltY: tilt.tiltY,
          tiltZ: tilt.tiltZ,
        };
        headLayerType.render(props, ctx, BOUNDS_400x600, RESOURCES);

        savePng(canvas, `head-${method}-${tilt.name}`);

        // Head is drawn at default position (0.5, 0.3) with size 0.2
        // So center is at ~(200, 180) with radius ~40px
        // Check the skull circle region has drawn pixels
        expect(hasPixelsInRegion(ctx, 150, 130, 100, 100)).toBe(true);
      });
    }
  }
});

// ---------------------------------------------------------------------------
// Landmarks layer render tests
// ---------------------------------------------------------------------------

describe("Landmarks layer render tests", () => {
  it("renders essential landmarks with DEFAULT_STANDING_POSE", () => {
    const canvas = createCanvas(400, 600);
    const ctx = canvas.getContext("2d");

    const props = {
      ...landmarksLayerType.createDefault(),
      keypoints: JSON.stringify(DEFAULT_STANDING_POSE),
      landmarkSet: "essential",
    };
    landmarksLayerType.render(props, ctx, BOUNDS_400x600, RESOURCES);

    savePng(canvas, "landmarks-essential");

    // Markers should appear near key joints:
    // Neck area (C7 landmark)
    expect(hasPixelsInRegion(ctx, 190, 50, 30, 30)).toBe(true);

    // Shoulder area (acromion landmarks)
    expect(hasPixelsInRegion(ctx, 150, 70, 120, 30)).toBe(true);

    // Hip area (ASIS, greater trochanter)
    expect(hasPixelsInRegion(ctx, 150, 260, 120, 30)).toBe(true);

    // Knee area
    expect(hasPixelsInRegion(ctx, 150, 370, 100, 30)).toBe(true);

    // Ankle area (malleolus)
    expect(hasPixelsInRegion(ctx, 150, 480, 100, 30)).toBe(true);
  });

  it("renders full landmarks with DEFAULT_STANDING_POSE", () => {
    const canvas = createCanvas(400, 600);
    const ctx = canvas.getContext("2d");

    const props = {
      ...landmarksLayerType.createDefault(),
      keypoints: JSON.stringify(DEFAULT_STANDING_POSE),
      landmarkSet: "full",
    };
    landmarksLayerType.render(props, ctx, BOUNDS_400x600, RESOURCES);

    savePng(canvas, "landmarks-full");

    // Full set should have more drawn pixels than essential
    const imgData = ctx.getImageData(0, 0, 400, 600);
    const totalOpaque = countOpaquePixels(imgData.data, 400, 0, 0, 400, 600);
    expect(totalOpaque).toBeGreaterThan(100);
  });
});
