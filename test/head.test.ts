import { describe, it, expect, vi } from "vitest";
import { headLayerType } from "../src/head-layer.js";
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
    ellipse: vi.fn(),
    closePath: vi.fn(),
    setLineDash: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    strokeStyle: "",
    fillStyle: "",
    lineWidth: 0,
    globalAlpha: 1,
  } as unknown as CanvasRenderingContext2D;
}

describe("headLayerType", () => {
  it("has correct typeId", () => {
    expect(headLayerType.typeId).toBe("figure:head");
    expect(headLayerType.category).toBe("guide");
  });

  it("defaults to loomis method", () => {
    const defaults = headLayerType.createDefault();
    expect(defaults.method).toBe("loomis");
    expect(defaults.tiltY).toBe(15);
  });

  it("renders loomis head without errors", () => {
    const ctx = createMockCtx();
    headLayerType.render(
      headLayerType.createDefault(),
      ctx, BOUNDS, RESOURCES,
    );
    expect(ctx.save).toHaveBeenCalled();
    expect(ctx.restore).toHaveBeenCalled();
    expect(ctx.ellipse).toHaveBeenCalled(); // skull sphere
  });

  it("renders simple head", () => {
    const ctx = createMockCtx();
    headLayerType.render(
      { ...headLayerType.createDefault(), method: "simple" },
      ctx, BOUNDS, RESOURCES,
    );
    expect(ctx.ellipse).toHaveBeenCalled();
  });

  it("renders asaro head", () => {
    const ctx = createMockCtx();
    headLayerType.render(
      { ...headLayerType.createDefault(), method: "asaro" },
      ctx, BOUNDS, RESOURCES,
    );
    expect(ctx.stroke).toHaveBeenCalled();
  });

  it("renders with different tilts", () => {
    const ctx = createMockCtx();
    headLayerType.render(
      { ...headLayerType.createDefault(), tiltX: 30, tiltY: -45, tiltZ: 10 },
      ctx, BOUNDS, RESOURCES,
    );
    expect(ctx.stroke).toHaveBeenCalled();
  });

  it("validates headSize range", () => {
    expect(headLayerType.validate({
      ...headLayerType.createDefault(),
      headSize: 0.01,
    })).not.toBeNull();

    expect(headLayerType.validate(
      headLayerType.createDefault(),
    )).toBeNull();
  });

  it("validates jawWidth range", () => {
    expect(headLayerType.validate({
      ...headLayerType.createDefault(),
      jawWidth: 0.2,
    })).not.toBeNull();
  });
});
