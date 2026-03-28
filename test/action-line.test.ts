import { describe, it, expect } from "vitest";
import {
  computeActionLine,
  computeCenterOfGravity,
  computeSupportBase,
  isBalanced,
} from "../src/action-line.js";
import type { Keypoints } from "../src/shared.js";

const STANDING_POSE: Keypoints = {
  nose: { x: 200, y: 50 },
  neck: { x: 200, y: 100 },
  rShoulder: { x: 160, y: 120 },
  lShoulder: { x: 240, y: 120 },
  rElbow: { x: 140, y: 180 },
  lElbow: { x: 260, y: 180 },
  rWrist: { x: 130, y: 230 },
  lWrist: { x: 270, y: 230 },
  midHip: { x: 200, y: 280 },
  rHip: { x: 180, y: 280 },
  lHip: { x: 220, y: 280 },
  rKnee: { x: 180, y: 380 },
  lKnee: { x: 220, y: 380 },
  rAnkle: { x: 180, y: 480 },
  lAnkle: { x: 220, y: 480 },
  lEye: { x: 210, y: 40 },
  rEye: { x: 190, y: 40 },
};

describe("computeActionLine", () => {
  it("returns a series of points from head to foot", () => {
    const line = computeActionLine(STANDING_POSE);
    expect(line.length).toBeGreaterThanOrEqual(3);
    // First point should be near the head
    expect(line[0]!.y).toBeLessThan(100);
    // Last point should be near the feet
    expect(line[line.length - 1]!.y).toBeGreaterThan(400);
  });

  it("includes nose as first point", () => {
    const line = computeActionLine(STANDING_POSE);
    expect(line[0]).toEqual({ x: 200, y: 50 });
  });

  it("handles partial keypoints", () => {
    const partial: Keypoints = {
      nose: { x: 100, y: 50 },
      midHip: { x: 100, y: 200 },
    };
    const line = computeActionLine(partial);
    expect(line.length).toBe(2);
  });

  it("handles empty keypoints", () => {
    const line = computeActionLine({});
    expect(line.length).toBe(0);
  });
});

describe("computeCenterOfGravity", () => {
  it("returns a point for a full pose", () => {
    const cog = computeCenterOfGravity(STANDING_POSE);
    expect(cog).not.toBeNull();
    expect(cog!.x).toBeCloseTo(200, 0); // symmetric pose → centered
  });

  it("returns null for empty keypoints", () => {
    expect(computeCenterOfGravity({})).toBeNull();
  });

  it("center of gravity is in the torso area", () => {
    const cog = computeCenterOfGravity(STANDING_POSE);
    expect(cog!.y).toBeGreaterThan(100); // below head
    expect(cog!.y).toBeLessThan(400);    // above feet
  });
});

describe("computeSupportBase", () => {
  it("returns the horizontal span of the feet", () => {
    const base = computeSupportBase(STANDING_POSE);
    expect(base).not.toBeNull();
    expect(base!.left).toBe(180);
    expect(base!.right).toBe(220);
  });

  it("returns null without foot data", () => {
    expect(computeSupportBase({})).toBeNull();
  });
});

describe("isBalanced", () => {
  it("returns true for symmetric standing pose", () => {
    const result = isBalanced(STANDING_POSE);
    expect(result).toBe(true);
  });

  it("returns false for off-balance pose", () => {
    const leaning: Keypoints = {
      ...STANDING_POSE,
      nose: { x: 350, y: 50 },
      neck: { x: 340, y: 100 },
      midHip: { x: 320, y: 280 },
      rElbow: { x: 380, y: 180 },
      lElbow: { x: 400, y: 180 },
      rWrist: { x: 390, y: 230 },
      lWrist: { x: 410, y: 230 },
    };
    const result = isBalanced(leaning);
    expect(result).toBe(false);
  });

  it("returns null without sufficient data", () => {
    expect(isBalanced({})).toBeNull();
  });
});
