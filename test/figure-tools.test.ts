import { describe, it, expect, vi } from "vitest";
import { figureMcpTools } from "../src/figure-tools.js";
import figurePlugin from "../src/index.js";
import type {
  McpToolContext,
  DesignLayer,
  LayerStackAccessor,
} from "@genart-dev/core";

function createMockLayer(overrides: Partial<DesignLayer> = {}): DesignLayer {
  return {
    id: "fig-1",
    type: "figure:mannequin",
    name: "Mannequin",
    visible: true,
    locked: true,
    opacity: 1,
    blendMode: "normal",
    transform: {
      x: 0, y: 0, width: 800, height: 600,
      rotation: 0, scaleX: 1, scaleY: 1, anchorX: 0, anchorY: 0,
    },
    properties: { keypoints: '{"neck":{"x":0.5,"y":0.1},"midHip":{"x":0.5,"y":0.46}}' },
    ...overrides,
  };
}

function createMockContext(layers: DesignLayer[] = []): McpToolContext {
  const layerMap = new Map(layers.map((l) => [l.id, l]));

  const accessor: LayerStackAccessor = {
    getAll: () => layers,
    get: (id: string) => layerMap.get(id) ?? null,
    add: vi.fn((layer: DesignLayer) => {
      layers.push(layer);
      layerMap.set(layer.id, layer);
    }),
    remove: vi.fn((id: string) => {
      const idx = layers.findIndex((l) => l.id === id);
      if (idx >= 0) { layers.splice(idx, 1); layerMap.delete(id); return true; }
      return false;
    }),
    updateProperties: vi.fn(),
    updateTransform: vi.fn(),
    updateBlend: vi.fn(),
    reorder: vi.fn(),
    duplicate: vi.fn(() => "dup-id"),
    count: layers.length,
  };

  return {
    layers: accessor,
    sketchState: {
      seed: 42, params: {}, colorPalette: [],
      canvasWidth: 800, canvasHeight: 600, rendererId: "canvas2d",
    },
    canvasWidth: 800,
    canvasHeight: 600,
    resolveAsset: vi.fn(async () => null),
    captureComposite: vi.fn(async () => Buffer.from("")),
    emitChange: vi.fn(),
  };
}

function getTool(name: string) {
  const tool = figureMcpTools.find((t) => t.name === name);
  if (!tool) throw new Error(`Tool '${name}' not found`);
  return tool;
}

describe("figurePlugin", () => {
  it("exports a valid DesignPlugin", () => {
    expect(figurePlugin.id).toBe("figure");
    expect(figurePlugin.tier).toBe("free");
    expect(figurePlugin.layerTypes).toHaveLength(5);
    expect(figurePlugin.mcpTools).toHaveLength(8);
  });

  it("all layer types are guide category", () => {
    for (const lt of figurePlugin.layerTypes) {
      expect(lt.category).toBe("guide");
    }
  });

  it("all layer types have unique typeIds", () => {
    const ids = figurePlugin.layerTypes.map((t) => t.typeId);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("all MCP tools have unique names", () => {
    const names = figurePlugin.mcpTools.map((t) => t.name);
    expect(new Set(names).size).toBe(names.length);
  });
});

describe("add_figure_mannequin", () => {
  it("adds a bean mannequin with standing pose", async () => {
    const ctx = createMockContext();
    const result = await getTool("add_figure_mannequin").handler({}, ctx);
    expect(result.isError).toBeUndefined();
    const layer = (ctx.layers.add as ReturnType<typeof vi.fn>).mock.calls[0]![0] as DesignLayer;
    expect(layer.type).toBe("figure:mannequin");
    expect(layer.properties.method).toBe("bean");
    expect(layer.locked).toBe(true);
  });

  it("accepts custom method and pose", async () => {
    const ctx = createMockContext();
    await getTool("add_figure_mannequin").handler(
      { method: "stick", pose: "t-pose" },
      ctx,
    );
    const layer = (ctx.layers.add as ReturnType<typeof vi.fn>).mock.calls[0]![0] as DesignLayer;
    expect(layer.properties.method).toBe("stick");
  });

  it("accepts custom keypoints", async () => {
    const ctx = createMockContext();
    const kp = { neck: { x: 0.5, y: 0.1 }, midHip: { x: 0.5, y: 0.5 } };
    await getTool("add_figure_mannequin").handler({ keypoints: kp }, ctx);
    const layer = (ctx.layers.add as ReturnType<typeof vi.fn>).mock.calls[0]![0] as DesignLayer;
    const parsed = JSON.parse(layer.properties.keypoints as string);
    expect(parsed.neck).toEqual(kp.neck);
  });
});

describe("set_figure_pose", () => {
  it("updates keypoints on a mannequin layer", async () => {
    const layer = createMockLayer();
    const ctx = createMockContext([layer]);
    const result = await getTool("set_figure_pose").handler(
      { layerId: "fig-1", keypoints: { neck: { x: 0.6, y: 0.2 } }, ribcageTilt: 10 },
      ctx,
    );
    expect(result.isError).toBeUndefined();
    expect(ctx.layers.updateProperties).toHaveBeenCalled();
  });

  it("rejects unknown layer", async () => {
    const ctx = createMockContext();
    const result = await getTool("set_figure_pose").handler(
      { layerId: "nope" },
      ctx,
    );
    expect(result.isError).toBe(true);
  });

  it("rejects non-mannequin layer", async () => {
    const layer = createMockLayer({ type: "figure:gesture" });
    const ctx = createMockContext([layer]);
    const result = await getTool("set_figure_pose").handler(
      { layerId: "fig-1" },
      ctx,
    );
    expect(result.isError).toBe(true);
  });
});

describe("add_proportion_grid", () => {
  it("adds a grid with defaults", async () => {
    const ctx = createMockContext();
    const result = await getTool("add_proportion_grid").handler({}, ctx);
    expect(result.isError).toBeUndefined();
    const layer = (ctx.layers.add as ReturnType<typeof vi.fn>).mock.calls[0]![0] as DesignLayer;
    expect(layer.type).toBe("figure:proportion-grid");
  });

  it("accepts custom system", async () => {
    const ctx = createMockContext();
    await getTool("add_proportion_grid").handler({ system: "fashion" }, ctx);
    const layer = (ctx.layers.add as ReturnType<typeof vi.fn>).mock.calls[0]![0] as DesignLayer;
    expect(layer.properties.system).toBe("fashion");
  });
});

describe("add_gesture_line", () => {
  it("adds a gesture line", async () => {
    const ctx = createMockContext();
    const points = [{ x: 0.5, y: 0.1 }, { x: 0.5, y: 0.9 }];
    const result = await getTool("add_gesture_line").handler({ points }, ctx);
    expect(result.isError).toBeUndefined();
    const layer = (ctx.layers.add as ReturnType<typeof vi.fn>).mock.calls[0]![0] as DesignLayer;
    expect(layer.type).toBe("figure:gesture");
  });

  it("rejects too few points", async () => {
    const ctx = createMockContext();
    const result = await getTool("add_gesture_line").handler(
      { points: [{ x: 0.5, y: 0.5 }] },
      ctx,
    );
    expect(result.isError).toBe(true);
  });
});

describe("add_head_construction", () => {
  it("adds a loomis head", async () => {
    const ctx = createMockContext();
    const result = await getTool("add_head_construction").handler({}, ctx);
    expect(result.isError).toBeUndefined();
    const layer = (ctx.layers.add as ReturnType<typeof vi.fn>).mock.calls[0]![0] as DesignLayer;
    expect(layer.type).toBe("figure:head");
  });

  it("accepts custom tilts", async () => {
    const ctx = createMockContext();
    await getTool("add_head_construction").handler(
      { tiltX: 30, tiltY: -20, method: "asaro" },
      ctx,
    );
    const layer = (ctx.layers.add as ReturnType<typeof vi.fn>).mock.calls[0]![0] as DesignLayer;
    expect(layer.properties.tiltX).toBe(30);
    expect(layer.properties.method).toBe("asaro");
  });
});

describe("add_figure_landmarks", () => {
  it("adds landmarks with direct keypoints", async () => {
    const ctx = createMockContext();
    const kp = { neck: { x: 0.5, y: 0.1 } };
    const result = await getTool("add_figure_landmarks").handler(
      { keypoints: kp },
      ctx,
    );
    expect(result.isError).toBeUndefined();
    const layer = (ctx.layers.add as ReturnType<typeof vi.fn>).mock.calls[0]![0] as DesignLayer;
    expect(layer.type).toBe("figure:landmarks");
  });

  it("adds landmarks from mannequin layer", async () => {
    const mannequin = createMockLayer();
    const ctx = createMockContext([mannequin]);
    const result = await getTool("add_figure_landmarks").handler(
      { mannequinLayerId: "fig-1" },
      ctx,
    );
    expect(result.isError).toBeUndefined();
  });

  it("rejects when neither keypoints nor mannequinLayerId provided", async () => {
    const ctx = createMockContext();
    const result = await getTool("add_figure_landmarks").handler({}, ctx);
    expect(result.isError).toBe(true);
  });
});

describe("generate_figure_from_description", () => {
  it("generates standing pose from description", async () => {
    const ctx = createMockContext();
    const result = await getTool("generate_figure_from_description").handler(
      { description: "person standing upright" },
      ctx,
    );
    expect(result.isError).toBeUndefined();
    const layer = (ctx.layers.add as ReturnType<typeof vi.fn>).mock.calls[0]![0] as DesignLayer;
    expect(layer.type).toBe("figure:mannequin");
  });

  it("generates seated pose", async () => {
    const ctx = createMockContext();
    await getTool("generate_figure_from_description").handler(
      { description: "person sitting in a chair" },
      ctx,
    );
    const text = (ctx.layers.add as ReturnType<typeof vi.fn>).mock.calls[0]![0] as DesignLayer;
    expect(text.type).toBe("figure:mannequin");
  });

  it("applies arms raised modifier", async () => {
    const ctx = createMockContext();
    await getTool("generate_figure_from_description").handler(
      { description: "standing with arms raised" },
      ctx,
    );
    const layer = (ctx.layers.add as ReturnType<typeof vi.fn>).mock.calls[0]![0] as DesignLayer;
    const kp = JSON.parse(layer.properties.keypoints as string);
    // Arms raised should have wrist above elbow
    expect(kp.rWrist.y).toBeLessThan(kp.rElbow.y);
  });
});

describe("clear_figure_guides", () => {
  it("removes all figure layers", async () => {
    const layers = [
      createMockLayer({ id: "f1", type: "figure:mannequin" }),
      createMockLayer({ id: "f2", type: "figure:gesture" }),
      createMockLayer({ id: "f3", type: "figure:head" }),
    ];
    const ctx = createMockContext(layers);
    const result = await getTool("clear_figure_guides").handler({}, ctx);

    expect(result.isError).toBeUndefined();
    expect(ctx.layers.remove).toHaveBeenCalledTimes(3);
    expect(ctx.emitChange).toHaveBeenCalledWith("layer-removed");
  });

  it("does not remove non-figure layers", async () => {
    const layers = [
      createMockLayer({ id: "g1", type: "perspective:one-point-grid" }),
      createMockLayer({ id: "f1", type: "figure:mannequin" }),
    ];
    const ctx = createMockContext(layers);
    await getTool("clear_figure_guides").handler({}, ctx);

    expect(ctx.layers.remove).toHaveBeenCalledTimes(1);
    expect(ctx.layers.remove).toHaveBeenCalledWith("f1");
  });

  it("reports when no figure layers exist", async () => {
    const ctx = createMockContext();
    const result = await getTool("clear_figure_guides").handler({}, ctx);
    expect((result.content[0] as { text: string }).text).toContain("No figure layers");
  });
});
