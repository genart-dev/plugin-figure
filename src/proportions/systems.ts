import type { ProportionSystem } from "../shared.js";

export const PROPORTION_SYSTEMS: Record<string, ProportionSystem> = {
  "child-4": {
    id: "child-4",
    label: "Toddler (4 heads)",
    headUnits: 4,
    landmarks: {
      chin: 0.25,
      navel: 0.50,
      crotch: 0.55,
      knee: 0.75,
    },
    widths: { shoulder: 1.3, hip: 1.2, head: 1 },
  },
  "child-5": {
    id: "child-5",
    label: "Young Child (5 heads)",
    headUnits: 5,
    landmarks: {
      chin: 0.20,
      nippleLine: 0.36,
      navel: 0.48,
      crotch: 0.52,
      knee: 0.72,
    },
    widths: { shoulder: 1.4, hip: 1.2, head: 1 },
  },
  "child-6": {
    id: "child-6",
    label: "Older Child (6 heads)",
    headUnits: 6,
    landmarks: {
      chin: 0.167,
      nippleLine: 0.30,
      navel: 0.43,
      crotch: 0.50,
      knee: 0.70,
    },
    widths: { shoulder: 1.5, hip: 1.3, head: 1 },
  },
  average: {
    id: "average",
    label: "Average Adult (7.5 heads)",
    headUnits: 7.5,
    landmarks: {
      chin: 0.133,
      nippleLine: 0.253,
      navel: 0.373,
      crotch: 0.493,
      midThigh: 0.613,
      belowKnee: 0.733,
      midShin: 0.853,
    },
    widths: { shoulder: 1.8, hip: 1.4, head: 1 },
  },
  ideal: {
    id: "ideal",
    label: "Ideal (8 heads)",
    headUnits: 8,
    landmarks: {
      chin: 0.125,
      nippleLine: 0.250,
      navel: 0.375,
      crotch: 0.500,
      midThigh: 0.625,
      belowKnee: 0.750,
      midShin: 0.875,
    },
    widths: { shoulder: 2, hip: 1.5, head: 1 },
  },
  heroic: {
    id: "heroic",
    label: "Heroic (8.5 heads)",
    headUnits: 8.5,
    landmarks: {
      chin: 0.118,
      nippleLine: 0.235,
      navel: 0.353,
      crotch: 0.471,
      midThigh: 0.588,
      belowKnee: 0.706,
      midShin: 0.824,
    },
    widths: { shoulder: 2.2, hip: 1.5, head: 1 },
  },
  fashion: {
    id: "fashion",
    label: "Fashion (9 heads)",
    headUnits: 9,
    landmarks: {
      chin: 0.111,
      nippleLine: 0.222,
      navel: 0.333,
      crotch: 0.444,
      midThigh: 0.556,
      belowKnee: 0.667,
      midShin: 0.778,
    },
    widths: { shoulder: 1.8, hip: 1.3, head: 1 },
  },
};

export const PROPORTION_SYSTEM_IDS = Object.keys(PROPORTION_SYSTEMS);

export function getProportionSystem(id: string): ProportionSystem {
  return PROPORTION_SYSTEMS[id] ?? PROPORTION_SYSTEMS["ideal"]!;
}
