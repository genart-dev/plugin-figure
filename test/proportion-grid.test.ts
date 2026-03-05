import { describe, it, expect, vi } from "vitest";
import { proportionGridLayerType } from "../src/proportion-grid-layer.js";
import { PROPORTION_SYSTEMS, getProportionSystem } from "../src/proportions/systems.js";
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

describe("proportionGridLayerType", () => {
  it("has correct typeId", () => {
    expect(proportionGridLayerType.typeId).toBe("figure:proportion-grid");
    expect(proportionGridLayerType.category).toBe("guide");
  });

  it("defaults to ideal system", () => {
    const defaults = proportionGridLayerType.createDefault();
    expect(defaults.system).toBe("ideal");
    expect(defaults.divisions).toBe(8);
  });

  it("renders without errors", () => {
    const ctx = createMockCtx();
    proportionGridLayerType.render(
      proportionGridLayerType.createDefault(),
      ctx, BOUNDS, RESOURCES,
    );
    expect(ctx.stroke).toHaveBeenCalled();
  });

  it("renders labels when enabled", () => {
    const ctx = createMockCtx();
    proportionGridLayerType.render(
      { ...proportionGridLayerType.createDefault(), showLabels: true },
      ctx, BOUNDS, RESOURCES,
    );
    expect(ctx.fillText).toHaveBeenCalled();
  });

  it("validates divisions range", () => {
    expect(proportionGridLayerType.validate({
      ...proportionGridLayerType.createDefault(),
      divisions: 2,
    })).not.toBeNull();

    expect(proportionGridLayerType.validate({
      ...proportionGridLayerType.createDefault(),
      divisions: 15,
    })).not.toBeNull();

    expect(proportionGridLayerType.validate(
      proportionGridLayerType.createDefault(),
    )).toBeNull();
  });
});

describe("proportion systems", () => {
  it("has all 7 systems defined", () => {
    const ids = Object.keys(PROPORTION_SYSTEMS);
    expect(ids).toHaveLength(7);
    expect(ids).toContain("child-4");
    expect(ids).toContain("child-5");
    expect(ids).toContain("child-6");
    expect(ids).toContain("average");
    expect(ids).toContain("ideal");
    expect(ids).toContain("heroic");
    expect(ids).toContain("fashion");
  });

  it("ideal system has 8 head units", () => {
    const ideal = getProportionSystem("ideal");
    expect(ideal.headUnits).toBe(8);
    expect(ideal.landmarks.crotch).toBe(0.5); // midpoint
  });

  it("child-4 system has 4 head units", () => {
    const child = getProportionSystem("child-4");
    expect(child.headUnits).toBe(4);
  });

  it("fashion system has 9 head units", () => {
    const fashion = getProportionSystem("fashion");
    expect(fashion.headUnits).toBe(9);
  });

  it("falls back to ideal for unknown system", () => {
    const fallback = getProportionSystem("nonexistent");
    expect(fallback.id).toBe("ideal");
  });

  it("all systems have valid landmark fractions (0-1)", () => {
    for (const system of Object.values(PROPORTION_SYSTEMS)) {
      for (const [name, value] of Object.entries(system.landmarks)) {
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThanOrEqual(1);
      }
    }
  });
});
