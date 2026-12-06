/**
 * S10 Rule 5 — Never Reach Down (Act 3):
 * Claustrophobic low-angle floor macro right beside the oak bedframe.
 * A phone drops onto the oak planks inches from the pitch-black under-bed strip;
 * a bare silhouette hand lowers toward it, freezes, and recoils sharply as darkness creeps half an inch out.
 */
import React from 'react';
import { CANVAS, PALETTE } from '../HOUSE_BIBLE';
import { computeAudioPhysics } from '../atmosphere/AmbientMotion';
import { CameraRig, ForegroundFrameProp } from '../atmosphere/CameraRig';
import { DustMotes } from '../atmosphere/DustMotes';
import { FogLayer } from '../atmosphere/FogLayers';
import { PerspectiveFloor } from '../atmosphere/PerspectiveFloor';
import { VolumetricCone } from '../atmosphere/VolumetricLamp';
import { dampedSpring, smoothstep } from '../rigs/interpolation';
import type { SceneRenderProps } from './SceneTypes';

export const Scene10_Rule5_UnderBed: React.FC<SceneRenderProps> = ({ tSec, durationSec, sfxEvents }) => {
  const phys = computeAudioPhysics(tSec, sfxEvents);
  const floorY = 665;
  const impactTimes = sfxEvents.filter((s) => s.impact_physics).map((s) => s.local_sec);

  // Phone slips from mattress onto floor at t=4.2..4.5s (synced with s10_object_drop!)
  const dropProg = smoothstep(4.0, 4.45, tSec);
  const phoneBounce = Math.abs(dampedSpring(tSec, 4.45, 16, 4.5, 5.0));
  const phoneY = 230 + dropProg * (floorY + 34 - 230) - phoneBounce;
  const phoneRot = -18 + dropProg * 18;

  // Hand reaches down over bed edge (t=7.0..10.5s), hesitates, then pulls sharply back (t=11.5..13.2s)
  const reachDown =
    tSec < 11.4
      ? smoothstep(7.0, 10.2, tSec)
      : 1 - smoothstep(11.4, 13.0, tSec);
  const handTipY = 215 + reachDown * 365;

  // Under-bed shadow creeps ominously half an inch outward as hand nears
  const shadowCreep = smoothstep(8.2, 12.2, tSec) * 44;

  return (
    <CameraRig
      move="slow_push"
      tSec={tSec}
      durationSec={durationSec}
      joltX={phys.joltX}
      joltY={phys.joltY}
      crimsonWashOpacity={smoothstep(9.0, 16.0, tSec) * 0.14}
      plane1Back={
        <g>
          <rect x={-120} y={0} width={CANVAS.WIDTH + 240} height={floorY + 6} fill={PALETTE.nightVoid} />
          {/* Heavy oak bedframe side rail spanning upper screen */}
          <rect x={-120} y={120} width={CANVAS.WIDTH + 240} height={240} fill={PALETTE.woodDark} />
          <rect x={-120} y={340} width={CANVAS.WIDTH + 240} height={68} fill={PALETTE.woodMid} />
          <line x1={-120} y1={408} x2={CANVAS.WIDTH + 240} y2={408} stroke={PALETTE.tungstenWarm} strokeWidth={2} opacity={0.45} />

          {/* Thick oak bed legs framing left and right */}
          <rect x={210} y={340} width={76} height={floorY - 335} fill={PALETTE.woodMid} />
          <rect x={1630} y={340} width={76} height={floorY - 335} fill={PALETTE.woodMid} />
          <line x1={286} y1={408} x2={286} y2={floorY} stroke={PALETTE.tungstenRim} strokeWidth={1.8} opacity={0.55} />
          <line x1={1630} y1={408} x2={1630} y2={floorY} stroke={PALETTE.moonSilverRim} strokeWidth={1.8} opacity={0.55} />

          {/* Pitch-black cavity underneath the bedframe */}
          <rect x={286} y={408} width={1344} height={floorY - 404} fill={PALETTE.anomalyPitch} />

          <PerspectiveFloor
            floorY={floorY}
            vanishX={960}
            vanishY={340}
            specularPools={[
              { x: 520, width: 420, color: PALETTE.tungstenCore, opacity: 0.36 },
              { x: 1410, width: 420, color: PALETTE.moonCore, opacity: 0.38 },
            ]}
          />
          <FogLayer layer="back" tSec={tSec} opacity={0.09} />
        </g>
      }
      plane2Volumetric={
        <>
          {/* Warm left & cool right beams illuminate outer rug, stopping strictly short of under-bed cavity */}
          <VolumetricCone
            id="s10-left-warm"
            originX={160}
            originY={120}
            targetX={560}
            targetY={1040}
            baseSpread={260}
            temperature="tungsten"
            intensity={0.78}
            tSec={tSec}
          />
          <VolumetricCone
            id="s10-right-moon"
            originX={1760}
            originY={120}
            targetX={1380}
            targetY={1040}
            baseSpread={280}
            temperature="moon"
            intensity={0.82}
            tSec={tSec}
          />
          <DustMotes
            seed={1010}
            tSec={tSec}
            impactTimes={impactTimes}
            beams={[
              { originX: 160, originY: 120, targetX: 560, targetY: 1000, innerHalfWidth: 180, color: PALETTE.tungstenCore },
              { originX: 1760, originY: 120, targetX: 1380, targetY: 1000, innerHalfWidth: 180, color: PALETTE.moonSilverRim },
            ]}
          />
        </>
      }
      plane3Midground={
        <g>
          {/* Creeping black shadow mass sliding subtly forward out of the under-bed cavity */}
          <path
            d={`M 360 ${floorY} Q 960 ${floorY + 38 + shadowCreep * 1.4} 1560 ${floorY} L 1560 ${floorY - 40} L 360 ${floorY - 40} Z`}
            fill={PALETTE.anomalyPitch}
            opacity={0.96}
          />
          {/* Faint pale knuckle contour barely inside the black cavity */}
          {reachDown > 0.45 && (
            <g opacity={(reachDown - 0.45) * 1.2}>
              {[0, 1, 2, 3].map((i) => (
                <line
                  key={i}
                  x1={925 + i * 24}
                  y1={floorY - 8}
                  x2={920 + i * 26}
                  y2={floorY - 34}
                  stroke={PALETTE.moonSlate}
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  opacity={0.32}
                />
              ))}
            </g>
          )}

          {/* Dropped phone resting face-up on oak floorboards with faint dark screen glint */}
          <g transform={`translate(980, ${phoneY.toFixed(1)}) rotate(${phoneRot.toFixed(1)})`}>
            <rect x={-46} y={-10} width={92} height={20} rx={5} fill={PALETTE.woodMid} stroke={PALETTE.moonSilverRim} strokeWidth={1.6} />
            <rect x={-36} y={-6} width={72} height={11} rx={2} fill={PALETTE.moonCore} opacity={0.28 + 0.1 * Math.sin(tSec * 2)} />
          </g>

          {/* Hanging blanket corner */}
          <path
            d={`M 620 150 Q 675 340 ${645 + Math.sin(tSec * 1.2) * 5} 525 Q 720 535 765 505 Q 740 310 790 150 Z`}
            fill="#1b2532"
            stroke={PALETTE.tungstenRim}
            strokeWidth={1.6}
            opacity={0.92}
          />

          {/* Bare silhouette arm & tapered fingers reaching down from mattress edge, halting inches above phone */}
          {reachDown > 0.02 && (
            <g>
              <path
                d={`M 960 120 C 972 ${(120 + handTipY) * 0.48} 965 ${handTipY - 75} 975 ${handTipY - 34} L 1018 ${handTipY - 38} C 1010 ${handTipY - 85} 1022 ${(120 + handTipY) * 0.48} 1025 120 Z`}
                fill={PALETTE.actorMid}
                stroke={PALETTE.tungstenRim}
                strokeWidth={1.6}
              />
              {/* Tapered splayed fingers */}
              {[-18, -6, 6, 18].map((ox, i) => (
                <path
                  key={i}
                  d={`M ${992 + ox * 0.8} ${handTipY - 36} Q ${995 + ox} ${handTipY - 14} ${996 + ox * 1.15} ${handTipY + (i === 1 || i === 2 ? 12 : 4)}`}
                  fill="none"
                  stroke={PALETTE.actorLitWarm}
                  strokeWidth={6.5}
                  strokeLinecap="round"
                />
              ))}
            </g>
          )}
        </g>
      }
      plane4Foreground={
        <>
          <ForegroundFrameProp kind="mattress_edge_top" />
          <FogLayer layer="front" tSec={tSec} opacity={0.08} />
        </>
      }
    />
  );
};
