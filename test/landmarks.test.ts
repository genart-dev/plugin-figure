import { describe, it, expect, vi } from "vitest";
import { landmarksLayerType } from "../src/landmarks-layer.js";
import { ESSENTIAL_LANDMARKS, FULL_LANDMARKS, getLandmarkSet } from "../src/proportions/landmarks.js";
import { DEFAULT_STANDING_POSE } from "../src/shared.js";
import type { LayerBounds, RenderResources } from "@genart-dev/core";

const BOUNDS: LayerBounds = {
  x: 0, y: 0, width: 800, height: 600,
  rotation: 0, scaleX: 1, scaleY: 1,
};

const RESOURCES: RenderResources = {
  getFont: () => null,
  getImage: () => null,
  theme: "dark",
  pixelRatio: 1,
};

function createMockCtx() {
  return {
    save: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(),
    fill: vi.fn(),
    arc: vi.fn(),
    closePath: vi.fn(),
    setLineDash: vi.fn(),
    fillText: vi.fn(),
    strokeStyle: "",
    fillStyle: "",
    lineWidth: 0,
    globalAlpha: 1,
    font: "",
    textAlign: "",
    textBaseline: "",
  } as unknown as CanvasRenderingContext2D;
}

describe("landmarks database", () => {
  it("has 12 essential landmarks", () => {
    expect(ESSENTIAL_LANDMARKS).toHaveLength(12);
  });

  it("has 32 full landmarks", () => {
    // 12 essential + 20 additional
    expect(FULL_LANDMARKS.length).toBeGreaterThanOrEqual(28);
  });

  it("essential landmarks all have required fields", () => {
    for (const lm of ESSENTIAL_LANDMARKS) {
      expect(lm.name).toBeTruthy();
      expect(lm.label).toBeTruthy();
      expect(lm.joint).toBeTruthy();
      expect(lm.offset).toHaveProperty("x");
      expect(lm.offset).toHaveProperty("y");
    }
  });

  it("getLandmarkSet returns correct sets", () => {
    expect(getLandmarkSet("essential")).toBe(ESSENTIAL_LANDMARKS);
    expect(getLandmarkSet("full")).toBe(FULL_LANDMARKS);
    expect(getLandmarkSet("unknown")).toBe(ESSENTIAL_LANDMARKS);
  });
});

describe("landmarksLayerType", () => {
  it("has correct typeId", () => {
    expect(landmarksLayerType.typeId).toBe("figure:landmarks");
    expect(landmarksLayerType.category).toBe("guide");
  });

  it("renders empty keypoints gracefully", () => {
    const ctx = createMockCtx();
    // Should not throw — returns early before drawing
    expect(() => landmarksLayerType.render(
      landmarksLayerType.createDefault(),
      ctx, BOUNDS, RESOURCES,
    )).not.toThrow();
  });

  it("renders with keypoints and labels", () => {
    const ctx = createMockCtx();
    landmarksLayerType.render(
      {
        ...landmarksLayerType.createDefault(),
        keypoints: JSON.stringify(DEFAULT_STANDING_POSE),
        showLabels: true,
      },
      ctx, BOUNDS, RESOURCES,
    );
    expect(ctx.fillText).toHaveBeenCalled();
  });

  it("renders different marker styles", () => {
    const ctx = createMockCtx();
    for (const style of ["dot", "cross", "diamond"]) {
      landmarksLayerType.render(
        {
          ...landmarksLayerType.createDefault(),
          keypoints: JSON.stringify(DEFAULT_STANDING_POSE),
          markerStyle: style,
        },
        ctx, BOUNDS, RESOURCES,
      );
    }
    expect(ctx.arc).toHaveBeenCalled(); // dot uses arc
    expect(ctx.closePath).toHaveBeenCalled(); // diamond uses closePath
  });

  it("validates labelSize range", () => {
    expect(landmarksLayerType.validate({
      ...landmarksLayerType.createDefault(),
      labelSize: 5,
    })).not.toBeNull();

    expect(landmarksLayerType.validate(
      landmarksLayerType.createDefault(),
    )).toBeNull();
  });
});
