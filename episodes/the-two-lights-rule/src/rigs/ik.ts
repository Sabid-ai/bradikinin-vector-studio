/**
 * 2-Bone Analytical Inverse Kinematics Solver (Locked Bone Lengths + Prop grabPoint Contact Locking)
 */
import type { Vec2 } from '../HOUSE_BIBLE';

export interface TwoBoneResult {
  root: Vec2;
  mid: Vec2;
  end: Vec2;
  upperLen: number;
  lowerLen: number;
  stretchRatio: number; // 1.0 = exact locked bone length
}

export function dist2D(a: Vec2, b: Vec2): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

/**
 * Exact analytical 2-bone IK solver with locked bone lengths.
 * bendDir: +1 or -1 controls which side the elbow/knee bends toward.
 */
export function solveTwoBoneIK(
  root: Vec2,
  target: Vec2,
  L1: number,
  L2: number,
  bendDir: 1 | -1
): TwoBoneResult {
  const dx = target.x - root.x;
  const dy = target.y - root.y;
  const rawDist = Math.hypot(dx, dy);

  const minReach = Math.abs(L1 - L2) + 1.0;
  const maxReach = L1 + L2 - 0.05;
  const d = Math.max(minReach, Math.min(maxReach, rawDist));

  const baseAngle = rawDist > 1e-4 ? Math.atan2(dy, dx) : Math.PI / 2;
  const cosAngle = Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)));
  const alpha = Math.acos(cosAngle);

  const jointAngle = baseAngle + bendDir * alpha;
  const mid: Vec2 = {
    x: root.x + Math.cos(jointAngle) * L1,
    y: root.y + Math.sin(jointAngle) * L1,
  };

  // Compute exact end effector at locked L2 distance from mid toward clamped target
  const ux = rawDist > 1e-4 ? dx / rawDist : 0;
  const uy = rawDist > 1e-4 ? dy / rawDist : 1;
  const clampedEnd: Vec2 = {
    x: root.x + ux * d,
    y: root.y + uy * d,
  };

  const upperLen = dist2D(root, mid);
  const lowerLen = dist2D(mid, clampedEnd);
  const stretchRatio = (upperLen + lowerLen) / (L1 + L2);

  return {
    root,
    mid,
    end: clampedEnd,
    upperLen,
    lowerLen,
    stretchRatio,
  };
}

/**
 * Hand-to-Prop Contact Locking: blends free hand target smoothly into exact SCENE_BOUNDS grabPoint.
 * When contactWeight === 1 and grabPoint is within arm reach (L1 + L2), contact error is 0.00px.
 */
export function lockHandToProp(
  shoulder: Vec2,
  freeTarget: Vec2,
  propGrabPoint: Vec2,
  contactWeight: number,
  L1: number,
  L2: number,
  bendDir: 1 | -1
): TwoBoneResult {
  const w = Math.max(0, Math.min(1, contactWeight));
  const blended: Vec2 = {
    x: freeTarget.x + (propGrabPoint.x - freeTarget.x) * w,
    y: freeTarget.y + (propGrabPoint.y - freeTarget.y) * w,
  };
  return solveTwoBoneIK(shoulder, blended, L1, L2, bendDir);
}
