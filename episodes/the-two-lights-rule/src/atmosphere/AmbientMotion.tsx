/**
 * AmbientMotion.tsx — Enforces the "3 Moving Layers" Rule (never a frozen frame)
 * plus Audio-Reactive Micro-Physics synced directly to script.json SFX timestamps.
 */
import React from 'react';
import { PALETTE, ROOM_GEO } from '../HOUSE_BIBLE';
import { dampedSpring, mulberry32 } from '../rigs/interpolation';

export interface SfxEventRef {
  id: string;
  local_sec: number;
  impact_physics: boolean;
  pan: number;
}

/** Computes audio-reactive damped 1.5px camera micro-jolt & pendulum impulse kick from scene SFX events */
export function computeAudioPhysics(tSec: number, sfxEvents: ReadonlyArray<SfxEventRef>): {
  joltX: number;
  joltY: number;
  bulbSwingDeg: number;
  impactBurstStrength: number;
} {
  let joltX = 0;
  let joltY = 0;
  let bulbSwingDeg = 0;
  let impactBurstStrength = 0;

  for (const ev of sfxEvents) {
    if (!ev.impact_physics) continue;
    const dt = tSec - ev.local_sec;
    if (dt >= 0 && dt < 2.5) {
      joltX += dampedSpring(tSec, ev.local_sec, 1.45 * (ev.pan >= 0 ? 1 : -1), 9.5, 4.8);
      joltY += dampedSpring(tSec, ev.local_sec, 1.55, 11.2, 5.2);
      bulbSwingDeg += dampedSpring(tSec, ev.local_sec, 4.8, 0.85, 0.9);
      impactBurstStrength = Math.max(impactBurstStrength, Math.exp(-dt * 1.3));
    }
  }
  return { joltX, joltY, bulbSwingDeg, impactBurstStrength };
}

/** Rain streaks sliding down dark bedroom glass (Layer 1: Outside world bleeding in) */
export const WindowRainLayer: React.FC<{
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  tSec: number;
  intensity?: number; // 0.3 mist -> 1.0 steady rain
}> = ({
  x = ROOM_GEO.window.x,
  y = ROOM_GEO.window.y,
  w = ROOM_GEO.window.w,
  h = ROOM_GEO.window.h,
  tSec,
  intensity = 0.85,
}) => {
  const rng = mulberry32(88421);
  const drops = Array.from({ length: 26 }, (_, i) => ({
    rx: rng(),
    ry: rng(),
    speed: 0.22 + rng() * 0.42,
    len: 14 + rng() * 26,
    op: 0.16 + rng() * 0.30,
    key: i,
  }));

  return (
    <g id="window-rain-layer">
      <defs>
        <clipPath id="win-rain-clip">
          <rect x={x + 6} y={y + 6} width={w - 12} height={h - 12} />
        </clipPath>
      </defs>
      <g clipPath="url(#win-rain-clip)">
        {/* Swaying exterior tree branch silhouette behind glass */}
        <g
          transform={`rotate(${(Math.sin(tSec * 0.65) * 2.6 + Math.sin(tSec * 1.4) * 0.9).toFixed(2)}, ${x + w}, ${y + h * 0.35})`}
          opacity={0.55}
        >
          <path
            d={`M ${x + w + 20} ${y + 95} Q ${x + w - 65} ${y + 135} ${x + 30} ${y + 195} M ${x + w - 40} ${y + 125} Q ${x + w - 105} ${y + 85} ${x + 55} ${y + 55} M ${x + w - 95} ${y + 160} Q ${x + 70} ${y + 215} ${x + 15} ${y + 265}`}
            fill="none"
            stroke={PALETTE.nightVoid}
            strokeWidth={7}
            strokeLinecap="round"
          />
        </g>

        {/* Rain streaks gliding diagonally down dark glass */}
        {drops.map((d) => {
          const prog = (d.ry + tSec * d.speed * (0.45 + 0.55 * intensity)) % 1.15;
          const dx = x + 10 + d.rx * (w - 20) - prog * 18;
          const dy = y - 20 + prog * (h + 30);
          return (
            <line
              key={d.key}
              x1={dx.toFixed(1)}
              y1={dy.toFixed(1)}
              x2={(dx - 4).toFixed(1)}
              y2={(dy + d.len * intensity).toFixed(1)}
              stroke={PALETTE.moonSilverRim}
              strokeWidth={1.3}
              opacity={d.op * intensity}
              strokeLinecap="round"
            />
          );
        })}
      </g>
    </g>
  );
};

/** Projected windowpane cross-shadow + swaying tree-branch shadows cast on bedroom walls */
export const ProjectedWindowShadows: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  tSec: number;
  opacity?: number;
}> = ({ x, y, w, h, tSec, opacity = 0.16 }) => {
  const sway = Math.sin(tSec * 0.65) * 9 + Math.sin(tSec * 1.35) * 3;
  return (
    <g opacity={opacity} style={{ mixBlendMode: 'screen' }}>
      {/* Soft angled pale window projection on rear bedroom wall */}
      <polygon
        points={`${x},${y} ${x + w},${y + 18} ${x + w - 42},${y + h + 22} ${x - 42},${y + h}`}
        fill={PALETTE.moonCore}
      />
      {/* Windowpane cross mullions cutting the projection */}
      <line x1={x + w * 0.5} y1={y} x2={x + w * 0.5 - 42} y2={y + h + 12} stroke={PALETTE.moonDeep} strokeWidth={10} />
      <line x1={x - 18} y1={y + h * 0.48} x2={x + w - 18} y2={y + h * 0.48 + 18} stroke={PALETTE.moonDeep} strokeWidth={10} />
      {/* Softly swaying branch shadow */}
      <path
        d={`M ${x + w + 10} ${y + 42 + sway} Q ${x + w * 0.45} ${y + 95 + sway * 0.7} ${x - 20} ${y + 150 + sway * 1.2}`}
        fill="none"
        stroke={PALETTE.nightVoid}
        strokeWidth={14}
        opacity={0.65}
      />
    </g>
  );
};

/** Sheer bedroom curtains driven by smooth damped-spring nighttime draft */
export const AnimatedCurtains: React.FC<{
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  openProgress: number; // 0 = closed, 1 = wide open
  tSec: number;
}> = ({
  x = ROOM_GEO.window.x,
  y = ROOM_GEO.window.y,
  w = ROOM_GEO.window.w,
  h = ROOM_GEO.window.h,
  openProgress,
  tSec,
}) => {
  const open = Math.max(0, Math.min(1, openProgress));
  const swayL = Math.sin(tSec * 1.05) * 5.5 + Math.sin(tSec * 2.3) * 1.8;
  const swayR = Math.sin(tSec * 1.05 + 1.2) * 5.5;
  const panelW = (w * 0.52) * (1 - open * 0.72);

  return (
    <g id="animated-curtains">
      {/* Curtain rod */}
      <line x1={x - 22} y1={y - 12} x2={x + w + 22} y2={y - 12} stroke={PALETTE.woodEdge} strokeWidth={4.5} strokeLinecap="round" />
      <circle cx={x - 24} cy={y - 12} r={5} fill={PALETTE.moonSlate} />
      <circle cx={x + w + 24} cy={y - 12} r={5} fill={PALETTE.moonSlate} />

      {/* Left curtain fold */}
      <path
        d={`M ${x - 12} ${y - 10} L ${x - 12 + panelW} ${y - 10} Q ${x - 12 + panelW + swayL} ${y + h * 0.55} ${x - 14 + panelW + swayL * 1.3} ${y + h + 38} L ${x - 16} ${y + h + 38} Z`}
        fill={PALETTE.woodDark}
        opacity={0.92}
      />
      {/* Directional silver moonlight rim along inner curtain edge */}
      <path
        d={`M ${x - 12 + panelW} ${y - 10} Q ${x - 12 + panelW + swayL} ${y + h * 0.55} ${x - 14 + panelW + swayL * 1.3} ${y + h + 38}`}
        fill="none"
        stroke={PALETTE.moonSilverRim}
        strokeWidth={1.8}
        opacity={0.55}
      />

      {/* Right curtain fold */}
      <path
        d={`M ${x + w + 12} ${y - 10} L ${x + w + 12 - panelW} ${y - 10} Q ${x + w + 12 - panelW + swayR} ${y + h * 0.55} ${x + w + 14 - panelW + swayR * 1.3} ${y + h + 38} L ${x + w + 16} ${y + h + 38} Z`}
        fill={PALETTE.woodDark}
        opacity={0.92}
      />
      <path
        d={`M ${x + w + 12 - panelW} ${y - 10} Q ${x + w + 12 - panelW + swayR} ${y + h * 0.55} ${x + w + 14 - panelW + swayR * 1.3} ${y + h + 38}`}
        fill="none"
        stroke={PALETTE.moonSilverRim}
        strokeWidth={1.8}
        opacity={0.55}
      />
    </g>
  );
};

/** Hanging hallway rain jacket swinging softly on damped spring */
export const SwayingRainJacket: React.FC<{
  hookX?: number;
  hookY?: number;
  tSec: number;
  impulseSec?: number;
}> = ({ hookX = ROOM_GEO.hallHook.x, hookY = ROOM_GEO.hallHook.y, tSec, impulseSec = 5.0 }) => {
  const idle = Math.sin(tSec * 0.9) * 1.4;
  const swing = idle + dampedSpring(tSec, impulseSec, 9.5, 0.52, 0.35);

  return (
    <g transform={`rotate(${swing.toFixed(2)}, ${hookX}, ${hookY})`}>
      <circle cx={hookX} cy={hookY} r={4.5} fill={PALETTE.moonSlate} />
      <path
        d={`M ${hookX} ${hookY + 4} Q ${hookX - 24} ${hookY + 26} ${hookX - 30} ${hookY + 138} Q ${hookX} ${hookY + 148} ${hookX + 26} ${hookY + 136} Q ${hookX + 22} ${hookY + 28} ${hookX} ${hookY + 4} Z`}
        fill={PALETTE.woodDark}
      />
      {/* Left silver rim stroke facing stairwell moon */}
      <path
        d={`M ${hookX} ${hookY + 4} Q ${hookX - 24} ${hookY + 26} ${hookX - 30} ${hookY + 138}`}
        fill="none"
        stroke={PALETTE.moonSilverRim}
        strokeWidth={1.6}
        opacity={0.52}
      />
    </g>
  );
};

/** Passing car headlights sweeping quietly across upper bedroom wall & crown molding (False Relief S12) */
export const PassingHeadlights: React.FC<{
  tSec: number;
  sweepStartSec: number;
  sweepDurationSec?: number;
}> = ({ tSec, sweepStartSec, sweepDurationSec = 7.5 }) => {
  const u = (tSec - sweepStartSec) / sweepDurationSec;
  if (u <= 0 || u >= 1) return null;

  const env = Math.sin(u * Math.PI);
  const cx = 1850 - u * 1950;
  return (
    <g opacity={env * 0.24} style={{ mixBlendMode: 'screen' }}>
      <polygon
        points={`${cx},124 ${cx + 220},124 ${cx + 95},420 ${cx - 125},420`}
        fill={PALETTE.tungstenCore}
      />
      <polygon
        points={`${cx + 260},124 ${cx + 420},124 ${cx + 310},390 ${cx + 150},390`}
        fill={PALETTE.moonSilverRim}
        opacity={0.65}
      />
    </g>
  );
};

/** Subtle rising steam wisps from bedside tea mug */
export const RisingMugSteam: React.FC<{ x: number; y: number; tSec: number; opacity?: number }> = ({
  x,
  y,
  tSec,
  opacity = 0.28,
}) => {
  return (
    <g opacity={opacity} fill="none" stroke={PALETTE.tungstenCore} strokeWidth={1.6} strokeLinecap="round">
      {[0, 1, 2].map((i) => {
        const p = (tSec * 0.28 + i * 0.33) % 1;
        const wy = y - p * 44;
        const wx = x + Math.sin(tSec * 1.9 + i * 2.1) * 5;
        return (
          <path
            key={i}
            d={`M ${wx.toFixed(1)} ${(wy + 16).toFixed(1)} Q ${(wx + 5).toFixed(1)} ${(wy + 8).toFixed(1)} ${(wx - 2).toFixed(1)} ${wy.toFixed(1)}`}
            opacity={Math.sin(p * Math.PI)}
          />
        );
      })}
    </g>
  );
};
