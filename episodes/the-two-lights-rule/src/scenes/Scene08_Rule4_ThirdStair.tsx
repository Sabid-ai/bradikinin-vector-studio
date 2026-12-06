/**
 * S08 Rule 4 — The Third Oak Stair (Act 3):
 * Vertical stairwell cutaway featuring ONE watertight continuous closed polygon oak staircase
 * with silver rim nosings, audio-reactive creak micro-jolts, dislodged ceiling dust,
 * and a dry rain jacket swaying softly on its hallway hook!
 */
import React from 'react';
import { buildWatertightStairsPolygon, CANVAS, PALETTE, ROOM_GEO } from '../HOUSE_BIBLE';
import { computeAudioPhysics, SwayingRainJacket, WindowRainLayer } from '../atmosphere/AmbientMotion';
import { CameraRig, ForegroundFrameProp } from '../atmosphere/CameraRig';
import { DustMotes } from '../atmosphere/DustMotes';
import { FogLayer } from '../atmosphere/FogLayers';
import { PerspectiveFloor } from '../atmosphere/PerspectiveFloor';
import { VolumetricCone } from '../atmosphere/VolumetricLamp';
import { dampedSpring } from '../rigs/interpolation';
import type { SceneRenderProps } from './SceneTypes';

export const Scene08_Rule4_ThirdStair: React.FC<SceneRenderProps> = ({ tSec, durationSec, sfxEvents }) => {
  const phys = computeAudioPhysics(tSec, sfxEvents);
  const stairs = buildWatertightStairsPolygon();
  const impactTimes = sfxEvents.filter((s) => s.impact_physics).map((s) => s.local_sec);

  // Subtle glow pulse on 3rd step (index 5 from bottom = 3rd step down from top!) and 4th step right on SFX creaks!
  const step3Pulse = impactTimes[0] !== undefined ? Math.max(0, Math.exp(-Math.max(0, tSec - impactTimes[0]) * 1.4)) * (tSec >= impactTimes[0] ? 1 : 0) : 0;
  const step4Pulse = impactTimes[1] !== undefined ? Math.max(0, Math.exp(-Math.max(0, tSec - impactTimes[1]) * 1.4)) * (tSec >= impactTimes[1] ? 1 : 0) : 0;
  const bulbSwing = dampedSpring(tSec, impactTimes[0] ?? 4.8, 5.5, 0.72, 0.45);

  const upperY = ROOM_GEO.stairs.upperLandingY;
  const lowerY = ROOM_GEO.stairs.lowerFloorY;

  return (
    <CameraRig
      move="vertical_drift"
      tSec={tSec}
      durationSec={durationSec}
      joltX={phys.joltX}
      joltY={phys.joltY}
      plane1Back={
        <g id="stairwell-back">
          <defs>
            <linearGradient id="stair-wall-grad" x1="0" y1="80" x2="0" y2={lowerY} gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor={PALETTE.moonDeep} />
              <stop offset="50%" stopColor={PALETTE.moonWall} />
              <stop offset="100%" stopColor={PALETTE.nightVoid} />
            </linearGradient>
          </defs>
          <rect x={-120} y={0} width={CANVAS.WIDTH + 240} height={lowerY + 6} fill="url(#stair-wall-grad)" />

          {/* Tall stairwell window casting angled diagonal banister shadows */}
          <rect x={680} y={136} width={220} height={310} fill="#142336" stroke={PALETTE.woodDark} strokeWidth={12} />
          <WindowRainLayer x={680} y={136} w={220} h={310} tSec={tSec} intensity={0.45} />
          <line x1={790} y1={136} x2={790} y2={446} stroke={PALETTE.woodDark} strokeWidth={8} />
          <line x1={680} y1={291} x2={900} y2={291} stroke={PALETTE.woodDark} strokeWidth={8} />

          {/* Projected diagonal banister spindle shadows across rear stairwell wall */}
          <g opacity={0.22}>
            {Array.from({ length: 12 }, (_, i) => {
              const bx = 480 + i * 74;
              return <line key={i} x1={bx} y1={lowerY - i * 42} x2={bx + 115} y2={lowerY - i * 42 - 220} stroke={PALETTE.nightVoid} strokeWidth={9} />;
            })}
          </g>

          {/* Upper hallway landing wall & cracked bedroom door at top right */}
          <rect x={1420} y={upperY - 220} width={145} height={224} fill={PALETTE.woodMid} stroke={PALETTE.woodEdge} strokeWidth={1.6} />
          <rect x={1420} y={upperY - 220} width={18} height={224} fill={PALETTE.tungstenCore} opacity={0.45} />

          {/* 2.5D Lower oak hallway floor */}
          <PerspectiveFloor
            floorY={lowerY}
            vanishX={920}
            vanishY={510}
            specularPools={[
              { x: 780, width: 360, color: PALETTE.moonCore, opacity: 0.36 },
              { x: 1410, width: 220, color: PALETTE.tungstenWarm, opacity: 0.22 },
            ]}
          />
          <FogLayer layer="back" tSec={tSec} opacity={0.10} />
        </g>
      }
      plane2Volumetric={
        <>
          <VolumetricCone
            id="s08-stair-moon"
            originX={790}
            originY={185}
            targetX={1060}
            targetY={lowerY + 90}
            baseSpread={340}
            temperature="moon"
            intensity={0.92}
            tSec={tSec}
          />
          {/* Pendulum overhead stairwell tungsten bulb swinging subtly from creak impulse */}
          <g transform={`rotate(${bulbSwing.toFixed(2)}, 1290, 82)`}>
            <line x1={1290} y1={82} x2={1290} y2={208} stroke={PALETTE.woodEdge} strokeWidth={2.5} />
            <ellipse cx={1290} cy={214} rx={10} ry={13} fill={PALETTE.tungstenCore} opacity={0.85} />
            <VolumetricCone
              id="s08-hall-bulb"
              originX={1290}
              originY={214}
              targetX={1290}
              targetY={upperY + 260}
              baseSpread={210}
              temperature="tungsten"
              intensity={0.62}
              tSec={tSec}
            />
          </g>
          <DustMotes
            seed={808}
            tSec={tSec}
            impactTimes={impactTimes}
            beams={[
              { originX: 790, originY: 185, targetX: 1060, targetY: lowerY + 40, innerHalfWidth: 230, color: PALETTE.moonSilverRim },
              { originX: 1290, originY: 214, targetX: 1290, targetY: upperY + 220, innerHalfWidth: 160, color: PALETTE.tungstenCore },
            ]}
          />
        </>
      }
      plane3Midground={
        <g id="watertight-stairs-rig">
          {/* ONE continuous closed watertight oak staircase polygon (zero floating rectangles!) */}
          <polygon points={stairs.fillPoints} fill={PALETTE.woodDark} stroke={PALETTE.woodEdge} strokeWidth={1.6} />

          {/* Continuous silver moonlight rim nosings on every tread */}
          {stairs.nosingSegments.map((seg, i) => {
            const isThirdDown = i === 5;
            const isFourthDown = i === 4;
            const pulse = isThirdDown ? step3Pulse : isFourthDown ? step4Pulse : 0;
            return (
              <g key={i}>
                <line
                  x1={seg.x1}
                  y1={seg.y1}
                  x2={seg.x2}
                  y2={seg.y2}
                  stroke={pulse > 0.05 ? PALETTE.tungstenCore : PALETTE.moonSilverRim}
                  strokeWidth={2.0 + pulse * 1.4}
                  opacity={0.55 + pulse * 0.45}
                />
                {/* Subtle invisible pressure dust puff on creaking 3rd/4th step */}
                {pulse > 0.05 && (
                  <ellipse
                    cx={(seg.x1 + seg.x2) / 2}
                    cy={seg.y1 - 3}
                    rx={36 * (1.2 - pulse * 0.3)}
                    ry={6}
                    fill={PALETTE.moonSilverRim}
                    opacity={pulse * 0.32}
                  />
                )}
              </g>
            );
          })}

          {/* Continuous diagonal oak handrail & vertical spindles */}
          <g stroke={PALETTE.woodMid} strokeWidth={7} strokeLinecap="round">
            <line x1={ROOM_GEO.stairs.startX} y1={lowerY - 120} x2={ROOM_GEO.stairs.startX + ROOM_GEO.stairs.stepCount * ROOM_GEO.stairs.treadW} y2={upperY - 120} />
            <line x1={ROOM_GEO.stairs.startX + ROOM_GEO.stairs.stepCount * ROOM_GEO.stairs.treadW} y1={upperY - 120} x2={1760} y2={upperY - 120} />
          </g>
          <line
            x1={ROOM_GEO.stairs.startX}
            y1={lowerY - 123}
            x2={ROOM_GEO.stairs.startX + ROOM_GEO.stairs.stepCount * ROOM_GEO.stairs.treadW}
            y2={upperY - 123}
            stroke={PALETTE.moonSilverRim}
            strokeWidth={1.6}
            opacity={0.55}
          />
          {stairs.stepTreads.map((tr) => (
            <line
              key={tr.index}
              x1={tr.x0 + 48}
              y1={tr.treadY}
              x2={tr.x0 + 48}
              y2={tr.treadY - 120}
              stroke={PALETTE.woodMid}
              strokeWidth={4}
            />
          ))}

          {/* Dry rain jacket swaying softly on hallway hook beside upper bedroom door */}
          <SwayingRainJacket hookX={1370} hookY={upperY - 155} tSec={tSec} impulseSec={impactTimes[0] ?? 4.8} />
        </g>
      }
      plane4Foreground={
        <>
          <ForegroundFrameProp kind="banister_post_left" />
          <FogLayer layer="front" tSec={tSec} opacity={0.08} />
        </>
      }
    />
  );
};
