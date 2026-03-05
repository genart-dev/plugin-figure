import type {
  LayerTypeDefinition,
  LayerPropertySchema,
  LayerProperties,
  LayerBounds,
  RenderResources,
  ValidationError,
} from "@genart-dev/core";
import {
  COMMON_GUIDE_PROPERTIES,
  parseKeypoints,
  DEFAULT_STANDING_POSE,
  type MannequinMethod,
  type MannequinRenderOptions,
} from "./shared.js";
import { PROPORTION_SYSTEM_IDS } from "./proportions/systems.js";
import { stickRenderer } from "./mannequin/stick.js";
import { beanRenderer } from "./mannequin/bean.js";
import { blocksRenderer } from "./mannequin/blocks.js";
import { loomisRenderer } from "./mannequin/loomis.js";
import { anatomyRenderer } from "./mannequin/anatomy.js";

const MANNEQUIN_METHODS = ["stick", "bean", "blocks", "loomis", "anatomy"] as const;

const RENDERERS = {
  stick: stickRenderer,
  bean: beanRenderer,
  blocks: blocksRenderer,
  loomis: loomisRenderer,
  anatomy: anatomyRenderer,
} as const;

const MANNEQUIN_PROPERTIES: LayerPropertySchema[] = [
  {
    key: "keypoints",
    label: "Keypoints",
    type: "string",
    default: JSON.stringify(DEFAULT_STANDING_POSE),
    group: "pose",
  },
  {
    key: "method",
    label: "Method",
    type: "select",
    default: "bean",
    options: MANNEQUIN_METHODS.map((m) => ({ value: m, label: m.charAt(0).toUpperCase() + m.slice(1) })),
    group: "mannequin",
  },
  {
    key: "proportionSystem",
    label: "Proportion System",
    type: "select",
    default: "ideal",
    options: PROPORTION_SYSTEM_IDS.map((id) => ({ value: id, label: id })),
    group: "proportion",
  },
  {
    key: "showJoints",
    label: "Show Joints",
    type: "boolean",
    default: true,
    group: "display",
  },
  {
    key: "jointRadius",
    label: "Joint Radius",
    type: "number",
    default: 5,
    min: 2,
    max: 15,
    step: 1,
    group: "display",
  },
  {
    key: "showSymmetryLine",
    label: "Symmetry Line",
    type: "boolean",
    default: false,
    group: "display",
  },
  {
    key: "showCenterOfGravity",
    label: "Center of Gravity",
    type: "boolean",
    default: false,
    group: "display",
  },
  {
    key: "showRibcagePelvis",
    label: "Show Ribcage/Pelvis",
    type: "boolean",
    default: true,
    group: "display",
  },
  {
    key: "ribcageTilt",
    label: "Ribcage Tilt",
    type: "number",
    default: 0,
    min: -45,
    max: 45,
    step: 1,
    group: "pose",
  },
  {
    key: "pelvisTilt",
    label: "Pelvis Tilt",
    type: "number",
    default: 0,
    min: -45,
    max: 45,
    step: 1,
    group: "pose",
  },
  {
    key: "ribcageTwist",
    label: "Ribcage Twist",
    type: "number",
    default: 0,
    min: -30,
    max: 30,
    step: 1,
    group: "pose",
  },
  {
    key: "pelvisTwist",
    label: "Pelvis Twist",
    type: "number",
    default: 0,
    min: -30,
    max: 30,
    step: 1,
    group: "pose",
  },
  {
    key: "transparency",
    label: "Transparency",
    type: "number",
    default: 0.7,
    min: 0,
    max: 1,
    step: 0.05,
    group: "style",
  },
  ...COMMON_GUIDE_PROPERTIES,
];

export const mannequinLayerType: LayerTypeDefinition = {
  typeId: "figure:mannequin",
  displayName: "Figure Mannequin",
  icon: "figure",
  category: "guide",
  properties: MANNEQUIN_PROPERTIES,
  propertyEditorId: "figure:mannequin-editor",

  createDefault(): LayerProperties {
    const props: LayerProperties = {};
    for (const schema of MANNEQUIN_PROPERTIES) {
      props[schema.key] = schema.default;
    }
    return props;
  },

  render(
    properties: LayerProperties,
    ctx: CanvasRenderingContext2D,
    bounds: LayerBounds,
    _resources: RenderResources,
  ): void {
    const keypointsJson = (properties.keypoints as string) ?? "{}";
    const keypoints = parseKeypoints(keypointsJson);
    if (Object.keys(keypoints).length === 0) return;

    const method = (properties.method as MannequinMethod) ?? "bean";
    const renderer = RENDERERS[method] ?? RENDERERS.bean;

    const options: MannequinRenderOptions = {
      showJoints: (properties.showJoints as boolean) ?? true,
      jointRadius: (properties.jointRadius as number) ?? 5,
      showSymmetryLine: (properties.showSymmetryLine as boolean) ?? false,
      showCenterOfGravity: (properties.showCenterOfGravity as boolean) ?? false,
      showRibcagePelvis: (properties.showRibcagePelvis as boolean) ?? true,
      ribcageTilt: (properties.ribcageTilt as number) ?? 0,
      pelvisTilt: (properties.pelvisTilt as number) ?? 0,
      ribcageTwist: (properties.ribcageTwist as number) ?? 0,
      pelvisTwist: (properties.pelvisTwist as number) ?? 0,
      transparency: (properties.transparency as number) ?? 0.7,
      guideColor: (properties.guideColor as string) ?? "rgba(0,200,255,0.5)",
      lineWidth: (properties.lineWidth as number) ?? 1,
      dashPattern: (properties.dashPattern as string) ?? "6,4",
      proportionSystem: (properties.proportionSystem as string) ?? "ideal",
    };

    ctx.save();
    renderer.render(keypoints, ctx, bounds, options);
    ctx.restore();
  },

  validate(properties: LayerProperties): ValidationError[] | null {
    const errors: ValidationError[] = [];

    const method = properties.method as string;
    if (method && !MANNEQUIN_METHODS.includes(method as MannequinMethod)) {
      errors.push({ property: "method", message: `Must be one of: ${MANNEQUIN_METHODS.join(", ")}` });
    }

    const jr = properties.jointRadius;
    if (typeof jr === "number" && (jr < 2 || jr > 15)) {
      errors.push({ property: "jointRadius", message: "Must be 2–15" });
    }

    const t = properties.transparency;
    if (typeof t === "number" && (t < 0 || t > 1)) {
      errors.push({ property: "transparency", message: "Must be 0–1" });
    }

    return errors.length > 0 ? errors : null;
  },
};
