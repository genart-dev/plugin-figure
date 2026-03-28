import type { Keypoints, Point2D } from "./shared.js";

/**
 * Compute the gesture action line — the primary C or S curve that
 * captures the dynamic flow of a pose. Runs from head through torso
 * to the weight-bearing foot.
 */
export function computeActionLine(kp: Keypoints): Point2D[] {
  const points: Point2D[] = [];

  // Head (nose or average of eyes)
  const head = kp["nose"] ?? average(kp["lEye"], kp["rEye"]);
  if (head) points.push(head);

  // Neck
  if (kp["neck"]) points.push(kp["neck"]);

  // Ribcage center (if available from extras)
  if (kp["ribcageCenter"]) {
    points.push(kp["ribcageCenter"]);
  }

  // Mid hip (pelvis)
  if (kp["midHip"]) points.push(kp["midHip"]);

  // Weight-bearing leg: pick the side where the foot is more directly under the hip
  const lFoot = kp["lAnkle"];
  const rFoot = kp["rAnkle"];
  const lHip = kp["lHip"];
  const rHip = kp["rHip"];

  if (lFoot && rFoot && lHip && rHip) {
    const lDist = Math.abs(lFoot.x - lHip.x);
    const rDist = Math.abs(rFoot.x - rHip.x);
    // The foot more directly below its hip bears more weight
    const weightSide = lDist <= rDist ? "l" : "r";
    const knee = kp[`${weightSide}Knee`];
    const ankle = kp[`${weightSide}Ankle`];
    if (knee) points.push(knee);
    if (ankle) points.push(ankle);
  } else {
    // Fallback: use whichever leg data we have
    if (kp["lKnee"]) points.push(kp["lKnee"]);
    if (kp["lAnkle"]) points.push(kp["lAnkle"]);
  }

  return points;
}

/**
 * Compute the center of gravity (approximate) from keypoints.
 * Uses a simplified biomechanical model with body segment weights.
 */
export function computeCenterOfGravity(kp: Keypoints): Point2D | null {
  // Approximate body segment weights (fraction of total body mass)
  const segments: Array<{ key: string; weight: number }> = [
    { key: "nose", weight: 0.08 },        // head
    { key: "neck", weight: 0.04 },         // neck
    { key: "midHip", weight: 0.50 },       // torso (centered at midHip)
    { key: "rKnee", weight: 0.045 },       // right thigh
    { key: "lKnee", weight: 0.045 },       // left thigh
    { key: "rAnkle", weight: 0.035 },      // right shin
    { key: "lAnkle", weight: 0.035 },      // left shin
    { key: "rElbow", weight: 0.03 },       // right upper arm
    { key: "lElbow", weight: 0.03 },       // left upper arm
    { key: "rWrist", weight: 0.02 },       // right forearm
    { key: "lWrist", weight: 0.02 },       // left forearm
  ];

  let totalWeight = 0;
  let wx = 0, wy = 0;

  for (const seg of segments) {
    const pt = kp[seg.key];
    if (pt) {
      wx += pt.x * seg.weight;
      wy += pt.y * seg.weight;
      totalWeight += seg.weight;
    }
  }

  if (totalWeight === 0) return null;
  return { x: wx / totalWeight, y: wy / totalWeight };
}

/**
 * Compute the support base — the horizontal span between the feet.
 * Returns null if no foot data is available.
 */
export function computeSupportBase(kp: Keypoints): { left: number; right: number } | null {
  const lFoot = kp["lAnkle"] ?? kp["lBigToe"];
  const rFoot = kp["rAnkle"] ?? kp["rBigToe"];
  if (!lFoot && !rFoot) return null;

  const left = Math.min(lFoot?.x ?? Infinity, rFoot?.x ?? Infinity);
  const right = Math.max(lFoot?.x ?? -Infinity, rFoot?.x ?? -Infinity);
  return { left, right };
}

/**
 * Determine if the pose is balanced (center of gravity falls within
 * the support base).
 */
export function isBalanced(kp: Keypoints): boolean | null {
  const cog = computeCenterOfGravity(kp);
  const base = computeSupportBase(kp);
  if (!cog || !base) return null;
  return cog.x >= base.left && cog.x <= base.right;
}

function average(a?: Point2D, b?: Point2D): Point2D | undefined {
  if (a && b) return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  return a ?? b;
}
