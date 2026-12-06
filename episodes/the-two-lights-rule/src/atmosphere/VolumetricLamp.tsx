/**
 * VolumetricLamp.tsx — Dual-Temp Moonlight / Dim Tungsten 3-Layer Feathered Light Cones,
 * Incandescent Filament Breath (±2.5%), Widening Doorway Light Wedges, Ceiling Fan Slices & Electrical Dips.
 */
import React from 'react';
import { PALETTE, ROOM_GEO } from '../HOUSE_BIBLE';

export interface VolumetricConeProps {
  id: string;
  originX: number;
  originY: number;
  targetX: number;
  targetY: number;
  baseSpread: number; // half-width at targetY for inner core
  temperature: 'moon' | 'tungsten';
  intensity?: number; // 0..1
  tSec: number;
  filamentBreath?: boolean;
  electricalDip?: number; // multiplier 0.55..1.0
}

/**
 * 3-Layer Nested Feathered Volumetric Cone (0.05 / 0.11 / 0.20 opacity with progressively wider spreads)
 * Melts diagonal light edges smoothly into velvety fog without expensive full-screen blurs.
 */
export const VolumetricCone: React.FC<VolumetricConeProps> = ({
  id,
  originX,
  originY,
  targetX,
  targetY,
  baseSpread,
  temperature,
  intensity = 1,
  tSec,
  filamentBreath = temperature === 'tungsten',
  electricalDip = 1,
}) => {
  if (intensity <= 0.01) return null;

  const breath = filamentBreath
    ? 1 + 0.024 * Math.sin(tSec * 2.4) + 0.011 * Math.sin(tSec * 5.9 + 0.7)
    : 1 + 0.01 * Math.sin(tSec * 0.65);

  const eff = Math.max(0, Math.min(1.15, intensity * breath * electricalDip));
  const coreColor = temperature === 'tungsten' ? PALETTE.tungstenCore : PALETTE.moonCore;
  const midColor = temperature === 'tungsten' ? PALETTE.tungstenMid : PALETTE.moonSlate;

  const layers = [
    { spreadMult: 1.85, topW: 18, opacity: 0.05 * eff },
    { spreadMult: 1.32, topW: 11, opacity: 0.11 * eff },
    { spreadMult: 0.84, topW: 5, opacity: 0.20 * eff },
  ];

  return (
    <g id={`cone-${id}`} style={{ mixBlendMode: 'screen' }}>
      <defs>
        <linearGradient id={`grad-${id}`} x1={originX} y1={originY} x2={targetX} y2={targetY} gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={coreColor} stopOpacity="0.95" />
          <stop offset="52%" stopColor={midColor} stopOpacity="0.52" />
          <stop offset="100%" stopColor={midColor} stopOpacity="0.02" />
        </linearGradient>
      </defs>
      {layers.map((lay, i) => {
        const hw = baseSpread * lay.spreadMult;
        const pts = [
          `${(originX - lay.topW).toFixed(1)},${originY.toFixed(1)}`,
          `${(originX + lay.topW).toFixed(1)},${originY.toFixed(1)}`,
          `${(targetX + hw).toFixed(1)},${targetY.toFixed(1)}`,
          `${(targetX - hw).toFixed(1)},${targetY.toFixed(1)}`,
        ].join(' ');
        return <polygon key={i} points={pts} fill={`url(#grad-${id})`} opacity={lay.opacity} />;
      })}
    </g>
  );
};

/** Widening Silver Doorway Moonlight Wedge slicing across the dark oak bedroom floor */
export const DoorwayLightWedge: React.FC<{
  doorX?: number;
  doorY?: number;
  doorH?: number;
  floorY?: number;
  gapWidth: number; // 10..68 px
  intensity?: number;
  tSec: number;
}> = ({
  doorX = ROOM_GEO.door.x + ROOM_GEO.door.w,
  doorY = ROOM_GEO.door.y,
  doorH = ROOM_GEO.door.h,
  floorY = ROOM_GEO.FLOOR_Y,
  gapWidth,
  intensity = 1,
  tSec,
}) => {
  const pulse = 1 + 0.015 * Math.sin(tSec * 0.9);
  const reachX = doorX + 180 + gapWidth * 11.5;
  const farSpread = 44 + gapWidth * 3.1;

  return (
    <g style={{ mixBlendMode: 'screen' }}>
      <defs>
        <linearGradient id="door-wedge-grad" x1={doorX} y1={floorY} x2={reachX} y2={floorY + 110} gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={PALETTE.moonSilverRim} stopOpacity={0.78 * intensity * pulse} />
          <stop offset="48%" stopColor={PALETTE.moonCore} stopOpacity={0.34 * intensity * pulse} />
          <stop offset="100%" stopColor={PALETTE.moonSlate} stopOpacity="0" />
        </linearGradient>
        <linearGradient id="door-slit-grad" x1={doorX} y1={doorY} x2={doorX + gapWidth} y2={doorY} gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={PALETTE.moonSilverRim} stopOpacity={0.85 * intensity} />
          <stop offset="100%" stopColor={PALETTE.moonCore} stopOpacity={0.25 * intensity} />
        </linearGradient>
      </defs>

      {/* Vertical glowing hallway slit along cracked door edge */}
      <rect
        x={doorX - 2}
        y={doorY + 2}
        width={Math.max(4, gapWidth)}
        height={doorH - 4}
        fill="url(#door-slit-grad)"
        opacity={0.75 * intensity}
      />

      {/* 3-layer soft horizontal light wedge pouring across 2.5D oak floorboards */}
      {[1.55, 1.18, 0.85].map((m, idx) => (
        <polygon
          key={idx}
          points={`${doorX},${floorY - 4} ${doorX + gapWidth * 0.8},${floorY - 4} ${reachX},${floorY + 95 * m} ${doorX + 35},${floorY + farSpread * m}`}
          fill="url(#door-wedge-grad)"
          opacity={[0.16, 0.28, 0.42][idx]}
        />
      ))}
    </g>
  );
};

/** Bedside Dim Tungsten Lamp Fixture + Brass Pull-Chain + 3-Layer Cone + Floor Pool */
export const BedsideLampFixture: React.FC<{
  x?: number;
  baseY?: number;
  isOn: boolean;
  intensity?: number;
  electricalDip?: number;
  chainSwingDeg?: number;
  tSec: number;
  id?: string;
}> = ({
  x = ROOM_GEO.lamp.baseX,
  baseY = ROOM_GEO.lamp.baseY,
  isOn,
  intensity = 1,
  electricalDip = 1,
  chainSwingDeg = 0,
  tSec,
  id = 'bedside-lamp',
}) => {
  const shadeTopY = baseY - 170;
  const shadeBotY = baseY - 96;
  const eff = isOn ? intensity * electricalDip : 0;
  const breath = 1 + 0.024 * Math.sin(tSec * 2.3);
  const chainLen = 42;
  const rad = (chainSwingDeg * Math.PI) / 180;
  const chainEndX = x + 16 + Math.sin(rad) * chainLen;
  const chainEndY = shadeBotY - 2 + Math.cos(rad) * chainLen;

  return (
    <g id={id}>
      {/* Volumetric 3-layer tungsten cone */}
      {isOn && (
        <VolumetricCone
          id={`${id}-cone`}
          originX={x}
          originY={shadeBotY - 8}
          targetX={x + 65}
          targetY={ROOM_GEO.FLOOR_Y + 90}
          baseSpread={265}
          temperature="tungsten"
          intensity={eff}
          tSec={tSec}
          filamentBreath
          electricalDip={electricalDip}
        />
      )}

      {/* Subtle upward spill onto wall behind lampshade */}
      {isOn && (
        <ellipse
          cx={x}
          cy={shadeTopY - 28}
          rx={92}
          ry={52}
          fill={PALETTE.tungstenCore}
          opacity={0.14 * eff * breath}
          style={{ mixBlendMode: 'screen' }}
        />
      )}

      {/* Brass pull-chain swinging smoothly */}
      <line
        x1={x + 16}
        y1={shadeBotY - 2}
        x2={chainEndX}
        y2={chainEndY}
        stroke={isOn ? PALETTE.tungstenMid : PALETTE.woodEdge}
        strokeWidth={1.8}
        strokeDasharray="2 2"
      />
      <circle
        cx={chainEndX}
        cy={chainEndY}
        r={3.5}
        fill={isOn ? PALETTE.tungstenCore : PALETTE.moonSlate}
      />

      {/* Lamp base & ceramic stem */}
      <path
        d={`M ${x - 24} ${baseY} L ${x + 24} ${baseY} L ${x + 14} ${baseY - 14} L ${x + 7} ${shadeBotY} L ${x - 7} ${shadeBotY} L ${x - 14} ${baseY - 14} Z`}
        fill={PALETTE.woodDark}
        stroke={isOn ? PALETTE.tungstenWarm : PALETTE.woodEdge}
        strokeWidth={1.4}
      />

      {/* Fabric lampshade */}
      <polygon
        points={`${x - 26},${shadeTopY} ${x + 26},${shadeTopY} ${x + 54},${shadeBotY} ${x - 54},${shadeBotY}`}
        fill={isOn ? '#3f3426' : PALETTE.woodMid}
        stroke={isOn ? PALETTE.tungstenRim : PALETTE.woodEdge}
        strokeWidth={1.6}
      />

      {/* Inner warm glow inside fabric shade */}
      {isOn && (
        <>
          <polygon
            points={`${x - 22},${shadeTopY + 4} ${x + 22},${shadeTopY + 4} ${x + 48},${shadeBotY - 2} ${x - 48},${shadeBotY - 2}`}
            fill={PALETTE.tungstenCore}
            opacity={0.42 * eff * breath}
          />
          <ellipse
            cx={x}
            cy={shadeBotY - 14}
            rx={11}
            ry={14}
            fill={PALETTE.tungstenCore}
            opacity={0.85 * eff * breath}
          />
        </>
      )}
    </g>
  );
};

/** Slowly rotating ceiling fan blades casting moving dark slices across volumetric cones */
export const CeilingFanSlices: React.FC<{
  cx?: number;
  cy?: number;
  tSec: number;
  revPerSec?: number;
  showWallSlices?: boolean;
}> = ({
  cx = ROOM_GEO.ceilingFan.x,
  cy = ROOM_GEO.ceilingFan.y + ROOM_GEO.ceilingFan.stemH,
  tSec,
  revPerSec = 0.21,
  showWallSlices = true,
}) => {
  const phase = tSec * revPerSec * Math.PI * 2;
  const b1 = Math.cos(phase);
  const b2 = Math.cos(phase + Math.PI / 2);

  return (
    <g>
      {/* Moving dark shadow slices sweeping across background wall */}
      {showWallSlices && (
        <g opacity={0.16}>
          {[0, 1, 2].map((k) => {
            const sweep = ((tSec * 190 + k * 540) % 1620) + 120;
            return (
              <polygon
                key={k}
                points={`${sweep},120 ${sweep + 85},120 ${sweep - 210},818 ${sweep - 310},818`}
                fill={PALETTE.nightVoid}
              />
            );
          })}
        </g>
      )}
      {/* Ceiling mount stem */}
      <rect x={cx - 5} y={ROOM_GEO.CEILING_Y - 2} width={10} height={ROOM_GEO.ceilingFan.stemH + 4} fill={PALETTE.woodDark} />
      <ellipse cx={cx} cy={cy} rx={28} ry={8} fill={PALETTE.woodMid} stroke={PALETTE.moonSlate} strokeWidth={1.2} />
      {/* 4 foreshortened blades rotating smoothly */}
      <line x1={cx - b1 * 215} y1={cy} x2={cx + b1 * 215} y2={cy} stroke={PALETTE.woodDark} strokeWidth={8} strokeLinecap="round" />
      <line x1={cx - b2 * 185} y1={cy + 3} x2={cx + b2 * 185} y2={cy - 3} stroke={PALETTE.woodMid} strokeWidth={6} strokeLinecap="round" />
    </g>
  );
};
