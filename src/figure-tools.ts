import type {
  McpToolDefinition,
  McpToolContext,
  McpToolResult,
  JsonSchema,
  DesignLayer,
  LayerTransform,
  LayerProperties,
} from "@genart-dev/core";
import { DEFAULT_STANDING_POSE, type Point2D, type Keypoints } from "./shared.js";
import { mannequinLayerType } from "./mannequin-layer.js";
import { proportionGridLayerType } from "./proportion-grid-layer.js";
import { gestureLayerType } from "./gesture-layer.js";
import { headLayerType } from "./head-layer.js";
import { landmarksLayerType } from "./landmarks-layer.js";
import { PROPORTION_SYSTEM_IDS } from "./proportions/systems.js";

function textResult(text: string): McpToolResult {
  return { content: [{ type: "text", text }] };
}

function errorResult(text: string): McpToolResult {
  return { content: [{ type: "text", text }], isError: true };
}

function generateLayerId(): string {
  return `layer-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function fullCanvasTransform(ctx: McpToolContext): LayerTransform {
  return {
    x: 0,
    y: 0,
    width: ctx.canvasWidth,
    height: ctx.canvasHeight,
    rotation: 0,
    scaleX: 1,
    scaleY: 1,
    anchorX: 0,
    anchorY: 0,
  };
}

// ---------------------------------------------------------------------------
// Pose presets for generate_figure_from_description
// ---------------------------------------------------------------------------

const POSE_PRESETS: Record<string, Keypoints> = {
  standing: DEFAULT_STANDING_POSE,
  contrapposto: DEFAULT_STANDING_POSE,
  seated: {
    nose: { x: 0.50, y: 0.10 },
    neck: { x: 0.50, y: 0.14 },
    rShoulder: { x: 0.42, y: 0.18 },
    rElbow: { x: 0.36, y: 0.30 },
    rWrist: { x: 0.38, y: 0.42 },
    lShoulder: { x: 0.58, y: 0.18 },
    lElbow: { x: 0.64, y: 0.30 },
    lWrist: { x: 0.62, y: 0.42 },
    midHip: { x: 0.50, y: 0.46 },
    rHip: { x: 0.46, y: 0.46 },
    rKnee: { x: 0.38, y: 0.60 },
    rAnkle: { x: 0.38, y: 0.78 },
    lHip: { x: 0.54, y: 0.46 },
    lKnee: { x: 0.62, y: 0.60 },
    lAnkle: { x: 0.62, y: 0.78 },
    rEye: { x: 0.48, y: 0.09 },
    lEye: { x: 0.52, y: 0.09 },
    rEar: { x: 0.46, y: 0.10 },
    lEar: { x: 0.54, y: 0.10 },
    lBigToe: { x: 0.63, y: 0.82 },
    lSmallToe: { x: 0.61, y: 0.82 },
    lHeel: { x: 0.62, y: 0.80 },
    rBigToe: { x: 0.37, y: 0.82 },
    rSmallToe: { x: 0.39, y: 0.82 },
    rHeel: { x: 0.38, y: 0.80 },
  },
  "t-pose": {
    nose: { x: 0.50, y: 0.06 },
    neck: { x: 0.50, y: 0.10 },
    rShoulder: { x: 0.40, y: 0.14 },
    rElbow: { x: 0.28, y: 0.14 },
    rWrist: { x: 0.16, y: 0.14 },
    lShoulder: { x: 0.60, y: 0.14 },
    lElbow: { x: 0.72, y: 0.14 },
    lWrist: { x: 0.84, y: 0.14 },
    midHip: { x: 0.50, y: 0.46 },
    rHip: { x: 0.46, y: 0.46 },
    rKnee: { x: 0.46, y: 0.64 },
    rAnkle: { x: 0.46, y: 0.82 },
    lHip: { x: 0.54, y: 0.46 },
    lKnee: { x: 0.54, y: 0.64 },
    lAnkle: { x: 0.54, y: 0.82 },
    rEye: { x: 0.48, y: 0.05 },
    lEye: { x: 0.52, y: 0.05 },
    rEar: { x: 0.46, y: 0.06 },
    lEar: { x: 0.54, y: 0.06 },
    lBigToe: { x: 0.55, y: 0.86 },
    lSmallToe: { x: 0.53, y: 0.86 },
    lHeel: { x: 0.54, y: 0.84 },
    rBigToe: { x: 0.45, y: 0.86 },
    rSmallToe: { x: 0.47, y: 0.86 },
    rHeel: { x: 0.46, y: 0.84 },
  },
  walking: {
    nose: { x: 0.50, y: 0.06 },
    neck: { x: 0.50, y: 0.10 },
    rShoulder: { x: 0.43, y: 0.14 },
    rElbow: { x: 0.46, y: 0.25 },
    rWrist: { x: 0.48, y: 0.36 },
    lShoulder: { x: 0.57, y: 0.14 },
    lElbow: { x: 0.53, y: 0.25 },
    lWrist: { x: 0.50, y: 0.36 },
    midHip: { x: 0.50, y: 0.46 },
    rHip: { x: 0.47, y: 0.46 },
    rKnee: { x: 0.52, y: 0.62 },
    rAnkle: { x: 0.55, y: 0.80 },
    lHip: { x: 0.53, y: 0.46 },
    lKnee: { x: 0.46, y: 0.64 },
    lAnkle: { x: 0.42, y: 0.82 },
    rEye: { x: 0.48, y: 0.05 },
    lEye: { x: 0.52, y: 0.05 },
    rEar: { x: 0.46, y: 0.06 },
    lEar: { x: 0.54, y: 0.06 },
    lBigToe: { x: 0.41, y: 0.86 },
    lSmallToe: { x: 0.43, y: 0.86 },
    lHeel: { x: 0.42, y: 0.84 },
    rBigToe: { x: 0.56, y: 0.84 },
    rSmallToe: { x: 0.54, y: 0.84 },
    rHeel: { x: 0.55, y: 0.82 },
  },
};

// ---------------------------------------------------------------------------
// add_figure_mannequin
// ---------------------------------------------------------------------------

const addFigureMannequinTool: McpToolDefinition = {
  name: "add_figure_mannequin",
  description:
    "Add a figure mannequin layer. Methods: stick, bean, blocks, loomis, anatomy. Optional preset pose: standing, seated, t-pose, walking.",
  inputSchema: {
    type: "object",
    properties: {
      method: {
        type: "string",
        enum: ["stick", "bean", "blocks", "loomis", "anatomy"],
        description: "Mannequin rendering method (default: 'bean').",
      },
      pose: {
        type: "string",
        description: "Preset pose name: standing, seated, t-pose, walking (default: 'standing').",
      },
      keypoints: {
        type: "object",
        description: "Custom keypoints as Record<string, {x,y}>. Overrides pose preset.",
      },
      proportionSystem: {
        type: "string",
        enum: PROPORTION_SYSTEM_IDS,
        description: "Proportion system (default: 'ideal').",
      },
    },
  } satisfies JsonSchema,

  async handler(
    input: Record<string, unknown>,
    context: McpToolContext,
  ): Promise<McpToolResult> {
    const method = (input.method as string) ?? "bean";
    const poseName = (input.pose as string) ?? "standing";
    const customKp = input.keypoints as Keypoints | undefined;
    const system = (input.proportionSystem as string) ?? "ideal";

    const keypoints = customKp ?? POSE_PRESETS[poseName] ?? DEFAULT_STANDING_POSE;
    const defaults = mannequinLayerType.createDefault();

    const id = generateLayerId();
    const layer: DesignLayer = {
      id,
      type: "figure:mannequin",
      name: `Mannequin (${method})`,
      visible: true,
      locked: true,
      opacity: 1,
      blendMode: "normal",
      transform: fullCanvasTransform(context),
      properties: {
        ...defaults,
        method,
        keypoints: JSON.stringify(keypoints),
        proportionSystem: system,
      },
    };

    context.layers.add(layer);
    context.emitChange("layer-added");
    return textResult(`Added ${method} mannequin layer '${id}' with ${poseName} pose.`);
  },
};

// ---------------------------------------------------------------------------
// set_figure_pose
// ---------------------------------------------------------------------------

const setFigurePoseTool: McpToolDefinition = {
  name: "set_figure_pose",
  description: "Update joint positions and tilt/twist on an existing mannequin layer.",
  inputSchema: {
    type: "object",
    properties: {
      layerId: { type: "string", description: "Layer ID to update." },
      keypoints: {
        type: "object",
        description: "Partial keypoint updates as Record<string, {x,y}>.",
      },
      ribcageTilt: { type: "number", description: "Ribcage tilt (-45 to 45)." },
      pelvisTilt: { type: "number", description: "Pelvis tilt (-45 to 45)." },
      ribcageTwist: { type: "number", description: "Ribcage twist (-30 to 30)." },
      pelvisTwist: { type: "number", description: "Pelvis twist (-30 to 30)." },
    },
    required: ["layerId"],
  } satisfies JsonSchema,

  async handler(
    input: Record<string, unknown>,
    context: McpToolContext,
  ): Promise<McpToolResult> {
    const layerId = input.layerId as string;
    const layer = context.layers.getAll().find((l) => l.id === layerId);
    if (!layer) return errorResult(`Layer '${layerId}' not found.`);
    if (layer.type !== "figure:mannequin") {
      return errorResult(`Layer '${layerId}' is not a figure:mannequin layer.`);
    }

    const updates: LayerProperties = {};

    if (input.keypoints) {
      // Merge with existing keypoints
      let existing: Keypoints = {};
      try {
        existing = JSON.parse(layer.properties.keypoints as string);
      } catch { /* empty */ }
      const merged = { ...existing, ...(input.keypoints as Keypoints) };
      updates.keypoints = JSON.stringify(merged);
    }

    if (input.ribcageTilt !== undefined) updates.ribcageTilt = input.ribcageTilt as number;
    if (input.pelvisTilt !== undefined) updates.pelvisTilt = input.pelvisTilt as number;
    if (input.ribcageTwist !== undefined) updates.ribcageTwist = input.ribcageTwist as number;
    if (input.pelvisTwist !== undefined) updates.pelvisTwist = input.pelvisTwist as number;

    context.layers.updateProperties(layerId, updates);
    context.emitChange("layer-updated");
    return textResult(`Updated pose on layer '${layerId}'.`);
  },
};

// ---------------------------------------------------------------------------
// add_proportion_grid
// ---------------------------------------------------------------------------

const addProportionGridTool: McpToolDefinition = {
  name: "add_proportion_grid",
  description: "Add a proportion grid with head-height divisions and anatomical landmark labels.",
  inputSchema: {
    type: "object",
    properties: {
      system: {
        type: "string",
        enum: PROPORTION_SYSTEM_IDS,
        description: "Proportion system (default: 'ideal').",
      },
      showLabels: { type: "boolean", description: "Show head-unit labels (default: true)." },
      showLandmarks: { type: "boolean", description: "Show anatomical landmarks (default: true)." },
      showWidthGuides: { type: "boolean", description: "Show shoulder/hip width guides (default: false)." },
    },
  } satisfies JsonSchema,

  async handler(
    input: Record<string, unknown>,
    context: McpToolContext,
  ): Promise<McpToolResult> {
    const defaults = proportionGridLayerType.createDefault();
    const properties = { ...defaults };

    if (input.system !== undefined) properties.system = input.system as string;
    if (input.showLabels !== undefined) properties.showLabels = input.showLabels as boolean;
    if (input.showLandmarks !== undefined) properties.showLandmarks = input.showLandmarks as boolean;
    if (input.showWidthGuides !== undefined) properties.showWidthGuides = input.showWidthGuides as boolean;

    const id = generateLayerId();
    const layer: DesignLayer = {
      id,
      type: "figure:proportion-grid",
      name: "Proportion Grid",
      visible: true,
      locked: true,
      opacity: 1,
      blendMode: "normal",
      transform: fullCanvasTransform(context),
      properties,
    };

    context.layers.add(layer);
    context.emitChange("layer-added");
    return textResult(`Added proportion grid layer '${id}' with ${input.system ?? "ideal"} system.`);
  },
};

// ---------------------------------------------------------------------------
// add_gesture_line
// ---------------------------------------------------------------------------

const addGestureLineTool: McpToolDefinition = {
  name: "add_gesture_line",
  description:
    "Add a gesture line (line of action + optional Reilly rhythm curves). Points are normalized 0–1.",
  inputSchema: {
    type: "object",
    properties: {
      points: {
        type: "array",
        items: {
          type: "object",
          properties: {
            x: { type: "number" },
            y: { type: "number" },
          },
          required: ["x", "y"],
        },
        description: "Line of action points as [{x,y}, ...].",
      },
      rhythmCurves: {
        type: "array",
        description: "Rhythm curves as [{points: [{x,y}], label?: string}, ...].",
      },
      curveStyle: {
        type: "string",
        enum: ["smooth", "angular", "organic"],
        description: "Curve interpolation style (default: 'smooth').",
      },
      taper: { type: "boolean", description: "Enable taper (default: true)." },
      flowDirection: {
        type: "string",
        enum: ["head-to-feet", "feet-to-head", "custom"],
        description: "Flow direction (default: 'head-to-feet').",
      },
    },
    required: ["points"],
  } satisfies JsonSchema,

  async handler(
    input: Record<string, unknown>,
    context: McpToolContext,
  ): Promise<McpToolResult> {
    const points = input.points as Point2D[];
    if (!points || points.length < 2) {
      return errorResult("Line of action requires at least 2 points.");
    }

    const defaults = gestureLayerType.createDefault();
    const properties: LayerProperties = {
      ...defaults,
      lineOfAction: JSON.stringify(points),
    };

    if (input.rhythmCurves !== undefined) {
      properties.rhythmCurves = JSON.stringify(input.rhythmCurves);
    }
    if (input.curveStyle !== undefined) properties.curveStyle = input.curveStyle as string;
    if (input.taper !== undefined) properties.taper = input.taper as boolean;
    if (input.flowDirection !== undefined) properties.flowDirection = input.flowDirection as string;

    const id = generateLayerId();
    const layer: DesignLayer = {
      id,
      type: "figure:gesture",
      name: "Gesture Line",
      visible: true,
      locked: true,
      opacity: 1,
      blendMode: "normal",
      transform: fullCanvasTransform(context),
      properties,
    };

    context.layers.add(layer);
    context.emitChange("layer-added");
    return textResult(`Added gesture line layer '${id}' with ${points.length} points.`);
  },
};

// ---------------------------------------------------------------------------
// add_head_construction
// ---------------------------------------------------------------------------

const addHeadConstructionTool: McpToolDefinition = {
  name: "add_head_construction",
  description:
    "Add a head construction overlay (Loomis ball+plane method with tilt/rotation controls).",
  inputSchema: {
    type: "object",
    properties: {
      position: {
        type: "object",
        properties: { x: { type: "number" }, y: { type: "number" } },
        description: "Normalized position (default: {x:0.5, y:0.3}).",
      },
      tiltX: { type: "number", description: "Nod tilt in degrees (default: 0)." },
      tiltY: { type: "number", description: "Turn tilt in degrees (default: 15)." },
      tiltZ: { type: "number", description: "Roll tilt in degrees (default: 0)." },
      method: {
        type: "string",
        enum: ["loomis", "asaro", "simple"],
        description: "Head construction method (default: 'loomis').",
      },
      jawWidth: { type: "number", description: "Jaw width ratio (default: 0.7)." },
      jawLength: { type: "number", description: "Jaw length ratio (default: 0.35)." },
    },
  } satisfies JsonSchema,

  async handler(
    input: Record<string, unknown>,
    context: McpToolContext,
  ): Promise<McpToolResult> {
    const defaults = headLayerType.createDefault();
    const properties: LayerProperties = { ...defaults };

    if (input.position !== undefined) properties.position = input.position as { x: number; y: number };
    if (input.tiltX !== undefined) properties.tiltX = input.tiltX as number;
    if (input.tiltY !== undefined) properties.tiltY = input.tiltY as number;
    if (input.tiltZ !== undefined) properties.tiltZ = input.tiltZ as number;
    if (input.method !== undefined) properties.method = input.method as string;
    if (input.jawWidth !== undefined) properties.jawWidth = input.jawWidth as number;
    if (input.jawLength !== undefined) properties.jawLength = input.jawLength as number;

    const id = generateLayerId();
    const layer: DesignLayer = {
      id,
      type: "figure:head",
      name: "Head Construction",
      visible: true,
      locked: true,
      opacity: 1,
      blendMode: "normal",
      transform: fullCanvasTransform(context),
      properties,
    };

    context.layers.add(layer);
    context.emitChange("layer-added");
    const method = (input.method as string) ?? "loomis";
    return textResult(`Added ${method} head construction layer '${id}'.`);
  },
};

// ---------------------------------------------------------------------------
// add_figure_landmarks
// ---------------------------------------------------------------------------

const addFigureLandmarksTool: McpToolDefinition = {
  name: "add_figure_landmarks",
  description: "Add anatomical landmark annotations. Provide keypoints directly or reference a mannequin layer.",
  inputSchema: {
    type: "object",
    properties: {
      keypoints: {
        type: "object",
        description: "Keypoints as Record<string, {x,y}>.",
      },
      mannequinLayerId: {
        type: "string",
        description: "ID of an existing mannequin layer to copy keypoints from.",
      },
      landmarkSet: {
        type: "string",
        enum: ["essential", "full", "custom"],
        description: "Landmark set (default: 'essential').",
      },
      showLabels: { type: "boolean", description: "Show labels (default: true)." },
    },
  } satisfies JsonSchema,

  async handler(
    input: Record<string, unknown>,
    context: McpToolContext,
  ): Promise<McpToolResult> {
    let keypointsJson: string;

    if (input.keypoints) {
      keypointsJson = JSON.stringify(input.keypoints);
    } else if (input.mannequinLayerId) {
      const mannequin = context.layers.getAll().find((l) => l.id === input.mannequinLayerId);
      if (!mannequin) return errorResult(`Mannequin layer '${input.mannequinLayerId}' not found.`);
      if (mannequin.type !== "figure:mannequin") {
        return errorResult(`Layer '${input.mannequinLayerId}' is not a figure:mannequin layer.`);
      }
      keypointsJson = (mannequin.properties.keypoints as string) ?? "{}";
    } else {
      return errorResult("Provide either 'keypoints' or 'mannequinLayerId'.");
    }

    const defaults = landmarksLayerType.createDefault();
    const properties: LayerProperties = {
      ...defaults,
      keypoints: keypointsJson,
    };

    if (input.landmarkSet !== undefined) properties.landmarkSet = input.landmarkSet as string;
    if (input.showLabels !== undefined) properties.showLabels = input.showLabels as boolean;

    const id = generateLayerId();
    const layer: DesignLayer = {
      id,
      type: "figure:landmarks",
      name: "Figure Landmarks",
      visible: true,
      locked: true,
      opacity: 1,
      blendMode: "normal",
      transform: fullCanvasTransform(context),
      properties,
    };

    context.layers.add(layer);
    context.emitChange("layer-added");
    return textResult(`Added landmarks layer '${id}' with ${input.landmarkSet ?? "essential"} set.`);
  },
};

// ---------------------------------------------------------------------------
// generate_figure_from_description
// ---------------------------------------------------------------------------

const generateFigureFromDescriptionTool: McpToolDefinition = {
  name: "generate_figure_from_description",
  description:
    "Generate mannequin keypoints from a text description (e.g., 'standing with arms raised', 'seated cross-legged'). Uses template matching with pose presets.",
  inputSchema: {
    type: "object",
    properties: {
      description: {
        type: "string",
        description: "Natural language pose description.",
      },
      method: {
        type: "string",
        enum: ["stick", "bean", "blocks", "loomis", "anatomy"],
        description: "Mannequin method (default: 'bean').",
      },
      proportionSystem: {
        type: "string",
        enum: PROPORTION_SYSTEM_IDS,
        description: "Proportion system (default: 'ideal').",
      },
    },
    required: ["description"],
  } satisfies JsonSchema,

  async handler(
    input: Record<string, unknown>,
    context: McpToolContext,
  ): Promise<McpToolResult> {
    const description = (input.description as string).toLowerCase();
    const method = (input.method as string) ?? "bean";
    const system = (input.proportionSystem as string) ?? "ideal";

    // Simple keyword matching to find closest preset
    let bestPose = "standing";
    const keywords: [string, string][] = [
      ["sit", "seated"],
      ["chair", "seated"],
      ["cross-leg", "seated"],
      ["t-pose", "t-pose"],
      ["t pose", "t-pose"],
      ["arms out", "t-pose"],
      ["walk", "walking"],
      ["stride", "walking"],
      ["step", "walking"],
      ["stand", "standing"],
      ["upright", "standing"],
      ["contrap", "contrapposto"],
    ];

    for (const [keyword, pose] of keywords) {
      if (description.includes(keyword)) {
        bestPose = pose;
        break;
      }
    }

    let keypoints = { ...(POSE_PRESETS[bestPose] ?? DEFAULT_STANDING_POSE) };

    // Apply modifier adjustments
    if (description.includes("arms raised") || description.includes("arms up")) {
      keypoints = {
        ...keypoints,
        rElbow: { x: 0.35, y: 0.08 },
        rWrist: { x: 0.30, y: 0.02 },
        lElbow: { x: 0.65, y: 0.08 },
        lWrist: { x: 0.70, y: 0.02 },
      };
    }
    if (description.includes("lean") && description.includes("forward")) {
      keypoints = {
        ...keypoints,
        nose: { x: keypoints.nose!.x + 0.03, y: keypoints.nose!.y + 0.02 },
        neck: { x: keypoints.neck!.x + 0.02, y: keypoints.neck!.y + 0.01 },
      };
    }
    if (description.includes("head tilt") && description.includes("right")) {
      keypoints = {
        ...keypoints,
        nose: { x: keypoints.nose!.x + 0.02, y: keypoints.nose!.y },
      };
    }

    // Create the layer via the mannequin tool's handler
    const defaults = mannequinLayerType.createDefault();
    const id = generateLayerId();
    const layer: DesignLayer = {
      id,
      type: "figure:mannequin",
      name: `Mannequin (${method})`,
      visible: true,
      locked: true,
      opacity: 1,
      blendMode: "normal",
      transform: fullCanvasTransform(context),
      properties: {
        ...defaults,
        method,
        keypoints: JSON.stringify(keypoints),
        proportionSystem: system,
      },
    };

    context.layers.add(layer);
    context.emitChange("layer-added");
    return textResult(
      `Generated ${method} mannequin '${id}' from description "${input.description}". ` +
      `Matched pose: ${bestPose}. Adjust with set_figure_pose if needed.`,
    );
  },
};

// ---------------------------------------------------------------------------
// clear_figure_guides
// ---------------------------------------------------------------------------

const clearFigureGuidesTool: McpToolDefinition = {
  name: "clear_figure_guides",
  description: "Remove all figure:* layers from the layer stack.",
  inputSchema: {
    type: "object",
    properties: {},
  } satisfies JsonSchema,

  async handler(
    _input: Record<string, unknown>,
    context: McpToolContext,
  ): Promise<McpToolResult> {
    const layers = context.layers.getAll();
    const figureIds = layers
      .filter((l) => l.type.startsWith("figure:"))
      .map((l) => l.id);

    if (figureIds.length === 0) {
      return textResult("No figure layers to remove.");
    }

    for (const id of figureIds) {
      context.layers.remove(id);
    }

    context.emitChange("layer-removed");
    return textResult(`Removed ${figureIds.length} figure layer(s).`);
  },
};

// ---------------------------------------------------------------------------
// Export all tools
// ---------------------------------------------------------------------------

export const figureMcpTools: McpToolDefinition[] = [
  addFigureMannequinTool,
  setFigurePoseTool,
  addProportionGridTool,
  addGestureLineTool,
  addHeadConstructionTool,
  addFigureLandmarksTool,
  generateFigureFromDescriptionTool,
  clearFigureGuidesTool,
];
