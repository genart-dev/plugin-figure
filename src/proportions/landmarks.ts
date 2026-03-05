import type { AnatomicalLandmark } from "../shared.js";

// ---------------------------------------------------------------------------
// Essential landmarks (12) — the most important surface-visible skeletal points
// ---------------------------------------------------------------------------

export const ESSENTIAL_LANDMARKS: AnatomicalLandmark[] = [
  { name: "c7", label: "C7", joint: "neck", offset: { x: 0, y: -0.02 }, side: "center" },
  { name: "acromionL", label: "Acromion (L)", joint: "lShoulder", offset: { x: 0.01, y: -0.01 }, side: "left" },
  { name: "acromionR", label: "Acromion (R)", joint: "rShoulder", offset: { x: -0.01, y: -0.01 }, side: "right" },
  { name: "xiphoid", label: "Xiphoid", joint: "neck", offset: { x: 0, y: 0.12 }, side: "center" },
  { name: "asisL", label: "ASIS (L)", joint: "lHip", offset: { x: 0.02, y: -0.01 }, side: "left" },
  { name: "asisR", label: "ASIS (R)", joint: "rHip", offset: { x: -0.02, y: -0.01 }, side: "right" },
  { name: "greaterTrochanterL", label: "Gr. Trochanter (L)", joint: "lHip", offset: { x: 0.03, y: 0.01 }, side: "left" },
  { name: "greaterTrochanterR", label: "Gr. Trochanter (R)", joint: "rHip", offset: { x: -0.03, y: 0.01 }, side: "right" },
  { name: "medialEpicondyleKneeL", label: "Med. Epicondyle (L)", joint: "lKnee", offset: { x: -0.01, y: 0 }, side: "left" },
  { name: "medialEpicondyleKneeR", label: "Med. Epicondyle (R)", joint: "rKnee", offset: { x: 0.01, y: 0 }, side: "right" },
  { name: "medialMalleolusL", label: "Med. Malleolus (L)", joint: "lAnkle", offset: { x: -0.01, y: 0 }, side: "left" },
  { name: "medialMalleolusR", label: "Med. Malleolus (R)", joint: "rAnkle", offset: { x: 0.01, y: 0 }, side: "right" },
];

// ---------------------------------------------------------------------------
// Additional landmarks for the "full" set (16 more = 28 total)
// ---------------------------------------------------------------------------

export const ADDITIONAL_LANDMARKS: AnatomicalLandmark[] = [
  { name: "mastoidL", label: "Mastoid (L)", joint: "lEar", offset: { x: 0, y: 0.01 }, side: "left" },
  { name: "mastoidR", label: "Mastoid (R)", joint: "rEar", offset: { x: 0, y: 0.01 }, side: "right" },
  { name: "clavicleHeadL", label: "Clavicle Head (L)", joint: "neck", offset: { x: 0.03, y: 0.01 }, side: "left" },
  { name: "clavicleHeadR", label: "Clavicle Head (R)", joint: "neck", offset: { x: -0.03, y: 0.01 }, side: "right" },
  { name: "coracoidL", label: "Coracoid (L)", joint: "lShoulder", offset: { x: -0.01, y: 0.02 }, side: "left" },
  { name: "coracoidR", label: "Coracoid (R)", joint: "rShoulder", offset: { x: 0.01, y: 0.02 }, side: "right" },
  { name: "olecranonL", label: "Olecranon (L)", joint: "lElbow", offset: { x: -0.01, y: 0.01 }, side: "left" },
  { name: "olecranonR", label: "Olecranon (R)", joint: "rElbow", offset: { x: 0.01, y: 0.01 }, side: "right" },
  { name: "radialStyloidL", label: "Radial Styloid (L)", joint: "lWrist", offset: { x: 0.01, y: 0 }, side: "left" },
  { name: "radialStyloidR", label: "Radial Styloid (R)", joint: "rWrist", offset: { x: -0.01, y: 0 }, side: "right" },
  { name: "ulnarStyloidL", label: "Ulnar Styloid (L)", joint: "lWrist", offset: { x: -0.01, y: 0 }, side: "left" },
  { name: "ulnarStyloidR", label: "Ulnar Styloid (R)", joint: "rWrist", offset: { x: 0.01, y: 0 }, side: "right" },
  { name: "patellaL", label: "Patella (L)", joint: "lKnee", offset: { x: 0, y: -0.01 }, side: "left" },
  { name: "patellaR", label: "Patella (R)", joint: "rKnee", offset: { x: 0, y: -0.01 }, side: "right" },
  { name: "lateralMalleolusL", label: "Lat. Malleolus (L)", joint: "lAnkle", offset: { x: 0.01, y: 0 }, side: "left" },
  { name: "lateralMalleolusR", label: "Lat. Malleolus (R)", joint: "rAnkle", offset: { x: -0.01, y: 0 }, side: "right" },
  { name: "scapulaInfL", label: "Scapula Inf. (L)", joint: "lShoulder", offset: { x: -0.02, y: 0.06 }, side: "left" },
  { name: "scapulaInfR", label: "Scapula Inf. (R)", joint: "rShoulder", offset: { x: 0.02, y: 0.06 }, side: "right" },
  { name: "iliacCrestL", label: "Iliac Crest (L)", joint: "lHip", offset: { x: 0.02, y: -0.03 }, side: "left" },
  { name: "iliacCrestR", label: "Iliac Crest (R)", joint: "rHip", offset: { x: -0.02, y: -0.03 }, side: "right" },
];

export const FULL_LANDMARKS: AnatomicalLandmark[] = [
  ...ESSENTIAL_LANDMARKS,
  ...ADDITIONAL_LANDMARKS,
];

export function getLandmarkSet(set: string): AnatomicalLandmark[] {
  switch (set) {
    case "essential":
      return ESSENTIAL_LANDMARKS;
    case "full":
      return FULL_LANDMARKS;
    default:
      return ESSENTIAL_LANDMARKS;
  }
}
