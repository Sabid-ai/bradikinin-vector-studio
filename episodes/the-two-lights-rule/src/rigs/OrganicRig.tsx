/**
 * OrganicRig.tsx — Sculpted 11-Joint Human Silhouette, Old Hound Milo Rig, and Feathered Anomaly Rig.
 * Enforces strict 11-joint draw order:
 *   1. Lamp-projected directional floor shadow (or disobedient shadow on anomaly beats)
 *   2. backLeg & backArm (muted cool palette)
 *   3. torso, frontLeg, head (light-reactive fill + directional rim-light + tight-bbox rim bloom)
 *   4. #161b22 cutout stroke beneath frontArm
 *   5. frontArm (with 2-bone analytical IK & 0px prop grabPoint lock)
 */
import React from 'react';
import { ACTOR_BONES, PALETTE, ROOM_GEO, type Vec2 } from '../HOUSE_BIBLE';
import { lockHandToProp, solveTwoBoneIK } from './ik';
import type { SampledActorPose } from './interpolation';

function hexToRgb(hex: string): [number, number, number] {
  const c = hex.replace('#', '');
  return [
    parseInt(c.slice(0, 2), 16),
    parseInt(c.slice(2, 4), 16),
    parseInt(c.slice(4, 6), 16),
  ];
}

function mixHex(a: string, b: string, t: number): string {
  const w = Math.max(0, Math.min(1, t));
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  const r = Math.round(r1 + (r2 - r1) * w);
  const g = Math.round(g1 + (g2 - g1) * w);
  const bl = Math.round(b1 + (b2 - b1) * w);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${bl.toString(16).padStart(2, '0')}`;
}

/** Builds an organic tapered limb silhouette (never raw uniform sticks or lollipop circles) */
function taperedSegmentPath(a: Vec2, b: Vec2, wStart: number, wEnd: number): string {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;
  const midX = (a.x + b.x) * 0.5;
  const midY = (a.y + b.y) * 0.5;
  const wMid = (wStart + wEnd) * 0.52;

  const p1x = a.x + nx * wStart;
  const p1y = a.y + ny * wStart;
  const p2x = b.x + nx * wEnd;
  const p2y = b.y + ny * wEnd;
  const p3x = b.x - nx * wEnd;
  const p3y = b.y - ny * wEnd;
  const p4x = a.x - nx * wStart;
  const p4y = a.y - ny * wStart;

  const c1x = midX + nx * wMid;
  const c1y = midY + ny * wMid;
  const c2x = midX - nx * wMid;
  const c2y = midY - ny * wMid;

  return `M ${p1x.toFixed(1)} ${p1y.toFixed(1)} Q ${c1x.toFixed(1)} ${c1y.toFixed(1)} ${p2x.toFixed(1)} ${p2y.toFixed(1)} L ${p3x.toFixed(1)} ${p3y.toFixed(1)} Q ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p4x.toFixed(1)} ${p4y.toFixed(1)} Z`;
}

/** Sculpted tapered hand contour extending cleanly from wrist to contact point */
function sculptedHandPath(elbow: Vec2, wrist: Vec2, scale = 1): string {
  const dx = wrist.x - elbow.x;
  const dy = wrist.y - elbow.y;
  const len = Math.max(1, Math.hypot(dx, dy));
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;
  const tipX = wrist.x + ux * 16 * scale;
  const tipY = wrist.y + uy * 16 * scale;
  const w1 = 6.5 * scale;
  const w2 = 3.2 * scale;
  return `M ${(wrist.x + nx * w1).toFixed(1)} ${(wrist.y + ny * w1).toFixed(1)} Q ${(wrist.x + ux * 8 * scale + nx * w2).toFixed(1)} ${(wrist.y + uy * 8 * scale + ny * w2).toFixed(1)} ${tipX.toFixed(1)} ${tipY.toFixed(1)} Q ${(wrist.x + ux * 7 * scale - nx * w2).toFixed(1)} ${(wrist.y + uy * 7 * scale - ny * w2).toFixed(1)} ${(wrist.x - nx * w1).toFixed(1)} ${(wrist.y - ny * w1).toFixed(1)} Z`;
}

export interface OrganicActorProps {
  id: string;
  pose: SampledActorPose;
  scale?: number;
  lightLevel?: number; // 0 (deep shadow) -> 1 (bright inside cone)
  warmth?: number; // 0 (cold moon) -> 1 (warm tungsten)
  rimSide?: -1 | 1; // -1 = light from left, +1 = light from right
  lampX?: number;
  floorY?: number;
  propGrabPoint?: Vec2;
  showFloorShadow?: boolean;
  disobeyShadow?: boolean;
  showEyeGlint?: boolean;
  tSec: number;
}

export const OrganicActor: React.FC<OrganicActorProps> = ({
  id,
  pose,
  scale = 1,
  lightLevel = 0.55,
  warmth = 0.35,
  rimSide = -1,
  lampX = ROOM_GEO.lamp.baseX,
  floorY = ROOM_GEO.FLOOR_Y,
  propGrabPoint,
  showFloorShadow = true,
  disobeyShadow = false,
  showEyeGlint = false,
  tSec,
}) => {
  const L = {
    upperArm: ACTOR_BONES.upperArm * scale,
    forearm: ACTOR_BONES.forearm * scale,
    thigh: ACTOR_BONES.thigh * scale,
    shin: ACTOR_BONES.shin * scale,
    torso: ACTOR_BONES.torso * scale,
    neck: ACTOR_BONES.neck * scale,
    headR: ACTOR_BONES.headR * scale,
  };

  // Subtle quiet chest breath
  const breathY = Math.sin(tSec * 1.55) * 1.8 * scale;
  const hip: Vec2 = { x: pose.hip.x, y: pose.hip.y };
  const leanRad = (pose.torsoLeanDeg * Math.PI) / 180;
  const shoulder: Vec2 = {
    x: hip.x + Math.sin(leanRad) * L.torso,
    y: hip.y - Math.cos(leanRad) * L.torso + breathY,
  };
  const backShoulder: Vec2 = {
    x: shoulder.x - pose.facing * 8 * scale,
    y: shoulder.y + 4 * scale,
  };
  const headCenter: Vec2 = {
    x: shoulder.x + Math.sin(leanRad + (pose.headTiltDeg * Math.PI) / 180) * (L.neck + L.headR),
    y: shoulder.y - Math.cos(leanRad + (pose.headTiltDeg * Math.PI) / 180) * (L.neck + L.headR),
  };

  // 2-bone analytical IK for all 4 limbs
  const kneeBend: 1 | -1 = pose.facing === 1 ? -1 : 1;
  const elbowBend: 1 | -1 = pose.facing === 1 ? 1 : -1;

  const backLeg = solveTwoBoneIK(
    { x: hip.x - pose.facing * 6 * scale, y: hip.y + 3 * scale },
    pose.bFoot,
    L.thigh,
    L.shin,
    kneeBend
  );
  const frontLeg = solveTwoBoneIK(hip, pose.fFoot, L.thigh, L.shin, kneeBend);
  const backArm = solveTwoBoneIK(backShoulder, pose.bHand, L.upperArm, L.forearm, elbowBend);
  const frontArm = propGrabPoint
    ? lockHandToProp(
        shoulder,
        pose.fHand,
        propGrabPoint,
        pose.fHandContactWeight,
        L.upperArm,
        L.forearm,
        elbowBend
      )
    : solveTwoBoneIK(shoulder, pose.fHand, L.upperArm, L.forearm, elbowBend);

  // Light-reactive front & muted back palette
  const litColor = mixHex(PALETTE.actorLitCool, PALETTE.actorLitWarm, warmth);
  const frontFill = mixHex(PALETTE.actorShadow, litColor, Math.max(0.08, Math.min(0.95, lightLevel)));
  const backFill = mixHex(PALETTE.backLimbDark, PALETTE.backLimbLit, lightLevel * 0.72);
  const rimStroke = mixHex(PALETTE.moonSilverRim, PALETTE.tungstenRim, warmth);
  const rimOpacity = 0.28 + lightLevel * 0.62;

  // Lamp-projected floor shadow (or eerie disobedient shadow on anomaly beats)
  const dirFromLamp = Math.sign(hip.x - lampX) || 1;
  const shadowDir = disobeyShadow ? -dirFromLamp : dirFromLamp;
  const shadowStretch = disobeyShadow ? 155 * scale : (75 + Math.min(110, Math.abs(hip.x - lampX) * 0.22)) * scale;
  const shadowCx = hip.x + shadowDir * shadowStretch * 0.48;

  // Sculpted torso & tapered coat/shirt hem
  const f = pose.facing;
  const torsoPath = `
    M ${(shoulder.x - f * 18 * scale).toFixed(1)} ${(shoulder.y - 6 * scale).toFixed(1)}
    Q ${(shoulder.x + f * 6 * scale).toFixed(1)} ${(shoulder.y - 12 * scale).toFixed(1)} ${(shoulder.x + f * 22 * scale).toFixed(1)} ${(shoulder.y + 6 * scale).toFixed(1)}
    C ${(shoulder.x + f * 26 * scale).toFixed(1)} ${(hip.y - 44 * scale).toFixed(1)} ${(hip.x + f * 25 * scale).toFixed(1)} ${(hip.y - 12 * scale).toFixed(1)} ${(hip.x + f * 28 * scale).toFixed(1)} ${(hip.y + 24 * scale).toFixed(1)}
    Q ${hip.x.toFixed(1)} ${(hip.y + 30 * scale).toFixed(1)} ${(hip.x - f * 28 * scale).toFixed(1)} ${(hip.y + 22 * scale).toFixed(1)}
    C ${(hip.x - f * 24 * scale).toFixed(1)} ${(hip.y - 26 * scale).toFixed(1)} ${(shoulder.x - f * 24 * scale).toFixed(1)} ${(shoulder.y + 34 * scale).toFixed(1)} ${(shoulder.x - f * 18 * scale).toFixed(1)} ${(shoulder.y - 6 * scale).toFixed(1)}
    Z
  `;

  // Sculpted organic head with chin & nose profile obeying facing
  const hx = headCenter.x;
  const hy = headCenter.y;
  const hr = L.headR;
  const headPath = `
    M ${(hx - f * hr * 0.65).toFixed(1)} ${(hy + hr * 0.85).toFixed(1)}
    C ${(hx - f * hr * 1.05).toFixed(1)} ${(hy + hr * 0.25).toFixed(1)} ${(hx - f * hr * 1.02).toFixed(1)} ${(hy - hr * 0.92).toFixed(1)} ${(hx + f * hr * 0.05).toFixed(1)} ${(hy - hr * 1.04).toFixed(1)}
    C ${(hx + f * hr * 0.86).toFixed(1)} ${(hy - hr * 0.95).toFixed(1)} ${(hx + f * hr * 0.98).toFixed(1)} ${(hy - hr * 0.25).toFixed(1)} ${(hx + f * hr * 0.95).toFixed(1)} ${(hy + hr * 0.02).toFixed(1)}
    L ${(hx + f * hr * 1.12).toFixed(1)} ${(hy + hr * 0.22).toFixed(1)}
    L ${(hx + f * hr * 0.92).toFixed(1)} ${(hy + hr * 0.36).toFixed(1)}
    Q ${(hx + f * hr * 0.86).toFixed(1)} ${(hy + hr * 0.88).toFixed(1)} ${(hx + f * hr * 0.38).toFixed(1)} ${(hy + hr * 0.96).toFixed(1)}
    Q ${(hx - f * hr * 0.15).toFixed(1)} ${(hy + hr * 1.02).toFixed(1)} ${(hx - f * hr * 0.65).toFixed(1)} ${(hy + hr * 0.85).toFixed(1)}
    Z
  `;

  // Tight bounding box for rim bloom filter (fast CPU render!)
  const bboxX = Math.round(hip.x - 190 * scale);
  const bboxY = Math.round(headCenter.y - 70 * scale);
  const bboxW = Math.round(380 * scale);
  const bboxH = Math.round(470 * scale);

  return (
    <g id={`actor-${id}`} data-zorder="backLimbs,torsoFrontLegHead,cutoutStroke,frontArm">
      <defs>
        <filter
          id={`rim-bloom-${id}`}
          filterUnits="userSpaceOnUse"
          x={bboxX}
          y={bboxY}
          width={bboxW}
          height={bboxH}
        >
          <feGaussianBlur stdDeviation="11" />
        </filter>
      </defs>

      {/* 1. Lamp-projected directional floor shadow */}
      {showFloorShadow && (
        <ellipse
          cx={shadowCx}
          cy={floorY + 3}
          rx={shadowStretch * 0.65}
          ry={11 * scale}
          fill={PALETTE.anomalyPitch}
          opacity={disobeyShadow ? 0.82 : 0.56}
        />
      )}

      {/* 2. Back limbs (muted cool/dark depth separation) */}
      <g className="layer-back-limbs" fill={backFill}>
        <path d={taperedSegmentPath(backLeg.root, backLeg.mid, 17 * scale, 12.5 * scale)} />
        <path d={taperedSegmentPath(backLeg.mid, backLeg.end, 12 * scale, 7.5 * scale)} />
        <path d={taperedSegmentPath(backArm.root, backArm.mid, 11.5 * scale, 8.5 * scale)} />
        <path d={taperedSegmentPath(backArm.mid, backArm.end, 8 * scale, 5.5 * scale)} />
        <path d={sculptedHandPath(backArm.mid, backArm.end, scale * 0.9)} />
      </g>

      {/* Subtle tight-bbox rim bloom strictly on light-facing side */}
      <g
        transform={`translate(${rimSide * 4}, -2)`}
        opacity={rimOpacity * 0.34}
        filter={`url(#rim-bloom-${id})`}
        fill={rimStroke}
      >
        <path d={torsoPath} />
        <path d={headPath} />
      </g>

      {/* 3. Torso, Front Leg, Head (light-reactive fill + directional 1.8px rim stroke) */}
      <g className="layer-core-body" fill={frontFill}>
        <path d={taperedSegmentPath(frontLeg.root, frontLeg.mid, 18.5 * scale, 13.5 * scale)} />
        <path d={taperedSegmentPath(frontLeg.mid, frontLeg.end, 13 * scale, 8 * scale)} />
        {/* Sculpted foot */}
        <path
          d={`M ${(frontLeg.end.x - f * 9 * scale).toFixed(1)} ${(frontLeg.end.y - 4 * scale).toFixed(1)} Q ${(frontLeg.end.x + f * 12 * scale).toFixed(1)} ${(frontLeg.end.y - 5 * scale).toFixed(1)} ${(frontLeg.end.x + f * 24 * scale).toFixed(1)} ${(frontLeg.end.y + 3 * scale).toFixed(1)} L ${(frontLeg.end.x - f * 10 * scale).toFixed(1)} ${(frontLeg.end.y + 3 * scale).toFixed(1)} Z`}
        />
        <path d={torsoPath} />
        {/* Neck bridge */}
        <path d={taperedSegmentPath(shoulder, { x: headCenter.x, y: headCenter.y + hr * 0.55 }, 10.5 * scale, 8.5 * scale)} />
        <path d={headPath} />
      </g>

      {/* Directional razor-thin 1.8px rim stroke strictly on light-facing silhouette edge */}
      <g
        fill="none"
        stroke={rimStroke}
        strokeWidth={1.8}
        strokeLinecap="round"
        opacity={rimOpacity}
      >
        <path
          d={`M ${(shoulder.x + rimSide * 19 * scale).toFixed(1)} ${(shoulder.y + 2 * scale).toFixed(1)} Q ${(hip.x + rimSide * 25 * scale).toFixed(1)} ${((shoulder.y + hip.y) * 0.5).toFixed(1)} ${(hip.x + rimSide * 26 * scale).toFixed(1)} ${(hip.y + 20 * scale).toFixed(1)}`}
        />
        <path
          d={`M ${(hx + rimSide * hr * 0.25).toFixed(1)} ${(hy - hr * 0.98).toFixed(1)} Q ${(hx + rimSide * hr * 0.98).toFixed(1)} ${(hy - hr * 0.35).toFixed(1)} ${(hx + rimSide * hr * 0.78).toFixed(1)} ${(hy + hr * 0.65).toFixed(1)}`}
        />
      </g>

      {/* Rare faint eye-glint strictly for peak human tension beats */}
      {showEyeGlint && (
        <ellipse
          cx={hx + f * hr * 0.58}
          cy={hy - hr * 0.08}
          rx={2.2 * scale}
          ry={1.4 * scale}
          fill={PALETTE.actorLitWarm}
          opacity={0.78}
        />
      )}

      {/* 4. Dark #161b22 cutout stroke directly beneath frontArm for silhouette separation */}
      <g
        className="layer-front-arm-cutout"
        fill="none"
        stroke={PALETTE.cutoutStroke}
        strokeWidth={22 * scale}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={0.92}
      >
        <path
          d={`M ${frontArm.root.x.toFixed(1)} ${frontArm.root.y.toFixed(1)} L ${frontArm.mid.x.toFixed(1)} ${frontArm.mid.y.toFixed(1)} L ${frontArm.end.x.toFixed(1)} ${frontArm.end.y.toFixed(1)}`}
        />
      </g>

      {/* 5. Front Arm (light-reactive fill + rim highlight + sculpted hand locked to grabPoint) */}
      <g className="layer-front-arm" fill={frontFill}>
        <path d={taperedSegmentPath(frontArm.root, frontArm.mid, 12.5 * scale, 9.2 * scale)} />
        <path d={taperedSegmentPath(frontArm.mid, frontArm.end, 8.8 * scale, 5.8 * scale)} />
        <path d={sculptedHandPath(frontArm.mid, frontArm.end, scale)} />
        <path
          d={`M ${frontArm.root.x.toFixed(1)} ${frontArm.root.y.toFixed(1)} L ${frontArm.mid.x.toFixed(1)} ${frontArm.mid.y.toFixed(1)} L ${frontArm.end.x.toFixed(1)} ${frontArm.end.y.toFixed(1)}`}
          fill="none"
          stroke={rimStroke}
          strokeWidth={1.6}
          opacity={rimOpacity * 0.72}
          strokeLinecap="round"
        />
      </g>
    </g>
  );
};

/** Old Hound Milo — Human/Pet Emotional Anchor sleeping or staring silently on the lit rug */
export const MiloRig: React.FC<{
  x: number;
  y: number;
  scale?: number;
  alert?: boolean;
  curledSleep?: boolean;
  tSec: number;
  showEyeGlint?: boolean;
}> = ({ x, y, scale = 1, alert = true, curledSleep = false, tSec, showEyeGlint = false }) => {
  const breath = Math.sin(tSec * (curledSleep ? 1.1 : 1.9)) * (curledSleep ? 2.4 : 1.4) * scale;
  const tailPulse = Math.sin(tSec * (curledSleep ? 0.5 : 0.9)) * (curledSleep ? 2 : 4) * scale;
  const headYOffset = curledSleep ? 24 * scale : alert ? -12 * scale : 4 * scale;

  return (
    <g transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)})`}>
      {/* Soft grounded shadow on rug */}
      <ellipse cx={0} cy={4 * scale} rx={78 * scale} ry={10 * scale} fill={PALETTE.anomalyPitch} opacity={0.62} />

      {/* Curled tail */}
      <path
        d={`M ${(-56 * scale).toFixed(1)} ${(-12 * scale).toFixed(1)} Q ${(-84 * scale).toFixed(1)} ${(-18 * scale + tailPulse).toFixed(1)} ${(-74 * scale).toFixed(1)} ${(2 * scale).toFixed(1)}`}
        fill="none"
        stroke={PALETTE.actorShadow}
        strokeWidth={10 * scale}
        strokeLinecap="round"
      />

      {/* Hound resting body */}
      <path
        d={`
          M ${(-62 * scale).toFixed(1)} ${(2 * scale).toFixed(1)}
          C ${(-66 * scale).toFixed(1)} ${(-38 * scale - breath).toFixed(1)} ${(-12 * scale).toFixed(1)} ${(-48 * scale - breath).toFixed(1)} ${(32 * scale).toFixed(1)} ${(-34 * scale - breath * 0.5).toFixed(1)}
          Q ${(56 * scale).toFixed(1)} ${(-24 * scale).toFixed(1)} ${(58 * scale).toFixed(1)} ${(2 * scale).toFixed(1)}
          Z
        `}
        fill={PALETTE.actorMid}
      />
      {/* Warm/cool rim along Milo's spine */}
      <path
        d={`M ${(-52 * scale).toFixed(1)} ${(-24 * scale - breath).toFixed(1)} Q ${(-8 * scale).toFixed(1)} ${(-45 * scale - breath).toFixed(1)} ${(30 * scale).toFixed(1)} ${(-34 * scale - breath * 0.5).toFixed(1)}`}
        fill="none"
        stroke={PALETTE.tungstenRim}
        strokeWidth={1.8}
        opacity={0.75}
      />

      {/* Front paws planted on lit rug */}
      <ellipse cx={54 * scale} cy={0} rx={22 * scale} ry={7 * scale} fill={PALETTE.actorLitCool} opacity={0.85} />

      {/* Hound head & muzzle staring across the bedroom (rightward toward wardrobe/under-bed!) */}
      <g transform={`translate(${(46 * scale).toFixed(1)}, ${(-28 * scale + headYOffset).toFixed(1)})`}>
        {/* Neck */}
        <path
          d={`M ${(-18 * scale).toFixed(1)} ${(16 * scale).toFixed(1)} L ${(-6 * scale).toFixed(1)} ${(-10 * scale).toFixed(1)} L ${(12 * scale).toFixed(1)} ${(-6 * scale).toFixed(1)} L ${(8 * scale).toFixed(1)} ${(22 * scale).toFixed(1)} Z`}
          fill={PALETTE.actorMid}
        />
        {/* Skull + snout */}
        <path
          d={`
            M ${(-12 * scale).toFixed(1)} ${(-16 * scale).toFixed(1)}
            Q ${(6 * scale).toFixed(1)} ${(-22 * scale).toFixed(1)} ${(18 * scale).toFixed(1)} ${(-10 * scale).toFixed(1)}
            L ${(36 * scale).toFixed(1)} ${(-4 * scale).toFixed(1)}
            Q ${(38 * scale).toFixed(1)} ${(4 * scale).toFixed(1)} ${(30 * scale).toFixed(1)} ${(7 * scale).toFixed(1)}
            L ${(8 * scale).toFixed(1)} ${(9 * scale).toFixed(1)}
            Q ${(-10 * scale).toFixed(1)} ${(8 * scale).toFixed(1)} ${(-12 * scale).toFixed(1)} ${(-16 * scale).toFixed(1)}
            Z
          `}
          fill={PALETTE.actorLitCool}
        />
        {/* Droopy hound ear */}
        <path
          d={`M ${(-4 * scale).toFixed(1)} ${(-12 * scale).toFixed(1)} Q ${(-16 * scale).toFixed(1)} ${(4 * scale).toFixed(1)} ${(-6 * scale).toFixed(1)} ${(14 * scale).toFixed(1)} Q ${(4 * scale).toFixed(1)} ${(12 * scale).toFixed(1)} ${(4 * scale).toFixed(1)} ${(-6 * scale).toFixed(1)} Z`}
          fill={PALETTE.backLimbDark}
        />
        {/* Faint watchful eye-glint */}
        {showEyeGlint && !curledSleep && (
          <circle cx={14 * scale} cy={-7 * scale} r={2.2 * scale} fill={PALETTE.tungstenCore} opacity={0.85} />
        )}
      </g>
    </g>
  );
};

/** Pitch-black softly feathered anomaly rising from the dark under-bed strip */
export const AnomalyShadowRig: React.FC<{
  id: string;
  baseX: number;
  baseY: number;
  riseProgress: number; // 0 (flat under bed) -> 1 (tall rising reach)
  fingerSpread?: number;
  showEyes?: boolean;
  tSec: number;
}> = ({ id, baseX, baseY, riseProgress, fingerSpread = 1, showEyes = false, tSec }) => {
  const r = Math.max(0, Math.min(1, riseProgress));
  if (r <= 0.005) return null;

  const h = 36 + r * 310;
  const sway = Math.sin(tSec * 1.1) * (4 + r * 8);
  const topY = baseY - h;

  return (
    <g id={`anomaly-${id}`}>
      <defs>
        <filter
          id={`anom-feather-${id}`}
          filterUnits="userSpaceOnUse"
          x={baseX - 240}
          y={topY - 120}
          width={480}
          height={h + 160}
        >
          <feGaussianBlur stdDeviation="3.2" />
        </filter>
      </defs>

      <g filter={`url(#anom-feather-${id})`} fill={PALETTE.anomalyPitch}>
        {/* Rising torso peel from flat floor strip */}
        <path
          d={`
            M ${(baseX - 165).toFixed(1)} ${baseY.toFixed(1)}
            C ${(baseX - 110).toFixed(1)} ${(baseY - h * 0.22).toFixed(1)} ${(baseX - 62 + sway).toFixed(1)} ${(topY + h * 0.35).toFixed(1)} ${(baseX - 36 + sway).toFixed(1)} ${(topY + 42).toFixed(1)}
            Q ${(baseX + sway).toFixed(1)} ${(topY - 16).toFixed(1)} ${(baseX + 34 + sway).toFixed(1)} ${(topY + 44).toFixed(1)}
            C ${(baseX + 66 + sway * 0.6).toFixed(1)} ${(topY + h * 0.42).toFixed(1)} ${(baseX + 120).toFixed(1)} ${(baseY - h * 0.18).toFixed(1)} ${(baseX + 175).toFixed(1)} ${baseY.toFixed(1)}
            Z
          `}
        />
        {/* Elongated slender shadow arm & fingers reaching toward mattress */}
        {r > 0.25 && (
          <g opacity={Math.min(1, (r - 0.25) / 0.4)}>
            <path
              d={`M ${(baseX - 22 + sway).toFixed(1)} ${(topY + 72).toFixed(1)} Q ${(baseX - 88 * r + sway).toFixed(1)} ${(topY + 26).toFixed(1)} ${(baseX - 135 * r + sway).toFixed(1)} ${(topY + 8).toFixed(1)} L ${(baseX - 126 * r + sway).toFixed(1)} ${(topY + 22).toFixed(1)} Q ${(baseX - 75 * r + sway).toFixed(1)} ${(topY + 48).toFixed(1)} ${(baseX - 16 + sway).toFixed(1)} ${(topY + 92).toFixed(1)} Z`}
            />
            {[-14, -5, 4, 13].map((ang, idx) => {
              const rad = ((190 + ang * fingerSpread) * Math.PI) / 180;
              const fx0 = baseX - 130 * r + sway;
              const fy0 = topY + 14;
              const flen = (28 + (idx % 2) * 8) * r;
              return (
                <line
                  key={idx}
                  x1={fx0}
                  y1={fy0}
                  x2={fx0 + Math.cos(rad) * flen}
                  y2={fy0 + Math.sin(rad) * flen}
                  stroke={PALETTE.anomalyEdge}
                  strokeWidth={4.2}
                  strokeLinecap="round"
                />
              );
            })}
          </g>
        )}
      </g>

      {/* Rare tiny faint pale pinprick glints strictly on climax beat */}
      {showEyes && r > 0.65 && (
        <g opacity={Math.min(0.7, (r - 0.65) * 2.0)}>
          <ellipse cx={baseX - 10 + sway} cy={topY + 24} rx={2.2} ry={1.2} fill={PALETTE.moonSilverRim} />
          <ellipse cx={baseX + 8 + sway} cy={topY + 24} rx={2.2} ry={1.2} fill={PALETTE.moonSilverRim} />
        </g>
      )}
    </g>
  );
};
