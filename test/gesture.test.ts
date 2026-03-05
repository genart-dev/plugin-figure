import { describe, it, expect, vi } from "vitest";
import { gestureLayerType } from "../src/gesture-layer.js";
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
    bezierCurveTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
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

describe("gestureLayerType", () => {
  it("has correct typeId", () => {
    expect(gestureLayerType.typeId).toBe("figure:gesture");
    expect(gestureLayerType.category).toBe("guide");
  });

  it("creates correct defaults", () => {
    const defaults = gestureLayerType.createDefault();
    expect(defaults.taper).toBe(true);
    expect(defaults.curveStyle).toBe("smooth");
  });

  it("renders empty points without errors", () => {
    const ctx = createMockCtx();
    gestureLayerType.render(
      gestureLayerType.createDefault(),
      ctx, BOUNDS, RESOURCES,
    );
    // Empty line of action — should just save/restore
    expect(ctx.save).toHaveBeenCalled();
    expect(ctx.restore).toHaveBeenCalled();
  });

  it("renders line of action with points", () => {
    const ctx = createMockCtx();
    const points = [
      { x: 0.5, y: 0.1 },
      { x: 0.48, y: 0.3 },
      { x: 0.52, y: 0.5 },
      { x: 0.50, y: 0.8 },
    ];
    gestureLayerType.render(
      { ...gestureLayerType.createDefault(), lineOfAction: JSON.stringify(points) },
      ctx, BOUNDS, RESOURCES,
    );
    expect(ctx.stroke).toHaveBeenCalled();
  });

  it("renders rhythm curves with labels", () => {
    const ctx = createMockCtx();
    const rhythmCurves = [
      { points: [{ x: 0.3, y: 0.2 }, { x: 0.5, y: 0.4 }, { x: 0.7, y: 0.6 }], label: "S" },
    ];
    gestureLayerType.render(
      {
        ...gestureLayerType.createDefault(),
        lineOfAction: JSON.stringify([{ x: 0.5, y: 0.1 }, { x: 0.5, y: 0.9 }]),
        rhythmCurves: JSON.stringify(rhythmCurves),
      },
      ctx, BOUNDS, RESOURCES,
    );
    expect(ctx.fillText).toHaveBeenCalledWith("S", expect.any(Number), expect.any(Number));
  });

  it("validates taperAmount range", () => {
    expect(gestureLayerType.validate({
      ...gestureLayerType.createDefault(),
      taperAmount: -0.1,
    })).not.toBeNull();

    expect(gestureLayerType.validate(
      gestureLayerType.createDefault(),
    )).toBeNull();
  });
});
