/**
 * Deterministic PRNG (Mulberry32), Hold-Clamped C1 Cubic Hermite Splines,
 * Joint Lag Sampling (0.00s planted feet), and Damped-Spring Physics.
 * ZERO Math.random() anywhere in render code.
 */
import type { Vec2 } from '../HOUSE_BIBLE';

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function easeOutCubic(t: number): number {
  const x = clamp(t, 0, 1);
  return 1 - (1 - x) * (1 - x) * (1 - x);
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / Math.max(1e-6, edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Deterministic PRNG (Mulberry32) */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deterministic damped-spring oscillation for textiles, chains, coats, bulbs, and impulse jolts */
export function dampedSpring(
  tSec: number,
  tImpulse: number,
  amplitude: number,
  freqHz: number,
  decay: number
): number {
  const dt = tSec - tImpulse;
  if (dt < 0) return 0;
  return amplitude * Math.exp(-decay * dt) * Math.sin(2 * Math.PI * freqHz * dt);
}

export interface ScalarKeyframe {
  t: number;
  v: number;
}

/**
 * Hold-clamped C1 Cubic Hermite Spline (Fritsch-Carlson monotone tangent clamping).
 * Guarantees zero spline overshoot, zero floor dips, and exact zero-slope during holds.
 */
export function evalHermiteScalar(keys: ReadonlyArray<ScalarKeyframe>, tSec: number): number {
  const n = keys.length;
  if (n === 0) return 0;
  if (n === 1 || tSec <= keys[0].t) return keys[0].v;
  if (tSec >= keys[n - 1].t) return keys[n - 1].v;

  // Binary / linear search for interval [i, i+1]
  let i = 0;
  while (i < n - 2 && tSec > keys[i + 1].t) i++;

  const t0 = keys[i].t;
  const t1 = keys[i + 1].t;
  const h = Math.max(1e-6, t1 - t0);
  const u = clamp((tSec - t0) / h, 0, 1);

  const secant = (idx: number): number => {
    const dt = Math.max(1e-6, keys[idx + 1].t - keys[idx].t);
    return (keys[idx + 1].v - keys[idx].v) / dt;
  };

  const dCur = secant(i);
  // Exact flat hold check -> zero drift!
  if (Math.abs(dCur) < 1e-6) return keys[i].v;

  const computeTangent = (idx: number): number => {
    if (idx === 0) return 0; // smooth ease-out from rest
    if (idx === n - 1) return 0; // smooth ease-in to rest
    const dPrev = secant(idx - 1);
    const dNext = secant(idx);
    // Hold-clamped: if either adjacent segment is flat or reverses direction, tangent = 0
    if (dPrev * dNext <= 0) return 0;
    // Fritsch-Carlson harmonic mean prevents any overshoot
    return (2 * dPrev * dNext) / (dPrev + dNext);
  };

  const m0 = computeTangent(i);
  const m1 = computeTangent(i + 1);

  const u2 = u * u;
  const u3 = u2 * u;
  const h00 = 2 * u3 - 3 * u2 + 1;
  const h10 = u3 - 2 * u2 + u;
  const h01 = -2 * u3 + 3 * u2;
  const h11 = u3 - u2;

  return h00 * keys[i].v + h10 * h * m0 + h01 * keys[i + 1].v + h11 * h * m1;
}

export interface ActorPoseKeyframe {
  t: number;
  hip: Vec2;
  torsoLeanDeg: number;
  headTiltDeg: number;
  facing: 1 | -1;
  fHand: Vec2;
  bHand: Vec2;
  fFoot: Vec2;
  bFoot: Vec2;
  fFootPlanted: boolean;
  bFootPlanted: boolean;
  fHandContactWeight?: number; // 0..1 lock to prop grabPoint
}

export interface SampledActorPose {
  hip: Vec2;
  torsoLeanDeg: number;
  headTiltDeg: number;
  facing: 1 | -1;
  fHand: Vec2;
  bHand: Vec2;
  fFoot: Vec2;
  bFoot: Vec2;
  fHandContactWeight: number;
}

/**
 * Evaluates a pose table with Hold-Clamped C1 Cubic Hermite splines and organic joint lags:
 * - hip: 0.00s
 * - torso/head: 0.07s
 * - hands: 0.12s (unless locked to prop contact, where lag tapers to 0.00s for 0px grip!)
 * - planted feet: 0.00s lag (strictly zero foot slide!)
 */
export function sampleLaggedPose(
  poses: ReadonlyArray<ActorPoseKeyframe>,
  tSec: number
): SampledActorPose {
  const evalX = (sel: (p: ActorPoseKeyframe) => number, t: number) =>
    evalHermiteScalar(poses.map((p) => ({ t: p.t, v: sel(p) })), t);

  const hip: Vec2 = {
    x: evalX((p) => p.hip.x, tSec),
    y: evalX((p) => p.hip.y, tSec),
  };

  // Find active keyframe segment for planted flags & facing
  let segIdx = 0;
  for (let i = 0; i < poses.length - 1; i++) {
    if (tSec >= poses[i].t) segIdx = i;
  }
  const curP = poses[segIdx];
  const nextP = poses[Math.min(poses.length - 1, segIdx + 1)];

  const fPlanted = curP.fFootPlanted && nextP.fFootPlanted;
  const bPlanted = curP.bFootPlanted && nextP.bFootPlanted;

  const torsoLag = 0.07;
  const fHandContactWeight = evalX((p) => p.fHandContactWeight ?? 0, tSec);
  // Hand lag tapers cleanly to 0 when locking onto a prop grabPoint
  const handLag = 0.12 * (1 - fHandContactWeight);

  const fFootLag = fPlanted ? 0.0 : 0.04;
  const bFootLag = bPlanted ? 0.0 : 0.04;

  return {
    hip,
    torsoLeanDeg: evalX((p) => p.torsoLeanDeg, Math.max(poses[0].t, tSec - torsoLag)),
    headTiltDeg: evalX((p) => p.headTiltDeg, Math.max(poses[0].t, tSec - torsoLag)),
    facing: curP.facing,
    fHand: {
      x: evalX((p) => p.fHand.x, Math.max(poses[0].t, tSec - handLag)),
      y: evalX((p) => p.fHand.y, Math.max(poses[0].t, tSec - handLag)),
    },
    bHand: {
      x: evalX((p) => p.bHand.x, Math.max(poses[0].t, tSec - 0.12)),
      y: evalX((p) => p.bHand.y, Math.max(poses[0].t, tSec - 0.12)),
    },
    fFoot: {
      x: evalX((p) => p.fFoot.x, Math.max(poses[0].t, tSec - fFootLag)),
      y: evalX((p) => p.fFoot.y, Math.max(poses[0].t, tSec - fFootLag)),
    },
    bFoot: {
      x: evalX((p) => p.bFoot.x, Math.max(poses[0].t, tSec - bFootLag)),
      y: evalX((p) => p.bFoot.y, Math.max(poses[0].t, tSec - bFootLag)),
    },
    fHandContactWeight,
  };
}
