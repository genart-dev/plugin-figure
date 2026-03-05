import { describe, it, expect, vi } from "vitest";
import { mannequinLayerType } from "../src/mannequin-layer.js";
import { stickRenderer } from "../src/mannequin/stick.js";
import { beanRenderer } from "../src/mannequin/bean.js";
import { blocksRenderer } from "../src/mannequin/blocks.js";
import { loomisRenderer } from "../src/mannequin/loomis.js";
import { anatomyRenderer } from "../src/mannequin/anatomy.js";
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
    ellipse: vi.fn(),
    closePath: vi.fn(),
    bezierCurveTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    setLineDash: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    strokeStyle: "",
    fillStyle: "",
    lineWidth: 0,
    globalAlpha: 1,
    font: "",
    textAlign: "",
    textBaseline: "",
  } as unknown as CanvasRenderingContext2D;
}

const DEFAULT_OPTIONS = {
  showJoints: true,
  jointRadius: 5,
  showSymmetryLine: false,
  showCenterOfGravity: false,
  showRibcagePelvis: true,
  ribcageTilt: 0,
  pelvisTilt: 0,
  ribcageTwist: 0,
  pelvisTwist: 0,
  transparency: 0.7,
  guideColor: "rgba(0,200,255,0.5)",
  lineWidth: 1,
  dashPattern: "6,4",
  proportionSystem: "ideal",
};

describe("mannequinLayerType", () => {
  it("has correct typeId and category", () => {
    expect(mannequinLayerType.typeId).toBe("figure:mannequin");
    expect(mannequinLayerType.category).toBe("guide");
  });

  it("creates defaults with bean method", () => {
    const defaults = mannequinLayerType.createDefault();
    expect(defaults.method).toBe("bean");
    expect(defaults.proportionSystem).toBe("ideal");
    expect(defaults.showJoints).toBe(true);
  });

  it("renders without errors with default props", () => {
    const ctx = createMockCtx();
    mannequinLayerType.render(
      mannequinLayerType.createDefault(),
      ctx, BOUNDS, RESOURCES,
    );
    expect(ctx.save).toHaveBeenCalled();
    expect(ctx.restore).toHaveBeenCalled();
  });

  it("renders with empty keypoints gracefully", () => {
    const ctx = createMockCtx();
    const props = { ...mannequinLayerType.createDefault(), keypoints: "{}" };
    // Should not throw — returns early before drawing
    expect(() => mannequinLayerType.render(props, ctx, BOUNDS, RESOURCES)).not.toThrow();
  });

  it("validates method", () => {
    expect(mannequinLayerType.validate({
      ...mannequinLayerType.createDefault(),
      method: "invalid",
    })).not.toBeNull();

    expect(mannequinLayerType.validate(
      mannequinLayerType.createDefault(),
    )).toBeNull();
  });

  it("validates jointRadius range", () => {
    expect(mannequinLayerType.validate({
      ...mannequinLayerType.createDefault(),
      jointRadius: 0,
    })).not.toBeNull();
  });

  it("validates transparency range", () => {
    expect(mannequinLayerType.validate({
      ...mannequinLayerType.createDefault(),
      transparency: 2,
    })).not.toBeNull();
  });
});

describe("stickRenderer", () => {
  it("has method 'stick'", () => {
    expect(stickRenderer.method).toBe("stick");
  });

  it("renders without errors", () => {
    const ctx = createMockCtx();
    stickRenderer.render(DEFAULT_STANDING_POSE, ctx, BOUNDS, DEFAULT_OPTIONS);
    expect(ctx.stroke).toHaveBeenCalled();
  });
});

describe("beanRenderer", () => {
  it("has method 'bean'", () => {
    expect(beanRenderer.method).toBe("bean");
  });

  it("renders ribcage and pelvis ellipses", () => {
    const ctx = createMockCtx();
    beanRenderer.render(DEFAULT_STANDING_POSE, ctx, BOUNDS, DEFAULT_OPTIONS);
    expect(ctx.ellipse).toHaveBeenCalled();
    expect(ctx.stroke).toHaveBeenCalled();
  });

  it("renders symmetry line when enabled", () => {
    const ctx = createMockCtx();
    beanRenderer.render(DEFAULT_STANDING_POSE, ctx, BOUNDS, {
      ...DEFAULT_OPTIONS,
      showSymmetryLine: true,
    });
    expect(ctx.setLineDash).toHaveBeenCalled();
  });

  it("renders center of gravity when enabled", () => {
    const ctx = createMockCtx();
    beanRenderer.render(DEFAULT_STANDING_POSE, ctx, BOUNDS, {
      ...DEFAULT_OPTIONS,
      showCenterOfGravity: true,
    });
    expect(ctx.arc).toHaveBeenCalled();
  });
});

describe("blocksRenderer", () => {
  it("has method 'blocks'", () => {
    expect(blocksRenderer.method).toBe("blocks");
  });

  it("renders without errors", () => {
    const ctx = createMockCtx();
    blocksRenderer.render(DEFAULT_STANDING_POSE, ctx, BOUNDS, DEFAULT_OPTIONS);
    expect(ctx.stroke).toHaveBeenCalled();
  });
});

describe("loomisRenderer", () => {
  it("has method 'loomis'", () => {
    expect(loomisRenderer.method).toBe("loomis");
  });

  it("renders without errors", () => {
    const ctx = createMockCtx();
    loomisRenderer.render(DEFAULT_STANDING_POSE, ctx, BOUNDS, DEFAULT_OPTIONS);
    expect(ctx.stroke).toHaveBeenCalled();
    expect(ctx.ellipse).toHaveBeenCalled();
  });
});

describe("anatomyRenderer", () => {
  it("has method 'anatomy'", () => {
    expect(anatomyRenderer.method).toBe("anatomy");
  });

  it("renders blocks base + muscle overlays", () => {
    const ctx = createMockCtx();
    anatomyRenderer.render(DEFAULT_STANDING_POSE, ctx, BOUNDS, DEFAULT_OPTIONS);
    expect(ctx.fill).toHaveBeenCalled(); // muscle groups are filled
    expect(ctx.stroke).toHaveBeenCalled();
  });
});
