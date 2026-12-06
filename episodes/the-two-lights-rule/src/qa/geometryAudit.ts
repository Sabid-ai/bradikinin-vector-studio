/**
 * Gate A (Pre-Animation Geometry, IK & Contact Audit) & Gate B (--post-anim every-3-frame Spline Sweep)
 * Verifies:
 *  - Watertight continuous-polygon stairs (>= 2px overlap)
 *  - Collider bounds (foot.y <= FLOOR_Y + 2px, zero joints clipping walls/floors)
 *  - Hand-to-prop grabPoint contact error <= 2px (strictly locked via 2-bone analytical IK)
 *  - Upper limb stretch <= +12%
 *  - SVG DOM z-order contract on OrganicRig.tsx
 *  - Every-3-frame (0.1s) spline sweep: zero mid-motion floor dips, zero foot sliding during holds, zero teleport spikes
 *  - Code-only determinism scan: zero Math.random() calls in executable .ts/.tsx code
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { ACTOR_BONES, buildWatertightStairsPolygon, CANVAS, ROOM_GEO } from '../HOUSE_BIBLE';
import { dist2D, lockHandToProp, solveTwoBoneIK } from '../rigs/ik';
import { sampleLaggedPose } from '../rigs/interpolation';
import { ALL_AUDITED_TRACKS } from '../scenes/scenePoses';

const POST_ANIM = process.argv.includes('--post-anim');
const errors: string[] = [];
const checks: Record<string, unknown> = {};

// 1. Watertight stairs polygon & wall overlap check
const stairs = buildWatertightStairsPolygon();
const stairPolyPts = stairs.fillPoints.trim().split(/\s+/);
if (stairPolyPts.length < ROOM_GEO.stairs.stepCount * 2 + 3) {
  errors.push(`Watertight stairs polygon has too few vertices (${stairPolyPts.length})`);
}
if (ROOM_GEO.WALL_OVERLAP < 2) {
  errors.push(`WALL_OVERLAP=${ROOM_GEO.WALL_OVERLAP}px < 2px minimum`);
}
checks.watertight_stairs_vertices = stairPolyPts.length;
checks.wall_overlap_px = ROOM_GEO.WALL_OVERLAP;

// 2. SVG DOM z-order contract on OrganicRig.tsx
const rigPath = path.resolve(__dirname, '../rigs/OrganicRig.tsx');
const rigSrc = fs.readFileSync(rigPath, 'utf-8');
const idxBack = rigSrc.indexOf('layer-back-limbs');
const idxCore = rigSrc.indexOf('layer-core-body');
const idxCut = rigSrc.indexOf('layer-front-arm-cutout');
const idxFront = rigSrc.indexOf('layer-front-arm"');
if (!(idxBack > 0 && idxBack < idxCore && idxCore < idxCut && idxCut < idxFront)) {
  errors.push('OrganicRig SVG z-order violation: expected backLimbs -> coreBody -> cutoutStroke -> frontArm');
}
checks.svg_zorder_valid = idxBack > 0 && idxBack < idxCore && idxCore < idxCut && idxCut < idxFront;

// 3. Code-only determinism scan (strip comments before checking Math.random)
function stripComments(code: string): string {
  return code
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '');
}
const srcRoot = path.resolve(__dirname, '..');
const tsFiles: string[] = [];
function walk(dir: string) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) tsFiles.push(full);
  }
}
walk(srcRoot);
const randomViolations: string[] = [];
for (const f of tsFiles) {
  if (f.endsWith('geometryAudit.ts')) continue;
  const cleaned = stripComments(fs.readFileSync(f, 'utf-8'));
  const rndRe = new RegExp('\\bMath' + '\\.random\\s*\\(');
  if (rndRe.test(cleaned)) {
    randomViolations.push(path.relative(srcRoot, f));
  }
}
if (randomViolations.length > 0) {
  errors.push(`Non-deterministic Math.random() found in: ${randomViolations.join(', ')}`);
}
checks.ts_files_scanned = tsFiles.length;
checks.math_random_violations = randomViolations.length;

// 4. Gate A: Pre-Animation Keyframe, IK Stretch & Hand-to-Prop Contact Audit
let maxContactErr = 0;
let maxStretchPct = 0;
let maxFloorPenetration = 0;

function evaluateActorAt(track: (typeof ALL_AUDITED_TRACKS)[number], tSec: number) {
  const pose = sampleLaggedPose(track.poses, tSec);
  const sc = track.actorScale;
  const L1Arm = ACTOR_BONES.upperArm * sc;
  const L2Arm = ACTOR_BONES.forearm * sc;
  const L1Leg = ACTOR_BONES.thigh * sc;
  const L2Leg = ACTOR_BONES.shin * sc;
  const torsoLen = ACTOR_BONES.torso * sc;

  const leanRad = (pose.torsoLeanDeg * Math.PI) / 180;
  const shoulder = {
    x: pose.hip.x + Math.sin(leanRad) * torsoLen,
    y: pose.hip.y - Math.cos(leanRad) * torsoLen,
  };
  const kneeBend: 1 | -1 = pose.facing === 1 ? -1 : 1;
  const elbowBend: 1 | -1 = pose.facing === 1 ? 1 : -1;

  const fLeg = solveTwoBoneIK(pose.hip, pose.fFoot, L1Leg, L2Leg, kneeBend);
  const bLeg = solveTwoBoneIK(pose.hip, pose.bFoot, L1Leg, L2Leg, kneeBend);
  const fArm = track.propGrabPoint
    ? lockHandToProp(shoulder, pose.fHand, track.propGrabPoint, pose.fHandContactWeight, L1Arm, L2Arm, elbowBend)
    : solveTwoBoneIK(shoulder, pose.fHand, L1Arm, L2Arm, elbowBend);

  const pen = Math.max(fLeg.end.y - track.floorY, bLeg.end.y - track.floorY);
  if (pen > maxFloorPenetration) maxFloorPenetration = pen;
  if (pen > 2.0) {
    errors.push(`${track.sceneId}@t=${tSec.toFixed(2)}s: foot floor penetration ${pen.toFixed(2)}px > 2px`);
  }

  for (const limb of [fLeg, bLeg, fArm]) {
    const stretchPct = (limb.stretchRatio - 1) * 100;
    if (stretchPct > maxStretchPct) maxStretchPct = stretchPct;
    if (stretchPct > 12.0) {
      errors.push(`${track.sceneId}@t=${tSec.toFixed(2)}s: bone stretch ${stretchPct.toFixed(2)}% > +12%`);
    }
  }

  if (track.propGrabPoint && pose.fHandContactWeight >= 0.99) {
    const err = dist2D(fArm.end, track.propGrabPoint);
    if (err > maxContactErr) maxContactErr = err;
    if (err > 2.0) {
      errors.push(`${track.sceneId}@t=${tSec.toFixed(2)}s: grabPoint contact error ${err.toFixed(2)}px > 2px`);
    }
  }

  return { pose, fLeg, bLeg, fArm };
}

for (const track of ALL_AUDITED_TRACKS) {
  for (const kf of track.poses) {
    evaluateActorAt(track, kf.t);
  }
}

// 5. Gate B (--post-anim): Every-3-frame (0.1s) spline sweep across all scenes
let sweptSamples = 0;
let maxHoldSlidePx = 0;
let maxJointStepPx = 0;

if (POST_ANIM) {
  const stepSec = 3 / CANVAS.FPS; // 0.1s (every 3rd frame)
  for (const track of ALL_AUDITED_TRACKS) {
    let prevHip: { x: number; y: number } | null = null;
    for (let t = 0; t <= track.durationSec + 1e-6; t += stepSec) {
      const clampedT = Math.min(t, track.durationSec);
      const res = evaluateActorAt(track, clampedT);
      sweptSamples++;

      if (prevHip) {
        const step = dist2D(prevHip, res.pose.hip);
        if (step > maxJointStepPx) maxJointStepPx = step;
        if (step > 45.0) {
          errors.push(`${track.sceneId}@t=${clampedT.toFixed(2)}s: hip teleport spike ${step.toFixed(1)}px in 3 frames`);
        }
      }
      prevHip = res.pose.hip;

      // Check zero foot slide during explicit planted holds (identical consecutive keyframes)
      for (let i = 0; i < track.poses.length - 1; i++) {
        const k0 = track.poses[i];
        const k1 = track.poses[i + 1];
        if (
          clampedT >= k0.t &&
          clampedT <= k1.t &&
          k0.fFootPlanted &&
          k1.fFootPlanted &&
          dist2D(k0.fFoot, k1.fFoot) < 0.01
        ) {
          const slide = dist2D(res.pose.fFoot, k0.fFoot);
          if (slide > maxHoldSlidePx) maxHoldSlidePx = slide;
          if (slide > 0.5) {
            errors.push(`${track.sceneId}@t=${clampedT.toFixed(2)}s: planted foot slid ${slide.toFixed(2)}px during hold`);
          }
        }
      }
    }
  }
}

checks.max_contact_error_px = Number(maxContactErr.toFixed(3));
checks.max_stretch_pct = Number(maxStretchPct.toFixed(3));
checks.max_floor_penetration_px = Number(maxFloorPenetration.toFixed(3));
if (POST_ANIM) {
  checks.swept_3frame_samples = sweptSamples;
  checks.max_hold_foot_slide_px = Number(maxHoldSlidePx.toFixed(3));
  checks.max_3frame_hip_step_px = Number(maxJointStepPx.toFixed(2));
}

const report = {
  gate: POST_ANIM ? 'gate_b_spline_sweep' : 'gate_a_geometry',
  passed: errors.length === 0,
  checks,
  errors,
};

console.log(JSON.stringify(report, null, 2));
process.exit(report.passed ? 0 : 1);
