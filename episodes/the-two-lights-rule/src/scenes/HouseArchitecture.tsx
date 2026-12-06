/**
 * HouseArchitecture.tsx — Shared HOUSE_BIBLE Architectural & Prop Layers
 * Ensures all 15 scenes inhabit ONE continuous, lived-in nighttime house with razor-thin directional rim strokes.
 */
import React from 'react';
import { CANVAS, PALETTE, ROOM_GEO } from '../HOUSE_BIBLE';
import {
  AnimatedCurtains,
  ProjectedWindowShadows,
  RisingMugSteam,
  WindowRainLayer,
} from '../atmosphere/AmbientMotion';
import { PerspectiveFloor, type FloorSpecularPool } from '../atmosphere/PerspectiveFloor';
import { FogLayer } from '../atmosphere/FogLayers';

/** Plane 1 Deep Bedroom Architecture: wainscoting, crown molding, crooked frame, recessed window sky, background fog */
export const BedroomBackWall: React.FC<{
  tSec: number;
  rainIntensity?: number;
  curtainOpen?: number;
  moonStrength?: number;
  specularPools: FloorSpecularPool[];
  showUnderBedShadow?: boolean;
  underBedOpacity?: number;
}> = ({
  tSec,
  rainIntensity = 0.85,
  curtainOpen = 0.15,
  moonStrength = 0.85,
  specularPools,
  showUnderBedShadow = true,
  underBedOpacity = 0.94,
}) => {
  const { FLOOR_Y, CEILING_Y, WAINSCOT_Y, CROWN_H, BASEBOARD_H, window: win } = ROOM_GEO;

  return (
    <g id="bedroom-back-wall">
      <defs>
        <linearGradient id="wall-slate-grad" x1="0" y1={CEILING_Y} x2="0" y2={FLOOR_Y} gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={PALETTE.moonDeep} />
          <stop offset="52%" stopColor={PALETTE.moonWall} />
          <stop offset="100%" stopColor={PALETTE.moonDeep} />
        </linearGradient>
        <linearGradient id="night-sky-grad" x1="0" y1={win.y} x2="0" y2={win.y + win.h} gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0f1a29" />
          <stop offset="55%" stopColor="#1e3147" />
          <stop offset="100%" stopColor="#101a28" />
        </linearGradient>
      </defs>

      {/* Solid watertight ceiling & upper wall (+4px overlap) */}
      <rect x={-120} y={0} width={CANVAS.WIDTH + 240} height={CEILING_Y + 4} fill={PALETTE.nightVoid} />
      <rect x={-120} y={CEILING_Y} width={CANVAS.WIDTH + 240} height={FLOOR_Y - CEILING_Y + 4} fill="url(#wall-slate-grad)" />

      {/* Crown molding */}
      <rect x={-120} y={CEILING_Y} width={CANVAS.WIDTH + 240} height={CROWN_H} fill={PALETTE.woodDark} />
      <line x1={-120} y1={CEILING_Y + CROWN_H} x2={CANVAS.WIDTH + 120} y2={CEILING_Y + CROWN_H} stroke={PALETTE.moonSlate} strokeWidth={1.4} opacity={0.35} />

      {/* Wainscoting panels + chair rail */}
      <rect x={-120} y={WAINSCOT_Y} width={CANVAS.WIDTH + 240} height={FLOOR_Y - WAINSCOT_Y + 4} fill="#0e151e" />
      <rect x={-120} y={WAINSCOT_Y - 5} width={CANVAS.WIDTH + 240} height={9} fill={PALETTE.woodMid} />
      <line x1={-120} y1={WAINSCOT_Y - 5} x2={CANVAS.WIDTH + 120} y2={WAINSCOT_Y - 5} stroke={PALETTE.moonSlate} strokeWidth={1.3} opacity={0.38} />
      {[80, 260, 480, 720, 960, 1200, 1440, 1680].map((px, i) => (
        <rect
          key={i}
          x={px}
          y={WAINSCOT_Y + 24}
          width={150}
          height={FLOOR_Y - WAINSCOT_Y - 62}
          fill="none"
          stroke={PALETTE.woodMid}
          strokeWidth={1.5}
          opacity={0.62}
        />
      ))}

      {/* Baseboard (+4px overlap into floor) */}
      <rect x={-120} y={FLOOR_Y - BASEBOARD_H} width={CANVAS.WIDTH + 240} height={BASEBOARD_H + 4} fill={PALETTE.woodDark} />

      {/* Slightly crooked framed landscape picture on bedroom wall (lived-in detail) */}
      <g transform="rotate(-1.8, 1085, 365)">
        <rect x={1000} y={308} width={170} height={114} fill={PALETTE.woodDark} stroke={PALETTE.moonSlate} strokeWidth={1.6} opacity={0.85} />
        <rect x={1012} y={320} width={146} height={90} fill={PALETTE.moonDeep} />
        <path d="M 1012 392 Q 1052 365 1094 378 Q 1126 355 1158 386 L 1158 410 L 1012 410 Z" fill={PALETTE.moonMid} opacity={0.6} />
        <circle cx={1128} cy={342} r={8} fill={PALETTE.moonCore} opacity={0.35} />
      </g>

      {/* Recessed small bookshelf left of nightstand */}
      <g opacity={0.88}>
        <rect x={510} y={470} width={132} height={350} fill={PALETTE.woodDark} stroke={PALETTE.woodEdge} strokeWidth={1.3} />
        {[536, 610, 686, 756].map((sy, idx) => (
          <g key={idx}>
            <line x1={514} y1={sy} x2={638} y2={sy} stroke={PALETTE.woodEdge} strokeWidth={3} />
            {[0, 1, 2, 3, 4].map((b) => (
              <rect
                key={b}
                x={522 + b * 21}
                y={sy - (28 + ((idx + b) % 3) * 8)}
                width={15}
                height={28 + ((idx + b) % 3) * 8}
                fill={b % 2 === 0 ? PALETTE.moonDeep : PALETTE.woodMid}
              />
            ))}
          </g>
        ))}
      </g>

      {/* Projected angled windowpane cross-shadow + tree branch shadow on wall */}
      <ProjectedWindowShadows
        x={960}
        y={220}
        w={275}
        h={310}
        tSec={tSec}
        opacity={0.08 + curtainOpen * 0.14 * moonStrength}
      />

      {/* Exterior tall window with rain streaks & swaying tree branches */}
      <rect x={win.x - 10} y={win.y - 10} width={win.w + 20} height={win.h + 24} fill={PALETTE.woodDark} stroke={PALETTE.moonSlate} strokeWidth={1.6} />
      <rect x={win.x} y={win.y} width={win.w} height={win.h} fill="url(#night-sky-grad)" />
      {/* Distant pale moon halo behind cloud haze */}
      <circle cx={win.x + win.w * 0.68} cy={win.y + 82} r={42} fill={PALETTE.moonCore} opacity={0.22 * moonStrength} />
      <circle cx={win.x + win.w * 0.68} cy={win.y + 82} r={16} fill={PALETTE.moonSilverRim} opacity={0.45 * moonStrength} />
      <WindowRainLayer x={win.x} y={win.y} w={win.w} h={win.h} tSec={tSec} intensity={rainIntensity} />

      {/* Window cross-mullions */}
      <line x1={win.x + win.w / 2} y1={win.y} x2={win.x + win.w / 2} y2={win.y + win.h} stroke={PALETTE.woodDark} strokeWidth={9} />
      <line x1={win.x} y1={win.y + win.h * 0.5} x2={win.x + win.w} y2={win.y + win.h * 0.5} stroke={PALETTE.woodDark} strokeWidth={9} />
      {/* Window sill with directional moonlit top rim */}
      <rect x={win.x - 18} y={win.sillY} width={win.w + 36} height={14} fill={PALETTE.woodMid} />
      <line x1={win.x - 18} y1={win.sillY} x2={win.x + win.w + 18} y2={win.sillY} stroke={PALETTE.moonSilverRim} strokeWidth={1.8} opacity={0.62 * moonStrength} />

      {/* Animated sheer bedroom curtains */}
      <AnimatedCurtains openProgress={curtainOpen} tSec={tSec} />

      {/* 2.5D Converging Oak Wood Planks Floor + Vertical Specular Reflections */}
      <PerspectiveFloor
        floorY={FLOOR_Y}
        specularPools={specularPools}
        underBedDarkStrip={
          showUnderBedShadow
            ? { x: ROOM_GEO.bed.x + 28, w: ROOM_GEO.bed.w - 50, opacity: underBedOpacity }
            : undefined
        }
      />

      {/* Slow drifting background mist */}
      <FogLayer layer="back" tSec={tSec} />
    </g>
  );
};

/** Plane 3 Consistent Bedroom Midground Props: Cracked Door, Nightstand + Tea Mug, Oak Bed, Flat Rug, Tall Wardrobe */
export const BedroomMidProps: React.FC<{
  tSec: number;
  doorGapPx: number; // 12..58 px cracked opening
  lampOn: boolean;
  lampIntensity?: number;
  moonIntensity?: number;
  showEasterEggFingers?: number; // 0..1 peek progress under wardrobe in S04!
  underBedReachGlow?: number;
}> = ({
  tSec,
  doorGapPx,
  lampOn,
  lampIntensity = 1,
  moonIntensity = 0.85,
  showEasterEggFingers = 0,
}) => {
  const { door, nightstand, bed, rug, wardrobe, FLOOR_Y } = ROOM_GEO;
  const warmRimOp = lampOn ? 0.72 * lampIntensity : 0.12;
  const moonRimOp = 0.62 * moonIntensity;

  return (
    <g id="bedroom-mid-props">
      {/* 1. Bedroom Door (slightly cracked open inward showing hallway moonlit edge) */}
      <g id="prop-bedroom-door">
        {/* Door casing */}
        <rect x={door.x - 14} y={door.y - 14} width={door.w + 28} height={door.h + 16} fill={PALETTE.woodDark} />
        {/* Moonlit hallway slice visible inside opening */}
        <rect x={door.x + door.w - doorGapPx} y={door.y} width={doorGapPx + 4} height={door.h} fill={PALETTE.moonCore} opacity={0.55 * moonIntensity} />
        {/* Door slab hinged on left, slightly ajar */}
        <polygon
          points={`${door.x},${door.y} ${door.x + door.w - doorGapPx},${door.y + 6} ${door.x + door.w - doorGapPx},${door.y + door.h - 4} ${door.x},${door.y + door.h}`}
          fill={PALETTE.woodMid}
          stroke={PALETTE.woodEdge}
          strokeWidth={1.5}
        />
        {/* Recessed door panels */}
        <rect x={door.x + 22} y={door.y + 38} width={Math.max(40, door.w - doorGapPx - 46)} height={215} fill={PALETTE.woodDark} opacity={0.75} />
        <rect x={door.x + 22} y={door.y + 286} width={Math.max(40, door.w - doorGapPx - 46)} height={225} fill={PALETTE.woodDark} opacity={0.75} />
        {/* Deadbolt & brass knob */}
        <circle cx={door.x + door.w - doorGapPx - 20} cy={door.deadbolt.y} r={5} fill={PALETTE.moonSlate} />
        <circle cx={door.x + door.w - doorGapPx - 20} cy={door.knob.y} r={8} fill={PALETTE.tungstenWarm} stroke={PALETTE.moonSilverRim} strokeWidth={1.2} />
        {/* Razor-thin silver moonlight rim strictly along light-facing ajar door edge */}
        <line
          x1={door.x + door.w - doorGapPx}
          y1={door.y + 6}
          x2={door.x + door.w - doorGapPx}
          y2={door.y + door.h - 4}
          stroke={PALETTE.moonSilverRim}
          strokeWidth={2.0}
          opacity={0.85 * moonIntensity}
        />
      </g>

      {/* 2. Bedside Nightstand + Half-Full Warm Tea Mug */}
      <g id="prop-nightstand">
        <rect x={nightstand.x} y={nightstand.y} width={nightstand.w} height={nightstand.h} fill={PALETTE.woodDark} />
        <rect x={nightstand.x - 6} y={nightstand.y} width={nightstand.w + 12} height={14} fill={PALETTE.woodMid} />
        {/* Two drawers */}
        <rect x={nightstand.x + 12} y={nightstand.y + 26} width={nightstand.w - 24} height={54} fill={PALETTE.woodMid} opacity={0.75} />
        <rect x={nightstand.x + 12} y={nightstand.y + 92} width={nightstand.w - 24} height={58} fill={PALETTE.woodMid} opacity={0.75} />
        <circle cx={nightstand.x + nightstand.w / 2} cy={nightstand.y + 53} r={4} fill={PALETTE.tungstenWarm} />
        <circle cx={nightstand.x + nightstand.w / 2} cy={nightstand.y + 121} r={4} fill={PALETTE.tungstenWarm} />
        {/* Warm rim along top of nightstand */}
        <line
          x1={nightstand.x - 6}
          y1={nightstand.y}
          x2={nightstand.x + nightstand.w + 6}
          y2={nightstand.y}
          stroke={PALETTE.tungstenRim}
          strokeWidth={1.8}
          opacity={warmRimOp}
        />
        {/* Small ceramic tea mug + gentle steam wisps */}
        <rect x={nightstand.x + 92} y={nightstand.y - 22} width={22} height={22} rx={3} fill={PALETTE.moonMid} />
        <path d={`M ${nightstand.x + 114} ${nightstand.y - 18} Q ${nightstand.x + 123} ${nightstand.y - 11} ${nightstand.x + 114} ${nightstand.y - 4}`} fill="none" stroke={PALETTE.moonMid} strokeWidth={2.5} />
        <RisingMugSteam x={nightstand.x + 103} y={nightstand.y - 24} tSec={tSec} opacity={lampOn ? 0.30 : 0.14} />
      </g>

      {/* 3. Flat Woven Bedside Rug (in overlapping light patch) */}
      <g id="prop-bedside-rug">
        <polygon
          points={`${rug.x},${FLOOR_Y + 2} ${rug.x + rug.w},${FLOOR_Y + 2} ${rug.x + rug.w + 34},${FLOOR_Y + 34} ${rug.x - 34},${FLOOR_Y + 34}`}
          fill="#1b2430"
          stroke={lampOn ? PALETTE.tungstenWarm : PALETTE.moonSlate}
          strokeWidth={1.4}
          opacity={0.82}
        />
      </g>

      {/* 4. Oak Bedframe, Mattress, Pillow & Narrow Black Under-Bed Strip */}
      <g id="prop-bed">
        {/* Pitch-black gap right underneath the oak bedframe (762..818) */}
        <rect x={bed.x + 20} y={bed.underBedTopY - 2} width={bed.w - 40} height={FLOOR_Y - bed.underBedTopY + 4} fill={PALETTE.anomalyPitch} />
        {/* Headboard & Footboard posts */}
        <rect x={bed.headboardX} y={bed.headboardY} width={bed.headboardW} height={bed.headboardH} fill={PALETTE.woodDark} />
        <rect x={bed.footboardX} y={bed.footboardY} width={bed.footboardW} height={bed.footboardH} fill={PALETTE.woodDark} />
        {/* Mattress & layered blanket fold */}
        <rect x={bed.x + 18} y={bed.y} width={bed.w - 30} height={bed.mattressH} rx={8} fill="#1f2936" />
        {/* Pillow */}
        <path d={`M ${bed.x + 28} ${bed.y + 8} Q ${bed.x + 88} ${bed.y - 26} ${bed.x + 150} ${bed.y + 4} Z`} fill="#2b3849" />
        {/* Draped blanket edge */}
        <path
          d={`M ${bed.x + 125} ${bed.y + 4} Q ${bed.x + 290} ${bed.y - 12} ${bed.x + bed.w - 14} ${bed.y + 6} L ${bed.x + bed.w - 14} ${bed.frameY + 18} Q ${bed.x + 310} ${bed.frameY + 28} ${bed.x + 135} ${bed.frameY + 12} Z`}
          fill="#18212d"
        />
        {/* Solid oak side rail */}
        <rect x={bed.x + 16} y={bed.frameY} width={bed.w - 28} height={bed.frameH} fill={PALETTE.woodMid} />
        {/* Directional rim highlights on headboard (warm left) & footboard (cold moon right) */}
        <line x1={bed.headboardX} y1={bed.headboardY} x2={bed.headboardX} y2={FLOOR_Y} stroke={PALETTE.tungstenRim} strokeWidth={1.8} opacity={warmRimOp} />
        <line x1={bed.x + 28} y1={bed.y} x2={bed.x + 240} y2={bed.y} stroke={PALETTE.tungstenRim} strokeWidth={1.6} opacity={warmRimOp * 0.8} />
        <line x1={bed.footboardX + bed.footboardW} y1={bed.footboardY} x2={bed.footboardX + bed.footboardW} y2={FLOOR_Y} stroke={PALETTE.moonSilverRim} strokeWidth={1.8} opacity={moonRimOp} />
      </g>

      {/* 5. Tall Bedroom Wardrobe (with bottom 22px shadow gap + Unspoken Easter Egg in Scene 04!) */}
      <g id="prop-wardrobe">
        {/* Bottom dark gap under wardrobe */}
        <rect x={wardrobe.x + 12} y={wardrobe.gapTopY} width={wardrobe.w - 24} height={FLOOR_Y - wardrobe.gapTopY + 3} fill={PALETTE.anomalyPitch} />
        {/* Wardrobe legs */}
        <rect x={wardrobe.x + 6} y={wardrobe.gapTopY - 2} width={16} height={FLOOR_Y - wardrobe.gapTopY + 4} fill={PALETTE.woodDark} />
        <rect x={wardrobe.x + wardrobe.w - 22} y={wardrobe.gapTopY - 2} width={16} height={FLOOR_Y - wardrobe.gapTopY + 4} fill={PALETTE.woodDark} />
        {/* Main cabinet */}
        <rect x={wardrobe.x} y={wardrobe.y} width={wardrobe.w} height={wardrobe.h} fill={PALETTE.woodDark} stroke={PALETTE.woodEdge} strokeWidth={1.4} />
        {/* Top cornice */}
        <rect x={wardrobe.x - 8} y={wardrobe.y - 12} width={wardrobe.w + 16} height={14} fill={PALETTE.woodMid} />
        {/* Double doors center seam & knobs */}
        <line x1={wardrobe.x + wardrobe.w / 2} y1={wardrobe.y + 10} x2={wardrobe.x + wardrobe.w / 2} y2={wardrobe.y + wardrobe.h - 10} stroke={PALETTE.nightVoid} strokeWidth={2.2} />
        <circle cx={wardrobe.x + wardrobe.w / 2 - 12} cy={wardrobe.y + 275} r={4} fill={PALETTE.moonSlate} />
        <circle cx={wardrobe.x + wardrobe.w / 2 + 12} cy={wardrobe.y + 275} r={4} fill={PALETTE.moonSlate} />
        {/* Cold moonlight rim along right edge facing window */}
        <line
          x1={wardrobe.x + wardrobe.w}
          y1={wardrobe.y}
          x2={wardrobe.x + wardrobe.w}
          y2={wardrobe.y + wardrobe.h}
          stroke={PALETTE.moonSilverRim}
          strokeWidth={1.8}
          opacity={moonRimOp}
        />

        {/* UNSPOKEN REWATCH EASTER EGG (Scene 04): 4 thin pitch-black shadow fingers peek out from beneath wardrobe & silently pull back when lamp clicks on! */}
        {showEasterEggFingers > 0.02 && (
          <g id="easter-egg-wardrobe-fingers" opacity={Math.min(1, showEasterEggFingers * 1.4)}>
            {[0, 1, 2, 3].map((fi) => {
              const reach = (18 + (fi % 2) * 7) * showEasterEggFingers;
              const fy = FLOOR_Y - 12 + fi * 3.6;
              return (
                <path
                  key={fi}
                  d={`M ${wardrobe.x + 14} ${fy.toFixed(1)} Q ${(wardrobe.x - reach * 0.55).toFixed(1)} ${(fy - 3).toFixed(1)} ${(wardrobe.x - reach).toFixed(1)} ${(fy + 1.5).toFixed(1)}`}
                  fill="none"
                  stroke={PALETTE.anomalyPitch}
                  strokeWidth={3.4}
                  strokeLinecap="round"
                />
              );
            })}
          </g>
        )}
      </g>
    </g>
  );
};
