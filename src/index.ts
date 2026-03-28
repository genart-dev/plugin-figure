import type { DesignPlugin, PluginContext } from "@genart-dev/core";
import { mannequinLayerType } from "./mannequin-layer.js";
import { proportionGridLayerType } from "./proportion-grid-layer.js";
import { gestureLayerType } from "./gesture-layer.js";
import { headLayerType } from "./head-layer.js";
import { landmarksLayerType } from "./landmarks-layer.js";
import { figureMcpTools } from "./figure-tools.js";

const figurePlugin: DesignPlugin = {
  id: "figure",
  name: "Figure Drawing",
  version: "0.2.0",
  tier: "free",
  description:
    "Figure drawing construction tools: mannequins, proportion grids, gesture lines, head construction, anatomical landmarks.",

  layerTypes: [
    mannequinLayerType,
    proportionGridLayerType,
    gestureLayerType,
    headLayerType,
    landmarksLayerType,
  ],
  tools: [],
  exportHandlers: [],
  mcpTools: figureMcpTools,

  async initialize(_context: PluginContext): Promise<void> {
    // No async setup needed
  },

  dispose(): void {
    // No resources to release
  },
};

export default figurePlugin;
export { mannequinLayerType } from "./mannequin-layer.js";
export { proportionGridLayerType } from "./proportion-grid-layer.js";
export { gestureLayerType } from "./gesture-layer.js";
export { headLayerType } from "./head-layer.js";
export { landmarksLayerType } from "./landmarks-layer.js";
export { figureMcpTools } from "./figure-tools.js";
export { computeActionLine, computeCenterOfGravity, computeSupportBase, isBalanced } from "./action-line.js";
export { stickRenderer } from "./mannequin/stick.js";
export { beanRenderer } from "./mannequin/bean.js";
export { blocksRenderer } from "./mannequin/blocks.js";
export { loomisRenderer } from "./mannequin/loomis.js";
export { anatomyRenderer } from "./mannequin/anatomy.js";
export { PROPORTION_SYSTEMS, getProportionSystem } from "./proportions/systems.js";
export { ESSENTIAL_LANDMARKS, FULL_LANDMARKS, getLandmarkSet } from "./proportions/landmarks.js";
export {
  BODY_25_KEYPOINTS,
  FIGURE_EXTRA_KEYPOINTS,
  DEFAULT_STANDING_POSE,
  SKELETON_CONNECTIONS,
  computeExtraKeypoints,
  parseKeypoints,
  keypointsToPixels,
  interpolatePath,
} from "./shared.js";
export type {
  Body25Keypoint,
  FigureExtraKeypoint,
  FigureKeypoint,
  Point2D,
  Keypoints,
  MannequinMethod,
  MannequinRenderer,
  MannequinRenderOptions,
  ProportionSystem,
  AnatomicalLandmark,
} from "./shared.js";
